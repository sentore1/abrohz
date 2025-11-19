import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { hasFeatureAccess } from '@/utils/feature-access';

const PROTECTED_ROUTES = {
  '/fitness': 'fitness_recommendations',
  '/nutrition': 'nutrition_advice',
  '/community': 'community_access',
  '/dashboard/analytics': 'dashboard_analytics',
} as const;

export async function checkSubscriptionAccess(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const requiredFeature = PROTECTED_ROUTES[path as keyof typeof PROTECTED_ROUTES];
  
  if (!requiredFeature) return NextResponse.next();

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.redirect(new URL('/sign-in', request.url));
    }

    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('plan_name')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    const planName = subscription?.plan_name;
    
    if (!hasFeatureAccess(planName, requiredFeature)) {
      return NextResponse.redirect(new URL('/pricing', request.url));
    }

    return NextResponse.next();
  } catch (error) {
    console.error('Subscription check error:', error);
    return NextResponse.next();
  }
}
