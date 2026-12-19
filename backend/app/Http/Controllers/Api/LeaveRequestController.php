<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LeaveRequest;
use App\Models\Participant;
use App\Models\SecurityAuditEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Rules\Base64DataUri;

class LeaveRequestController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = LeaveRequest::query()->with('participant');
        if ($request->user()->role === 'participant') {
            $query->where('participant_id', $request->user()->participant?->id ?? '');
        } elseif ($request->user()->role !== 'admin') {
            abort(403);
        }

        return response()->json(['requests' => $query->orderByDesc('submitted_at')->get()->map(fn (LeaveRequest $leave) => $this->payload($leave))]);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'participant', 403);
        $participant = $request->user()->participant;
        abort_unless($participant, 409, 'Lengkapi data peserta terlebih dahulu.');

        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d'],
            'endDate' => ['required', 'date_format:Y-m-d', 'after_or_equal:date'],
            'type' => ['required', 'in:izin,sakit,early_leave'],
            'plannedDepartureTime' => ['nullable', 'required_if:type,early_leave', 'regex:/^\d{2}:\d{2}$/'],
            'reason' => ['required', 'string', 'max:2000'],
            'evidence' => ['nullable', 'string', 'max:1400000', new Base64DataUri(['image/jpeg', 'image/png', 'application/pdf'], 1000000)],
        ]);

        $leave = DB::transaction(function () use ($participant, $data): ?LeaveRequest {
            Participant::query()->whereKey($participant->id)->lockForUpdate()->firstOrFail();
            $duplicate = LeaveRequest::query()
                ->where('participant_id', $participant->id)
                ->where('status', '!=', 'rejected')
                ->whereDate('date', '<=', $data['endDate'])
                ->whereDate('end_date', '>=', $data['date'])
                ->exists();
            if ($duplicate) {
                return null;
            }

            return LeaveRequest::query()->create([
                'id' => (string) Str::uuid(),
                'participant_id' => $participant->id,
                'type' => $data['type'],
                'date' => $data['date'],
                'end_date' => $data['endDate'],
                'reason' => trim($data['reason']),
                'evidence' => $data['evidence'] ?? null,
                'planned_departure_time' => $data['plannedDepartureTime'] ?? null,
                'status' => 'pending',
                'submitted_at' => now('Asia/Jakarta'),
            ]);
        });

        if (! $leave) {
            return response()->json(['message' => 'Rentang tanggal bertabrakan dengan izin atau sakit yang masih aktif.', 'reason' => 'duplicate'], 409);
        }

        return response()->json(['request' => $this->payload($leave->load('participant'))], 201);
    }

    public function review(Request $request, string $requestId): JsonResponse
    {
        abort_unless($request->user()->role === 'admin', 403);
        $data = $request->validate([
            'status' => ['required', 'in:approved,rejected'],
            'reviewNote' => ['nullable', 'string', 'max:1000'],
        ]);

        $leave = DB::transaction(function () use ($requestId, $data): LeaveRequest {
            $leave = LeaveRequest::query()->whereKey($requestId)->lockForUpdate()->firstOrFail();
            if ($leave->status !== 'pending') {
                abort(409, 'Permintaan ini sudah ditinjau.');
            }
            $leave->status = $data['status'];
            $leave->review_note = trim($data['reviewNote'] ?? '');
            $leave->reviewed_at = now('Asia/Jakarta');
            $leave->save();

            $actor = request()->user();
            SecurityAuditEvent::record([
                'actor_user_id' => $actor?->id,
                'event' => 'leave_request.reviewed',
                'subject_type' => 'leave_request',
                'subject_id' => (string) $leave->id,
                'ip_address' => request()->ip(),
                'user_agent' => mb_substr((string) request()->userAgent(), 0, 500),
            ]);

            return $leave->load('participant');
        });

        return response()->json(['request' => $this->payload($leave)]);
    }

    private function payload(LeaveRequest $leave): array
    {
        $participant = $leave->participant;

        return [
            'id' => $leave->id,
            'participantId' => $leave->participant_id,
            'participantIdentifier' => $participant?->participant_code ?? $leave->participant_id,
            'participantCode' => $participant?->participant_code ?? '',
            'participantName' => $participant?->name ?? '',
            'type' => $leave->type,
            'plannedDepartureTime' => $leave->planned_departure_time,
            'date' => $leave->date->format('Y-m-d'),
            'endDate' => $leave->end_date->format('Y-m-d'),
            'reason' => $leave->reason,
            'evidence' => $leave->evidence,
            'status' => $leave->status,
            'submittedAt' => $leave->submitted_at->toISOString(),
            'reviewedAt' => $leave->reviewed_at?->toISOString(),
            'reviewNote' => $leave->review_note,
        ];
    }
}
