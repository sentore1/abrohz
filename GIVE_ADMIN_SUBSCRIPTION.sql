-- ============================================
-- GIVE SUPERADMIN A SUBSCRIPTION
-- ============================================
-- Run this in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/hxasxwcbatbhjzqhauxl/sql
-- ============================================

-- STEP 1: Check if admin already has a subscription
SELECT 
  s.id,
  u.email,
  s.status,
  s.plan_name,
  s.current_period_start,
  s.current_period_end,
  TO_TIMESTAMP(s.current_period_end) as end_date,
  s.created_at
FROM subscriptions s
JOIN auth.users u ON u.id = s.user_id
WHERE u.email = 'abdousentore@gmail.com';

-- ============================================
-- METHOD 1: Give admin a lifetime subscription (Recommended)
-- ============================================

-- First, delete any existing subscriptions for admin
DELETE FROM subscriptions
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'abdousentore@gmail.com'
);

-- Then create a new lifetime subscription
INSERT INTO subscriptions (
  user_id,
  stripe_id,
  status,
  plan_name,
  current_period_start,
  current_period_end,
  cancel_at_period_end,
  created_at,
  updated_at
)
SELECT 
  id,
  'admin_lifetime_' || id,  -- Unique stripe_id for admin
  'active',
  'Enterprise',  -- Give admin the highest plan
  EXTRACT(EPOCH FROM NOW())::bigint,  -- Current time in seconds
  EXTRACT(EPOCH FROM (NOW() + INTERVAL '100 years'))::bigint,  -- Expires in 100 years
  false,
  NOW(),
  NOW()
FROM auth.users
WHERE email = 'abdousentore@gmail.com';

-- Verify the subscription was created
SELECT 
  s.id,
  u.email,
  s.status,
  s.plan_name,
  s.current_period_start,
  s.current_period_end,
  TO_TIMESTAMP(s.current_period_end) as end_date,
  s.created_at
FROM subscriptions s
JOIN auth.users u ON u.id = s.user_id
WHERE u.email = 'abdousentore@gmail.com';

-- ============================================
-- METHOD 2: Give admin a yearly subscription
-- ============================================

-- First, delete any existing subscriptions for admin
DELETE FROM subscriptions
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'abdousentore@gmail.com'
);

-- Then create a yearly subscription
INSERT INTO subscriptions (
  user_id,
  stripe_id,
  status,
  plan_name,
  current_period_start,
  current_period_end,
  cancel_at_period_end,
  created_at,
  updated_at
)
SELECT 
  id,
  'admin_yearly_' || id,
  'active',
  'Enterprise',
  EXTRACT(EPOCH FROM NOW())::bigint,
  EXTRACT(EPOCH FROM (NOW() + INTERVAL '1 year'))::bigint,
  false,
  NOW(),
  NOW()
FROM auth.users
WHERE email = 'abdousentore@gmail.com';

-- ============================================
-- METHOD 3: Update existing subscription
-- ============================================

-- If admin already has a subscription but it's expired or canceled:
UPDATE subscriptions
SET 
  status = 'active',
  plan_name = 'Enterprise',
  current_period_end = EXTRACT(EPOCH FROM (NOW() + INTERVAL '100 years'))::bigint,
  cancel_at_period_end = false,
  updated_at = NOW()
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'abdousentore@gmail.com'
);

-- ============================================
-- CHECK CURRENT SUBSCRIPTION STATUS
-- ============================================

SELECT 
  u.email,
  s.status,
  s.plan_name,
  s.current_period_start,
  s.current_period_end,
  TO_TIMESTAMP(s.current_period_start) as start_date,
  TO_TIMESTAMP(s.current_period_end) as end_date,
  CASE 
    WHEN s.current_period_end > EXTRACT(EPOCH FROM NOW())::bigint THEN 'Valid'
    ELSE 'Expired'
  END as validity,
  s.cancel_at_period_end,
  s.created_at,
  s.updated_at
FROM subscriptions s
JOIN auth.users u ON u.id = s.user_id
WHERE u.email = 'abdousentore@gmail.com';

-- ============================================
-- DELETE ADMIN SUBSCRIPTION (if needed)
-- ============================================

DELETE FROM subscriptions
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'abdousentore@gmail.com'
);

-- ============================================
-- NOTES
-- ============================================
-- 1. The code now bypasses subscription check for superadmin
-- 2. But if you want admin to have a subscription in the database, use METHOD 1
-- 3. Enterprise plan gives access to all features
-- 4. Lifetime subscription (100 years) means admin never needs to renew
-- 5. The subscription won't show up in Polar/Stripe since it's database-only

-- ============================================
-- ALTERNATIVE: No Subscription Needed
-- ============================================
-- The code has been updated to bypass subscription checks for superadmin
-- So you don't actually need to run this SQL unless you want the admin
-- to have a subscription record in the database for tracking purposes
