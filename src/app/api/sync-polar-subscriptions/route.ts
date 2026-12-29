import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { polarService } from '@/lib/polar';
import { SubscriptionService } from '@/lib/subscription';

/**
 * Manual Sync Endpoint
 * Fetches all subscriptions from Polar and syncs them to Supabase
 * Use this if webhooks failed or subscriptions were created before webhook setup
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check if user is authenticated
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    console.log('Starting Polar subscription sync for user:', user.id, 'email:', user.email);

    // Fetch subscription directly by email   faster and handles >100 subscriptions
    const sub = await polarService.getSubscriptionByEmail(user.email!);

    if (!sub) {
      return NextResponse.json({
        success: false,
        message: `No active subscription found for email: ${user.email}`,
        hint: 'Make sure the email in Polar matches your account email',
      });
    }

    console.log('Found Polar subscription:', {
      id: sub.id,
      status: sub.status,
      productName: sub.product?.name,
    });

    // Extract dates   Polar returns ISO strings
    const currentPeriodStart = sub.currentPeriodStart || sub.current_period_start;
    const currentPeriodEnd = sub.currentPeriodEnd || sub.current_period_end;

    if (!currentPeriodEnd) {
      return NextResponse.json({
        success: false,
        message: 'Subscription found but missing period end date',
        details: 'Contact support if this persists',
      });
    }

    await SubscriptionService.handleSubscriptionChange({
      id: sub.id,
      customer_id: sub.customer?.id || sub.customerId,
      product_id: sub.product?.id || sub.productId,
      price_id: sub.price?.id || sub.priceId,
      status: sub.status,
      current_period_start: currentPeriodStart,
      current_period_end: currentPeriodEnd,
      cancel_at_period_end: sub.cancelAtPeriodEnd || sub.cancel_at_period_end || false,
      recurring_interval: sub.price?.recurringInterval || sub.recurringInterval || 'month',
      amount: sub.price?.priceAmount || sub.amount || 0,
      currency: sub.price?.priceCurrency || sub.currency || 'usd',
      metadata: {
        userId: user.id,
        planName: sub.product?.name || 'Unknown',
      },
    });

    const syncedCount = 1;
    const userSubscription = sub;

    return NextResponse.json({
      success: true,
      message: 'Subscription synced successfully',
      synced: syncedCount,
      subscription: {
        id: userSubscription?.id,
        status: userSubscription?.status,
        plan: userSubscription?.product?.name,
      },
    });
  } catch (error) {
    console.error('Sync error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return NextResponse.json(
      { 
        error: 'Failed to sync subscriptions',
        details: errorMessage,
      },
      { status: 500 }
    );
  }
}
