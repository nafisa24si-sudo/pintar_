$ErrorActionPreference = 'Stop'

$projectRoot = 'D:\pintar'
$backendRoot = Join-Path $projectRoot 'backend'
$php = 'D:\laragon\bin\php\php-8.4.28-nts-Win32-vs17-x64\php.exe'

function Test-Port([int] $Port) {
    try {
        return (Test-NetConnection -ComputerName 127.0.0.1 -Port $Port -InformationLevel Quiet)
    } catch {
        return $false
    }
}

if (-not (Test-Port 3306)) {
    Write-Warning 'MySQL tidak aktif pada port 3306. Nyalakan MySQL melalui Laragon, lalu jalankan script ini lagi.'
    exit 1
}

if (-not (Test-Path -LiteralPath $php)) {
    throw "PHP 8.4.28 tidak ditemukan: $php"
}

if (-not (Test-Port 8000)) {
    Start-Process powershell.exe -ArgumentList @(
        '-NoExit', '-Command',
        "Set-Location -LiteralPath '$backendRoot'; & '$php' artisan serve --host=127.0.0.1 --port=8000"
    ) -WorkingDirectory $backendRoot
}

if (-not (Test-Port 5173)) {
    Start-Process powershell.exe -ArgumentList @(
        '-NoExit', '-Command',
        "Set-Location -LiteralPath '$projectRoot'; npm run dev -- --host localhost --port 5173"
    ) -WorkingDirectory $projectRoot
}

$deadline = (Get-Date).AddSeconds(20)
do {
    Start-Sleep -Milliseconds 500
    $ready = (Test-Port 8000) -and (Test-Port 5173)
} while (-not $ready -and (Get-Date) -lt $deadline)

if (-not $ready) {
    throw 'Laravel atau Vite belum siap. Periksa jendela terminal yang dibuka untuk melihat error sebenarnya.'
}

Start-Process 'http://localhost:5173/'
Write-Host 'PINTAR siap: frontend 5173, Laravel API 8000, MySQL 3306.' -ForegroundColor Green
