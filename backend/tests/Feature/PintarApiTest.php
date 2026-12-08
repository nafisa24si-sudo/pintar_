<?php

namespace Tests\Feature;

use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PintarApiTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_bootstrap_imports_local_cache_once_and_keeps_database_authoritative(): void
    {
        $participant = $this->participant();
        $payload = ['participants' => [$participant], 'attendance' => []];

        $this->postJson('/api/bootstrap', $payload)
            ->assertOk()
            ->assertJsonPath('imported.participants', true)
            ->assertJsonPath('participants.0.id', 'participant-1');

        $payload['participants'][0]['name'] = 'Data Lokal Lama';
        $this->postJson('/api/bootstrap', $payload)
            ->assertOk()
            ->assertJsonPath('imported.participants', false)
            ->assertJsonPath('participants.0.name', 'Peserta Uji');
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
        $this->postJson('/api/bootstrap', [
            'participants' => [$this->participant()],
            'attendance' => [],
        ])->assertOk();

        $this->postJson('/api/auth/legacy-migrate', [
            'email' => 'peserta@example.test',
            'password' => 'SandiLama123!',
        ])
            ->assertOk()
            ->assertJsonPath('user.email', 'peserta@example.test')
            ->assertJsonPath('participant.id', 'participant-1');

        $this->assertDatabaseHas('participants', [
            'id' => 'participant-1',
            'user_id' => 1,
        ]);
        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('participant.id', 'participant-1');
    }

    public function test_new_account_cannot_claim_an_email_already_attached_to_a_legacy_profile(): void
    {
        $this->postJson('/api/bootstrap', [
            'participants' => [$this->participant()],
            'attendance' => [],
        ])->assertOk();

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
        $this->postJson('/api/bootstrap', [
            'participants' => [$this->participant()],
            'attendance' => [],
        ])->assertOk();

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
        $this->postJson('/api/bootstrap', [
            'participants' => [$this->participant()],
            'attendance' => [],
        ])->assertOk();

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
        Carbon::setTestNow(Carbon::parse('2026-02-02 23:59:00', 'Asia/Jakarta'));
        $this->postJson('/api/bootstrap', [
            'participants' => [$this->participant()],
            'attendance' => [[
                'id' => 'legacy-check-in',
                'participantId' => 'participant-1',
                'participantIdentifier' => 'MAGANG-001',
                'participantCode' => 'MAGANG-001',
                'date' => '2026-02-02',
                'scannedAt' => '2026-02-02T00:46:00.000Z',
                'type' => 'check-in',
                'status' => 'late',
            ]],
        ])->assertOk();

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
}
