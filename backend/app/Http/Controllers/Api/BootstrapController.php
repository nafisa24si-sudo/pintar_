<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Participant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BootstrapController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        try {
            DB::connection()->getPdo();
        } catch (\Throwable) {
            return response()->json([
                'message' => 'Database PINTAR sedang tidak tersedia. Coba kembali setelah layanan MySQL aktif.',
                'reason' => 'database-unavailable',
            ], 503);
        }

        $participant = $request->user()?->role === 'participant'
            ? $request->user()->participant
            : null;
        $isAdmin = $request->user()?->role === 'admin';
        return response()->json([
            'participants' => $isAdmin
                ? Participant::query()->orderBy('position')->get()->map(fn (Participant $item) => $item->data)->values()
                : ($participant ? [$participant->data] : []),
            'authenticated' => $request->user() !== null,
            'role' => $request->user()?->role,
        ]);
    }
}
