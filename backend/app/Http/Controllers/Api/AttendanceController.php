<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AttendanceRecord;
use App\Models\Participant;
use App\Models\SecurityAuditEvent;
use App\Services\AttendanceStatusService;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AttendanceController extends Controller
{
    private const TIME_ZONE = 'Asia/Jakarta';

    private const OFFICE_RADIUS_METERS = 50;

    private const OFFICE_LATITUDE = 1.6776728;

    private const OFFICE_LONGITUDE = 101.4551129;

    public function index(Request $request, AttendanceStatusService $attendanceStatus): JsonResponse
    {
        if (! in_array($request->user()?->role, ['admin', 'participant'], true)) {
            return response()->json(['records' => []]);
        }

        $attendanceStatus->evaluateFinalStatuses();

        $records = $request->user()->role === 'admin'
            ? $this->allRecords()
            : $this->recordsForParticipant($request);

        return response()->json(['records' => $records]);
    }

    public function scan(Request $request, AttendanceStatusService $attendanceStatus): JsonResponse
    {
        abort_unless($request->user()?->role === 'admin', 403);
        $validated = $request->validate([
            'participantIdentifier' => ['required', 'string', 'min:1', 'max:160'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'accuracyMeters' => ['nullable', 'numeric', 'min:0', 'max:10000'],
        ]);

        $distanceMeters = $this->distanceFromOffice((float) $validated['latitude'], (float) $validated['longitude']);
        if ($distanceMeters > self::OFFICE_RADIUS_METERS) {
            return $this->problem(
                'outside-radius',
                'Lokasi berada di luar radius absensi kantor.',
                422,
            );
        }

        try {
            return DB::transaction(function () use ($validated, $attendanceStatus, $distanceMeters): JsonResponse {
                $attendanceStatus->evaluateFinalStatuses();
                $identifier = trim($validated['participantIdentifier']);
                $participant = Participant::query()
                    ->where('participant_code', $identifier)
                    ->orWhere('id', $identifier)
                    ->first();

                if (!$participant) {
                    return $this->problem('participant-not-found', 'Peserta tidak ditemukan di database Laragon.', 404);
                }

                $now = Carbon::now(self::TIME_ZONE);
                $date = $now->toDateString();
                $startDate = $participant->start_date ? Carbon::parse($participant->start_date)->toDateString() : null;
                $endDate = $participant->end_date ? Carbon::parse($participant->end_date)->toDateString() : null;
                if (($startDate && $now->toDateString() < $startDate) || ($endDate && $now->toDateString() > $endDate)) {
                    return $this->problem('outside-internship-period', 'Absensi hanya tersedia selama periode magang peserta.', 422);
                }
                $weekday = $now->dayOfWeekIso;
                if ($weekday >= 6) {
                    return $this->problem('non-working-day', 'Absensi tidak tersedia pada akhir pekan.', 422);
                }

                $isFriday = $weekday === 5;
                $checkInBoundary = $isFriday ? '07:30:00' : '07:45:00';
                $checkOutBoundary = $isFriday ? '16:30:00' : '17:00:00';
                $today = $date;
                $records = AttendanceRecord::query()
                    ->where('participant_id', $participant->id)
                    ->where('date', $today)
                    ->lockForUpdate()
                    ->get();

                $checkIn = $records->first(fn (AttendanceRecord $record) => $record->type === 'check-in');
                $checkOut = $records->first(fn (AttendanceRecord $record) => $record->type === 'check-out');

                if ($checkOut) {
                    return $this->problem('duplicate', 'Absensi untuk kedua tahap sudah tercatat hari ini.', 409);
                }

                $scanType = $checkIn ? 'check-out' : 'check-in';
                $approvedEarlyLeaveRequest = null;
                if ($scanType === 'check-out' && $now->format('H:i:s') < $checkOutBoundary) {
                    $approvedEarlyLeaveRequest = \App\Models\LeaveRequest::query()
                        ->where('participant_id', $participant->id)
                        ->where('type', 'early_leave')
                        ->where('status', 'approved')
                        ->where('date', '<=', $date)
                        ->where('end_date', '>=', $date)
                        ->orderByDesc('reviewed_at')
                        ->first();
                    if (! $approvedEarlyLeaveRequest) {
                        return $this->problem(
                            'checkout-not-open',
                            "Absensi pulang baru tersedia setelah pukul ".substr($checkOutBoundary, 0, 5).' WIB.',
                            422,
                        );
                    }
                }

                $scannedAt = $now->copy()->utc()->toISOString();
                $workMinutes = $scanType === 'check-out' && isset($checkIn?->data['scannedAt'])
                    ? (int) round(Carbon::parse($checkIn->data['scannedAt'])->diffInSeconds($now) / 60)
                    : null;
                $status = $scanType === 'check-out'
                    ? 'check-out'
                    : ($now->format('H:i:s') <= $checkInBoundary ? 'on-time' : 'late');
                $participantData = $participant->data ?? [];
                $record = [
                    'id' => (string) Str::uuid(),
                    'participantId' => $participant->id,
                    'participantIdentifier' => $participantData['participantCode'] ?? $participant->id,
                    'participantCode' => $participantData['participantCode'] ?? '',
                    'date' => $today,
                    'scannedAt' => $scannedAt,
                    'type' => $scanType,
                    'status' => $status,
                    'source' => 'qr',
                    'distanceMeters' => (int) ceil($distanceMeters),
                    'workMinutes' => $workMinutes,
                ];
                if ($approvedEarlyLeaveRequest) {
                    $record['leaveReason'] = $approvedEarlyLeaveRequest->reason;
                    $record['plannedDepartureTime'] = $approvedEarlyLeaveRequest->planned_departure_time;
                }
                $record['participantIdentifier'] = $participantData['participantCode'] ?? $participant->id;

                if ($scanType === 'check-out' && $checkIn) {
                    $checkInData = $checkIn->data ?? [];
                    $checkInData['finalStatus'] = $approvedEarlyLeaveRequest ? 'izin-pulang-cepat' : 'selesai';
                    if ($approvedEarlyLeaveRequest) {
                        $checkInData['leaveReason'] = $approvedEarlyLeaveRequest->reason;
                        $checkInData['plannedDepartureTime'] = $approvedEarlyLeaveRequest->planned_departure_time;
                    }
                    $checkIn->data = $checkInData;
                    $checkIn->final_status = $now->format('H:i:s') < $checkOutBoundary ? 'izin-pulang-cepat' : 'selesai';
                    $checkIn->save();
                }

                AttendanceRecord::query()->create([
                    'id' => $record['id'],
                    'participant_identifier' => $record['participantIdentifier'],
                    'participant_id' => $record['participantId'],
                    'participant_code' => $record['participantCode'],
                    'date' => $today,
                    'type' => $scanType,
                    'status' => $status,
                    'stage' => $scanType,
                    'scanned_at' => $scannedAt,
                    'source' => $record['source'],
                    'distance_meters' => $record['distanceMeters'],
                    'work_minutes' => $record['workMinutes'],
                    'data' => $record,
                ]);

                $actor = request()->user();
                SecurityAuditEvent::record([
                    'actor_user_id' => $actor?->id,
                    'event' => 'attendance.recorded',
                    'subject_type' => 'participant',
                    'subject_id' => (string) $participant->id,
                    'ip_address' => request()->ip(),
                    'user_agent' => mb_substr((string) request()->userAgent(), 0, 500),
                ]);

                $attendanceStatus->evaluateFinalStatuses();

                return response()->json([
                    'record' => $record,
                    'records' => $this->allRecords(),
                    'scanType' => $scanType,
                    'workMinutes' => $workMinutes,
                ], 201);
            });
        } catch (QueryException $error) {
            if (
                in_array($error->getCode(), ['23000', '23505'], true)
                && (
                    str_contains($error->getMessage(), 'attendance_unique_daily_stage')
                    || str_contains($error->getMessage(), 'attendance_unique_participant_daily_stage')
                )
            ) {
                return $this->problem('duplicate', 'Absensi untuk tahap ini sudah tercatat hari ini.', 409);
            }

            throw $error;
        }
    }

    private function allRecords(): array
    {
        return AttendanceRecord::query()
            ->orderBy('created_at')
            ->orderBy('type')
            ->get()
            ->map(fn (AttendanceRecord $record) => $record->data)
            ->values()
            ->all();
    }

    private function recordsForParticipant(Request $request): array
    {
        $participant = $request->user()->participant;
        if (! $participant) {
            return [];
        }

        return AttendanceRecord::query()
            ->where('participant_id', $participant->id)
            ->orderBy('created_at')
            ->orderBy('type')
            ->get()
            ->map(fn (AttendanceRecord $record) => $record->data)
            ->values()
            ->all();
    }

    private function problem(string $reason, string $message, int $status): JsonResponse
    {
        return response()->json(compact('reason', 'message'), $status);
    }

    private function distanceFromOffice(float $latitude, float $longitude): float
    {
        $earthRadius = 6_371_000;
        $latitudeDelta = deg2rad($latitude - self::OFFICE_LATITUDE);
        $longitudeDelta = deg2rad($longitude - self::OFFICE_LONGITUDE);
        $officeLatitude = deg2rad(self::OFFICE_LATITUDE);
        $candidateLatitude = deg2rad($latitude);
        $haversine = sin($latitudeDelta / 2) ** 2
            + cos($officeLatitude) * cos($candidateLatitude) * sin($longitudeDelta / 2) ** 2;

        return 2 * $earthRadius * asin(min(1, sqrt($haversine)));
    }
}
