<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('leave_requests', function (Blueprint $table): void {
            $table->string('id', 36)->primary();
            $table->string('participant_id', 64);
            $table->string('type', 16);
            $table->date('date');
            $table->date('end_date');
            $table->text('reason');
            $table->longText('evidence')->nullable();
            $table->string('status', 16)->default('pending');
            $table->timestamp('submitted_at');
            $table->timestamp('reviewed_at')->nullable();
            $table->string('review_note', 1000)->default('');
            $table->timestamps();

            $table->foreign('participant_id')->references('id')->on('participants')->cascadeOnDelete();
            $table->index(['participant_id', 'date', 'end_date']);
            $table->index(['status', 'submitted_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leave_requests');
    }
};
