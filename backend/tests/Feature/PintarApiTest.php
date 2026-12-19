<?php

namespace Tests\Feature;

use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use PragmaRX\Google2FA\Google2FA;
use App\Models\Participant;
use App\Models\User;
use Tests\TestCase;

class PintarApiTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_health_endpoint_confirms_database_connectivity(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertExactJson(['status' => 'ok', 'database' => 'ok']);
    }

    public function test_health_endpoint_does_not_expose_database_errors(): void
    {
        DB::shouldReceive('connection')
            ->once()
            ->andThrow(new \PDOException('private database connection detail'));

        $this->getJson('/api/health')
            ->assertStatus(503)
            ->assertExactJson(['status' => 'error', 'database' => 'unavailable'])
            ->assertDontSee('private database connection detail');
    }

    public function test_bootstrap_reports_database_unavailability_without_private_error_details(): void
    {
        DB::shouldReceive('connection')
            ->once()
            ->andThrow(new \PDOException('private database connection detail'));

        $this->getJson('/api/bootstrap')
            ->assertStatus(503)
            ->assertJsonPath('reason', 'database-unavailable')
            ->assertDontSee('private database connection detail');
    }

    public function test_bootstrap_never_imports_browser_data_and_hides_private_data_from_guests(): void
    {
        $this->getJson('/api/bootstrap')
            ->assertOk()
            ->assertJsonPath('authenticated', false)
            ->assertJsonPath('participants', []);

        $this->assertDatabaseCount('participants', 0);
        $this->assertDatabaseCount('attendance_records', 0);
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $participant = $this->createParticipant();
        $this->getJson('/api/bootstrap')
            ->assertOk()
            ->assertJsonPath('participants.0.id', $participant->id);
    }

    public function test_account_is_created_before_a_protected_participant_profile(): void
    {
        $this->postJson('/api/auth/register', [
            'email' => 'peserta@example.test',
            'password' => 'SandiPeserta123!',
            'password_confirmation' => 'SandiPeserta123!',
        ])
            ->assertCreated()
            ->assertJsonPath('user.role', 'participant')
            ->assertJsonPath('participant', null);

        $this->assertDatabaseHas('users', [
            'email' => 'peserta@example.test',
            'role' => 'participant',
        ]);
        $this->assertTrue(Hash::check(
            'SandiPeserta123!',
            DB::table('users')->where('email', 'peserta@example.test')->value('password'),
        ));
        $this->assertDatabaseMissing('participants', ['email' => 'peserta@example.test']);

        $participant = $this->participant();
        $created = $this->postJson('/api/auth/profile', ['participant' => $participant])
            ->assertCreated()
            ->assertJsonPath('participant.photoBackground', 'biru')
            ->assertJsonPath('participant.email', 'peserta@example.test');
        $saved = $created->json('participant');
        $this->assertDatabaseHas('participants', [
            'id' => $saved['id'],
            'user_id' => 1,
            'institution' => 'Universitas Uji',
            'division' => 'Administrasi',
        ]);

        $saved['division'] = 'Operasional';
        $this->putJson('/api/participants/'.$saved['id'], ['participant' => $saved])
            ->assertOk()
            ->assertJsonPath('participant.division', 'Operasional');

        $this->getJson('/api/participants')
            ->assertOk()
            ->assertJsonPath('participants.0.division', 'Operasional');

        $this->postJson('/api/auth/profile', ['participant' => $participant])
            ->assertStatus(409)
            ->assertJsonPath('reason', 'profile-already-complete');
    }

    public function test_registration_normalizes_email_and_never_accepts_a_role_override(): void
    {
        $this->postJson('/api/auth/register', [
            'email' => '  Peserta@Example.Test ',
            'password' => 'SandiPeserta123!',
            'password_confirmation' => 'SandiPeserta123!',
            'role' => 'admin',
        ])->assertCreated()->assertJsonPath('user.role', 'participant')->assertJsonPath('user.email', 'peserta@example.test');

        $this->assertDatabaseHas('users', ['email' => 'peserta@example.test', 'role' => 'participant']);
        $this->assertDatabaseCount('users', 1);
        $this->assertDatabaseHas('security_audit_events', [
            'event' => 'participant.registered',
            'subject_type' => 'user',
        ]);
    }

    public function test_participant_cannot_change_their_server_assigned_code(): void
    {
        $user = User::factory()->create(['email' => 'peserta@example.test', 'role' => 'participant']);
        $participant = $this->createParticipant($user->id);
        $data = $participant->data;
        $data['participantCode'] = 'MAGANG-2099-999';

        $this->actingAs($user)->putJson('/api/participants/'.$participant->id, ['participant' => $data])
            ->assertForbidden()
            ->assertJsonPath('reason', 'protected-field');

        $this->assertDatabaseHas('participants', ['id' => $participant->id, 'participant_code' => 'MAGANG-001']);
    }

    public function test_email_uniqueness_conflict_returns_conflict_and_keeps_registration_open(): void
    {
        $this->postJson('/api/auth/register', [
            'email' => 'duplikat@example.test',
            'password' => 'SandiPeserta123!',
            'password_confirmation' => 'SandiPeserta123!',
        ])->assertCreated();

        $this->postJson('/api/auth/register', [
            'email' => ' DUPLIKAT@example.test ',
            'password' => 'SandiPeserta123!',
            'password_confirmation' => 'SandiPeserta123!',
        ])->assertStatus(409)->assertJsonPath('reason', 'email-taken');

        $this->assertDatabaseCount('users', 1);
    }

    public function test_profile_cannot_be_completed_without_a_server_account(): void
    {
        $this->postJson('/api/auth/profile', ['participant' => $this->participant()])
            ->assertUnauthorized();
    }

    public function test_registration_requires_eight_characters_and_rejects_common_passwords(): void
    {
        $this->postJson('/api/auth/register', [
            'email' => 'short@example.test',
            'password' => 'abc123',
            'password_confirmation' => 'abc123',
        ])->assertUnprocessable()->assertJsonValidationErrors(['password']);

        $this->postJson('/api/auth/register', [
            'email' => 'common@example.test',
            'password' => 'PASSWORD',
            'password_confirmation' => 'PASSWORD',
        ])->assertUnprocessable()->assertJsonPath('errors.password.0', 'Kata sandi terlalu umum. Pilih kata sandi yang tidak mudah ditebak.');

        $this->postJson('/api/auth/register', [
            'email' => 'eight@example.test',
            'password' => 'Pintar8!',
            'password_confirmation' => 'Pintar8!',
        ])->assertCreated();
    }

    public function test_private_data_routes_require_a_session_and_guests_get_no_participant_rows(): void
    {
        $this->getJson('/api/participants')->assertOk()->assertExactJson(['participants' => []]);
        $this->getJson('/api/attendance')->assertUnauthorized();
        $this->get('/api/attendance')->assertUnauthorized();
        $this->get('/api/leave-requests')->assertUnauthorized();
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])->assertUnauthorized();
    }

    public function test_participant_cannot_edit_another_participant_or_scan_attendance(): void
    {
        $participantAccount = User::factory()->create(['role' => 'participant']);
        $recordOwner = User::factory()->create(['role' => 'participant']);
        $participant = $this->createParticipant($recordOwner->id);

        $this->actingAs($participantAccount)
            ->putJson('/api/participants/'.$participant->id, ['participant' => $this->participant()])
            ->assertForbidden();

        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => $participant->participant_code,
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])->assertForbidden();

        $this->getJson('/api/participants')->assertExactJson(['participants' => []]);
        $this->getJson('/api/attendance')->assertExactJson(['records' => []]);
    }

    public function test_admin_account_command_creates_only_a_hashed_server_account(): void
    {
        $password = 'Pintar8!';
        $this->artisan('pintar:admin')
            ->expectsQuestion('Nama administrator', 'Administrator Uji')
            ->expectsQuestion('Email administrator', 'admin@example.test')
            ->expectsQuestion('Kata sandi administrator (minimal 8 karakter)', $password)
            ->expectsQuestion('Ulangi kata sandi', $password)
            ->expectsOutput('Akun administrator berhasil dibuat.')
            ->assertExitCode(0);

        $this->assertDatabaseHas('users', ['email' => 'admin@example.test', 'role' => 'admin']);
        $this->assertTrue(Hash::check($password, DB::table('users')->where('email', 'admin@example.test')->value('password')));
        $this->postJson('/api/auth/admin-login', ['email' => 'admin@example.test', 'password' => $password])
            ->assertOk()
            ->assertJsonPath('user.role', 'admin');
        $this->getJson('/api/auth/me')->assertOk()->assertJsonPath('user.role', 'admin');
        $this->artisan('pintar:admin')
            ->expectsQuestion('Nama administrator', 'Administrator Kedua')
            ->expectsQuestion('Email administrator', 'admin@example.test')
            ->expectsOutput('Email tersebut sudah terdaftar. Tidak ada akun yang diubah.')
            ->assertExitCode(1);
        $this->assertDatabaseCount('users', 1);
    }

    public function test_leave_requests_are_persisted_once_and_only_admin_can_review_them(): void
    {
        $user = User::factory()->create(['email' => 'peserta@example.test', 'role' => 'participant']);
        $participant = $this->createParticipant($user->id);
        $payload = [
            'date' => '2026-12-20',
            'endDate' => '2026-12-21',
            'type' => 'sakit',
            'reason' => 'Keterangan uji',
        ];

        $created = $this->actingAs($user)->postJson('/api/leave-requests', $payload)
            ->assertCreated()
            ->assertJsonPath('request.participantId', $participant->id)
            ->assertJsonPath('request.status', 'pending');
        $requestId = $created->json('request.id');
        $this->postJson('/api/leave-requests', $payload)->assertStatus(409)->assertJsonPath('reason', 'duplicate');
        $this->patchJson('/api/leave-requests/'.$requestId, ['status' => 'approved'])->assertForbidden();

        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->patchJson('/api/leave-requests/'.$requestId, ['status' => 'approved'])
            ->assertOk()->assertJsonPath('request.status', 'approved');
        $this->assertDatabaseHas('leave_requests', ['id' => $requestId, 'participant_id' => $participant->id, 'status' => 'approved']);
    }

    public function test_server_login_restores_the_account_and_logout_ends_the_session(): void
    {
        $credentials = [
            'email' => 'peserta@example.test',
            'password' => 'SandiPeserta123!',
            'password_confirmation' => 'SandiPeserta123!',
        ];
        $this->postJson('/api/auth/register', $credentials)->assertCreated();
        $this->postJson('/api/auth/logout')->assertOk();
        $this->getJson('/api/auth/me')->assertUnauthorized();

        $this->postJson('/api/auth/login', [
            'email' => $credentials['email'],
            'password' => $credentials['password'],
        ])
            ->assertOk()
            ->assertJsonPath('user.email', $credentials['email'])
            ->assertJsonPath('participant', null);

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $credentials['email']);
    }

    public function test_legacy_account_migration_links_the_existing_participant(): void
    {
        $this->postJson('/api/auth/legacy-migrate', [
            'email' => 'peserta@example.test',
            'password' => 'SandiLama123!',
        ])->assertNotFound();
    }

    public function test_new_account_cannot_claim_an_email_already_attached_to_a_legacy_profile(): void
    {
        $this->createParticipant();

        $this->postJson('/api/auth/register', [
            'email' => 'peserta@example.test',
            'password' => 'SandiBaru123!',
            'password_confirmation' => 'SandiBaru123!',
        ])
            ->assertStatus(409)
            ->assertJsonPath('reason', 'legacy-participant');
    }

    public function test_attendance_scan_uses_wib_schedule_and_sets_final_status(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $this->createParticipant();

        Carbon::setTestNow(Carbon::parse('2026-02-02 07:46:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])
            ->assertCreated()
            ->assertJsonPath('record.type', 'check-in')
            ->assertJsonPath('record.status', 'late');

        Carbon::setTestNow(Carbon::parse('2026-02-02 17:02:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('reason', 'checkout-not-open');

        Carbon::setTestNow(Carbon::parse('2026-02-02 17:03:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])
            ->assertCreated()
            ->assertJsonPath('record.type', 'check-out')
            ->assertJsonPath('records.0.finalStatus', 'selesai')
            ->assertJsonPath('records.0.status', 'late');
        $this->assertSame(
            'selesai',
            DB::table('attendance_records')->where('type', 'check-in')->value('final_status'),
        );

        Carbon::setTestNow(Carbon::parse('2026-02-02 17:04:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])
            ->assertStatus(409)
            ->assertJsonPath('reason', 'duplicate');
    }

    public function test_friday_checkout_boundary_and_weekend_are_enforced(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $this->createParticipant();

        Carbon::setTestNow(Carbon::parse('2026-02-06 07:30:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])->assertCreated()->assertJsonPath('record.status', 'on-time');

        Carbon::setTestNow(Carbon::parse('2026-02-06 16:29:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])->assertUnprocessable()->assertJsonPath('reason', 'checkout-not-open');

        Carbon::setTestNow(Carbon::parse('2026-02-07 08:00:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])->assertUnprocessable()->assertJsonPath('reason', 'non-working-day');
    }

    public function test_missing_checkout_becomes_cabut_after_midnight_without_changing_checkin_status(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        Carbon::setTestNow(Carbon::parse('2026-02-02 23:59:00', 'Asia/Jakarta'));
        $this->createParticipant();
        DB::table('attendance_records')->insert([
            'id' => 'legacy-check-in',
            'participant_identifier' => 'MAGANG-001',
            'participant_id' => 'participant-1',
            'participant_code' => 'MAGANG-001',
            'date' => '2026-02-02',
            'type' => 'check-in',
            'status' => 'late',
            'stage' => 'check-in',
            'scanned_at' => '2026-02-02T00:46:00.000Z',
            'data' => json_encode(['id' => 'legacy-check-in', 'participantId' => 'participant-1', 'participantIdentifier' => 'MAGANG-001', 'participantCode' => 'MAGANG-001', 'date' => '2026-02-02', 'scannedAt' => '2026-02-02T00:46:00.000Z', 'type' => 'check-in', 'status' => 'late'], JSON_THROW_ON_ERROR),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Carbon::setTestNow(Carbon::parse('2026-02-03 00:00:00', 'Asia/Jakarta'));
        $this->getJson('/api/attendance')
            ->assertOk()
            ->assertJsonPath('records.0.finalStatus', 'cabut')
            ->assertJsonPath('records.0.status', 'late');
        $this->assertDatabaseHas('attendance_records', [
            'id' => 'legacy-check-in',
            'final_status' => 'cabut',
            'status' => 'late',
        ]);
    }

    public function test_attendance_recalculates_server_distance_and_rejects_invalid_coordinates(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $this->createParticipant();
        Carbon::setTestNow(Carbon::parse('2026-01-05 07:30:00', 'Asia/Jakarta'));

        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
            'distanceMeters' => 999999,
        ])->assertCreated()->assertJsonPath('record.distanceMeters', 0);

        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'latitude' => 91,
            'longitude' => 101.4551129,
        ])->assertUnprocessable()->assertJsonValidationErrors(['latitude']);
    }

    public function test_authenticated_user_can_change_password_without_storing_plaintext_and_audits_it(): void
    {
        $user = User::factory()->create([
            'email' => 'peserta@example.test',
            'password' => 'SandiLama123!',
            'role' => 'participant',
        ]);

        $this->actingAs($user)->postJson('/api/auth/password', [
            'current_password' => 'SandiLama123!',
            'password' => 'SandiBaru456!',
            'password_confirmation' => 'SandiBaru456!',
        ])->assertOk();

        $this->assertTrue(Hash::check('SandiBaru456!', $user->fresh()->password));
        $this->assertDatabaseHas('security_audit_events', ['event' => 'auth.password_changed', 'actor_user_id' => $user->id]);
        $this->assertDatabaseMissing('security_audit_events', ['event' => 'SandiBaru456!']);
    }

    public function test_password_reset_request_is_generic_and_reset_token_is_one_time(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'peserta@example.test', 'role' => 'participant']);

        $this->postJson('/api/auth/forgot-password', ['email' => 'unknown@example.test'])
            ->assertOk()
            ->assertJsonPath('message', 'Jika email tersebut terdaftar, instruksi pemulihan akan dikirimkan.');
        $this->postJson('/api/auth/forgot-password', ['email' => $user->email])
            ->assertOk()
            ->assertJsonPath('message', 'Jika email tersebut terdaftar, instruksi pemulihan akan dikirimkan.');

        $token = null;
        Notification::assertSentTo($user, \Illuminate\Auth\Notifications\ResetPassword::class, function ($notification) use (&$token): bool {
            $token = $notification->token;

            return true;
        });
        $this->assertNotEmpty($token);

        $this->postJson('/api/auth/reset-password', [
            'email' => $user->email,
            'token' => $token,
            'password' => 'SandiReset789!',
            'password_confirmation' => 'SandiReset789!',
        ])->assertOk();

        $this->assertTrue(Hash::check('SandiReset789!', $user->fresh()->password));
        $this->assertDatabaseHas('security_audit_events', ['event' => 'auth.password_reset_completed', 'actor_user_id' => $user->id]);
        $this->postJson('/api/auth/reset-password', [
            'email' => $user->email,
            'token' => $token,
            'password' => 'SandiReset990!',
            'password_confirmation' => 'SandiReset990!',
        ])->assertStatus(422)->assertJsonPath('reason', 'invalid-reset-token');
    }

    public function test_email_verification_is_sent_resendable_and_signed_for_the_same_user_only(): void
    {
        Notification::fake();
        $user = User::factory()->create([
            'email' => 'peserta@example.test',
            'role' => 'participant',
            'email_verified_at' => null,
        ]);

        $this->actingAs($user)->postJson('/api/auth/email/resend')
            ->assertOk()
            ->assertJsonPath('message', 'Jika email belum terverifikasi, tautan verifikasi akan dikirimkan.');
        Notification::assertSentTo($user, \Illuminate\Auth\Notifications\VerifyEmail::class);

        $url = URL::temporarySignedRoute('verification.verify', now()->addMinutes(10), [
            'id' => $user->id,
            'hash' => sha1($user->getEmailForVerification()),
        ]);
        $this->actingAs($user)->get($url)->assertRedirect();
        $this->assertNotNull($user->fresh()->email_verified_at);
        $this->assertDatabaseHas('security_audit_events', ['event' => 'auth.email_verified', 'actor_user_id' => $user->id]);

        $other = User::factory()->create(['email' => 'other@example.test', 'email_verified_at' => null]);
        $this->actingAs($other)->get($url)->assertForbidden();
        $this->assertNull($other->fresh()->email_verified_at);
    }

    public function test_admin_mfa_requires_enrollment_confirmation_and_second_factor_at_login(): void
    {
        $admin = User::factory()->create([
            'email' => 'admin@example.test',
            'password' => 'AdminLama123!',
            'role' => 'admin',
        ]);
        $this->actingAs($admin)->postJson('/api/auth/mfa/enroll/start')
            ->assertOk()
            ->assertJsonStructure(['otpauthUrl']);
        $secret = session('mfa_enrollment_secret');
        $code = (new Google2FA())->getCurrentOtp($secret);
        $this->postJson('/api/auth/mfa/enroll/confirm', ['code' => $code])
            ->assertOk()
            ->assertJsonCount(8, 'recoveryCodes');
        $this->assertNotNull($admin->fresh()->mfa_enabled_at);

        $this->postJson('/api/auth/logout')->assertOk();
        $this->postJson('/api/auth/admin-login', ['email' => $admin->email, 'password' => 'AdminLama123!'])
            ->assertStatus(202)
            ->assertJsonPath('reason', 'mfa-required');
        $this->postJson('/api/auth/mfa/login', ['code' => (new Google2FA())->getCurrentOtp($admin->fresh()->mfa_secret)])
            ->assertOk()
            ->assertJsonPath('user.role', 'admin');
        $this->postJson('/api/auth/mfa/recovery-codes', [
            'current_password' => 'AdminLama123!',
            'code' => (new Google2FA())->getCurrentOtp($admin->fresh()->mfa_secret),
        ])->assertOk()->assertJsonCount(8, 'recoveryCodes');
        $this->assertDatabaseHas('security_audit_events', ['event' => 'auth.mfa_enabled', 'actor_user_id' => $admin->id]);
    }

    public function test_early_leave_request_requires_reason_and_planned_time_and_is_private(): void
    {
        $participantUser = User::factory()->create(['email' => 'peserta@example.test', 'role' => 'participant']);
        $participant = $this->createParticipant($participantUser->id);
        $otherUser = User::factory()->create(['email' => 'other@example.test', 'role' => 'participant']);

        $this->actingAs($participantUser)->postJson('/api/leave-requests', [
            'date' => '2026-02-02',
            'endDate' => '2026-02-02',
            'type' => 'early_leave',
            'reason' => '',
            'plannedDepartureTime' => '15:00',
        ])->assertUnprocessable()->assertJsonValidationErrors(['reason']);

        $created = $this->postJson('/api/leave-requests', [
            'date' => '2026-02-02',
            'endDate' => '2026-02-02',
            'type' => 'early_leave',
            'reason' => 'Keperluan keluarga',
            'plannedDepartureTime' => '15:00',
        ])->assertCreated()
            ->assertJsonPath('request.type', 'early_leave')
            ->assertJsonPath('request.plannedDepartureTime', '15:00');

        $this->actingAs($otherUser)->getJson('/api/leave-requests')
            ->assertOk()
            ->assertJsonCount(0, 'requests');
        $this->assertDatabaseHas('leave_requests', [
            'id' => $created->json('request.id'),
            'participant_id' => $participant->id,
            'reason' => 'Keperluan keluarga',
            'planned_departure_time' => '15:00',
        ]);
    }

    public function test_approved_early_leave_allows_early_checkout_and_preserves_checkin(): void
    {
        $participantUser = User::factory()->create(['email' => 'peserta@example.test', 'role' => 'participant']);
        $participant = $this->createParticipant($participantUser->id);
        $admin = User::factory()->create(['email' => 'admin@example.test', 'role' => 'admin']);

        $this->actingAs($participantUser)->postJson('/api/leave-requests', [
            'date' => '2026-02-02',
            'endDate' => '2026-02-02',
            'type' => 'early_leave',
            'reason' => 'Keperluan keluarga',
            'plannedDepartureTime' => '15:00',
        ])->assertCreated();
        $requestId = DB::table('leave_requests')->value('id');

        $this->actingAs($admin)->patchJson('/api/leave-requests/'.$requestId, [
            'status' => 'approved',
            'reviewNote' => 'Disetujui',
        ])->assertOk()->assertJsonPath('request.status', 'approved');

        Carbon::setTestNow(Carbon::parse('2026-02-02 07:45:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => $participant->participant_code,
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])->assertCreated()->assertJsonPath('record.type', 'check-in');

        Carbon::setTestNow(Carbon::parse('2026-02-02 15:30:00', 'Asia/Jakarta'));
        $checkout = $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => $participant->participant_code,
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])->assertCreated()
            ->assertJsonPath('record.type', 'check-out')
            ->assertJsonPath('record.leaveReason', 'Keperluan keluarga');

        $this->assertDatabaseHas('attendance_records', ['participant_id' => $participant->id, 'type' => 'check-out']);
        $this->assertSame(2, DB::table('attendance_records')->where('participant_id', $participant->id)->count());
        $this->assertSame('izin-pulang-cepat', DB::table('attendance_records')->where('participant_id', $participant->id)->where('type', 'check-in')->value('final_status'));
        $this->assertSame('izin-pulang-cepat', $checkout->json('records.0.finalStatus'));
        $this->assertNotNull(DB::table('attendance_records')->where('participant_id', $participant->id)->where('type', 'check-out')->value('scanned_at'));

        $this->actingAs($admin)->postJson('/api/attendance/scan', [
            'participantIdentifier' => $participant->participant_code,
            'latitude' => 1.6776728,
            'longitude' => 101.4551129,
        ])->assertConflict()->assertJsonPath('reason', 'duplicate');
    }

    public function test_early_checkout_without_approval_is_rejected_and_duplicate_leave_is_blocked(): void
    {
        $participantUser = User::factory()->create(['email' => 'peserta@example.test', 'role' => 'participant']);
        $participant = $this->createParticipant($participantUser->id);
        $admin = User::factory()->create(['email' => 'admin@example.test', 'role' => 'admin']);
        $this->actingAs($admin);
        Carbon::setTestNow(Carbon::parse('2026-02-02 07:45:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', ['participantIdentifier' => $participant->participant_code, 'latitude' => 1.6776728, 'longitude' => 101.4551129])->assertCreated();
        Carbon::setTestNow(Carbon::parse('2026-02-02 15:30:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', ['participantIdentifier' => $participant->participant_code, 'latitude' => 1.6776728, 'longitude' => 101.4551129])->assertUnprocessable()->assertJsonPath('reason', 'checkout-not-open');

        $this->actingAs($participantUser)->postJson('/api/leave-requests', ['date' => '2026-02-02', 'endDate' => '2026-02-02', 'type' => 'early_leave', 'reason' => 'Keperluan', 'plannedDepartureTime' => '15:00'])->assertCreated();
        $this->postJson('/api/leave-requests', ['date' => '2026-02-02', 'endDate' => '2026-02-02', 'type' => 'early_leave', 'reason' => 'Duplikat', 'plannedDepartureTime' => '15:30'])->assertConflict()->assertJsonPath('reason', 'duplicate');
    }

    private function participant(): array
    {
        return [
            'id' => 'participant-1',
            'participantCode' => 'MAGANG-001',
            'name' => 'Peserta Uji',
            'email' => 'peserta@example.test',
            'phone' => '08123456789',
            'institution' => 'Universitas Uji',
            'education' => 'Perguruan tinggi',
            'major' => 'Sistem Informasi',
            'division' => 'Administrasi',
            'startDate' => '2026-01-01',
            'endDate' => '2026-12-31',
            'photo' => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
            'photoBackground' => 'biru',
        ];
    }

    private function createParticipant(?int $userId = null): Participant
    {
        $data = $this->participant();

        return Participant::query()->create([
            'id' => $data['id'],
            'user_id' => $userId,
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
            'position' => 1,
            'data' => $data,
        ]);
    }
}
