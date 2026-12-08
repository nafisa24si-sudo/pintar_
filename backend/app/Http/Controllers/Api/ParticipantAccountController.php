<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Participant;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class ParticipantAccountController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);
        $email = mb_strtolower(trim($validated['email']));

        if (Participant::query()->whereRaw('LOWER(email) = ?', [$email])->exists()) {
            return response()->json([
                'message' => 'Email sudah terhubung dengan data peserta lama. Masuk atau gunakan aktivasi akun lama dari browser yang sebelumnya dipakai.',
                'reason' => 'legacy-participant',
            ], 409);
        }

        $user = User::query()->create([
            'name' => 'Peserta',
            'email' => $email,
            'password' => $validated['password'],
            'role' => 'participant',
        ]);

        Auth::login($user);
        $request->session()->regenerate();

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

        return response()->json($this->accountPayload($user));
    }

    public function current(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user->role !== 'participant') {
            return response()->json(['message' => 'Akun ini tidak memiliki akses ke Portal Peserta.'], 403);
        }

        return response()->json($this->accountPayload($user));
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Berhasil keluar.']);
    }

    public function migrateLegacyAccount(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:8'],
        ]);
        $email = mb_strtolower(trim($validated['email']));
        $matches = Participant::query()->whereRaw('LOWER(email) = ?', [$email])->get();

        if ($matches->count() !== 1) {
            return response()->json([
                'message' => $matches->isEmpty()
                    ? 'Email belum tercatat pada data peserta lama.'
                    : 'Email digunakan lebih dari satu data peserta. Hubungi Admin.',
                'reason' => 'legacy-participant-not-unique',
            ], 409);
        }

        $participant = $matches->first();
        $user = User::query()->where('email', $email)->first();

        if ($user && $user->role !== 'participant') {
            return response()->json([
                'message' => 'Akun ini tidak memiliki akses ke Portal Peserta.',
                'reason' => 'role-mismatch',
            ], 403);
        }

        if ($user && ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Akun server untuk email ini sudah ada. Masuk menggunakan kata sandi akun tersebut.',
                'reason' => 'account-exists',
            ], 409);
        }

        if ($participant->user_id && (!$user || $participant->user_id !== $user->id)) {
            return response()->json([
                'message' => 'Data peserta ini sudah terhubung dengan akun lain. Hubungi Admin.',
                'reason' => 'participant-already-linked',
            ], 409);
        }

        $user = DB::transaction(function () use ($email, $participant, $user, $validated): User {
            $account = $user ?: User::query()->create([
                'name' => $participant->name ?: 'Peserta',
                'email' => $email,
                'password' => $validated['password'],
                'role' => 'participant',
            ]);

            $participant->user_id = $account->id;
            $participant->save();

            return $account;
        });

        Auth::login($user);
        $request->session()->regenerate();

        return response()->json($this->accountPayload($user));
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
            'participant.photo' => ['required', 'string', 'max:8000000'],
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
        ];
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
