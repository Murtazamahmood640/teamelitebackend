@echo off
echo Starting EventSphere Backend Server...
echo.
cd /d \"c:\\Users\\Sonu Copmputer\\Desktop\\mgcode\\techwiz\\teamelitebackend\"
echo Current directory: %CD%
echo.
echo Checking if port 3000 is free...
netstat -ano | findstr :3000
if %ERRORLEVEL% EQU 0 (
    echo Port 3000 is in use, killing existing processes...
    for /f \"tokens=5\" %%i in ('netstat -ano ^| findstr :3000') do taskkill /PID %%i /F
    timeout /t 2 >nul
)
echo.
echo Starting server...
node app.js
pause