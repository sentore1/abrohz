-- Quick Setup SQL for Admin Features
-- Run this in your Supabase SQL Editor

-- Step 1: Add new columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_superadmin BOOLEAN DEFAULT FALSE;

-- Step 2: Set superadmin for the specified email
UPDATE users SET is_superadmin = TRUE WHERE email = 'abdousentore@gmail.com';

-- Step 3: Create page_visits table
CREATE TABLE IF NOT EXISTS page_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  page_path TEXT NOT NULL,
  session_id TEXT NOT NULL,
  user_agent TEXT,
  referrer TEXT,
  visited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create subscription_changes table
CREATE TABLE IF NOT EXISTS subscription_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  subscription_id TEXT NOT NULL,
  change_type TEXT NOT NULL,
  old_plan TEXT,
  new_plan TEXT,
  old_status TEXT,
  new_status TEXT,
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 4: Create indexes
CREATE INDEX IF NOT EXISTS idx_page_visits_user_id ON page_visits(user_id);
CREATE INDEX IF NOT EXISTS idx_page_visits_session_id ON page_visits(session_id);
CREATE INDEX IF NOT EXISTS idx_page_visits_visited_at ON page_visits(visited_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_visits_page_path ON page_visits(page_path);
CREATE INDEX IF NOT EXISTS idx_users_is_superadmin ON users(is_superadmin) WHERE is_superadmin = TRUE;
CREATE INDEX IF NOT EXISTS idx_users_is_blocked ON users(is_blocked) WHERE is_blocked = TRUE;
CREATE INDEX IF NOT EXISTS idx_subscription_changes_user_id ON subscription_changes(user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_changes_changed_at ON subscription_changes(changed_at DESC);

-- Step 5: Create function to automatically set superadmin
CREATE OR REPLACE FUNCTION set_superadmin_on_insert()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.email = 'abdousentore@gmail.com' THEN
    NEW.is_superadmin := TRUE;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 6: Create trigger
DROP TRIGGER IF EXISTS trigger_set_superadmin ON users;
CREATE TRIGGER trigger_set_superadmin
  BEFORE INSERT ON users
  FOR EACH ROW
  EXECUTE FUNCTION set_superadmin_on_insert();

-- Step 7: Enable RLS on page_visits
ALTER TABLE page_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_changes ENABLE ROW LEVEL SECURITY;

-- Step 8: Create RLS policies for page_visits
CREATE POLICY IF NOT EXISTS "Users can insert their own visits"
  ON page_visits FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY IF NOT EXISTS "Users can view their own visits"
  ON page_visits FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Superadmins can view all visits"
  ON page_visits FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

CREATE POLICY IF NOT EXISTS "Superadmins can delete visits"
  ON page_visits FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

-- Step 8b: RLS policies for subscription_changes
CREATE POLICY IF NOT EXISTS "Users can view their own subscription changes"
  ON subscription_changes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Superadmins can view all subscription changes"
  ON subscription_changes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

CREATE POLICY IF NOT EXISTS "System can insert subscription changes"
  ON subscription_changes FOR INSERT
  WITH CHECK (true);

-- Step 9: Update users table RLS for superadmin access
CREATE POLICY IF NOT EXISTS "Superadmins can view all users"
  ON users FOR SELECT
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

CREATE POLICY IF NOT EXISTS "Superadmins can update users"
  ON users FOR UPDATE
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

CREATE POLICY IF NOT EXISTS "Superadmins can delete users"
  ON users FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

-- Done!
-- Now you can access the admin dashboard at /admin
-- Superadmin email: abdousentore@gmail.com
