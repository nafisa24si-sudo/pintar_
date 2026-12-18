<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminMfaVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user?->role === 'admin' && $user->mfa_enabled_at
            && (int) $request->session()->get('mfa_verified_user_id') !== (int) $user->id) {
            return response()->json(['message' => 'Verifikasi MFA administrator diperlukan.', 'reason' => 'mfa-required'], 403);
        }

        return $next($request);
    }
}
