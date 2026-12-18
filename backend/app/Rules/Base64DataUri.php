<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class Base64DataUri implements ValidationRule
{
    public function __construct(
        private readonly array $allowedMimeTypes,
        private readonly int $maxBytes,
    ) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! preg_match('/^data:([a-z0-9.+\/-]+);base64,([a-z0-9+\/=\r\n]+)$/i', $value, $matches)) {
            $fail('Format file tidak valid.');
            return;
        }

        $mime = strtolower($matches[1]);
        $decoded = base64_decode($matches[2], true);
        if ($decoded === false || strlen($decoded) > $this->maxBytes) {
            $fail('Ukuran atau isi file tidak valid.');
            return;
        }

        $detectedMime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($decoded);
        if (! in_array($mime, $this->allowedMimeTypes, true) || ! in_array($detectedMime, $this->allowedMimeTypes, true) || $mime !== $detectedMime) {
            $fail('Jenis file tidak diizinkan atau isi file tidak sesuai.');
        }
    }
}
