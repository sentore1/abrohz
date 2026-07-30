@echo off
echo ========================================
echo Restarting PostgreSQL
echo ========================================
echo.

net stop postgresql-x64-18
if %errorlevel% neq 0 (
    echo ERROR: Failed to stop PostgreSQL
    echo You need to run this as Administrator!
    echo Right-click and select "Run as administrator"
    pause
    exit /b 1
)

echo PostgreSQL stopped successfully
echo.

net start postgresql-x64-18
if %errorlevel% neq 0 (
    echo ERROR: Failed to start PostgreSQL
    pause
    exit /b 1
)

echo.
echo ========================================
echo PostgreSQL restarted successfully!
echo Memory optimizations now active:
echo - shared_buffers: 512MB
echo - work_mem: 64MB
echo - effective_cache_size: 2GB
echo ========================================
echo.
pause
