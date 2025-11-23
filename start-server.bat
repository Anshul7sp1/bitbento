@echo off
echo ========================================
echo   BitBento Restaurant Order System
echo ========================================
echo.
echo Starting server...
echo.

cd /d "%~dp0"

if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    echo.
)

echo Server is starting on port 3000
echo.
echo Dashboard URL: http://localhost:3000
echo Admin Dashboard: http://localhost:3000/admin
echo.
echo Press Ctrl+C to stop the server
echo ========================================
echo.

npm start

pause
