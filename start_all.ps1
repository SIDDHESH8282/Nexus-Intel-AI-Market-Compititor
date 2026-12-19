Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "     Starting NEXUS-INTEL Marketing BI Stack" -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ""

$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Start Backend in separate window
$backendDir = Join-Path $rootDir "backend"
Write-Host "[1/2] Launching FastAPI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$backendDir'; .\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"

Start-Sleep -Seconds 2

# 2. Start Frontend in separate window
$frontendDir = Join-Path $rootDir "frontend"
Write-Host "[2/2] Launching Vite React Dashboard on http://127.0.0.1:5173 ..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$frontendDir'; npm run dev -- --host 127.0.0.1 --port 5173"

Start-Sleep -Seconds 2

# 3. Open default browser
Write-Host "Opening Dashboard at http://127.0.0.1:5173 ..." -ForegroundColor Green
Start-Process "http://127.0.0.1:5173"

Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "Stack is live!" -ForegroundColor Green
Write-Host "Frontend: http://127.0.0.1:5173"
Write-Host "Backend API Docs: http://127.0.0.1:8000/docs"
Write-Host "===================================================" -ForegroundColor Cyan
