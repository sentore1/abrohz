# Test Active Subscriptions
# Check which users have active subscriptions and their plan names

$SUPABASE_URL = "https://hxasxwcbatbhjzqhauxl.supabase.co"
$SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4YXN4d2NiYXRiaGp6cWhhdXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzODg5MywiZXhwIjoyMDU4NTE0ODkzfQ.Ucs0ZZkl289riUXcYpR4NnhdsHwLT6s4YZkkg5RrR8o"

$headers = @{
    "apikey" = $SUPABASE_KEY
    "Authorization" = "Bearer $SUPABASE_KEY"
    "Content-Type" = "application/json"
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Active Subscriptions Report" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Get active subscriptions
$url = "$SUPABASE_URL/rest/v1/subscriptions?select=user_id,plan_name,status,billing_cycle,current_period_end&status=eq.active"

try {
    $active = Invoke-RestMethod -Uri $url -Method Get -Headers $headers
    
    Write-Host "Active Subscriptions: $($active.Count)" -ForegroundColor Green
    Write-Host ""
    
    if ($active.Count -eq 0) {
        Write-Host "⚠️  No active subscriptions found" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "This means:" -ForegroundColor Yellow
        Write-Host "  - All users will see locked features" -ForegroundColor Yellow
        Write-Host "  - Feature access system won't work until users subscribe" -ForegroundColor Yellow
    } else {
        foreach ($sub in $active) {
            $planName = if ($sub.plan_name) { $sub.plan_name } else { "⚠️  NULL (NO ACCESS)" }
            $billing = if ($sub.billing_cycle) { $sub.billing_cycle } else { "N/A" }
            
            Write-Host "User: $($sub.user_id)" -ForegroundColor White
            Write-Host "  Plan: $planName" -ForegroundColor $(if ($sub.plan_name) { "Green" } else { "Red" })
            Write-Host "  Billing: $billing" -ForegroundColor White
            Write-Host "  Status: $($sub.status)" -ForegroundColor Green
            Write-Host ""
        }
    }
    
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "All Subscriptions (including canceled)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Get all subscriptions
$urlAll = "$SUPABASE_URL/rest/v1/subscriptions?select=status,plan_name&limit=100"

try {
    $all = Invoke-RestMethod -Uri $urlAll -Method Get -Headers $headers
    
    # Count by status
    $statusCounts = $all | Group-Object -Property status | Select-Object Name, Count
    
    Write-Host "Total Subscriptions: $($all.Count)" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "By Status:" -ForegroundColor Yellow
    foreach ($status in $statusCounts) {
        Write-Host "  $($status.Name): $($status.Count)" -ForegroundColor White
    }
    
    Write-Host ""
    
    # Count by plan
    $planCounts = $all | Group-Object -Property plan_name | Select-Object Name, Count
    Write-Host "By Plan:" -ForegroundColor Yellow
    foreach ($plan in $planCounts) {
        $planDisplay = if ($plan.Name) { $plan.Name } else { "NULL (No Plan Set)" }
        $countValue = $plan.Count
        Write-Host "  ${planDisplay}: $countValue" -ForegroundColor White
    }
    
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Summary" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

if ($active.Count -eq 0) {
    Write-Host "⚠️  WARNING: No active subscriptions" -ForegroundColor Yellow
    Write-Host "Feature access will not work for any users" -ForegroundColor Yellow
} elseif ($active | Where-Object { -not $_.plan_name }) {
    Write-Host "⚠️  WARNING: Some active subscriptions have NULL plan_name" -ForegroundColor Yellow
    Write-Host "These users will not have access to any features" -ForegroundColor Yellow
} else {
    Write-Host "✅ All active subscriptions have plan names" -ForegroundColor Green
    Write-Host "Feature access system is working correctly" -ForegroundColor Green
}

Write-Host ""
