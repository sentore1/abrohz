import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, customerName, planName, billingCycle, monthlyPrice, yearlyPrice } = await req.json();
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const amount = billingCycle === 'monthly' ? monthlyPrice : yearlyPrice;
    const amountInRWF = Math.round(amount * 1300); // Convert USD to RWF
    const refId = `4dnas_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const kpayRequest = {
      msisdn: '250000000000',
      email,
      details: `4DNA ${planName} - ${billingCycle} subscription`,
      refid: refId,
      amount: amountInRWF,
      currency: 'RWF',
      cname: customerName,
      cnumber: refId,
      pmethod: 'cc',
      retailerid: Deno.env.get('KPAY_RETAILER_ID'),
      returl: `${Deno.env.get('SUPABASE_URL')}/functions/v1/kpay-webhook`,
      redirecturl: `${req.headers.get('origin')}/success?ref=${refId}`,
      bankid: '000',
    };

    const kpayResponse = await fetch(Deno.env.get('KPAY_BASE_URL') || 'https://pay.esicia.com', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${btoa(`${Deno.env.get('KPAY_USERNAME')}:${Deno.env.get('KPAY_PASSWORD')}`)}`,
      },
      body: JSON.stringify(kpayRequest),
    });

    const kpayData = await kpayResponse.json();

    // Store payment intent in database
    await supabase.from('payment_intents').insert({
      reference_id: refId,
      kpay_tid: kpayData.tid,
      email,
      customer_name: customerName,
      plan_name: planName,
      billing_cycle: billingCycle,
      amount_usd: amount,
      amount_rwf: amountInRWF,
      status: 'pending',
      created_at: new Date().toISOString(),
    });

    return new Response(
      JSON.stringify({ 
        success: kpayData.success === 1,
        checkoutUrl: kpayData.url,
        referenceId: refId,
        message: kpayData.reply 
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});