@echo off
title CampusConnect Smart School ERP Launcher
echo ===================================================
echo   CampusConnect Smart School ERP - Starting Services
echo ===================================================
echo.

cd /d "%~dp0..\.."

echo [1/2] Starting CampusConnect Backend (FastAPI on port 8000)...
start "CampusConnect Backend" cmd /k ".\venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload"

timeout /t 2 /nobreak > nul

echo [2/2] Starting CampusConnect Frontend (Vite on port 5173)...
start "CampusConnect Frontend" cmd /k "npm.cmd --prefix frontend run dev -- --host 0.0.0.0 --port 5173"

echo.
echo ===================================================
echo CampusConnect is launching in your default browser!
echo Web Application: http://localhost:5173
echo API Docs:        http://127.0.0.1:8000/docs
echo ===================================================
timeout /t 3 /nobreak > nul

start http://localhost:5173

