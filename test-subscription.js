/**
 * Test script to check user subscription status
 * Run with: node test-subscription.js
 */

const { createClient } = require('@supabase/supabase-js');

// Supabase credentials from .env.local
const SUPABASE_URL = 'https://hxasxwcbatbhjzqhauxl.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4YXN4d2NiYXRiaGp6cWhhdXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzODg5MywiZXhwIjoyMDU4NTE0ODkzfQ.Ucs0ZZkl289riUXcYpR4NnhdsHwLT6s4YZkkg5RrR8o';

// Polar credentials
const POLAR_ACCESS_TOKEN = 'polar_oat_c0VNTTEs99K7wBtlA09FJnSKAe7JK9Geao3dI0kovHE';
const POLAR_API_URL = 'https://sandbox-api.polar.sh/v1';

const testEmail = 'vrraifuture@gmail.com';

async function testUserSubscription() {
  console.log('='.repeat(60));
  console.log('TESTING SUBSCRIPTION FOR:', testEmail);
  console.log('='.repeat(60));
  console.log();

  // Initialize Supabase client
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  try {
    // STEP 1: Find user by email
    console.log('STEP 1: Finding user in Supabase Auth...');
    const { data: { users }, error: userError } = await supabase.auth.admin.listUsers();
    
    if (userError) {
      console.error('❌ Error fetching users:', userError);
      return;
    }

    const user = users.find(u => u.email === testEmail);
    
    if (!user) {
      console.log('❌ User not found in Supabase Auth');
      console.log('   This user needs to sign up first');
      return;
    }

    console.log('✅ User found!');
    console.log('   User ID:', user.id);
    console.log('   Email:', user.email);
    console.log('   Created:', user.created_at);
    console.log();

    // STEP 2: Check subscriptions table
    console.log('STEP 2: Checking subscriptions table...');
    const { data: subscriptions, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id);

    if (subError) {
      console.error('❌ Error fetching subscriptions:', subError);
    } else if (!subscriptions || subscriptions.length === 0) {
      console.log('❌ No subscriptions found in database');
      console.log('   User has NOT subscribed yet');
    } else {
      console.log(`✅ Found ${subscriptions.length} subscription(s):`);
      subscriptions.forEach((sub, index) => {
        console.log(`\n   Subscription ${index + 1}:`);
        console.log('   - ID:', sub.id);
        console.log('   - Polar ID:', sub.stripe_id);
        console.log('   - Plan:', sub.plan_name);
        console.log('   - Status:', sub.status);
        console.log('   - Amount:', sub.amount / 100, sub.currency?.toUpperCase());
        console.log('   - Interval:', sub.interval);
        console.log('   - Period Start:', new Date(sub.current_period_start * 1000).toLocaleString());
        console.log('   - Period End:', new Date(sub.current_period_end * 1000).toLocaleString());
        console.log('   - Is Active:', sub.status === 'active' && new Date(sub.current_period_end * 1000) > new Date() ? '✅ YES' : '❌ NO');
        console.log('   - Cancel at End:', sub.cancel_at_period_end ? 'Yes' : 'No');
      });
    }
    console.log();

    // STEP 3: Check Polar API
    console.log('STEP 3: Checking Polar API for subscriptions...');
    try {
      const response = await fetch(`${POLAR_API_URL}/subscriptions?customer_email=${encodeURIComponent(testEmail)}`, {
        headers: {
          'Authorization': `Bearer ${POLAR_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        console.log('❌ Polar API error:', response.status, response.statusText);
      } else {
        const data = await response.json();
        const polarSubs = data.items || [];

        if (polarSubs.length === 0) {
          console.log('❌ No subscriptions found in Polar');
          console.log('   User has NOT subscribed through Polar');
        } else {
          console.log(`✅ Found ${polarSubs.length} subscription(s) in Polar:`);
          polarSubs.forEach((sub, index) => {
            console.log(`\n   Polar Subscription ${index + 1}:`);
            console.log('   - ID:', sub.id);
            console.log('   - Status:', sub.status);
            console.log('   - Product ID:', sub.product_id);
            console.log('   - Customer ID:', sub.customer_id);
            console.log('   - Amount:', sub.amount);
            console.log('   - Currency:', sub.currency);
            console.log('   - Current Period End:', sub.current_period_end);
          });
        }
      }
    } catch (polarError) {
      console.error('❌ Error checking Polar API:', polarError.message);
    }
    console.log();

    // STEP 4: Final verdict
    console.log('='.repeat(60));
    console.log('FINAL VERDICT:');
    console.log('='.repeat(60));
    
    const hasActiveSubscription = subscriptions && subscriptions.some(
      sub => sub.status === 'active' && new Date(sub.current_period_end * 1000) > new Date()
    );

    if (hasActiveSubscription) {
      console.log('✅ User CAN access dashboard');
      console.log('   Reason: Active subscription found in database');
    } else {
      console.log('❌ User CANNOT access dashboard');
      console.log('   Reason: No active subscription in database');
      console.log('   Will be redirected to: /pricing');
    }
    console.log();

    // STEP 5: How the system checks
    console.log('='.repeat(60));
    console.log('HOW THE SYSTEM CHECKS:');
    console.log('='.repeat(60));
    console.log('1. User tries to access /dashboard');
    console.log('2. SubscriptionCheck component runs');
    console.log('3. Queries database:');
    console.log('   SELECT * FROM subscriptions');
    console.log(`   WHERE user_id = '${user.id}'`);
    console.log('   AND status = \'active\'');
    console.log('   ORDER BY created_at DESC');
    console.log('   LIMIT 1');
    console.log('4. If found and not expired → Allow access');
    console.log('5. If not found or expired → Redirect to /pricing');
    console.log();

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

// Run the test
testUserSubscription();
