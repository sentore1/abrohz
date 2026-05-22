-- ============================================
-- UPDATE SUPERADMIN PASSWORD IN SUPABASE
-- ============================================
-- Run this in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/hxasxwcbatbhjzqhauxl/sql
-- ============================================

-- METHOD 1: Update password directly (Recommended)
-- Replace 'your-new-password-here' with your desired password
-- This uses Supabase's built-in password hashing

UPDATE auth.users
SET 
  encrypted_password = crypt('your-new-password-here', gen_salt('bf')),
  updated_at = now()
WHERE email = 'abdousentore@gmail.com';

-- Verify the update
SELECT 
  id,
  email,
  created_at,
  updated_at,
  last_sign_in_at,
  email_confirmed_at
FROM auth.users
WHERE email = 'abdousentore@gmail.com';

-- ============================================
-- METHOD 2: Reset password via email (Alternative)
-- ============================================
-- If you prefer to receive a password reset email instead,
-- use Supabase Dashboard:
-- 1. Go to: Authentication → Users
-- 2. Find: abdousentore@gmail.com
-- 3. Click the three dots (...)
-- 4. Click "Send password reset email"
-- 5. Check your email and follow the link

-- ============================================
-- METHOD 3: Create new superadmin if needed
-- ============================================
-- If the account doesn't exist or you want to create a new one:

-- First, sign up normally through your app at:
-- http://localhost:3000/sign-up
-- Use email: abdousentore@gmail.com

-- Then run this to confirm the email and set password:
UPDATE auth.users
SET 
  email_confirmed_at = now(),
  encrypted_password = crypt('your-new-password-here', gen_salt('bf')),
  updated_at = now()
WHERE email = 'abdousentore@gmail.com';

-- ============================================
-- TROUBLESHOOTING
-- ============================================

-- Check if user exists
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at,
  last_sign_in_at
FROM auth.users
WHERE email = 'abdousentore@gmail.com';

-- If user doesn't exist, you need to sign up first through the app

-- Check if profile exists
SELECT 
  id,
  email,
  full_name,
  is_admin,
  created_at
FROM profiles
WHERE id = (
  SELECT id FROM auth.users WHERE email = 'abdousentore@gmail.com'
);

-- If profile doesn't exist, create it:
INSERT INTO profiles (id, email, full_name, is_admin)
SELECT 
  id,
  email,
  'Super Admin',
  true
FROM auth.users
WHERE email = 'abdousentore@gmail.com'
ON CONFLICT (id) DO UPDATE
SET is_admin = true;

-- ============================================
-- SECURITY NOTES
-- ============================================
-- 1. Use a strong password (12+ characters, mixed case, numbers, symbols)
-- 2. Don't share the password
-- 3. Consider enabling 2FA in Supabase dashboard
-- 4. Change password regularly
-- 5. Never commit passwords to git

-- ============================================
-- AFTER UPDATING PASSWORD
-- ============================================
-- 1. Clear browser cache/cookies
-- 2. Log out from all devices
-- 3. Log in with new password
-- 4. Test admin access at: http://localhost:3000/admin
