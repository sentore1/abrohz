import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { email, customerName, planName, billingCycle, monthlyPrice, yearlyPrice } = await request.json();
    
    const amount = billingCycle === 'monthly' ? monthlyPrice : yearlyPrice;
    const amountInRWF = Math.round(amount * 1300);
    const refId = `4dnas_${planName}_${billingCycle}_${email.replace('@', '_at_')}_${Date.now()}`;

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
      retailerid: process.env.KPAY_RETAILER_ID || '02',
      returl: process.env.NODE_ENV === 'development' 
        ? `${process.env.NGROK_URL || request.headers.get('origin')}/api/kpay-webhook`
        : `${request.headers.get('origin')}/api/kpay-webhook`,
      redirecturl: `${request.headers.get('origin')}/success?ref=${refId}`,
      bankid: '000',
    };

    const kpayResponse = await fetch(process.env.KPAY_BASE_URL || 'https://pay.esicia.com', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${Buffer.from(`${process.env.KPAY_USERNAME}:${process.env.KPAY_PASSWORD}`).toString('base64')}`,
      },
      body: JSON.stringify(kpayRequest),
    });

    const kpayData = await kpayResponse.json();

    return NextResponse.json({ 
      success: kpayData.success === 1,
      checkoutUrl: kpayData.url,
      referenceId: refId,
      message: kpayData.reply 
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'An error occurred' }, { status: 500 });
  }
}