param(
    [string] $BackupDirectory = 'D:\pintar-backups'
)

$ErrorActionPreference = 'Stop'
$repository = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$mysqlDataDirectory = 'D:\laragon\data\mysql-8.4'
$backupPath = [System.IO.Path]::GetFullPath($BackupDirectory)
foreach ($protectedPath in @($repository, [System.IO.Path]::GetFullPath($mysqlDataDirectory))) {
    $backupIsNested = $backupPath.StartsWith($protectedPath.TrimEnd('\') + '\', [System.StringComparison]::OrdinalIgnoreCase)
    $protectedPathIsNested = $protectedPath.StartsWith($backupPath.TrimEnd('\') + '\', [System.StringComparison]::OrdinalIgnoreCase)
    if ($backupPath -eq $protectedPath -or $backupIsNested -or $protectedPathIsNested) {
        throw 'Backup harus disimpan di direktori terpisah dari repository dan data directory MySQL.'
    }
}

$envFile = Join-Path $PSScriptRoot '..\.env'
if (-not (Test-Path -LiteralPath $envFile)) {
    throw 'backend/.env tidak ditemukan.'
}
$environment = [System.IO.File]::ReadAllText($envFile).Replace("`r", '')
foreach ($setting in @('DB_CONNECTION=mysql', 'DB_HOST=127.0.0.1', 'DB_PORT=3306', 'DB_DATABASE=pintar_db')) {
    if ($environment -notmatch ('(?m)^' + [regex]::Escape($setting) + '$')) {
        throw "Konfigurasi aktif tidak cocok: $($setting.Split('=')[0])."
    }
}

$dbUser = [regex]::Match($environment, '(?m)^DB_USERNAME=(.+)$').Groups[1].Value
$dbPassword = [regex]::Match($environment, '(?m)^DB_PASSWORD="(.*)"$').Groups[1].Value
if (-not $dbUser -or -not $dbPassword) {
    throw 'Kredensial database tidak lengkap.'
}

New-Item -ItemType Directory -Path $backupPath -Force | Out-Null
$acl = New-Object System.Security.AccessControl.DirectorySecurity
$acl.SetAccessRuleProtection($true, $false)
$currentSid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
$allowedSids = @(
    $currentSid.Value,
    'S-1-5-18',
    'S-1-5-32-544'
)

function Set-RestrictedAcl {
    param(
        [Parameter(Mandatory)] [string] $Path,
        [Parameter(Mandatory)] [bool] $IsDirectory
    )

    $existingAcl = Get-Acl -LiteralPath $Path
    $rules = @($existingAcl.Access)
    $alreadyRestricted = $existingAcl.AreAccessRulesProtected -and $rules.Count -eq $allowedSids.Count
    foreach ($accessRule in $rules) {
        try {
            $ruleSid = $accessRule.IdentityReference.Translate([System.Security.Principal.SecurityIdentifier]).Value
        } catch {
            $alreadyRestricted = $false
            break
        }

        if (
            $ruleSid -notin $allowedSids -or
            $accessRule.AccessControlType -ne [System.Security.AccessControl.AccessControlType]::Allow -or
            $accessRule.FileSystemRights -ne [System.Security.AccessControl.FileSystemRights]::FullControl -or
            $accessRule.IsInherited
        ) {
            $alreadyRestricted = $false
            break
        }
    }

    if ($alreadyRestricted) {
        return
    }

    # Preserve the current owner/group descriptor; replacing it with a new
    # descriptor can require SeSecurityPrivilege even when the caller owns it.
    $existingAcl.SetAccessRuleProtection($true, $false)
    foreach ($accessRule in $rules) {
        $existingAcl.RemoveAccessRuleAll($accessRule)
    }

    foreach ($sidValue in $allowedSids) {
        $sid = [System.Security.Principal.SecurityIdentifier]::new($sidValue)
        if ($IsDirectory) {
            $rule = New-Object System.Security.AccessControl.FileSystemAccessRule($sid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
        } else {
            $rule = New-Object System.Security.AccessControl.FileSystemAccessRule($sid, 'FullControl', 'Allow')
        }
        $existingAcl.AddAccessRule($rule)
    }

    Set-Acl -LiteralPath $Path -AclObject $existingAcl
    $verifiedAcl = Get-Acl -LiteralPath $Path
    if (-not $verifiedAcl.AreAccessRulesProtected -or @($verifiedAcl.Access).Count -ne $allowedSids.Count) {
        throw "ACL direktori/file tidak dapat diverifikasi sebagai terbatas: $Path"
    }
}

Set-RestrictedAcl -Path $backupPath -IsDirectory $true

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupFile = Join-Path $backupPath "pintar_db-$stamp.sql"
$clientConfig = Join-Path $env:TEMP "pintar-mysql-$([guid]::NewGuid().ToString('N')).cnf"
$configText = "[client]`r`nhost=127.0.0.1`r`nport=3306`r`nuser=$dbUser`r`npassword=$dbPassword`r`nprotocol=tcp`r`n"
[System.IO.File]::WriteAllText($clientConfig, $configText, (New-Object System.Text.UTF8Encoding($false)))
Set-RestrictedAcl -Path $clientConfig -IsDirectory $false

try {
    $dump = 'D:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysqldump.exe'
    & $dump "--defaults-extra-file=$clientConfig" --single-transaction --skip-lock-tables --hex-blob --no-tablespaces --result-file=$backupFile pintar_db
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $backupFile) -or (Get-Item -LiteralPath $backupFile).Length -eq 0) {
        Remove-Item -LiteralPath $backupFile -Force -ErrorAction SilentlyContinue
        throw 'mysqldump gagal membuat backup.'
    }
    Get-Item -LiteralPath $backupFile | Select-Object FullName, Length, LastWriteTime
} finally {
    Remove-Item -LiteralPath $clientConfig -Force -ErrorAction SilentlyContinue
    $dbPassword = $null
    $configText = $null
    $environment = $null
}
