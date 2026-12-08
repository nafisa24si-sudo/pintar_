<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Participant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class ParticipantController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'participants' => Participant::query()
                ->orderBy('position')
                ->get()
                ->map(fn (Participant $participant) => $participant->data)
                ->values(),
        ]);
    }

    public function update(Request $request, string $participantId): JsonResponse
    {
        $data = $this->validatedParticipant($request);
        if ($data['id'] !== $participantId) {
            return response()->json([
                'message' => 'ID pada data peserta tidak sesuai dengan alamat API.',
                'reason' => 'id-mismatch',
            ], 422);
        }

        $participant = Participant::query()->findOrFail($participantId);
        $participant->fill([
            'participant_code' => $data['participantCode'] ?? null,
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'institution' => $data['institution'] ?? null,
            'education' => $data['education'] ?? null,
            'major' => $data['major'] ?? null,
            'division' => $data['division'] ?? null,
            'start_date' => $data['startDate'] ?? null,
            'end_date' => $data['endDate'] ?? null,
            'photo' => $data['photo'] ?? null,
            'photo_background' => $data['photoBackground'] ?? null,
            'data' => $data,
        ]);
        $participant->save();

        return response()->json(['participant' => $participant->data]);
    }

    private function validatedParticipant(Request $request): array
    {
        $validated = $request->validate([
            'participant' => ['required', 'array'],
            'participant.id' => ['required', 'string', 'max:64'],
            'participant.name' => ['required', 'string', 'max:255'],
            'participant.email' => ['required', 'string', 'max:255'],
            'participant.participantCode' => ['nullable', 'string', 'max:160'],
            'participant.phone' => ['nullable', 'string', 'max:40'],
            'participant.institution' => ['nullable', 'string', 'max:255'],
            'participant.education' => ['nullable', 'string', 'max:255'],
            'participant.major' => ['nullable', 'string', 'max:255'],
            'participant.division' => ['nullable', 'string', 'max:255'],
            'participant.startDate' => ['nullable', 'string', 'max:32'],
            'participant.endDate' => ['nullable', 'string', 'max:32'],
            'participant.photo' => ['nullable', 'string', 'max:8000000'],
            'participant.photoBackground' => ['nullable', 'string', 'max:32'],
        ]);

        return Arr::except($request->input('participant'), ['studentNumber']);
    }
}
