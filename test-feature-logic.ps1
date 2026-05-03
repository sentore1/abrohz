# Test Feature Access Logic
# Simulates what happens when users try to access features

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Feature Access Logic Test" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Define feature access rules (from src/utils/feature-access.ts)
$FEATURE_ACCESS = @{
    'Basic' = @(
        'dna_upload', 'dashboard', 'dna_results', 'genetic_map', 'settings',
        'drug_response', 'reproductive_health', 'exercise_genomics',
        'environmental_sensitivity', 'longevity_aging', 'food_sensitivities'
    )
    'Premium' = @(
        'dna_upload', 'dashboard', 'dna_results', 'genetic_map', 'analytics',
        'playground', 'settings', 'fitness_recommendations', 'nutrition_advice',
        'drug_response', 'reproductive_health', 'exercise_genomics',
        'environmental_sensitivity', 'longevity_aging', 'food_sensitivities',
        'ancestry_full', 'pdf_download'
    )
    'Enterprise' = @(
        'dna_upload', 'dashboard', 'dna_results', 'genetic_map', 'analytics',
        'playground', 'settings', 'experiments', 'comparison', 'templates',
        'fitness_recommendations', 'nutrition_advice', 'drug_response',
        'reproductive_health', 'exercise_genomics', 'environmental_sensitivity',
        'longevity_aging', 'food_sensitivities', 'ancestry_full', 'pdf_download',
        'community_access'
    )
}

# Test features
$testFeatures = @(
    @{ name = 'dashboard'; route = '/dashboard' },
    @{ name = 'dna_results'; route = '/dashboard/results' },
    @{ name = 'genetic_map'; route = '/dashboard/map' },
    @{ name = 'analytics'; route = '/dashboard/analytics' },
    @{ name = 'playground'; route = '/dashboard/dna-playground' },
    @{ name = 'experiments'; route = '/dashboard/experiments' },
    @{ name = 'comparison'; route = '/dashboard/comparison' },
    @{ name = 'templates'; route = '/dashboard/templates' }
)

function Test-FeatureAccess {
    param($plan, $feature)
    return $FEATURE_ACCESS[$plan] -contains $feature
}

# Test each plan
foreach ($plan in @('Basic', 'Premium', 'Enterprise')) {
    Write-Host "Plan: $plan" -ForegroundColor Yellow
    Write-Host ("=" * 50) -ForegroundColor Gray
    
    foreach ($feature in $testFeatures) {
        $hasAccess = Test-FeatureAccess -plan $plan -feature $feature.name
        $icon = if ($hasAccess) { "[OK]" } else { "[LOCK]" }
        $color = if ($hasAccess) { "Green" } else { "Red" }
        
        Write-Host "  $icon $($feature.route.PadRight(30)) " -NoNewline
        Write-Host $(if ($hasAccess) { "ALLOWED" } else { "LOCKED" }) -ForegroundColor $color
    }
    
    Write-Host ""
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Real User Test" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Test with real users from database
$SUPABASE_URL = "https://hxasxwcbatbhjzqhauxl.supabase.co"
$SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4YXN4d2NiYXRiaGp6cWhhdXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzODg5MywiZXhwIjoyMDU4NTE0ODkzfQ.Ucs0ZZkl289riUXcYpR4NnhdsHwLT6s4YZkkg5RrR8o"

$headers = @{
    "apikey" = $SUPABASE_KEY
    "Authorization" = "Bearer $SUPABASE_KEY"
}

$url = "$SUPABASE_URL/rest/v1/subscriptions?select=user_id,plan_name,status&status=eq.active&limit=3"

try {
    $users = Invoke-RestMethod -Uri $url -Method Get -Headers $headers
    
    foreach ($user in $users) {
        $userId = $user.user_id.Substring(0, 8)
        $plan = $user.plan_name
        
        Write-Host "User: $userId... (Plan: $plan)" -ForegroundColor Cyan
        
        # Test key features
        $keyFeatures = @('analytics', 'playground', 'experiments')
        foreach ($feat in $keyFeatures) {
            $hasAccess = Test-FeatureAccess -plan $plan -feature $feat
            $icon = if ($hasAccess) { "[OK]" } else { "[LOCK]" }
            $color = if ($hasAccess) { "Green" } else { "Yellow" }
            
            Write-Host "  $icon $feat" -ForegroundColor $color
        }
        Write-Host ""
    }
    
} catch {
    Write-Host "Could not fetch real users: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Test Complete" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Summary:" -ForegroundColor Yellow
Write-Host "  - Basic: Core features only" -ForegroundColor White
Write-Host "  - Premium: Core + Analytics + Playground" -ForegroundColor White
Write-Host "  - Enterprise: All features unlocked" -ForegroundColor White
Write-Host ""
