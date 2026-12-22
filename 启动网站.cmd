@echo off
cd /d "%~dp0" || exit /b 1
where node.exe >nul 2>&1 || (echo Install Node.js LTS first. & pause & exit /b 1)
where npm.cmd >nul 2>&1 || (echo Please install Node.js LTS including npm. & pause & exit /b 1)
if not exist node_modules\.bin\vite.cmd (
 call npm.cmd ci
 if errorlevel 1 (echo Installation failed. Check network and package-lock.json. & pause & exit /b 1)
)
call npm.cmd run dev -- --open
if errorlevel 1 (echo Vite failed. Check the error above. & pause & exit /b 1)
