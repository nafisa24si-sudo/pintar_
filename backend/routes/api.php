<?php

use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\BootstrapController;
use App\Http\Controllers\Api\ParticipantController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));
Route::post('/bootstrap', BootstrapController::class);
Route::get('/participants', [ParticipantController::class, 'index']);
Route::put('/participants/{participantId}', [ParticipantController::class, 'update']);
Route::get('/attendance', [AttendanceController::class, 'index']);
Route::post('/attendance/scan', [AttendanceController::class, 'scan']);
