<?php

use App\Http\Controllers\Api\ParticipantAccountController;
use Illuminate\Support\Facades\Route;

Route::prefix('api/auth')->group(function (): void {
    Route::get('/csrf-cookie', fn () => response()->noContent());
    Route::post('/register', [ParticipantAccountController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/login', [ParticipantAccountController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/legacy-migrate', [ParticipantAccountController::class, 'migrateLegacyAccount'])->middleware('throttle:10,1');

    Route::middleware('auth')->group(function (): void {
        Route::get('/me', [ParticipantAccountController::class, 'current']);
        Route::post('/logout', [ParticipantAccountController::class, 'logout']);
        Route::post('/profile', [ParticipantAccountController::class, 'completeProfile']);
    });
});

Route::get('/', function () {
    return view('welcome');
});
