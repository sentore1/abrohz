import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { polarService } from '@/lib/polar';
import { SUPERADMIN_EMAIL } from '@/lib/admin';

/**
 * Force create subscription directly in database
 * Usage: POST /api/admin/force-create-subscription
 * Body: { "email": "user@example.com" }
 */
export async function POST(request: NextRequest) {
  try {
    // ── Superadmin guard ────────────────────────────────────
    const supabase = await createClient();
    const { data: { user: caller } } = await supabase.auth.getUser();
    if (!caller || caller.email?.toLowerCase() !== SUPERADMIN_EMAIL.toLowerCase()) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    // ───────────────────────────────────────────────────────
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Find user
    const { data: users } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .limit(1);

    if (!users || users.length === 0) {
      return NextResponse.json(
        { error: `User not found: ${email}` },
        { status: 404 }
      );
    }

    const targetUser = users[0];

    // Fetch subscriptions from Polar
    const subscriptions = await polarService.listSubscriptions();
    
    // Find user's subscription
    const userSub = subscriptions?.find((sub: any) => {
      const customerEmail = sub.customer?.email || sub.customerEmail;
      return customerEmail && customerEmail.toLowerCase() === email.toLowerCase();
    });

    if (!userSub) {
      return NextResponse.json(
        { error: `No subscription found in Polar for: ${email}` },
        { status: 404 }
      );
    }

    // Parse dates
    let startDate = userSub.currentPeriodStart || userSub.current_period_start;
    let endDate = userSub.currentPeriodEnd || userSub.current_period_end;

    if (typeof startDate === 'string') {
      startDate = new Date(startDate);
    }
    if (typeof endDate === 'string') {
      endDate = new Date(endDate);
    }

    const startTimestamp = Math.floor(startDate.getTime() / 1000);
    const endTimestamp = Math.floor(endDate.getTime() / 1000);

    // Direct insert
    const subscriptionData = {
      user_id: targetUser.user_id,
      stripe_id: userSub.id,
      customer_id: userSub.customer?.id || userSub.customerId,
      price_id: userSub.price?.id || userSub.priceId,
      plan_name: userSub.product?.name || 'Basic',
      status: userSub.status,
      current_period_start: startTimestamp,
      current_period_end: endTimestamp,
      cancel_at_period_end: false,
      interval: userSub.price?.recurringInterval || 'month',
      amount: userSub.price?.priceAmount || 0,
      currency: userSub.price?.priceCurrency || 'usd',
      metadata: {
        planName: userSub.product?.name || 'Basic',
      },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    console.log('Inserting subscription:', subscriptionData);

    const { data: inserted, error: insertError } = await supabase
      .from('subscriptions')
      .insert(subscriptionData)
      .select()
      .single();

    if (insertError) {
      console.error('Insert error:', insertError);
      return NextResponse.json(
        { 
          error: 'Failed to insert subscription',
          details: insertError.message,
          code: insertError.code,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Subscription created successfully',
      subscription: inserted,
    });
  } catch (error) {
    console.error('Force create error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to create subscription',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
