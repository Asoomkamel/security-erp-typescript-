$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Test-Path '.\node_modules')) {
    throw 'Run INSTALL_WINDOWS.ps1 first.'
}

& node '.\scripts\verify-dependencies.mjs'
if ($LASTEXITCODE -ne 0) {
    throw 'Dependency verification failed.'
}

& npm run validate:static
if ($LASTEXITCODE -ne 0) {
    throw 'Static source validation failed.'
}

& npm run db:generate
if ($LASTEXITCODE -ne 0) {
    throw 'Prisma generation failed.'
}

& npm run build
if ($LASTEXITCODE -ne 0) {
    throw 'Build verification failed.'
}

& npm test
if ($LASTEXITCODE -ne 0) {
    throw 'Tests failed.'
}

Write-Host 'Dependency, build, and test verification completed successfully.' -ForegroundColor Green
