DELETE FROM subscriptions WHERE user_id = (SELECT id FROM auth.users WHERE email = 'abdousentore@gmail.com');

INSERT INTO subscriptions (user_id, stripe_id, status, plan_name, current_period_start, current_period_end, cancel_at_period_end, created_at, updated_at) SELECT id, 'admin_lifetime_' || id, 'active', 'Enterprise', EXTRACT(EPOCH FROM NOW())::bigint, EXTRACT(EPOCH FROM (NOW() + INTERVAL '100 years'))::bigint, false, NOW(), NOW() FROM auth.users WHERE email = 'abdousentore@gmail.com';

SELECT s.id, u.email, s.status, s.plan_name, TO_TIMESTAMP(s.current_period_end) as end_date FROM subscriptions s JOIN auth.users u ON u.id = s.user_id WHERE u.email = 'abdousentore@gmail.com';
