import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { polarService } from '@/lib/polar';

/**
 * Debug endpoint to see what's in Polar
 * Shows all subscriptions and helps diagnose sync issues
 */
export async function GET(request: NextRequest) {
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

    console.log('Fetching debug info for user:', user.email);

    // Fetch all subscriptions from Polar
    const subscriptions = await polarService.listSubscriptions();
    
    // Fetch all products
    const products = await polarService.listProducts();

    // Check database
    const { data: dbSubscriptions } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
      },
      polar: {
        subscriptionsCount: subscriptions?.length || 0,
        subscriptions: subscriptions?.map((sub: any) => ({
          id: sub.id,
          status: sub.status,
          customerEmail: sub.customer?.email || sub.customerEmail,
          productName: sub.product?.name,
          productId: sub.product?.id,
          priceAmount: sub.price?.priceAmount,
          recurringInterval: sub.price?.recurringInterval,
          currentPeriodStart: sub.currentPeriodStart,
          currentPeriodEnd: sub.currentPeriodEnd,
        })),
        productsCount: products?.length || 0,
        products: products?.map((p: any) => ({
          id: p.id,
          name: p.name,
          prices: p.prices?.map((pr: any) => ({
            id: pr.id,
            amount: pr.priceAmount,
            interval: pr.recurringInterval,
          })),
        })),
      },
      database: {
        subscriptionsCount: dbSubscriptions?.length || 0,
        subscriptions: dbSubscriptions,
      },
    });
  } catch (error) {
    console.error('Debug error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch debug info',
        details: errorMessage,
      },
      { status: 500 }
    );
  }
}
