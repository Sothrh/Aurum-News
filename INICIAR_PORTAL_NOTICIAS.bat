@echo off
cd /d "%~dp0"
if not exist node_modules (
  call npm install
  if errorlevel 1 exit /b 1
)
if not exist .env copy .env.example .env
start "" http://localhost:3000
node server.js
pause
