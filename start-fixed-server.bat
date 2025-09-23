@echo off
echo 🚀 Starting Fixed EventSphere Server...
echo.
cd /d \"c:\\Users\\Sonu Copmputer\\Desktop\\mgcode\\techwiz\\teamelitebackend\"
echo Killing any existing processes on port 3000...
for /f \"tokens=5\" %%i in ('netstat -ano ^| findstr :3000') do taskkill /PID %%i /F 2>nul
timeout /t 2 >nul
echo.
echo Starting fixed server with all endpoints...
node fixed-server.js