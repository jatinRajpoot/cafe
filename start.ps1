param(
    [switch]$Rebuild
)

$ErrorActionPreference = "Stop"

Write-Host "==============================================================" -ForegroundColor Yellow
Write-Host "  Sudha Cafe - One-Command Full-Stack Launcher" -ForegroundColor Yellow
Write-Host "==============================================================" -ForegroundColor Yellow

if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Java 17 is not installed. Download it from:" -ForegroundColor Red
    Write-Host "  https://adoptium.net/temurin/releases/?version=17" -ForegroundColor Cyan
    exit 1
}

$backendDir = Join-Path $PSScriptRoot "backend"
$jarPath = Join-Path $backendDir "target\sudha-cafe-backend-1.0.0.jar"

Push-Location $backendDir
try {
    if ($Rebuild -or -not (Test-Path $jarPath)) {
        Write-Host "`n[1/2] Building Sudha Cafe (first time may take 1-2 minutes)..." -ForegroundColor Cyan
        & .\mvnw.cmd package -DskipTests
        if ($LASTEXITCODE -ne 0) {
            throw "Build failed."
        }
    }

    Write-Host "`n[2/2] Starting Sudha Cafe (Frontend + Backend + Built-in Database)..." -ForegroundColor Green
    Write-Host "  Website:     http://localhost:8080"
    Write-Host "  Menu:        http://localhost:8080/menu.html"
    Write-Host "  Admin Panel: http://localhost:8080/admin.html  (Login: admin / admin123)"
    Write-Host "`n  Press Ctrl+C to stop the server.`n" -ForegroundColor DarkGray

    Start-Process -WindowStyle Hidden powershell -ArgumentList "-NoProfile", "-Command", "for (`$i=0; `$i -lt 40; `$i++) { try { `$r = Invoke-WebRequest -UseBasicParsing http://localhost:8080/api/menu -TimeoutSec 1; if (`$r.StatusCode -eq 200) { Start-Process 'http://localhost:8080'; break } } catch {}; Start-Sleep -Milliseconds 500 }"

    & java -jar $jarPath
} finally {
    Pop-Location
}
