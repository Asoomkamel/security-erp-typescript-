param(
    [string]$ProjectRoot = (Get-Location).Path,
    [Parameter(Mandatory = $true)]
    [string]$ProjectRef,
    [Parameter(Mandatory = $true)]
    [string]$PoolerHost,
    [string]$DirectHost = "",
    [switch]$Seed
)

$ErrorActionPreference = 'Stop'

$ProjectRoot = (Resolve-Path -LiteralPath $ProjectRoot).Path
Set-Location -LiteralPath $ProjectRoot

if (-not (Test-Path -LiteralPath (Join-Path $ProjectRoot 'apps\api\prisma\schema.prisma'))) {
    throw "Prisma schema was not found under: $ProjectRoot"
}

$securePassword = Read-Host 'Supabase database password' -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    if ([string]::IsNullOrWhiteSpace($plainPassword)) {
        throw 'The database password cannot be empty.'
    }
    $encodedPassword = [System.Uri]::EscapeDataString($plainPassword)
}
finally {
    if ($pointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    }
    $plainPassword = $null
}

$runtimeUser = "postgres.$ProjectRef"
$resolvedDirectHost = if ([string]::IsNullOrWhiteSpace($DirectHost)) { $PoolerHost } else { $DirectHost }
$directUser = if ($resolvedDirectHost -like 'db.*.supabase.co') { 'postgres' } else { $runtimeUser }

$env:DATABASE_URL = "postgresql://${runtimeUser}:${encodedPassword}@${PoolerHost}:6543/postgres?pgbouncer=true&connection_limit=1&pool_timeout=20&sslmode=require"
$env:DIRECT_URL = "postgresql://${directUser}:${encodedPassword}@${resolvedDirectHost}:5432/postgres?sslmode=require"

Write-Host '[OK] Supabase connection variables were created for this PowerShell session.' -ForegroundColor Green
Write-Host "[INFO] Runtime host: $PoolerHost:6543" -ForegroundColor Cyan
Write-Host "[INFO] Direct/session host: $resolvedDirectHost:5432" -ForegroundColor Cyan
Write-Host '[STEP] Generating Prisma Client...' -ForegroundColor Cyan
npm run db:generate
if ($LASTEXITCODE -ne 0) { throw 'Prisma Client generation failed.' }

Write-Host '[STEP] Applying Prisma schema to Supabase...' -ForegroundColor Cyan
npm run db:push
if ($LASTEXITCODE -ne 0) { throw 'Prisma db push failed.' }

if ($Seed) {
    Write-Host '[STEP] Adding initial data...' -ForegroundColor Cyan
    npm run db:seed
    if ($LASTEXITCODE -ne 0) { throw 'Database seed failed.' }
}

Write-Host ''
Write-Host '[OK] Supabase database preparation completed.' -ForegroundColor Green
Write-Host 'Add DATABASE_URL and DIRECT_URL separately in the Vercel API project.' -ForegroundColor Yellow
Write-Host 'The password and connection strings were not written to disk.' -ForegroundColor Yellow
