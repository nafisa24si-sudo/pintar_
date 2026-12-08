<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('participants', function (Blueprint $table): void {
            $table->string('phone', 40)->nullable();
            $table->string('institution')->nullable()->index();
            $table->string('education')->nullable();
            $table->string('major')->nullable();
            $table->string('division')->nullable()->index();
            $table->string('start_date', 32)->nullable();
            $table->string('end_date', 32)->nullable();
            $table->longText('photo')->nullable();
            $table->string('photo_background', 32)->nullable();
        });

        Schema::table('attendance_records', function (Blueprint $table): void {
            $table->string('participant_id', 64)->nullable()->index();
            $table->string('participant_code', 160)->nullable()->index();
            $table->string('source', 32)->nullable();
            $table->unsignedInteger('distance_meters')->nullable();
            $table->unsignedInteger('work_minutes')->nullable();
            $table->string('final_status', 32)->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::table('attendance_records', function (Blueprint $table): void {
            $table->dropIndex(['final_status']);
            $table->dropIndex(['participant_code']);
            $table->dropIndex(['participant_id']);
            $table->dropColumn([
                'participant_id',
                'participant_code',
                'source',
                'distance_meters',
                'work_minutes',
                'final_status',
            ]);
        });

        Schema::table('participants', function (Blueprint $table): void {
            $table->dropIndex(['institution']);
            $table->dropIndex(['division']);
            $table->dropColumn([
                'phone',
                'institution',
                'education',
                'major',
                'division',
                'start_date',
                'end_date',
                'photo',
                'photo_background',
            ]);
        });
    }
};
