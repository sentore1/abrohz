# Feature Access Test Script (PowerShell)
# Tests if plan_name column exists in subscriptions table

$SUPABASE_URL = "https://hxasxwcbatbhjzqhauxl.supabase.co"
$SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4YXN4d2NiYXRiaGp6cWhhdXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzODg5MywiZXhwIjoyMDU4NTE0ODkzfQ.Ucs0ZZkl289riUXcYpR4NnhdsHwLT6s4YZkkg5RrR8o"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Feature Access System Test" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Testing if plan_name column exists..." -ForegroundColor Yellow
Write-Host ""

# Test: Try to select plan_name from subscriptions
$headers = @{
    "apikey" = $SUPABASE_KEY
    "Authorization" = "Bearer $SUPABASE_KEY"
    "Content-Type" = "application/json"
}

$url = "$SUPABASE_URL/rest/v1/subscriptions?select=user_id,plan_name,status,billing_cycle&limit=10"

try {
    $response = Invoke-RestMethod -Uri $url -Method Get -Headers $headers
    
    Write-Host "✅ SUCCESS: plan_name column EXISTS!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Found $($response.Count) subscription(s):" -ForegroundColor Cyan
    Write-Host ""
    
    if ($response.Count -eq 0) {
        Write-Host "⚠️  No subscriptions found in database" -ForegroundColor Yellow
        Write-Host "This is normal if no users have subscribed yet" -ForegroundColor Yellow
    } else {
        foreach ($sub in $response) {
            $planName = if ($sub.plan_name) { $sub.plan_name } else { "NULL" }
            $status = if ($sub.status) { $sub.status } else { "unknown" }
            $billing = if ($sub.billing_cycle) { $sub.billing_cycle } else { "N/A" }
            
            Write-Host "  User ID: $($sub.user_id)" -ForegroundColor White
            Write-Host "  Plan: $planName" -ForegroundColor $(if ($planName -eq "NULL") { "Red" } else { "Green" })
            Write-Host "  Status: $status" -ForegroundColor White
            Write-Host "  Billing: $billing" -ForegroundColor White
            Write-Host ""
        }
    }
    
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "RESULT: Feature access system is READY ✅" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Cyan
    
} catch {
    $errorMessage = $_.Exception.Message
    
    if ($errorMessage -match "does not exist" -or $errorMessage -match "plan_name") {
        Write-Host "❌ FAILED: plan_name column DOES NOT EXIST" -ForegroundColor Red
        Write-Host ""
        Write-Host "Error: $errorMessage" -ForegroundColor Red
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Yellow
        Write-Host "ACTION REQUIRED - Run this SQL:" -ForegroundColor Yellow
        Write-Host "========================================" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "ALTER TABLE subscriptions ADD COLUMN plan_name TEXT;" -ForegroundColor White
        Write-Host "CREATE INDEX idx_subscriptions_plan_name ON subscriptions(plan_name);" -ForegroundColor White
        Write-Host "UPDATE subscriptions SET plan_name = 'Basic' WHERE status = 'active';" -ForegroundColor White
        Write-Host ""
        Write-Host "Or run the migration file:" -ForegroundColor Yellow
        Write-Host "supabase/migrations/20260504_add_plan_name_to_subscriptions.sql" -ForegroundColor White
    } else {
        Write-Host "❌ ERROR: $errorMessage" -ForegroundColor Red
    }
}

Write-Host ""
