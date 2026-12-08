<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendance_records', function (Blueprint $table): void {
            $table->string('id', 160)->primary();
            $table->string('participant_identifier', 160)->nullable();
            $table->date('date')->nullable();
            $table->string('type', 32)->nullable();
            $table->string('status', 32)->nullable();
            $table->string('stage', 16)->nullable();
            $table->string('scanned_at', 40)->nullable();
            $table->json('data');
            $table->timestamps();

            $table->index(['participant_identifier', 'date']);
            $table->unique(
                ['participant_identifier', 'date', 'stage'],
                'attendance_unique_daily_stage',
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_records');
    }
};
