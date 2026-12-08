<?php

namespace App\Services;

use App\Models\AttendanceRecord;
use Carbon\Carbon;

class AttendanceStatusService
{
    public function evaluateFinalStatuses(): void
    {
        $today = Carbon::now('Asia/Jakarta')->toDateString();
        $checkIns = AttendanceRecord::query()
            ->where('date', '<', $today)
            ->where('type', 'check-in')
            ->get();

        foreach ($checkIns as $checkIn) {
            $hasCheckOut = AttendanceRecord::query()
                ->where('participant_identifier', $checkIn->participant_identifier)
                ->where('date', $checkIn->date)
                ->where('type', 'check-out')
                ->exists();

            $data = $checkIn->data ?? [];
            $finalStatus = $hasCheckOut ? 'selesai' : 'cabut';
            if (($data['finalStatus'] ?? null) === $finalStatus) {
                continue;
            }

            $data['finalStatus'] = $finalStatus;
            $checkIn->data = $data;
            $checkIn->final_status = $finalStatus;
            $checkIn->save();
        }
    }
}
