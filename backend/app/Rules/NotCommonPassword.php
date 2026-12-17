<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class NotCommonPassword implements ValidationRule
{
    private const COMMON_PASSWORDS = [
        '12345678',
        '123456789',
        'password',
        'password1',
        'password123',
        'qwerty123',
        'admin123',
        'welcome1',
        'letmein',
        'iloveyou',
    ];

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (is_string($value) && in_array(mb_strtolower($value), self::COMMON_PASSWORDS, true)) {
            $fail('Kata sandi terlalu umum. Pilih kata sandi yang tidak mudah ditebak.');
        }
    }
}
