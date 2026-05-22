-- ============================================
-- CREATE AI PROVIDER SETTINGS TABLE
-- ============================================
-- Run this in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/hxasxwcbatbhjzqhauxl/sql
-- ============================================

-- STEP 1: Check if profiles table has is_admin column
-- If this returns an error, you need to add the column first
SELECT id, email, is_admin FROM profiles LIMIT 1;

-- STEP 2: If is_admin column doesn't exist, add it
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- STEP 3: Set yourself as admin
UPDATE profiles 
SET is_admin = true 
WHERE id = (
  SELECT id FROM auth.users WHERE email = 'abdousentore@gmail.com'
);

-- STEP 4: Create AI provider settings table
CREATE TABLE IF NOT EXISTS ai_provider_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_name TEXT NOT NULL CHECK (provider_name IN ('openai', 'gemini', 'claude', 'groq')),
  api_key TEXT NOT NULL,
  model_name TEXT NOT NULL,
  is_active BOOLEAN DEFAULT false,
  is_default BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 0,
  max_tokens INTEGER DEFAULT 4000,
  temperature DECIMAL(3,2) DEFAULT 0.7,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(provider_name)
);

-- STEP 5: Create indexes
CREATE INDEX IF NOT EXISTS idx_ai_provider_active ON ai_provider_settings(is_active, priority DESC);
CREATE INDEX IF NOT EXISTS idx_ai_provider_default ON ai_provider_settings(is_default);

-- STEP 6: Enable RLS
ALTER TABLE ai_provider_settings ENABLE ROW LEVEL SECURITY;

-- STEP 7: Drop existing policies if they exist
DROP POLICY IF EXISTS "Admins can view AI provider settings" ON ai_provider_settings;
DROP POLICY IF EXISTS "Admins can insert AI provider settings" ON ai_provider_settings;
DROP POLICY IF EXISTS "Admins can update AI provider settings" ON ai_provider_settings;
DROP POLICY IF EXISTS "Admins can delete AI provider settings" ON ai_provider_settings;

-- STEP 8: Create RLS policies
CREATE POLICY "Admins can view AI provider settings"
  ON ai_provider_settings
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can insert AI provider settings"
  ON ai_provider_settings
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can update AI provider settings"
  ON ai_provider_settings
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can delete AI provider settings"
  ON ai_provider_settings
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- STEP 9: Verify everything is set up
SELECT 
  'Table exists' as check_type,
  COUNT(*) as count
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'ai_provider_settings'
UNION ALL
SELECT 
  'Admin user exists' as check_type,
  COUNT(*) as count
FROM profiles 
WHERE is_admin = true;

-- STEP 10: Test by inserting a provider (optional)
-- Uncomment to test:
-- INSERT INTO ai_provider_settings (provider_name, api_key, model_name, is_active, is_default, priority)
-- VALUES ('openai', 'test-key', 'gpt-4o-mini', true, true, 1)
-- ON CONFLICT (provider_name) DO NOTHING;
