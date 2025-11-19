import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json();
    
    const supabase = await createClient();
    
    const { data: currentSub } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .single();
    
    if (!currentSub) {
      return NextResponse.json({ error: 'No active subscription' }, { status: 404 });
    }
    
    const currentEnd = new Date(currentSub.current_period_end);
    const newEnd = new Date(currentEnd);
    
    if (currentSub.billing_cycle === 'monthly') {
      newEnd.setMonth(newEnd.getMonth() + 1);
    } else {
      newEnd.setFullYear(newEnd.getFullYear() + 1);
    }
    
    await supabase
      .from('subscriptions')
      .update({ current_period_end: newEnd.toISOString() })
      .eq('id', currentSub.id);
    
    return NextResponse.json({ success: true, newEnd: newEnd.toISOString() });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to renew' }, { status: 500 });
  }
}
