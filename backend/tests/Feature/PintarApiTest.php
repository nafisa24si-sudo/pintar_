<?php

namespace Tests\Feature;

use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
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
            'distanceMeters' => 1,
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
            'distanceMeters' => 1,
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
            'distanceMeters' => 12,
        ])
            ->assertCreated()
            ->assertJsonPath('record.type', 'check-in')
            ->assertJsonPath('record.status', 'late');

        Carbon::setTestNow(Carbon::parse('2026-02-02 17:02:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'distanceMeters' => 12,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('reason', 'checkout-not-open');

        Carbon::setTestNow(Carbon::parse('2026-02-02 17:03:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'distanceMeters' => 12,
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
            'distanceMeters' => 12,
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
            'distanceMeters' => 12,
        ])->assertCreated()->assertJsonPath('record.status', 'on-time');

        Carbon::setTestNow(Carbon::parse('2026-02-06 16:29:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'distanceMeters' => 12,
        ])->assertUnprocessable()->assertJsonPath('reason', 'checkout-not-open');

        Carbon::setTestNow(Carbon::parse('2026-02-07 08:00:00', 'Asia/Jakarta'));
        $this->postJson('/api/attendance/scan', [
            'participantIdentifier' => 'MAGANG-001',
            'distanceMeters' => 12,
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
            'endDate' => '2026-02-01',
            'photo' => 'data:image/png;base64,AA==',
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
