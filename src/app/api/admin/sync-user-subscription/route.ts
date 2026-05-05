import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { polarService } from '@/lib/polar';
import { SubscriptionService } from '@/lib/subscription';

/**
 * Admin endpoint to sync a specific user's subscription by email
 * Usage: POST /api/admin/sync-user-subscription
 * Body: { "email": "user@example.com" }
 */
export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    console.log('Admin sync for email:', email);

    const supabase = await createClient();

    // Find user by email
    const { data: users, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .limit(1);

    if (userError || !users || users.length === 0) {
      return NextResponse.json(
        { error: `User not found with email: ${email}` },
        { status: 404 }
      );
    }

    const user = users[0];
    console.log('Found user:', user.user_id);

    // Fetch all subscriptions from Polar
    const subscriptions = await polarService.listSubscriptions();
    
    console.log(`Found ${subscriptions?.length || 0} subscriptions in Polar`);

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'No subscriptions found in Polar',
      });
    }

    let syncedCount = 0;
    let userSubscription = null;

    // Find subscription for this user by email
    for (const sub of subscriptions) {
      const customerEmail = sub.customer?.email || sub.customerEmail;
      
      console.log('Checking subscription:', {
        id: sub.id,
        customerEmail,
        targetEmail: email,
        status: sub.status,
        productName: sub.product?.name,
      });

      // Match by email (case-insensitive)
      if (customerEmail && customerEmail.toLowerCase() === email.toLowerCase()) {
        console.log('Found matching subscription for user');
        
        // Extract and convert dates properly
        let currentPeriodStart = sub.currentPeriodStart || sub.current_period_start;
        let currentPeriodEnd = sub.currentPeriodEnd || sub.current_period_end;
        
        // Convert ISO strings to Date objects if needed
        if (typeof currentPeriodStart === 'string') {
          currentPeriodStart = new Date(currentPeriodStart);
        }
        if (typeof currentPeriodEnd === 'string') {
          currentPeriodEnd = new Date(currentPeriodEnd);
        }
        
        console.log('Subscription dates:', {
          start: currentPeriodStart,
          end: currentPeriodEnd,
        });
        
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
            userId: user.user_id,
            planName: sub.product?.name || 'Unknown',
          },
        });

        syncedCount++;
        userSubscription = sub;
        break;
      }
    }

    if (syncedCount === 0) {
      return NextResponse.json({
        success: false,
        message: `No subscription found in Polar for email: ${email}`,
        hint: 'Make sure the email in Polar matches exactly',
      });
    }

    // Verify it was saved (check for both active and trialing)
    const { data: dbSub } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.user_id)
      .in('status', ['active', 'trialing'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    return NextResponse.json({
      success: true,
      message: 'Subscription synced successfully',
      user: {
        id: user.user_id,
        email: user.email,
      },
      subscription: {
        id: userSubscription?.id,
        status: userSubscription?.status,
        plan: userSubscription?.product?.name,
        dbSaved: !!dbSub,
      },
    });
  } catch (error) {
    console.error('Admin sync error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return NextResponse.json(
      { 
        error: 'Failed to sync subscription',
        details: errorMessage,
      },
      { status: 500 }
    );
  }
}
