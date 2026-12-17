<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('participants', function (Blueprint $table): void {
            $table->unique('email', 'participants_email_unique');
            $table->unique('participant_code', 'participants_code_unique');
        });

        Schema::table('attendance_records', function (Blueprint $table): void {
            $table->foreign('participant_id', 'attendance_participant_id_foreign')
                ->references('id')->on('participants')->restrictOnDelete();
            $table->unique(
                ['participant_id', 'date', 'stage'],
                'attendance_unique_participant_daily_stage',
            );
        });
    }

    public function down(): void
    {
        Schema::table('attendance_records', function (Blueprint $table): void {
            $table->dropUnique('attendance_unique_participant_daily_stage');
            $table->dropForeign('attendance_participant_id_foreign');
        });

        Schema::table('participants', function (Blueprint $table): void {
            $table->dropUnique('participants_email_unique');
            $table->dropUnique('participants_code_unique');
        });
    }
};
