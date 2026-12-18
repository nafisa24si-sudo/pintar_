<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Participant;
use App\Models\SecurityAuditEvent;
use App\Models\User;
use App\Rules\NotCommonPassword;
use App\Rules\Base64DataUri;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use PragmaRX\Google2FA\Google2FA;

class ParticipantAccountController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:8', 'confirmed', new NotCommonPassword],
        ], [
            'password.required' => 'Kata sandi wajib diisi.',
            'password.string' => 'Kata sandi harus berupa teks.',
            'password.min' => 'Kata sandi minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak sama.',
        ]);
        $email = mb_strtolower(trim($validated['email']));

        if (User::query()->whereRaw('LOWER(email) = ?', [$email])->exists()) {
            return response()->json(['message' => 'Email tersebut sudah terdaftar.', 'reason' => 'email-taken'], 409);
        }

        if (Participant::query()->whereRaw('LOWER(email) = ?', [$email])->exists()) {
            return response()->json([
                'message' => 'Email sudah terhubung dengan data peserta lama. Masuk atau gunakan aktivasi akun lama dari browser yang sebelumnya dipakai.',
                'reason' => 'legacy-participant',
            ], 409);
        }

        try {
            $user = DB::transaction(fn () => User::query()->create([
                'name' => 'Peserta',
                'email' => $email,
                'password' => $validated['password'],
                'role' => 'participant',
            ]));
        } catch (\Illuminate\Database\QueryException $exception) {
            if (in_array($exception->getCode(), ['23000', '23505'], true)) {
                return response()->json(['message' => 'Email tersebut sudah terdaftar.', 'reason' => 'email-taken'], 409);
            }

            throw $exception;
        }

        $this->audit($request, 'participant.registered', $user);

        Auth::login($user);
        $request->session()->regenerate();
        $user->sendEmailVerificationNotification();

        return response()->json($this->accountPayload($user), 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string'],
        ]);
        $credentials = [
            'email' => mb_strtolower(trim($validated['email'])),
            'password' => $validated['password'],
        ];

        if (! Auth::attempt($credentials)) {
            $this->audit($request, 'participant.login_failed', null);
            return response()->json([
                'message' => 'Email atau kata sandi tidak sesuai.',
                'reason' => 'invalid-credentials',
            ], 422);
        }

        $user = $request->user();
        if ($user->role !== 'participant') {
            Auth::logout();

            return response()->json([
                'message' => 'Akun ini tidak memiliki akses ke Portal Peserta.',
                'reason' => 'role-mismatch',
            ], 403);
        }

        $request->session()->regenerate();
        $this->audit($request, 'participant.login_succeeded', $user);

        return response()->json($this->accountPayload($user));
    }

    public function adminLogin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt([
            'email' => mb_strtolower(trim($validated['email'])),
            'password' => $validated['password'],
            'role' => 'admin',
        ])) {
            $this->audit($request, 'admin.login_failed', null);
            return response()->json([
                'message' => 'Email atau kata sandi tidak sesuai.',
                'reason' => 'invalid-credentials',
            ], 422);
        }

        if ($request->user()->mfa_enabled_at) {
            $pendingUserId = $request->user()->id;
            Auth::logout();
            $request->session()->regenerate();
            $request->session()->put('mfa_pending_user_id', $pendingUserId);

            return response()->json(['message' => 'Verifikasi MFA administrator diperlukan.', 'reason' => 'mfa-required'], 202);
        }

        $request->session()->regenerate();
        $request->session()->put('mfa_verified_user_id', $request->user()->id);
        $this->audit($request, 'admin.login_succeeded', $request->user());

        return response()->json($this->accountPayload($request->user()));
    }

    public function verifyMfaLogin(Request $request): JsonResponse
    {
        $validated = $request->validate(['code' => ['required', 'string', 'max:32']]);
        $userId = $request->session()->pull('mfa_pending_user_id');
        $user = $userId ? User::query()->find($userId) : null;
        if (! $user || ! $user->mfa_enabled_at) {
            return response()->json(['message' => 'Sesi MFA tidak valid atau sudah kedaluwarsa.', 'reason' => 'mfa-session-invalid'], 422);
        }

        $google2fa = new Google2FA();
        $valid = $google2fa->verifyKey($user->mfa_secret, trim($validated['code']), 1);
        if (! $valid) {
            foreach ($user->mfa_recovery_codes ?? [] as $index => $hash) {
                if (Hash::check(trim($validated['code']), $hash)) {
                    $codes = $user->mfa_recovery_codes;
                    unset($codes[$index]);
                    $user->mfa_recovery_codes = array_values($codes);
                    $user->save();
                    $valid = true;
                    break;
                }
            }
        }
        if (! $valid) {
            $this->audit($request, 'auth.mfa_login_failed', $user);
            return response()->json(['message' => 'Kode MFA tidak sesuai.', 'reason' => 'mfa-invalid'], 422);
        }

        Auth::login($user);
        $request->session()->regenerate();
        $request->session()->put('mfa_verified_user_id', $user->id);
        $this->audit($request, 'auth.mfa_login_succeeded', $user);

        return response()->json($this->accountPayload($user));
    }

    public function startMfaEnrollment(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'admin', 403);
        if ($request->user()->mfa_enabled_at) {
            return response()->json(['message' => 'MFA sudah aktif.', 'reason' => 'mfa-already-enabled'], 409);
        }
        $google2fa = new Google2FA();
        $secret = $google2fa->generateSecretKey();
        $request->session()->put('mfa_enrollment_secret', $secret);
        return response()->json([
            'otpauthUrl' => $google2fa->getQRCodeUrl('PINTAR', $request->user()->email, $secret),
        ]);
    }

    public function confirmMfaEnrollment(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'admin', 403);
        $validated = $request->validate(['code' => ['required', 'digits:6']]);
        $secret = $request->session()->get('mfa_enrollment_secret');
        $google2fa = new Google2FA();
        if (! $secret || ! $google2fa->verifyKey($secret, $validated['code'], 1)) {
            $this->audit($request, 'auth.mfa_enrollment_failed', $request->user());
            return response()->json(['message' => 'Kode MFA tidak sesuai.', 'reason' => 'mfa-invalid'], 422);
        }
        $codes = collect(range(1, 8))->map(fn () => strtoupper(Str::random(10)))->all();
        $user = $request->user();
        $user->mfa_secret = $secret;
        $user->mfa_enabled_at = now();
        $user->mfa_recovery_codes = array_map(fn (string $code) => Hash::make($code), $codes);
        $user->save();
        $request->session()->forget('mfa_enrollment_secret');
        $request->session()->put('mfa_verified_user_id', $user->id);
        $this->audit($request, 'auth.mfa_enabled', $user);
        return response()->json(['message' => 'MFA berhasil diaktifkan.', 'recoveryCodes' => $codes]);
    }

    public function disableMfa(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'admin', 403);
        $validated = $request->validate(['current_password' => ['required', 'string'], 'code' => ['required', 'string', 'max:32']]);
        if (! Hash::check($validated['current_password'], $request->user()->password)) {
            return response()->json(['message' => 'Password saat ini tidak sesuai.', 'reason' => 'current-password-mismatch'], 422);
        }
        $google2fa = new Google2FA();
        if (! $google2fa->verifyKey($request->user()->mfa_secret, $validated['code'], 1)) {
            return response()->json(['message' => 'Kode MFA tidak sesuai.', 'reason' => 'mfa-invalid'], 422);
        }
        $user = $request->user();
        $user->mfa_secret = null;
        $user->mfa_enabled_at = null;
        $user->mfa_recovery_codes = null;
        $user->save();
        $this->audit($request, 'auth.mfa_disabled', $user);
        return response()->json(['message' => 'MFA berhasil dinonaktifkan.']);
    }

    public function regenerateMfaRecoveryCodes(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'admin', 403);
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'code' => ['required', 'digits:6'],
        ]);
        $user = $request->user();
        if (! $user->mfa_enabled_at || ! Hash::check($validated['current_password'], $user->password)) {
            return response()->json(['message' => 'Verifikasi identitas tidak sesuai.', 'reason' => 'reauthentication-failed'], 422);
        }
        if (! (new Google2FA())->verifyKey($user->mfa_secret, $validated['code'], 1)) {
            return response()->json(['message' => 'Kode MFA tidak sesuai.', 'reason' => 'mfa-invalid'], 422);
        }
        $codes = collect(range(1, 8))->map(fn () => strtoupper(Str::random(10)))->all();
        $user->mfa_recovery_codes = array_map(fn (string $code) => Hash::make($code), $codes);
        $user->save();
        $this->audit($request, 'auth.mfa_recovery_codes_regenerated', $user);

        return response()->json(['message' => 'Recovery codes berhasil dibuat ulang.', 'recoveryCodes' => $codes]);
    }

    public function current(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! in_array($user->role, ['participant', 'admin'], true)) {
            return response()->json(['message' => 'Akun ini tidak memiliki akses ke aplikasi.'], 403);
        }

        return response()->json($this->accountPayload($user));
    }

    public function logout(Request $request): JsonResponse
    {
        $this->audit($request, 'auth.logout', $request->user());
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Berhasil keluar.']);
    }

    public function changePassword(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed', new NotCommonPassword],
        ], [
            'password.min' => 'Kata sandi minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak sama.',
        ]);

        if (! Hash::check($validated['current_password'], $user->password)) {
            $this->audit($request, 'auth.password_change_failed', $user);

            return response()->json([
                'message' => 'Kata sandi saat ini tidak sesuai.',
                'reason' => 'current-password-mismatch',
            ], 422);
        }

        $user->password = $validated['password'];
        $user->save();
        Auth::logoutOtherDevices($validated['password']);
        $request->session()->regenerate();
        $this->audit($request, 'auth.password_changed', $user);

        return response()->json(['message' => 'Kata sandi berhasil diubah.']);
    }

    public function resendEmailVerification(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        if (! $user->hasVerifiedEmail()) {
            $user->sendEmailVerificationNotification();
            $this->audit($request, 'auth.email_verification_requested', $user);
        }

        return response()->json(['message' => 'Jika email belum terverifikasi, tautan verifikasi akan dikirimkan.']);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate(['email' => ['required', 'email', 'max:255']]);
        $email = mb_strtolower(trim($validated['email']));
        $status = Password::sendResetLink(['email' => $email]);
        $this->audit($request, 'auth.password_reset_requested', null);

        return response()->json([
            'message' => 'Jika email tersebut terdaftar, instruksi pemulihan akan dikirimkan.',
            'sent' => $status === Password::RESET_LINK_SENT,
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:8', 'confirmed', new NotCommonPassword],
            'password_confirmation' => ['required', 'string'],
        ]);
        $email = mb_strtolower(trim($validated['email']));
        $status = Password::reset(
            ['email' => $email, 'password' => $validated['password'], 'password_confirmation' => $validated['password_confirmation'], 'token' => $validated['token']],
            function (User $user, string $password): void {
                $user->password = $password;
                $user->setRememberToken(Str::random(60));
                $user->save();
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            $this->audit($request, 'auth.password_reset_failed', null);

            return response()->json(['message' => 'Tautan pemulihan tidak valid atau sudah kedaluwarsa.', 'reason' => 'invalid-reset-token'], 422);
        }

        $user = User::query()->where('email', $email)->first();
        $this->audit($request, 'auth.password_reset_completed', $user);

        return response()->json(['message' => 'Kata sandi berhasil diatur ulang.']);
    }

    public function completeProfile(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        if ($user->role !== 'participant') {
            return response()->json([
                'message' => 'Hanya akun peserta yang dapat melengkapi data peserta.',
                'reason' => 'role-mismatch',
            ], 403);
        }

        if ($user->participant()->exists()) {
            return response()->json([
                'message' => 'Profil peserta sudah pernah dilengkapi.',
                'reason' => 'profile-already-complete',
            ], 409);
        }

        $validated = $request->validate([
            'participant' => ['required', 'array'],
            'participant.name' => ['required', 'string', 'max:255'],
            'participant.email' => ['required', 'email', 'max:255'],
            'participant.phone' => ['required', 'string', 'max:40'],
            'participant.institution' => ['required', 'string', 'max:255'],
            'participant.education' => ['required', 'string', 'max:255'],
            'participant.major' => ['required', 'string', 'max:255'],
            'participant.division' => ['required', 'string', 'max:255'],
            'participant.startDate' => ['required', 'date'],
            'participant.endDate' => ['required', 'date', 'after_or_equal:participant.startDate'],
            'participant.photo' => ['required', 'string', 'max:8000000', new Base64DataUri(['image/jpeg', 'image/png'], 3000000)],
            'participant.photoBackground' => ['nullable', 'string', 'max:32'],
        ]);

        $data = $validated['participant'];
        if (mb_strtolower(trim($data['email'])) !== mb_strtolower($user->email)) {
            return response()->json([
                'message' => 'Email profil harus sama dengan email akun.',
                'reason' => 'account-email-mismatch',
            ], 422);
        }

        $data['id'] = (string) Str::uuid();
        $data['email'] = $user->email;
        $data['participantCode'] = $this->nextParticipantCode();
        $data['photoBackground'] = $data['photoBackground'] ?? 'biru';

        $participant = DB::transaction(function () use ($data, $user): Participant {
            $participant = Participant::query()->create([
                'id' => $data['id'],
                'user_id' => $user->id,
                'participant_code' => $data['participantCode'],
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'institution' => $data['institution'],
                'education' => $data['education'],
                'major' => $data['major'],
                'division' => $data['division'],
                'start_date' => $data['startDate'],
                'end_date' => $data['endDate'],
                'photo' => $data['photo'],
                'photo_background' => $data['photoBackground'],
                'position' => ((int) Participant::query()->max('position')) + 1,
                'data' => $data,
            ]);

            $user->name = $data['name'];
            $user->save();

            return $participant;
        });

        return response()->json([
            'user' => $this->userPayload($user->fresh()),
            'participant' => $participant->data,
        ], 201);
    }

    private function accountPayload(User $user): array
    {
        $participant = $user->participant;

        return [
            'user' => $this->userPayload($user),
            'participant' => $participant?->data,
        ];
    }

    private function userPayload(User $user): array
    {
        return [
            'id' => (string) $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'emailVerified' => $user->hasVerifiedEmail(),
            'mfaEnabled' => (bool) $user->mfa_enabled_at,
        ];
    }

    private function audit(Request $request, string $event, ?User $actor): void
    {
        SecurityAuditEvent::record([
            'actor_user_id' => $actor?->id,
            'event' => $event,
            'subject_type' => $actor ? 'user' : null,
            'subject_id' => $actor ? (string) $actor->id : null,
            'ip_address' => $request->ip(),
            'user_agent' => mb_substr((string) $request->userAgent(), 0, 500),
        ]);
    }

    private function nextParticipantCode(): string
    {
        $year = Carbon::now('Asia/Jakarta')->year;
        $prefix = "MAGANG-{$year}-";
        $lastNumber = Participant::query()
            ->where('participant_code', 'like', $prefix.'%')
            ->pluck('participant_code')
            ->map(static function (?string $code) use ($prefix): int {
                if (! $code || ! str_starts_with($code, $prefix)) {
                    return 0;
                }

                $number = substr($code, strlen($prefix));

                return ctype_digit($number) ? (int) $number : 0;
            })
            ->max() ?? 0;

        return $prefix.str_pad((string) ($lastNumber + 1), 3, '0', STR_PAD_LEFT);
    }
}
