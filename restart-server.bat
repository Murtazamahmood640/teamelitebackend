@echo off
echo Killing any existing Node.js processes...
taskkill /f /im node.exe 2>nul

echo Waiting 2 seconds...
timeout /t 2 >nul

echo Starting server...
cd /d "c:\Users\Sonu Copmputer\Desktop\mgcode\techwiz\teamelitebackend"
node app.js