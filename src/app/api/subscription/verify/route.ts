import { NextRequest, NextResponse } from 'next/server';
import { polarService } from '@/lib/polar';
import { createClient } from '@/lib/supabase/server';

/**
 * Verify subscription status with Polar API
 * This provides real-time verification against Polar's source of truth
 */
export async function POST(request: NextRequest) {
  try {
    const { subscriptionId } = await request.json();

    if (!subscriptionId) {
      return NextResponse.json(
        { error: 'Subscription ID is required' },
        { status: 400 }
      );
    }

    // Verify user is authenticated
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'User not authenticated' },
        { status: 401 }
      );
    }

    // Get subscription from Polar
    const subscription = await polarService.getSubscription(subscriptionId);

    if (!subscription) {
      return NextResponse.json({
        isActive: false,
        message: 'Subscription not found in Polar',
      });
    }

    // Check if subscription is active
    const isActive = subscription.status === 'active' || subscription.status === 'trialing';

    return NextResponse.json({
      isActive,
      status: subscription.status,
      currentPeriodEnd: subscription.current_period_end,
    });
  } catch (error) {
    console.error('Error verifying subscription:', error);
    return NextResponse.json(
      { error: 'Failed to verify subscription' },
      { status: 500 }
    );
  }
}
