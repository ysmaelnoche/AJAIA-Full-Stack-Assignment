# Deploy ajaia-docs to Vercel with Supabase env vars from .env.local
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $ProjectRoot

$envFile = Join-Path $ProjectRoot ".env.local"
if (-not (Test-Path $envFile)) {
    Write-Error ".env.local not found. Copy .env.example and add your Supabase credentials."
}

Write-Host "Checking Vercel authentication..."
npx vercel whoami

$environments = @("production", "preview", "development")

Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line -match "^([^=]+)=(.*)$") {
        $name = $matches[1].Trim()
        $value = $matches[2].Trim().Trim('"').Trim("'")
        if ($name -match "^NEXT_PUBLIC_" -and $value) {
            foreach ($env in $environments) {
                Write-Host "Setting $name for $env..."
                $value | npx vercel env add $name $env --force --yes
            }
        }
    }
}

Write-Host "`nDeploying to Vercel (production)..."
npx vercel deploy --prod --yes
