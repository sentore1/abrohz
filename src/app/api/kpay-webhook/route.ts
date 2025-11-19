import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('KPay webhook received:', body);
    
    const { tid, refid, statusid, statusdesc } = body;
    
    if (statusid === '01') { // Successful payment
      console.log('Processing successful payment:', { tid, refid });
      const { createClient } = await import('@/lib/supabase/server');
      const supabase = await createClient();
      
      // Extract info from refid (format: 4dnas_planName_billingCycle_email_at_domain_timestamp)
      const parts = refid.split('_');
      if (parts.length >= 5) {
        const planName = parts[1];
        const billingCycle = parts[2];
        const emailPart = parts.slice(3, -1).join('_').replace('_at_', '@');
        
        const { data: user } = await supabase.auth.admin.getUserByEmail(emailPart);
        
        if (user?.user) {
          const startDate = new Date();
          const endDate = new Date();
          if (billingCycle === 'monthly') {
            endDate.setMonth(endDate.getMonth() + 1);
          } else {
            endDate.setFullYear(endDate.getFullYear() + 1);
          }
          
          await supabase.from('subscriptions').insert({
            user_id: user.user.id,
            plan_name: planName,
            billing_cycle: billingCycle,
            status: 'active',
            current_period_start: startDate.toISOString(),
            current_period_end: endDate.toISOString(),
            payment_reference: refid,
          });
        }
      }
    }
    
    return NextResponse.json({ tid, refid, reply: 'OK' });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}