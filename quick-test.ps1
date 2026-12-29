# Quick System Test for 4DNA

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " 4DNA System Test - Quick Verification" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check test file
if (Test-Path "test-dna-1000-variants.txt") {
    Write-Host "[1/4] ✓ Test file exists: test-dna-1000-variants.txt" -ForegroundColor Green
} else {
    Write-Host "[1/4] Generating 1000 variant test file..." -ForegroundColor Yellow
    node test-large-file-upload.js 1000
}
Write-Host ""

# Step 2: Check servers
Write-Host "[2/4] Checking servers..." -ForegroundColor Yellow

try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 2 -UseBasicParsing -ErrorAction SilentlyContinue
    Write-Host "  ✓ Main app is running (http://localhost:3000)" -ForegroundColor Green
    $mainAppRunning = $true
} catch {
    Write-Host "  ✗ Main app is NOT running" -ForegroundColor Red
    Write-Host "    Start with: npm run dev" -ForegroundColor Yellow
    $mainAppRunning = $false
}

try {
    $response = Invoke-WebRequest -Uri "http://localhost:3002/api/health" -TimeoutSec 2 -UseBasicParsing -ErrorAction SilentlyContinue
    Write-Host "  ✓ Contabo API is running (http://localhost:3002)" -ForegroundColor Green
    $contaboRunning = $true
} catch {
    Write-Host "  ✗ Contabo API is NOT running" -ForegroundColor Red
    Write-Host "    Start with: cd contabo-api; npm run dev" -ForegroundColor Yellow
    $contaboRunning = $false
}
Write-Host ""

# Step 3: Parser test
Write-Host "[3/4] Testing parser..." -ForegroundColor Yellow
node test-parser-debug.js | Select-String -Pattern "✅|✓|Parser logic"
Write-Host ""

# Step 4: Instructions
Write-Host "[4/4] READY TO TEST!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

if ($mainAppRunning -and $contaboRunning) {
    Write-Host "✓ All systems ready!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Test Steps:" -ForegroundColor White
    Write-Host "  1. Open: http://localhost:3000/dashboard" -ForegroundColor Cyan
    Write-Host "  2. Click upload button" -ForegroundColor White
    Write-Host "  3. Select: test-dna-1000-variants.txt" -ForegroundColor Cyan
    Write-Host "  4. Watch BOTH terminal windows for logs" -ForegroundColor White
    Write-Host ""
    Write-Host "Expected Logs (Main Terminal):" -ForegroundColor Yellow
    Write-Host "  [Parser] Complete: 999 valid variants" -ForegroundColor Gray
    Write-Host "  [ContaboClient] Done in X.Xs   XXX results" -ForegroundColor Gray
    Write-Host "  [Analysis] Complete   999 variants processed" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Expected Results in Browser:" -ForegroundColor Yellow
    Write-Host "  Total Variants: 999" -ForegroundColor Gray
    Write-Host "  Found in Database: about 650 (65%)" -ForegroundColor Gray
    Write-Host "  Displayed: 50-150 significant variants" -ForegroundColor Gray
    Write-Host ""
} else {
    Write-Host "⚠ Please start the missing servers:" -ForegroundColor Yellow
    Write-Host ""
    if (-not $mainAppRunning) {
        Write-Host "Terminal 1:" -ForegroundColor Cyan
        Write-Host "  npm run dev" -ForegroundColor White
        Write-Host ""
    }
    if (-not $contaboRunning) {
        Write-Host "Terminal 2:" -ForegroundColor Cyan
        Write-Host "  cd contabo-api" -ForegroundColor White
        Write-Host "  npm run dev" -ForegroundColor White
        Write-Host ""
    }
    Write-Host "Then run this script again: .\quick-test.ps1" -ForegroundColor Yellow
    Write-Host ""
}

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# Optional: Open browser
if ($mainAppRunning -and $contaboRunning) {
    $openBrowser = Read-Host "Open browser now? (y/n)"
    if ($openBrowser -eq 'y') {
        Start-Process "http://localhost:3000/dashboard"
    }
}
