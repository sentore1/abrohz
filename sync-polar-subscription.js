/**
 * Manually sync Polar subscription to database
 * Run with: node sync-polar-subscription.js
 */

const { createClient } = require('@supabase/supabase-js');

// Supabase credentials
const SUPABASE_URL = 'https://hxasxwcbatbhjzqhauxl.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4YXN4d2NiYXRiaGp6cWhhdXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzODg5MywiZXhwIjoyMDU4NTE0ODkzfQ.Ucs0ZZkl289riUXcYpR4NnhdsHwLT6s4YZkkg5RrR8o';

// Polar credentials
const POLAR_ACCESS_TOKEN = 'polar_oat_c0VNTTEs99K7wBtlA09FJnSKAe7JK9Geao3dI0kovHE';
const POLAR_API_URL = 'https://sandbox-api.polar.sh/v1';

const testEmail = 'vrraifuture@gmail.com';
const userId = 'd6ceeed9-735d-4cac-a4e3-d59dc83a9e49';

async function syncPolarSubscription() {
  console.log('='.repeat(60));
  console.log('SYNCING POLAR SUBSCRIPTION TO DATABASE');
  console.log('='.repeat(60));
  console.log();

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  try {
    // Get subscription from Polar
    console.log('Fetching subscription from Polar...');
    const response = await fetch(`${POLAR_API_URL}/subscriptions?customer_email=${encodeURIComponent(testEmail)}`, {
      headers: {
        'Authorization': `Bearer ${POLAR_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.error('❌ Failed to fetch from Polar:', response.status);
      return;
    }

    const data = await response.json();
    const polarSub = data.items?.[0];

    if (!polarSub) {
      console.log('❌ No subscription found in Polar');
      return;
    }

    console.log('✅ Found Polar subscription:', polarSub.id);
    console.log();

    // Get product name
    console.log('Fetching product details...');
    const productResponse = await fetch(`${POLAR_API_URL}/products/${polarSub.product_id}`, {
      headers: {
        'Authorization': `Bearer ${POLAR_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });

    let productName = 'Basic';
    if (productResponse.ok) {
      const product = await productResponse.json();
      productName = product.name || 'Basic';
      console.log('✅ Product name:', productName);
    }
    console.log();

    // Parse dates
    const currentPeriodEnd = new Date(polarSub.current_period_end);
    const currentPeriodStart = new Date(polarSub.started_at || polarSub.created_at);

    // Prepare subscription data
    const subscriptionData = {
      user_id: userId,
      stripe_id: polarSub.id,
      customer_id: polarSub.customer_id,
      price_id: polarSub.price_id,
      plan_name: productName,
      status: polarSub.status === 'trialing' ? 'active' : polarSub.status,
      current_period_start: Math.floor(currentPeriodStart.getTime() / 1000),
      current_period_end: Math.floor(currentPeriodEnd.getTime() / 1000),
      cancel_at_period_end: false,
      interval: polarSub.recurring_interval || 'month',
      amount: polarSub.amount || 0,
      currency: polarSub.currency || 'usd',
      metadata: {
        polar_subscription_id: polarSub.id,
        synced_at: new Date().toISOString(),
      },
      updated_at: new Date().toISOString(),
    };

    console.log('Subscription data to insert:');
    console.log('- Polar ID:', subscriptionData.stripe_id);
    console.log('- Plan:', subscriptionData.plan_name);
    console.log('- Status:', subscriptionData.status);
    console.log('- Amount:', subscriptionData.amount / 100, subscriptionData.currency.toUpperCase());
    console.log('- Period End:', currentPeriodEnd.toLocaleString());
    console.log();

    // Check if subscription already exists
    const { data: existing } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('stripe_id', polarSub.id)
      .single();

    if (existing) {
      console.log('Updating existing subscription...');
      const { error } = await supabase
        .from('subscriptions')
        .update(subscriptionData)
        .eq('stripe_id', polarSub.id);

      if (error) {
        console.error('❌ Error updating:', error);
      } else {
        console.log('✅ Subscription updated successfully!');
      }
    } else {
      console.log('Creating new subscription...');
      const { error } = await supabase
        .from('subscriptions')
        .insert({
          ...subscriptionData,
          created_at: new Date().toISOString(),
        });

      if (error) {
        console.error('❌ Error inserting:', error);
      } else {
        console.log('✅ Subscription created successfully!');
      }
    }

    console.log();
    console.log('='.repeat(60));
    console.log('✅ SYNC COMPLETE!');
    console.log('User can now access the dashboard');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

syncPolarSubscription();
