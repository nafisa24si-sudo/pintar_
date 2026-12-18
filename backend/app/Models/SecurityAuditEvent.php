<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class SecurityAuditEvent extends Model
{
    public $timestamps = false;

    protected $fillable = ['actor_user_id', 'event', 'subject_type', 'subject_id', 'ip_address', 'user_agent'];

    public static function record(array $attributes): void
    {
        try {
            if (Schema::hasTable((new self)->getTable())) {
                self::query()->create($attributes);

                return;
            }
        } catch (QueryException $exception) {
            Log::warning('Security audit persistence unavailable.', [
                'event' => $attributes['event'] ?? 'unknown',
                'error_code' => $exception->getCode(),
            ]);

            return;
        }

        Log::notice('Security audit table is not installed.', [
            'event' => $attributes['event'] ?? 'unknown',
            'actor_user_id' => $attributes['actor_user_id'] ?? null,
        ]);
    }
}
