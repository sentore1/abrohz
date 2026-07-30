import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { SUPERADMIN_EMAIL } from '@/lib/admin';

/**
 * Admin endpoint to check a user's subscription and feature access
 * Usage: POST /api/admin/check-user-access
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

    // Find user by email
    const { data: users } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .limit(1);

    if (!users || users.length === 0) {
      return NextResponse.json(
        { error: `User not found with email: ${email}` },
        { status: 404 }
      );
    }

    const user = users[0];

    // Get user's subscriptions
    const { data: subscriptions } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.user_id)
      .order('created_at', { ascending: false });

    // Get active subscription
    const activeSubscription = subscriptions?.find(
      (sub: any) => sub.status === 'active' || sub.status === 'trialing'
    );

    // Define feature access by plan
    const featureAccess = {
      Basic: [
        'Dashboard',
        'DNA Results',
        'Genetic Map',
        'Settings',
      ],
      Premium: [
        'Dashboard',
        'DNA Results',
        'Genetic Map',
        'Settings',
        'Playground',
        'Analytics',
        'Fitness',
        'Nutrition',
      ],
      Enterprise: [
        'Dashboard',
        'DNA Results',
        'Genetic Map',
        'Settings',
        'Playground',
        'Analytics',
        'Fitness',
        'Nutrition',
        'Experiments',
        'Comparison',
        'Templates',
        'Community',
      ],
    };

    const planName = activeSubscription?.plan_name || 'None';
    const features = featureAccess[planName as keyof typeof featureAccess] || [];

    // Available upgrade options
    const upgradeOptions = [];
    if (planName === 'Basic') {
      upgradeOptions.push('Premium', 'Enterprise');
    } else if (planName === 'Premium') {
      upgradeOptions.push('Enterprise');
    }

    return NextResponse.json({
      user: {
        id: user.user_id,
        email: user.email,
        name: user.full_name || user.name,
      },
      subscription: activeSubscription ? {
        id: activeSubscription.id,
        plan: planName,
        status: activeSubscription.status,
        billingCycle: activeSubscription.interval,
        amount: activeSubscription.amount ? `$${activeSubscription.amount / 100}` : 'N/A',
        currentPeriodStart: activeSubscription.current_period_start 
          ? new Date(activeSubscription.current_period_start * 1000).toISOString()
          : null,
        currentPeriodEnd: activeSubscription.current_period_end
          ? new Date(activeSubscription.current_period_end * 1000).toISOString()
          : null,
        cancelAtPeriodEnd: activeSubscription.cancel_at_period_end,
      } : null,
      access: {
        hasSubscription: !!activeSubscription,
        canAccessDashboard: !!activeSubscription,
        currentPlan: planName,
        features,
        upgradeOptions,
      },
      allSubscriptions: subscriptions?.map((sub: any) => ({
        id: sub.id,
        plan: sub.plan_name,
        status: sub.status,
        createdAt: sub.created_at,
      })),
    });
  } catch (error) {
    console.error('Check access error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return NextResponse.json(
      { 
        error: 'Failed to check user access',
        details: errorMessage,
      },
      { status: 500 }
    );
  }
}
