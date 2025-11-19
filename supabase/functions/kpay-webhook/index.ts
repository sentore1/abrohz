import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const webhookData = await req.json();
    const { tid, refid, statusid, statusdesc } = webhookData;

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get payment intent
    const { data: paymentIntent } = await supabase
      .from('payment_intents')
      .select('*')
      .eq('reference_id', refid)
      .single();

    if (!paymentIntent) {
      return new Response(JSON.stringify({ error: 'Payment intent not found' }), { status: 404 });
    }

    const isSuccessful = statusid === '01';
    const newStatus = isSuccessful ? 'completed' : 'failed';

    // Update payment intent
    await supabase
      .from('payment_intents')
      .update({
        status: newStatus,
        kpay_status_id: statusid,
        kpay_status_desc: statusdesc,
        updated_at: new Date().toISOString(),
      })
      .eq('reference_id', refid);

    if (isSuccessful) {
      // Get user by email
      const { data: user } = await supabase.auth.admin.getUserByEmail(paymentIntent.email);
      
      if (user) {
        // Calculate subscription end date
        const startDate = new Date();
        const endDate = new Date();
        if (paymentIntent.billing_cycle === 'monthly') {
          endDate.setMonth(endDate.getMonth() + 1);
        } else {
          endDate.setFullYear(endDate.getFullYear() + 1);
        }

        // Create or update subscription
        await supabase
          .from('subscriptions')
          .upsert({
            user_id: user.user.id,
            plan_name: paymentIntent.plan_name,
            billing_cycle: paymentIntent.billing_cycle,
            status: 'active',
            current_period_start: startDate.toISOString(),
            current_period_end: endDate.toISOString(),
            amount_usd: paymentIntent.amount_usd,
            amount_rwf: paymentIntent.amount_rwf,
            payment_reference: refid,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
      }
    }

    // Return expected response format
    return new Response(
      JSON.stringify({
        tid,
        refid,
        reply: 'OK'
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
});