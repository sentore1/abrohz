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

    console.log('Starting Polar subscription sync for user:', user.id);

    // Fetch all subscriptions from Polar
    const subscriptions = await polarService.listSubscriptions();
    
    console.log(`Found ${subscriptions?.length || 0} subscriptions in Polar`);

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No subscriptions found in Polar',
        synced: 0,
      });
    }

    let syncedCount = 0;
    let userSubscription = null;

    // Find subscription for current user by email
    for (const sub of subscriptions) {
      const customerEmail = sub.customer?.email || sub.customerEmail;
      
      console.log('Checking subscription:', {
        id: sub.id,
        customerEmail,
        userEmail: user.email,
        status: sub.status,
        productName: sub.product?.name,
      });

      // Match by email (case-insensitive)
      if (customerEmail && customerEmail.toLowerCase() === user.email?.toLowerCase()) {
        console.log('Found matching subscription for user');
        
        // Extract dates
        const currentPeriodStart = sub.currentPeriodStart || sub.current_period_start;
        const currentPeriodEnd = sub.currentPeriodEnd || sub.current_period_end;
        
        // Sync this subscription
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

        syncedCount++;
        userSubscription = sub;
        break; // Found user's subscription, no need to continue
      }
    }

    if (syncedCount === 0) {
      return NextResponse.json({
        success: false,
        message: `No subscription found for email: ${user.email}`,
        hint: 'Make sure the email in Polar matches your account email',
      });
    }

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
