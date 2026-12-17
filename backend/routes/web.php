<?php

use App\Http\Controllers\Api\ParticipantAccountController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\BootstrapController;
use App\Http\Controllers\Api\ParticipantController;
use App\Http\Controllers\Api\LeaveRequestController;
use Illuminate\Support\Facades\Route;

Route::prefix('api/auth')->group(function (): void {
    Route::get('/csrf-cookie', fn () => response()->noContent());
    Route::post('/register', [ParticipantAccountController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/login', [ParticipantAccountController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/admin-login', [ParticipantAccountController::class, 'adminLogin'])->middleware('throttle:5,1');

    Route::middleware('auth')->group(function (): void {
        Route::get('/me', [ParticipantAccountController::class, 'current']);
        Route::post('/logout', [ParticipantAccountController::class, 'logout']);
        Route::post('/profile', [ParticipantAccountController::class, 'completeProfile']);
    });
});

Route::prefix('api')->group(function (): void {
    Route::get('/bootstrap', BootstrapController::class);
    Route::get('/participants', [ParticipantController::class, 'index']);

    Route::middleware('auth')->group(function (): void {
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
