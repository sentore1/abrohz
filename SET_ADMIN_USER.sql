-- Set yourself as admin user
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/YOUR_PROJECT/sql

-- Option 1: Set admin by email
UPDATE profiles 
SET is_admin = true 
WHERE id = (
  SELECT id FROM auth.users WHERE email = 'your-email@example.com'
);

-- Option 2: Set admin by user ID (if you know your user ID)
UPDATE profiles 
SET is_admin = true 
WHERE id = 'your-user-id-here';

-- Option 3: Set the first user as admin
UPDATE profiles 
SET is_admin = true 
WHERE id = (
  SELECT id FROM auth.users ORDER BY created_at ASC LIMIT 1
);

-- Verify admin status
SELECT 
  p.id,
  u.email,
  p.is_admin,
  p.created_at
FROM profiles p
JOIN auth.users u ON u.id = p.id
WHERE p.is_admin = true;
