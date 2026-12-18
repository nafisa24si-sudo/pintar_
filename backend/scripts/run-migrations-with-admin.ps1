param(
    [string] $MigrationUser = ''
)

$ErrorActionPreference = 'Stop'
$backendRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$php = 'D:\laragon\bin\php\php-8.4.28-nts-Win32-vs17-x64\php.exe'

if (-not (Test-Path -LiteralPath $php)) {
    throw "PHP Laragon baru tidak ditemukan: $php"
}

if ([string]::IsNullOrWhiteSpace($MigrationUser)) {
    $MigrationUser = Read-Host 'Username MySQL migration (bukan pintar_runtime dan bukan root)'
}

if ([string]::IsNullOrWhiteSpace($MigrationUser) -or $MigrationUser -eq 'pintar_runtime') {
    throw 'Gunakan akun administrator MySQL yang sudah tersedia secara sementara; jangan gunakan pintar_runtime.'
}

$securePassword = Read-Host 'Password MySQL migration' -AsSecureString
$passwordPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)

try {
    $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPtr)
    $env:DB_CONNECTION = 'mysql'
    $env:DB_HOST = '127.0.0.1'
    $env:DB_PORT = '3306'
    $env:DB_DATABASE = 'pintar_db'
    $env:DB_USERNAME = $MigrationUser
    $env:DB_PASSWORD = $plainPassword

    Push-Location $backendRoot
    try {
        & $php artisan migrate:status --no-interaction
        if ($LASTEXITCODE -ne 0) { throw 'Pemeriksaan status migration gagal.' }

        & $php artisan migrate --force --no-interaction
        if ($LASTEXITCODE -ne 0) { throw 'Migration gagal.' }

        & $php artisan migrate:status --no-interaction
        if ($LASTEXITCODE -ne 0) { throw 'Verifikasi status migration gagal.' }
    } finally {
        Pop-Location
    }
} finally {
    if ($passwordPtr -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPtr)
    }
    $plainPassword = $null
    Remove-Item Env:DB_CONNECTION, Env:DB_HOST, Env:DB_PORT, Env:DB_DATABASE, Env:DB_USERNAME, Env:DB_PASSWORD -ErrorAction SilentlyContinue
}
