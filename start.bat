@echo off
title MINEVERSE AI - Powered by TerraDiff
cd /d "%~dp0"

echo ============================================================
echo   MINEVERSE AI - Starting Backend (8000) & Frontend (5173)
echo ============================================================
echo.

start "MINEVERSE Backend (8000)" cmd /k "cd /d "%~dp0backend" && uvicorn main:app --reload --port 8000"
timeout /t 3 /nobreak >nul
start "MINEVERSE Frontend (5173)" cmd /k "cd /d "%~dp0frontend" && npm run dev -- --host 127.0.0.1 --port 5173"
timeout /t 3 /nobreak >nul
start "" http://127.0.0.1:5173

echo Both servers started! Browser opening http://127.0.0.1:5173 ...
pause
