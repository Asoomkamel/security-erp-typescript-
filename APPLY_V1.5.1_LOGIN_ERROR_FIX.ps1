param(
    [string]$ProjectRoot = (Get-Location).Path,
    [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'

$ProjectRoot = (Resolve-Path -LiteralPath $ProjectRoot).Path
$PayloadRoot = Join-Path $PSScriptRoot 'payload'
$PackageFile = Join-Path $ProjectRoot 'package.json'

if (-not (Test-Path -LiteralPath $PackageFile)) {
    throw "Security ERP package.json was not found at: $ProjectRoot"
}

if (-not (Test-Path -LiteralPath $PayloadRoot)) {
    throw "Patch payload was not found at: $PayloadRoot"
}

$package = Get-Content -LiteralPath $PackageFile -Raw | ConvertFrom-Json
if ($package.name -ne 'security-erp-typescript') {
    throw 'The selected folder is not the Security ERP TypeScript project.'
}

$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$BackupRoot = Join-Path $ProjectRoot "login-error-v151-backup-$timestamp"

$files = @(
    'apps\web\src\pages\LoginPage.tsx',
    'apps\web\src\pages\login.css',
    'apps\api\src\auth\local.strategy.ts',
    'scripts\validate-login-experience.mjs',
    'package.json',
    'apps\web\package.json',
    'apps\api\package.json',
    'packages\shared\package.json',
    'VERSION',
    'CHANGELOG.md',
    'LOGIN_ERROR_FIX_V1.5.1.md'
)

Write-Host '[STEP] Creating a backup of the files replaced by v1.5.1...' -ForegroundColor Cyan
foreach ($relativePath in $files) {
    $current = Join-Path $ProjectRoot $relativePath
    if (Test-Path -LiteralPath $current) {
        $backup = Join-Path $BackupRoot $relativePath
        $backupDirectory = Split-Path -Parent $backup
        New-Item -ItemType Directory -Path $backupDirectory -Force | Out-Null
        Copy-Item -LiteralPath $current -Destination $backup -Force
    }
}
Write-Host "[OK] Backup created at: $BackupRoot" -ForegroundColor Green

Write-Host '[STEP] Applying localized login-error handling...' -ForegroundColor Cyan
foreach ($relativePath in $files) {
    $source = Join-Path $PayloadRoot $relativePath
    if (-not (Test-Path -LiteralPath $source)) {
        throw "Patch file is missing: $source"
    }

    $destination = Join-Path $ProjectRoot $relativePath
    $destinationDirectory = Split-Path -Parent $destination
    New-Item -ItemType Directory -Path $destinationDirectory -Force | Out-Null
    Copy-Item -LiteralPath $source -Destination $destination -Force
}
Write-Host '[OK] Security ERP v1.5.1 files applied.' -ForegroundColor Green

Set-Location -LiteralPath $ProjectRoot

Write-Host '[STEP] Clearing frontend and API build caches...' -ForegroundColor Cyan
$cachePaths = @(
    'apps\web\dist',
    'apps\web\node_modules\.vite',
    'apps\web\node_modules\.tmp',
    'apps\api\dist',
    'packages\shared\dist'
)
foreach ($cachePath in $cachePaths) {
    Remove-Item -LiteralPath (Join-Path $ProjectRoot $cachePath) `
        -Recurse -Force -ErrorAction SilentlyContinue
}
Write-Host '[OK] Build caches cleared.' -ForegroundColor Green

Write-Host '[STEP] Validating login handling and translations...' -ForegroundColor Cyan
npm run check:login
if ($LASTEXITCODE -ne 0) { throw 'Login experience validation failed.' }

npm run check:translations
if ($LASTEXITCODE -ne 0) { throw 'Translation validation failed.' }

if (-not $SkipBuild) {
    Write-Host '[STEP] Building the complete system...' -ForegroundColor Cyan
    npm run build
    if ($LASTEXITCODE -ne 0) {
        throw "System build failed. The original files remain in: $BackupRoot"
    }
    Write-Host '[OK] Complete system build succeeded.' -ForegroundColor Green
}

Write-Host ''
Write-Host '[OK] Security ERP v1.5.1 login-error fix completed.' -ForegroundColor Green
Write-Host 'No database schema, users, or passwords were changed.' -ForegroundColor Yellow
Write-Host 'Next command: .\RUN_WINDOWS.ps1' -ForegroundColor Yellow
