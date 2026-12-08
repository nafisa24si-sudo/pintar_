<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AttendanceRecord;
use App\Models\Participant;
use App\Services\AttendanceStatusService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BootstrapController extends Controller
{
    public function __invoke(Request $request, AttendanceStatusService $attendanceStatus): JsonResponse
    {
        $legacy = $request->validate([
            'participants' => ['present', 'array'],
            'participants.*' => ['required', 'array'],
            'participants.*.id' => ['nullable', 'string', 'max:64'],
            'participants.*.name' => ['nullable', 'string', 'max:255'],
            'participants.*.email' => ['nullable', 'string', 'max:255'],
            'participants.*.participantCode' => ['nullable', 'string', 'max:160'],
            'participants.*.phone' => ['nullable', 'string', 'max:40'],
            'participants.*.institution' => ['nullable', 'string', 'max:255'],
            'participants.*.education' => ['nullable', 'string', 'max:255'],
            'participants.*.major' => ['nullable', 'string', 'max:255'],
            'participants.*.division' => ['nullable', 'string', 'max:255'],
            'participants.*.startDate' => ['nullable', 'string', 'max:32'],
            'participants.*.endDate' => ['nullable', 'string', 'max:32'],
            'participants.*.photo' => ['nullable', 'string', 'max:8000000'],
            'participants.*.photoBackground' => ['nullable', 'string', 'max:32'],
            'attendance' => ['present', 'array'],
            'attendance.*' => ['required', 'array'],
        ]);

        return DB::transaction(function () use ($legacy, $attendanceStatus): JsonResponse {
            $importedParticipants = false;
            $importedAttendance = false;

            if (Participant::query()->doesntExist() && count($legacy['participants']) > 0) {
                foreach ($legacy['participants'] as $position => $participant) {
                    $data = Arr::except($participant, ['studentNumber']);
                    $data['id'] = is_string($data['id'] ?? null) && $data['id'] !== ''
                        ? $data['id']
                        : (string) Str::uuid();
                    Participant::query()->create([
                        'id' => $data['id'],
                        'participant_code' => $data['participantCode'] ?? null,
                        'name' => $data['name'] ?? '',
                        'email' => $data['email'] ?? '',
                        'phone' => $data['phone'] ?? null,
                        'institution' => $data['institution'] ?? null,
                        'education' => $data['education'] ?? null,
                        'major' => $data['major'] ?? null,
                        'division' => $data['division'] ?? null,
                        'start_date' => $data['startDate'] ?? null,
                        'end_date' => $data['endDate'] ?? null,
                        'photo' => $data['photo'] ?? null,
                        'photo_background' => $data['photoBackground'] ?? null,
                        'position' => $position,
                        'data' => $data,
                    ]);
                }
                $importedParticipants = true;
            }

            if (AttendanceRecord::query()->doesntExist() && count($legacy['attendance']) > 0) {
                foreach ($legacy['attendance'] as $record) {
                    $type = ($record['type'] ?? null) === 'check-out' ? 'check-out' : 'check-in';
                    $identifier = $record['participantIdentifier']
                        ?? $record['participantCode']
                        ?? $record['participantId']
                        ?? null;
                    $identifier = is_scalar($identifier) ? substr((string) $identifier, 0, 160) : null;
                    $date = is_string($record['date'] ?? null)
                        && preg_match('/^\d{4}-\d{2}-\d{2}$/', $record['date'])
                        ? $record['date']
                        : null;
                    $id = is_scalar($record['id'] ?? null) && strlen((string) $record['id']) <= 160
                        ? (string) $record['id']
                        : 'legacy-'.Str::uuid();
                    $data = $record;
                    $data['id'] = $id;
                    if ($identifier !== null && !isset($data['participantIdentifier'])) {
                        $data['participantIdentifier'] = $identifier;
                    }
                    $status = $this->legacyCheckInStatus($record, $type);
                    if ($status !== null) {
                        $data['status'] = $status;
                    }
                    AttendanceRecord::query()->create([
                        'id' => $id,
                        'participant_identifier' => $identifier,
                        'participant_id' => isset($record['participantId']) && is_scalar($record['participantId'])
                            ? substr((string) $record['participantId'], 0, 64)
                            : null,
                        'participant_code' => isset($record['participantCode']) && is_scalar($record['participantCode'])
                            ? substr((string) $record['participantCode'], 0, 160)
                            : null,
                        'date' => $date,
                        'type' => $type,
                        'status' => $status
                            ?? (isset($record['status']) && is_scalar($record['status'])
                                ? substr((string) $record['status'], 0, 32)
                                : null),
                        'stage' => null,
                        'scanned_at' => isset($record['scannedAt']) && is_string($record['scannedAt'])
                            ? substr($record['scannedAt'], 0, 40)
                            : null,
                        'source' => isset($record['source']) && is_scalar($record['source'])
                            ? substr((string) $record['source'], 0, 32)
                            : null,
                        'distance_meters' => isset($record['distanceMeters']) && is_numeric($record['distanceMeters'])
                            ? max(0, (int) $record['distanceMeters'])
                            : null,
                        'work_minutes' => isset($record['workMinutes']) && is_numeric($record['workMinutes'])
                            ? max(0, (int) $record['workMinutes'])
                            : null,
                        'final_status' => isset($record['finalStatus']) && is_scalar($record['finalStatus'])
                            ? substr((string) $record['finalStatus'], 0, 32)
                            : null,
                        'data' => $data,
                    ]);
                }
                $importedAttendance = true;
            }

            $attendanceStatus->evaluateFinalStatuses();

            return response()->json([
                'participants' => Participant::query()
                    ->orderBy('position')
                    ->get()
                    ->map(fn (Participant $participant) => $participant->data)
                    ->values(),
                'attendance' => AttendanceRecord::query()
                    ->orderBy('created_at')
                    ->get()
                    ->map(fn (AttendanceRecord $record) => $record->data)
                    ->values(),
                'imported' => [
                    'participants' => $importedParticipants,
                    'attendance' => $importedAttendance,
                ],
            ]);
        });
    }

    private function legacyCheckInStatus(array $record, string $type): ?string
    {
        if (
            $type === 'check-out'
            || ($record['status'] ?? null) !== 'recorded'
            || !is_string($record['scannedAt'] ?? null)
            || $record['scannedAt'] === ''
        ) {
            return null;
        }

        try {
            $scannedAt = Carbon::parse($record['scannedAt'])->setTimezone('Asia/Jakarta');
        } catch (\Carbon\Exceptions\InvalidFormatException) {
            return null;
        }

        if ($scannedAt->isWeekend()) {
            return null;
        }

        $boundary = $scannedAt->isFriday() ? '07:30:00' : '07:45:00';
        return $scannedAt->format('H:i:s') <= $boundary ? 'on-time' : 'late';
    }
}
