$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (Get-Variable -Name PSNativeCommandUseErrorActionPreference -ErrorAction SilentlyContinue) {
    $PSNativeCommandUseErrorActionPreference = $false
}

if (-not (Test-Path '.\node_modules')) {
    throw 'Dependencies are not installed. Run INSTALL_WINDOWS.ps1 first.'
}
if (-not (Test-Path '.\apps\api\.env')) {
    throw 'apps\api\.env is missing. Run INSTALL_WINDOWS.ps1 first.'
}

& docker compose up -d postgres redis minio minio-init
if ($LASTEXITCODE -ne 0) {
    throw 'Unable to start Docker infrastructure.'
}

Write-Host 'Starting Security ERP TypeScript v1.4.2...' -ForegroundColor Green
Write-Host 'Web: http://localhost:5173' -ForegroundColor Cyan
Write-Host 'API: http://localhost:3000/api/v1' -ForegroundColor Cyan
Write-Host 'Swagger: http://localhost:3000/docs' -ForegroundColor Cyan
Write-Host 'MinIO: http://localhost:9001' -ForegroundColor Cyan
Write-Host 'Press Ctrl+C to stop the application processes.' -ForegroundColor Yellow

& npm run dev
