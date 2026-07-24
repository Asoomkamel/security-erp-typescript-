param(
  [string]$ProjectRoot = (Get-Location).Path,
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'

function Write-Step([string]$Message) { Write-Host "[STEP] $Message" -ForegroundColor Cyan }
function Write-Ok([string]$Message) { Write-Host "[OK] $Message" -ForegroundColor Green }

$ProjectRoot = (Resolve-Path $ProjectRoot).Path
$PatchRoot = Join-Path $PSScriptRoot 'payload'

if (-not (Test-Path (Join-Path $ProjectRoot 'package.json'))) {
  throw "package.json was not found in $ProjectRoot"
}
if (-not (Test-Path (Join-Path $ProjectRoot 'apps\api\.env'))) {
  throw 'apps\api\.env is missing. This script must be applied to an installed Security ERP project.'
}
if (-not (Test-Path $PatchRoot)) {
  throw 'Patch payload was not found.'
}

Set-Location $ProjectRoot
Write-Step 'Stopping running Node processes...'
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Write-Ok 'Node processes stopped.'

$backupRoot = Join-Path $ProjectRoot ("action-fix-backup-" + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null

Write-Step 'Backing up files replaced by v1.4.2...'
Get-ChildItem $PatchRoot -File -Recurse | ForEach-Object {
  $relative = $_.FullName.Substring($PatchRoot.Length).TrimStart('\','/')
  $current = Join-Path $ProjectRoot $relative
  if (Test-Path $current) {
    $backup = Join-Path $backupRoot $relative
    New-Item -ItemType Directory -Path (Split-Path $backup -Parent) -Force | Out-Null
    Copy-Item $current $backup -Force
  }
}
Write-Ok "Backup created at $backupRoot"

Write-Step 'Applying action and PDF reliability files...'
Get-ChildItem $PatchRoot -File -Recurse | ForEach-Object {
  $relative = $_.FullName.Substring($PatchRoot.Length).TrimStart('\','/')
  $destination = Join-Path $ProjectRoot $relative
  New-Item -ItemType Directory -Path (Split-Path $destination -Parent) -Force | Out-Null
  Copy-Item $_.FullName $destination -Force
}
Write-Ok 'v1.4.2 files applied.'

Write-Step 'Clearing frontend and API build caches...'
Remove-Item '.\apps\web\dist' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item '.\apps\web\node_modules\.vite' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item '.\apps\web\tsconfig.tsbuildinfo' -Force -ErrorAction SilentlyContinue
Remove-Item '.\apps\api\dist' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item '.\apps\api\tsconfig.tsbuildinfo' -Force -ErrorAction SilentlyContinue
Write-Ok 'Build caches cleared.'

Write-Step 'Checking translations, actions, and design system...'
npm run check:translations
if ($LASTEXITCODE -ne 0) { throw 'Translation validation failed.' }
npm run check:actions
if ($LASTEXITCODE -ne 0) { throw 'Action validation failed.' }
npm run check:design-system
if ($LASTEXITCODE -ne 0) { throw 'Design-system validation failed.' }

if (-not $SkipBuild) {
  Write-Step 'Building the complete system...'
  npm run build
  if ($LASTEXITCODE -ne 0) { throw 'System build failed.' }
  Write-Ok 'System build succeeded.'
}

Write-Host ''
Write-Ok 'Security ERP v1.4.2 action reliability patch completed.'
Write-Host 'Next command:' -ForegroundColor Yellow
Write-Host '  .\RUN_WINDOWS.ps1'
