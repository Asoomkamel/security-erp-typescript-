$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (Get-Variable -Name PSNativeCommandUseErrorActionPreference -ErrorAction SilentlyContinue) {
    $PSNativeCommandUseErrorActionPreference = $false
}

Write-Host 'Security ERP TypeScript v1.2.0 - Environment Check' -ForegroundColor Cyan

function Require-Command {
    param([Parameter(Mandatory = $true)][string]$Name)

    $command = Get-Command $Name -ErrorAction SilentlyContinue
    if (-not $command) {
        throw "Missing requirement: $Name"
    }

    Write-Host "[OK] $Name -> $($command.Source)" -ForegroundColor Green
    return $command
}

$node = Require-Command 'node'
$null = Require-Command 'npm'
$null = Require-Command 'docker'

$nodeVersionText = (& $node.Source -p "process.versions.node").Trim()
$nodeVersion = [version]$nodeVersionText
if ($nodeVersion.Major -lt 20) {
    throw "Node.js 20 or newer is required. Installed: $nodeVersionText"
}
Write-Host "[OK] Node.js $nodeVersionText" -ForegroundColor Green

& cmd.exe /d /c "docker info >nul 2>&1"
if ($LASTEXITCODE -ne 0) {
    throw 'Docker Desktop is installed but its Linux engine is not running.'
}
Write-Host '[OK] Docker Desktop Linux engine is running.' -ForegroundColor Green

& cmd.exe /d /c "docker compose version >nul 2>&1"
if ($LASTEXITCODE -ne 0) {
    throw 'Docker Compose v2 is required.'
}
Write-Host '[OK] Docker Compose is available.' -ForegroundColor Green

$requiredPaths = @(
    '.\package.json',
    '.\apps\api\prisma\schema.prisma',
    '.\apps\web\vite.config.ts',
    '.\packages\shared\src\index.ts',
    '.\scripts\verify-dependencies.mjs'
)

foreach ($path in $requiredPaths) {
    if (-not (Test-Path $path)) {
        throw "Project file is missing: $path"
    }
}

Write-Host '[OK] Monorepo structure detected.' -ForegroundColor Green
Write-Host 'Environment check completed successfully.' -ForegroundColor Cyan
