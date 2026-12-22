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
            $storedData = $participant->data ?? [];
            $data['supervisorName'] = $storedData['supervisorName'] ?? null;
            $data['supervisorTitle'] = $storedData['supervisorTitle'] ?? null;
            $data['certificateDesign'] = $storedData['certificateDesign'] ?? null;
        } elseif ($data['id'] !== $participantId) {
            return response()->json([
                'message' => 'ID pada data peserta tidak sesuai dengan alamat API.',
                'reason' => 'id-mismatch',
            ], 422);
        }
        if (! array_key_exists('certificateDesign', $data)) {
            $data['certificateDesign'] = ($participant->data ?? [])['certificateDesign'] ?? null;
        }
        if (! array_key_exists('supervisorName', $data)) {
            $data['supervisorName'] = ($participant->data ?? [])['supervisorName'] ?? null;
        }
        if (! array_key_exists('supervisorTitle', $data)) {
            $data['supervisorTitle'] = ($participant->data ?? [])['supervisorTitle'] ?? null;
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
            'participant.supervisorName' => ['nullable', 'string', 'max:255'],
            'participant.supervisorTitle' => ['nullable', 'string', 'max:255'],
            'participant.certificateDesign' => ['nullable', 'array'],
            'participant.certificateDesign.title' => ['required_with:participant.certificateDesign', 'string', 'max:120'],
            'participant.certificateDesign.subtitle' => ['required_with:participant.certificateDesign', 'string', 'max:180'],
            'participant.certificateDesign.certificateNumber' => ['required_with:participant.certificateDesign', 'string', 'max:160'],
            'participant.certificateDesign.recipientLabel' => ['required_with:participant.certificateDesign', 'string', 'max:120'],
            'participant.certificateDesign.bodyText' => ['required_with:participant.certificateDesign', 'string', 'max:1800'],
            'participant.certificateDesign.detailsText' => ['required_with:participant.certificateDesign', 'string', 'max:255'],
            'participant.certificateDesign.officeText' => ['required_with:participant.certificateDesign', 'string', 'max:255'],
            'participant.certificateDesign.supervisorName' => ['nullable', 'string', 'max:255'],
            'participant.certificateDesign.supervisorTitle' => ['nullable', 'string', 'max:255'],
            'participant.certificateDesign.primaryColor' => ['required_with:participant.certificateDesign', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'participant.certificateDesign.accentColor' => ['required_with:participant.certificateDesign', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'participant.certificateDesign.textColor' => ['required_with:participant.certificateDesign', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'participant.certificateDesign.paperColor' => ['required_with:participant.certificateDesign', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'participant.certificateDesign.fontFamily' => ['required_with:participant.certificateDesign', Rule::in(['Georgia', 'Arial', 'Times New Roman', 'Verdana'])],
            'participant.certificateDesign.titleSize' => ['required_with:participant.certificateDesign', 'integer', 'min:28', 'max:60'],
            'participant.certificateDesign.nameSize' => ['required_with:participant.certificateDesign', 'integer', 'min:22', 'max:52'],
            'participant.certificateDesign.bodySize' => ['required_with:participant.certificateDesign', 'integer', 'min:12', 'max:24'],
            'participant.certificateDesign.backgroundOpacity' => ['required_with:participant.certificateDesign', 'integer', 'min:0', 'max:24'],
            'participant.certificateDesign.institutionLogo' => ['nullable', 'string', 'max:2100000', new Base64DataUri(['image/jpeg', 'image/png', 'image/webp'], 1500000)],
            'participant.certificateDesign.companyLogo' => ['nullable', 'string', 'max:2100000', new Base64DataUri(['image/jpeg', 'image/png', 'image/webp'], 1500000)],
            'participant.certificateDesign.backgroundImage' => ['nullable', 'string', 'max:2100000', new Base64DataUri(['image/jpeg', 'image/png', 'image/webp'], 1500000)],
            'participant.photo' => ['nullable', 'string', 'max:8000000', new Base64DataUri(['image/jpeg', 'image/png'], 3000000)],
            'participant.photoBackground' => ['nullable', 'string', 'max:32'],
        ]);

        $data = Arr::except($validated['participant'], ['studentNumber', 'role', 'userId', 'user_id']);
        $data['email'] = mb_strtolower(trim($data['email']));

        return $data;
    }
}
