import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { polarService } from '@/lib/polar';
import { SubscriptionService } from '@/lib/subscription';

/**
 * Polar.sh Webhook Handler
 * Handles subscription lifecycle events from Polar
 * 
 * Webhook Events:
 * - subscription.created
 * - subscription.updated
 * - subscription.active
 * - subscription.canceled
 * - subscription.revoked
 * - order.created
 * - checkout.created
 * - checkout.updated
 */

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get('webhook-signature') || '';

    // Verify webhook signature
    const isValid = polarService.verifyWebhookSignature(body, signature);
    if (!isValid) {
      console.error('Invalid webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const event = JSON.parse(body);
    console.log('Polar webhook received:', event.type);

    const supabase = await createClient();

    // Log webhook event
    await supabase.from('webhook_events').insert({
      event_type: event.type,
      type: 'polar',
      data: event,
    });

    // Handle different event types
    switch (event.type) {
      case 'subscription.created':
      case 'subscription.active':
      case 'subscription.updated':
        await SubscriptionService.handleSubscriptionChange(event.data);
        break;

      case 'subscription.canceled':
      case 'subscription.revoked':
        await SubscriptionService.handleSubscriptionCancellation(event.data);
        break;

      case 'order.created':
        await handleOrderCreated(event.data, supabase);
        break;

      case 'checkout.created':
        console.log('Checkout created:', event.data.id);
        break;

      default:
        console.log('Unhandled event type:', event.type);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function handleOrderCreated(data: any, supabase: any) {
  try {
    console.log('Order created:', data.id, 'Amount:', data.amount);
    // You can add additional order tracking logic here if needed
  } catch (error) {
    console.error('Error handling order creation:', error);
  }
}
