@echo off
title NEXUS-INTEL Launcher
echo ===================================================
echo     Starting NEXUS-INTEL Marketing BI Stack
echo ===================================================
echo.

cd /d "%~dp0backend"
echo [1/2] Launching FastAPI Backend on http://127.0.0.1:8000 ...
start "NEXUS-INTEL Backend (FastAPI)" cmd /k ".\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"

timeout /t 2 /nobreak >nul

cd /d "%~dp0frontend"
echo [2/2] Launching Vite React Dashboard on http://127.0.0.1:5173 ...
start "NEXUS-INTEL Frontend (Vite)" cmd /k "npm run dev -- --host 127.0.0.1 --port 5173"

timeout /t 2 /nobreak >nul
echo.
echo Opening Dashboard in your browser...
start http://127.0.0.1:5173

echo ===================================================
echo Stack is live! 
echo Frontend: http://127.0.0.1:5173
echo Backend API Docs: http://127.0.0.1:8000/docs
echo ===================================================
pause
