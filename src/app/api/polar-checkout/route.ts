import { NextRequest, NextResponse } from 'next/server';
import { polarService } from '@/lib/polar';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { email, customerName, planName, billingCycle } = await request.json();

    console.log('Checkout request:', { email, customerName, planName, billingCycle });

    if (!email || !planName) {
      return NextResponse.json(
        { error: 'Email and planName are required' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'User not authenticated' },
        { status: 401 }
      );
    }

    // Fetch all products from Polar
    console.log('Fetching products from Polar...');
    const products = await polarService.listProducts();
    
    console.log('Products fetched:', products?.length || 0);
    
    if (!products || products.length === 0) {
      return NextResponse.json(
        { error: 'No products found in Polar. Please configure products first.' },
        { status: 500 }
      );
    }

    // Find product by name (case-insensitive match)
    const product = products.find(
      (p: any) => p.name?.toLowerCase() === planName.toLowerCase()
    );

    console.log('Product match:', product ? product.name : 'Not found');

    if (!product) {
      const availableProducts = products.map((p: any) => p.name).join(', ');
      console.error('Available products:', availableProducts);
      return NextResponse.json(
        { error: `Product "${planName}" not found. Available: ${availableProducts}` },
        { status: 404 }
      );
    }

    // Get the price ID for the selected billing cycle
    const price = product.prices?.find((p: any) => {
      // Match the billing cycle (month or year)
      return p.recurringInterval === billingCycle;
    });

    // If no matching price for the cycle, use the first available price
    const selectedPrice = price || product.prices?.[0];

    if (!selectedPrice) {
      return NextResponse.json(
        { error: `No pricing found for product "${planName}"` },
        { status: 404 }
      );
    }

    console.log('Selected price:', selectedPrice.id, 'for interval:', selectedPrice.recurringInterval);

    // Create checkout session with Polar
    const origin = request.headers.get('origin') || 'http://localhost:3000';
    const successUrl = `${origin}/success?session_id={CHECKOUT_SESSION_ID}`;

    console.log('Creating checkout session for price:', selectedPrice.id);

    const checkout = await polarService.createCheckoutSession({
      priceId: selectedPrice.id,
      customerEmail: email,
      customerName: customerName || undefined,
      successUrl,
      metadata: {
        userId: user.id,
        planName: planName,
        billingCycle: billingCycle || 'month',
        source: '4DNA',
      },
    });

    console.log('Checkout created successfully');

    return NextResponse.json({
      success: true,
      checkoutUrl: checkout.checkoutUrl,
      checkoutId: checkout.checkoutId,
    });
  } catch (error) {
    console.error('Polar checkout error:', error);
    const errorMessage = error instanceof Error ? error.message : 'An error occurred';
    console.error('Error details:', errorMessage);
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
