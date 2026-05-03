-- Add is_blocked column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT FALSE;

-- Add is_superadmin column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_superadmin BOOLEAN DEFAULT FALSE;

-- Set superadmin for the specified email
UPDATE users SET is_superadmin = TRUE WHERE email = 'abdousentore@gmail.com';

-- Create page_visits table for analytics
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

-- Create subscription_changes table for tracking subscription history
CREATE TABLE IF NOT EXISTS subscription_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  subscription_id TEXT NOT NULL,
  change_type TEXT NOT NULL, -- created, updated, canceled, upgraded, downgraded
  old_plan TEXT,
  new_plan TEXT,
  old_status TEXT,
  new_status TEXT,
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_page_visits_user_id ON page_visits(user_id);
CREATE INDEX IF NOT EXISTS idx_page_visits_session_id ON page_visits(session_id);
CREATE INDEX IF NOT EXISTS idx_page_visits_visited_at ON page_visits(visited_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_visits_page_path ON page_visits(page_path);
CREATE INDEX IF NOT EXISTS idx_users_is_superadmin ON users(is_superadmin) WHERE is_superadmin = TRUE;
CREATE INDEX IF NOT EXISTS idx_users_is_blocked ON users(is_blocked) WHERE is_blocked = TRUE;
CREATE INDEX IF NOT EXISTS idx_subscription_changes_user_id ON subscription_changes(user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_changes_changed_at ON subscription_changes(changed_at DESC);

-- Create function to automatically set superadmin
CREATE OR REPLACE FUNCTION set_superadmin_on_insert()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.email = 'abdousentore@gmail.com' THEN
    NEW.is_superadmin := TRUE;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for new users
DROP TRIGGER IF EXISTS trigger_set_superadmin ON users;
CREATE TRIGGER trigger_set_superadmin
  BEFORE INSERT ON users
  FOR EACH ROW
  EXECUTE FUNCTION set_superadmin_on_insert();

-- Add RLS policies for page_visits
ALTER TABLE page_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_changes ENABLE ROW LEVEL SECURITY;

-- Allow users to insert their own visits
CREATE POLICY "Users can insert their own visits"
  ON page_visits FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Allow users to view their own visits
CREATE POLICY "Users can view their own visits"
  ON page_visits FOR SELECT
  USING (auth.uid() = user_id);

-- Allow superadmins to view all visits
CREATE POLICY "Superadmins can view all visits"
  ON page_visits FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

-- Allow superadmins to delete visits
CREATE POLICY "Superadmins can delete visits"
  ON page_visits FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.is_superadmin = TRUE
    )
  );

-- RLS policies for subscription_changes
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

-- Update users table RLS for superadmin access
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
