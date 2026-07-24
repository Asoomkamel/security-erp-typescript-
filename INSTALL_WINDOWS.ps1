$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (Get-Variable -Name PSNativeCommandUseErrorActionPreference -ErrorAction SilentlyContinue) {
    $PSNativeCommandUseErrorActionPreference = $false
}

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Remove-DependencyDirectory {
    param([Parameter(Mandatory = $true)][string]$Path)

    if (-not (Test-Path $Path)) {
        return
    }

    $fullPath = (Resolve-Path $Path).Path
    & cmd.exe /d /s /c "rmdir /s /q `"$fullPath`"" | Out-Null

    if (Test-Path $fullPath) {
        Remove-Item $fullPath -Recurse -Force
    }
}


Write-Host 'Security ERP TypeScript v1.2.0 - First Installation' -ForegroundColor Cyan
& "$PSScriptRoot\CHECK_WINDOWS.ps1"

if (-not (Test-Path '.\apps\api\.env')) {
    Copy-Item '.\apps\api\.env.example' '.\apps\api\.env'

    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $accessBytes = New-Object byte[] 48
    $refreshBytes = New-Object byte[] 48
    $rng.GetBytes($accessBytes)
    $rng.GetBytes($refreshBytes)
    $rng.Dispose()

    $accessSecret = [Convert]::ToBase64String($accessBytes)
    $refreshSecret = [Convert]::ToBase64String($refreshBytes)
    $envPath = (Resolve-Path '.\apps\api\.env').Path
    $content = [System.IO.File]::ReadAllText($envPath)
    $content = $content.Replace(
        'replace_with_a_long_random_access_secret',
        $accessSecret
    )
    $content = $content.Replace(
        'replace_with_a_long_random_refresh_secret',
        $refreshSecret
    )
    [System.IO.File]::WriteAllText($envPath, $content, $utf8NoBom)

    Write-Host '[OK] Created apps\api\.env with random JWT secrets.' -ForegroundColor Green
}

# Upgrade only the old default local URL. Custom external database URLs are preserved.
$apiEnvPath = (Resolve-Path '.\apps\api\.env').Path
$apiEnvContent = [System.IO.File]::ReadAllText($apiEnvPath)
$oldDefaultUrls = @(
    'postgresql://security_erp:security_erp_dev@localhost:5432/security_erp?schema=public',
    'postgresql://security_erp:security_erp_dev@127.0.0.1:5432/security_erp?schema=public'
)
$newDefaultUrl = 'postgresql://security_erp:security_erp_dev@127.0.0.1:5433/security_erp?schema=public'

foreach ($oldUrl in $oldDefaultUrls) {
    $apiEnvContent = $apiEnvContent.Replace($oldUrl, $newDefaultUrl)
}
[System.IO.File]::WriteAllText($apiEnvPath, $apiEnvContent, $utf8NoBom)

if (-not (Test-Path '.\apps\web\.env')) {
    Copy-Item '.\apps\web\.env.example' '.\apps\web\.env'
    $webEnvPath = (Resolve-Path '.\apps\web\.env').Path
    $webEnvContent = [System.IO.File]::ReadAllText($webEnvPath)
    [System.IO.File]::WriteAllText($webEnvPath, $webEnvContent, $utf8NoBom)
    Write-Host '[OK] Created apps\web\.env' -ForegroundColor Green
}

Write-Host 'Starting PostgreSQL, Redis and MinIO...' -ForegroundColor Yellow
& docker compose up -d postgres redis minio minio-init
if ($LASTEXITCODE -ne 0) {
    throw 'Docker infrastructure failed to start. Check whether ports 5433, 6379, 9000, or 9001 are already in use.'
}

Write-Host 'Waiting for PostgreSQL...' -ForegroundColor Yellow
$databaseReady = $false
for ($attempt = 1; $attempt -le 45; $attempt++) {
    & docker compose exec -T postgres pg_isready -U security_erp -d security_erp *> $null
    if ($LASTEXITCODE -eq 0) {
        $databaseReady = $true
        break
    }
    Start-Sleep -Seconds 2
}
if (-not $databaseReady) {
    throw 'PostgreSQL did not become ready.'
}
Write-Host '[OK] PostgreSQL is ready on host port 5433.' -ForegroundColor Green

Write-Host 'Installing npm workspaces with a single hoisted dependency tree...' -ForegroundColor Yellow
& npm install --install-strategy=hoisted
if ($LASTEXITCODE -ne 0) {
    throw 'npm install failed.'
}

Write-Host 'Verifying framework dependency versions...' -ForegroundColor Yellow
& node '.\scripts\verify-dependencies.mjs'
if ($LASTEXITCODE -ne 0) {
    Write-Host '[WARN] A stale or conflicting dependency tree was found. Reinstalling from a clean state...' -ForegroundColor Yellow

    Get-Process node -ErrorAction SilentlyContinue |
        Stop-Process -Force -ErrorAction SilentlyContinue

    Remove-DependencyDirectory '.\node_modules'
    Remove-DependencyDirectory '.\apps\api\node_modules'
    Remove-DependencyDirectory '.\apps\web\node_modules'
    Remove-DependencyDirectory '.\packages\shared\node_modules'
    Remove-Item '.\package-lock.json' -Force -ErrorAction SilentlyContinue

    & npm cache verify
    if ($LASTEXITCODE -ne 0) {
        throw 'npm cache verification failed.'
    }

    & npm install --install-strategy=hoisted
    if ($LASTEXITCODE -ne 0) {
        throw 'Clean npm install failed.'
    }

    & node '.\scripts\verify-dependencies.mjs'
    if ($LASTEXITCODE -ne 0) {
        throw 'Dependency verification failed after a clean reinstall.'
    }
}

Write-Host 'Building shared TypeScript contracts...' -ForegroundColor Yellow
& npm run build:shared
if ($LASTEXITCODE -ne 0) {
    throw 'Shared package build failed.'
}

Write-Host 'Generating Prisma Client...' -ForegroundColor Yellow
& npm run db:generate
if ($LASTEXITCODE -ne 0) {
    throw 'Prisma Client generation failed.'
}

Write-Host 'Applying the development database schema...' -ForegroundColor Yellow
& npm run db:push
if ($LASTEXITCODE -ne 0) {
    throw 'Prisma db push failed.'
}

Write-Host 'Seeding demonstration data...' -ForegroundColor Yellow
& npm run db:seed
if ($LASTEXITCODE -ne 0) {
    throw 'Database seed failed.'
}

Write-Host 'Installing Chromium for server-side PDF generation...' -ForegroundColor Yellow
& npm exec --workspace @security-erp/api -- playwright install chromium
if ($LASTEXITCODE -ne 0) {
    throw 'Playwright Chromium installation failed.'
}

Write-Host 'Verifying the complete production build...' -ForegroundColor Yellow
& npm run build
if ($LASTEXITCODE -ne 0) {
    throw 'Project build failed.'
}

Write-Host ''
Write-Host 'Installation completed successfully.' -ForegroundColor Green
Write-Host 'Run the system with: .\RUN_WINDOWS.ps1'
Write-Host 'Web: http://localhost:5173'
Write-Host 'API: http://localhost:3000/api/v1'
Write-Host 'API docs: http://localhost:3000/docs'
Write-Host 'MinIO console: http://localhost:9001'
Write-Host 'Admin: admin@security-erp.local / password'
