-- ============================================
-- CREATE AI PROVIDER SETTINGS (Using 'users' table)
-- ============================================
-- Run this in Supabase SQL Editor
-- ============================================

-- STEP 1: Add is_admin column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- STEP 2: Set yourself as admin
UPDATE users 
SET is_admin = true 
WHERE id = (SELECT id FROM auth.users WHERE email = 'abdousentore@gmail.com');

-- STEP 3: Create ai_provider_settings table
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

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_ai_provider_active ON ai_provider_settings(is_active, priority DESC);
CREATE INDEX IF NOT EXISTS idx_ai_provider_default ON ai_provider_settings(is_default);

-- Enable RLS
ALTER TABLE ai_provider_settings ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admins can view AI provider settings" ON ai_provider_settings;
DROP POLICY IF EXISTS "Admins can insert AI provider settings" ON ai_provider_settings;
DROP POLICY IF EXISTS "Admins can update AI provider settings" ON ai_provider_settings;
DROP POLICY IF EXISTS "Admins can delete AI provider settings" ON ai_provider_settings;

-- Create RLS policies (using 'users' table instead of 'profiles')
CREATE POLICY "Admins can view AI provider settings"
  ON ai_provider_settings FOR SELECT
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.is_admin = true));

CREATE POLICY "Admins can insert AI provider settings"
  ON ai_provider_settings FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.is_admin = true));

CREATE POLICY "Admins can update AI provider settings"
  ON ai_provider_settings FOR UPDATE
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.is_admin = true));

CREATE POLICY "Admins can delete AI provider settings"
  ON ai_provider_settings FOR DELETE
  USING (EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.is_admin = true));

-- STEP 4: Verify setup
SELECT 
  'Admin user' as check_type,
  email,
  is_admin
FROM users
WHERE is_admin = true
UNION ALL
SELECT 
  'AI table created' as check_type,
  'ai_provider_settings' as email,
  true as is_admin
FROM information_schema.tables
WHERE table_name = 'ai_provider_settings'
LIMIT 1;
