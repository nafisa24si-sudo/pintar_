<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AttendanceRecord extends Model
{
    protected $primaryKey = 'id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'participant_identifier',
        'participant_id',
        'participant_code',
        'date',
        'type',
        'status',
        'stage',
        'scanned_at',
        'source',
        'distance_meters',
        'work_minutes',
        'final_status',
        'data',
    ];

    protected function casts(): array
    {
        return ['data' => 'array'];
    }
}
