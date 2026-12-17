<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use App\Models\User;
use App\Rules\NotCommonPassword;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('pintar:admin', function (): int {
    $name = trim($this->ask('Nama administrator') ?? '');
    $email = mb_strtolower(trim($this->ask('Email administrator') ?? ''));
    if ($name === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $this->error('Nama dan email administrator harus valid.');
        return 1;
    }
    if (User::query()->where('email', $email)->exists()) {
        $this->error('Email tersebut sudah terdaftar. Tidak ada akun yang diubah.');
        return 1;
    }

    $password = $this->secret('Kata sandi administrator (minimal 8 karakter)');
    $confirmation = $this->secret('Ulangi kata sandi');
    $validator = Validator::make(['password' => $password], [
        'password' => ['required', 'string', 'confirmed', 'min:8', new NotCommonPassword],
    ], [
        'password.required' => 'Kata sandi wajib diisi.',
        'password.string' => 'Kata sandi harus berupa teks.',
        'password.min' => 'Kata sandi minimal 8 karakter.',
        'password.confirmed' => 'Konfirmasi kata sandi tidak sama.',
    ], ['password' => 'kata sandi']);
    $validator->setData(['password' => $password, 'password_confirmation' => $confirmation]);
    if ($validator->fails()) {
        $this->error($validator->errors()->first('password'));
        return 1;
    }

    DB::transaction(fn () => User::query()->create([
        'name' => $name,
        'email' => $email,
        'password' => Hash::make($password),
        'role' => 'admin',
    ]));
    $this->info('Akun administrator berhasil dibuat.');

    return 0;
})->purpose('Create the initial administrator account without printing its password');
