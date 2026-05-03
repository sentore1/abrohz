/**
 * Check webhook logs to see if Polar sent any webhooks
 * Run with: node check-webhook-logs.js
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://hxasxwcbatbhjzqhauxl.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4YXN4d2NiYXRiaGp6cWhhdXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjkzODg5MywiZXhwIjoyMDU4NTE0ODkzfQ.Ucs0ZZkl289riUXcYpR4NnhdsHwLT6s4YZkkg5RrR8o';

const userId = 'd6ceeed9-735d-4cac-a4e3-d59dc83a9e49';
const polarSubId = '70c0c634-e434-4ca3-b7e1-ef2fd5045deb';

async function checkWebhookLogs() {
  console.log('='.repeat(60));
  console.log('CHECKING WEBHOOK LOGS');
  console.log('='.repeat(60));
  console.log();

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  try {
    // Check if webhook_events table exists and has data
    console.log('Checking webhook_events table...');
    const { data: webhooks, error } = await supabase
      .from('webhook_events')
      .select('*')
      .eq('type', 'polar')
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) {
      console.log('❌ Error querying webhook_events:', error.message);
      console.log('   Table might not exist or have wrong permissions');
    } else if (!webhooks || webhooks.length === 0) {
      console.log('❌ No webhook events found');
      console.log('   This means:');
      console.log('   1. Webhook URL not configured in Polar Dashboard');
      console.log('   2. OR Polar is not sending webhooks');
      console.log('   3. OR webhooks are being blocked');
    } else {
      console.log(`✅ Found ${webhooks.length} webhook events:`);
      console.log();
      
      webhooks.forEach((webhook, index) => {
        console.log(`Webhook ${index + 1}:`);
        console.log('  Event Type:', webhook.event_type);
        console.log('  Created:', new Date(webhook.created_at).toLocaleString());
        console.log('  Data:', JSON.stringify(webhook.data, null, 2).substring(0, 200) + '...');
        console.log();
      });

      // Check for subscription-related webhooks
      const subWebhooks = webhooks.filter(w => 
        w.event_type?.includes('subscription') || 
        w.data?.id === polarSubId ||
        w.data?.data?.id === polarSubId
      );

      if (subWebhooks.length > 0) {
        console.log(`✅ Found ${subWebhooks.length} webhooks for this subscription`);
      } else {
        console.log('❌ No webhooks found for subscription:', polarSubId);
      }
    }

    console.log();
    console.log('='.repeat(60));
    console.log('DIAGNOSIS:');
    console.log('='.repeat(60));
    
    if (!webhooks || webhooks.length === 0) {
      console.log('❌ WEBHOOK NOT CONFIGURED');
      console.log();
      console.log('To fix this:');
      console.log('1. Go to Polar Dashboard: https://sandbox.polar.sh/dashboard');
      console.log('2. Navigate to Settings → Webhooks');
      console.log('3. Add webhook URL: http://localhost:3000/api/polar-webhook');
      console.log('   (For production: https://yourdomain.com/api/polar-webhook)');
      console.log('4. Copy the webhook secret and add to .env.local:');
      console.log('   POLAR_WEBHOOK_SECRET=polar_whs_...');
      console.log('5. Test the webhook from Polar Dashboard');
    } else {
      console.log('✅ Webhooks are being received');
      console.log('   The issue might be in webhook processing logic');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

checkWebhookLogs();
