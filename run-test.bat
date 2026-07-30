@echo off
echo ============================================================
echo  4DNA System Test - Quick Verification
echo ============================================================
echo.

REM Check if test file exists
if exist test-dna-100000-variants.txt (
    echo [1/4] Test file already exists: test-dna-100000-variants.txt
    echo.
) else (
    echo [1/4] Generating 100K variant test file...
    node test-large-file-upload.js 100000
    echo.
)

echo [2/4] Checking if servers are running...
echo.
curl -s http://localhost:3000 >nul 2>&1
if %errorlevel% neq 0 (
    echo    ^X Main app is NOT running on http://localhost:3000
    echo    Please run: npm run dev
    echo.
) else (
    echo    √ Main app is running on http://localhost:3000
)

curl -s http://localhost:3002/api/health >nul 2>&1
if %errorlevel% neq 0 (
    echo    ^X Contabo API is NOT running on http://localhost:3002
    echo    Please run: cd contabo-api ^&^& npm run dev
    echo.
) else (
    echo    √ Contabo API is running on http://localhost:3002
)
echo.

echo [3/4] Running parser verification test...
node test-parser-debug.js
echo.

echo [4/4] Next Steps:
echo ============================================================
echo.
echo 1. Make sure BOTH servers are running:
echo    Terminal 1: npm run dev
echo    Terminal 2: cd contabo-api ^&^& npm run dev
echo.
echo 2. Open browser: http://localhost:3000/dashboard
echo.
echo 3. Upload file: test-dna-100000-variants.txt
echo.
echo 4. Watch BOTH terminals for logs like:
echo    - [Parser] Complete: 99,999 valid variants
echo    - [ContaboClient] Done in 4.2s
echo    - [Analysis] Filtered to 456 significant variants
echo.
echo 5. Expected processing time: ~8 seconds
echo.
echo ============================================================
echo  If you see "Complete" status in UI, everything works! ✓
echo ============================================================
pause
