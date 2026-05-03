-- Clean Migration Script
-- Run this if you get "already exists" errors
-- This script safely adds only what's missing

-- Step 1: Add columns if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='is_blocked') THEN
        ALTER TABLE users ADD COLUMN is_blocked BOOLEAN DEFAULT FALSE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='users' AND column_name='is_superadmin') THEN
        ALTER TABLE users ADD COLUMN is_superadmin BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

-- Step 2: Set superadmin
UPDATE users SET is_superadmin = TRUE WHERE email = 'abdousentore@gmail.com';

-- Step 3: Create tables if they don't exist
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

CREATE TABLE IF NOT EXISTS seo_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_path TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  keywords TEXT[],
  og_image TEXT,
  canonical_url TEXT,
  robots TEXT DEFAULT 'index, follow',
  schema_markup JSONB,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 4: Create indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_page_visits_user_id ON page_visits(user_id);
CREATE INDEX IF NOT EXISTS idx_page_visits_session_id ON page_visits(session_id);
CREATE INDEX IF NOT EXISTS idx_page_visits_visited_at ON page_visits(visited_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_visits_page_path ON page_visits(page_path);
CREATE INDEX IF NOT EXISTS idx_users_is_superadmin ON users(is_superadmin) WHERE is_superadmin = TRUE;
CREATE INDEX IF NOT EXISTS idx_users_is_blocked ON users(is_blocked) WHERE is_blocked = TRUE;
CREATE INDEX IF NOT EXISTS idx_subscription_changes_user_id ON subscription_changes(user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_changes_changed_at ON subscription_changes(changed_at DESC);
CREATE INDEX IF NOT EXISTS idx_seo_settings_page_path ON seo_settings(page_path);

-- Step 5: Create function if it doesn't exist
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

-- Step 7: Enable RLS
ALTER TABLE page_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_changes ENABLE ROW LEVEL SECURITY;

-- Step 8: Drop existing policies and recreate (to avoid conflicts)
DO $$ 
BEGIN
    -- Drop page_visits policies if they exist
    DROP POLICY IF EXISTS "Users can insert their own visits" ON page_visits;
    DROP POLICY IF EXISTS "Users can view their own visits" ON page_visits;
    DROP POLICY IF EXISTS "Superadmins can view all visits" ON page_visits;
    DROP POLICY IF EXISTS "Superadmins can delete visits" ON page_visits;

    -- Drop subscription_changes policies if they exist
    DROP POLICY IF EXISTS "Users can view their own subscription changes" ON subscription_changes;
    DROP POLICY IF EXISTS "Superadmins can view all subscription changes" ON subscription_changes;
    DROP POLICY IF EXISTS "System can insert subscription changes" ON subscription_changes;

    -- Drop users policies if they exist
    DROP POLICY IF EXISTS "Superadmins can view all users" ON users;
    DROP POLICY IF EXISTS "Superadmins can update users" ON users;
    DROP POLICY IF EXISTS "Superadmins can delete users" ON users;
EXCEPTION
    WHEN undefined_object THEN
        NULL; -- Ignore if policies don't exist
END $$;

-- Step 9: Create policies fresh
CREATE POLICY "Users can insert their own visits"
  ON page_visits FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can view their own visits"
  ON page_visits FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Superadmins can view all visits"
  ON page_visits FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

CREATE POLICY "Superadmins can delete visits"
  ON page_visits FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

CREATE POLICY "Users can view their own subscription changes"
  ON subscription_changes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Superadmins can view all subscription changes"
  ON subscription_changes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

CREATE POLICY "System can insert subscription changes"
  ON subscription_changes FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Superadmins can view all users"
  ON users FOR SELECT
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

CREATE POLICY "Superadmins can update users"
  ON users FOR UPDATE
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

CREATE POLICY "Superadmins can delete users"
  ON users FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

-- Done!
-- Verify with:
-- SELECT * FROM users WHERE is_superadmin = TRUE;
-- SELECT * FROM page_visits LIMIT 1;
-- SELECT * FROM subscription_changes LIMIT 1;
