import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('KPay webhook received:', body);
    
    const { tid, refid, statusid, statusdesc } = body;
    
    if (statusid === '01') {
      console.log('Processing successful payment:', { tid, refid });
      const { createClient } = await import('@/lib/supabase/server');
      const supabase = await createClient();
      
      const parts = refid.split('_');
      if (parts.length >= 5) {
        const planName = parts[1];
        const billingCycle = parts[2];
        const emailPart = parts.slice(3, -1).join('_').replace('_at_', '@');
        
        const { data: { users } } = await supabase.auth.admin.listUsers();
        const user = users.find(u => u.email === emailPart);
        
        if (user) {
          // Check if user has existing subscription
          const { data: existingSub } = await supabase
            .from('subscriptions')
            .select('*')
            .eq('user_id', user.id)
            .eq('status', 'active')
            .single();
          
          const startDate = new Date();
          const endDate = new Date(existingSub?.current_period_end || startDate);
          
          if (billingCycle === 'monthly') {
            endDate.setMonth(endDate.getMonth() + 1);
          } else {
            endDate.setFullYear(endDate.getFullYear() + 1);
          }
          
          if (existingSub) {
            // Renew existing subscription
            await supabase.from('subscriptions').update({
              current_period_end: endDate.toISOString(),
              payment_reference: refid,
            }).eq('id', existingSub.id);
          } else {
            // Create new subscription
            await supabase.from('subscriptions').insert({
              user_id: user.id,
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
    }
    
    return NextResponse.json({ tid, refid, reply: 'OK' });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}