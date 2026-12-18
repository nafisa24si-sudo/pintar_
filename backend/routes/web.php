<?php

use App\Http\Controllers\Api\ParticipantAccountController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\BootstrapController;
use App\Http\Controllers\Api\ParticipantController;
use App\Http\Controllers\Api\LeaveRequestController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\Route;

Route::prefix('api/auth')->group(function (): void {
    Route::get('/csrf-cookie', fn () => response()->noContent());
    Route::post('/register', [ParticipantAccountController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/login', [ParticipantAccountController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/admin-login', [ParticipantAccountController::class, 'adminLogin'])->middleware('throttle:5,1');
    Route::post('/forgot-password', [ParticipantAccountController::class, 'forgotPassword'])->middleware('throttle:5,1');
    Route::post('/reset-password', [ParticipantAccountController::class, 'resetPassword'])->middleware('throttle:5,1');
    Route::post('/mfa/login', [ParticipantAccountController::class, 'verifyMfaLogin'])->middleware('throttle:5,1');

    Route::middleware(['auth', 'admin.mfa'])->group(function (): void {
        Route::get('/me', [ParticipantAccountController::class, 'current']);
        Route::post('/logout', [ParticipantAccountController::class, 'logout']);
        Route::post('/profile', [ParticipantAccountController::class, 'completeProfile']);
        Route::post('/password', [ParticipantAccountController::class, 'changePassword'])->middleware('throttle:5,1');
        Route::post('/email/resend', [ParticipantAccountController::class, 'resendEmailVerification'])->middleware('throttle:3,1');
        Route::post('/mfa/enroll/start', [ParticipantAccountController::class, 'startMfaEnrollment'])->middleware('throttle:5,1');
        Route::post('/mfa/enroll/confirm', [ParticipantAccountController::class, 'confirmMfaEnrollment'])->middleware('throttle:5,1');
        Route::post('/mfa/recovery-codes', [ParticipantAccountController::class, 'regenerateMfaRecoveryCodes'])->middleware('throttle:5,1');
        Route::post('/mfa/disable', [ParticipantAccountController::class, 'disableMfa'])->middleware('throttle:5,1');
    });
});

Route::get('/api/auth/verify-email/{id}/{hash}', function (Request $request, string $id, string $hash) {
    abort_unless((string) $request->user()->getKey() === $id, 403);
    abort_unless(hash_equals(sha1((string) $request->user()->getEmailForVerification()), $hash), 403);
    if (! $request->user()->hasVerifiedEmail()) {
        $request->user()->markEmailAsVerified();
        \App\Models\SecurityAuditEvent::record([
            'actor_user_id' => $request->user()->id,
            'event' => 'auth.email_verified',
            'subject_type' => 'user',
            'subject_id' => (string) $request->user()->id,
            'ip_address' => $request->ip(),
            'user_agent' => mb_substr((string) $request->userAgent(), 0, 500),
        ]);
    }
    return redirect()->away(rtrim((string) env('FRONTEND_URL', 'http://127.0.0.1:5173'), '/').'/email-verified');
})->middleware(['auth', 'signed', 'throttle:6,1'])->name('verification.verify');

Route::get('/reset-password/{token}', function (Request $request, string $token) {
    $frontend = rtrim((string) env('FRONTEND_URL', 'http://127.0.0.1:5173'), '/');

    return redirect()->away($frontend.'/reset-password?token='.urlencode($token).'&email='.urlencode((string) $request->query('email')));
})->name('password.reset');

Route::prefix('api')->group(function (): void {
    Route::get('/bootstrap', BootstrapController::class);
    Route::get('/participants', [ParticipantController::class, 'index']);

    Route::middleware(['auth', 'admin.mfa'])->group(function (): void {
        Route::put('/participants/{participantId}', [ParticipantController::class, 'update']);
        Route::get('/attendance', [AttendanceController::class, 'index']);
        Route::post('/attendance/scan', [AttendanceController::class, 'scan'])->middleware('throttle:30,1');
        Route::get('/leave-requests', [LeaveRequestController::class, 'index']);
        Route::post('/leave-requests', [LeaveRequestController::class, 'store'])->middleware('throttle:10,1');
        Route::patch('/leave-requests/{requestId}', [LeaveRequestController::class, 'review']);
    });
});

Route::get('/', function () {
    return view('welcome');
});
