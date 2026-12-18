<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Participant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use App\Rules\Base64DataUri;
use Illuminate\Validation\Rule;

class ParticipantController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if ($request->user()?->role === 'admin') {
            $query = Participant::query()->orderBy('position');
        } elseif ($request->user()?->role === 'participant') {
            $query = Participant::query()->where('user_id', $request->user()->id);
        } else {
            return response()->json(['participants' => []]);
        }

        return response()->json([
            'participants' => $query
                ->get()
                ->map(fn (Participant $participant) => $participant->data)
                ->values(),
        ]);
    }

    public function update(Request $request, string $participantId): JsonResponse
    {
        $participant = Participant::query()->findOrFail($participantId);
        if ($request->user()?->role !== 'admin' && $participant->user_id !== $request->user()?->id) {
            return response()->json(['message' => 'Tidak memiliki akses ke data peserta ini.'], 403);
        }

        $data = $this->validatedParticipant($request, $participant);
        if ($request->user()->role === 'participant') {
            $submitted = $request->input('participant', []);
            $storedCode = $participant->participant_code;
            if (array_key_exists('id', $submitted) && (string) $submitted['id'] !== (string) $participant->id) {
                return response()->json(['message' => 'ID data peserta tidak dapat diubah.', 'reason' => 'protected-field'], 403);
            }
            if (array_key_exists('participantCode', $submitted) && $submitted['participantCode'] !== $storedCode) {
                return response()->json(['message' => 'Kode peserta hanya dapat diubah oleh administrator.', 'reason' => 'protected-field'], 403);
            }
            $data['id'] = $participant->id;
            $data['participantCode'] = $storedCode;
        } elseif ($data['id'] !== $participantId) {
            return response()->json([
                'message' => 'ID pada data peserta tidak sesuai dengan alamat API.',
                'reason' => 'id-mismatch',
            ], 422);
        }

        $data['email'] = mb_strtolower(trim($data['email']));
        DB::transaction(function () use ($participant, $data): void {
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
            if ($participant->user && $participant->user->email !== $data['email']) {
                $participant->user->email = $data['email'];
                $participant->user->save();
            }
        });

        return response()->json(['participant' => $participant->data]);
    }

    private function validatedParticipant(Request $request, Participant $existing): array
    {
        $linkedUserId = $existing->user_id;
        $validated = $request->validate([
            'participant' => ['required', 'array'],
            'participant.id' => ['required', 'string', 'max:64'],
            'participant.name' => ['required', 'string', 'max:255'],
            'participant.email' => ['required', 'email', 'max:255', Rule::unique('participants', 'email')->ignore($existing->id), Rule::unique('users', 'email')->ignore($linkedUserId)],
            'participant.participantCode' => ['nullable', 'string', 'max:160'],
            'participant.phone' => ['nullable', 'string', 'max:40'],
            'participant.institution' => ['nullable', 'string', 'max:255'],
            'participant.education' => ['nullable', 'string', 'max:255'],
            'participant.major' => ['nullable', 'string', 'max:255'],
            'participant.division' => ['nullable', 'string', 'max:255'],
            'participant.startDate' => ['nullable', 'string', 'max:32'],
            'participant.endDate' => ['nullable', 'string', 'max:32'],
            'participant.photo' => ['nullable', 'string', 'max:8000000', new Base64DataUri(['image/jpeg', 'image/png'], 3000000)],
            'participant.photoBackground' => ['nullable', 'string', 'max:32'],
        ]);

        $data = Arr::except($validated['participant'], ['studentNumber', 'role', 'userId', 'user_id']);
        $data['email'] = mb_strtolower(trim($data['email']));

        return $data;
    }
}
