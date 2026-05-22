-- ============================================
-- CREATE ALL MISSING TABLES
-- ============================================
-- Run this in Supabase SQL Editor
-- ============================================

-- STEP 1: Create profiles table if it doesn't exist
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY IF NOT EXISTS "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY IF NOT EXISTS "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- STEP 2: Create or update profile for superadmin
INSERT INTO profiles (id, email, full_name, is_admin)
SELECT 
  id,
  email,
  'Super Admin',
  true
FROM auth.users
WHERE email = 'abdousentore@gmail.com'
ON CONFLICT (id) DO UPDATE
SET is_admin = true, email = EXCLUDED.email;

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

-- Create RLS policies
CREATE POLICY "Admins can view AI provider settings"
  ON ai_provider_settings FOR SELECT
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true));

CREATE POLICY "Admins can insert AI provider settings"
  ON ai_provider_settings FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true));

CREATE POLICY "Admins can update AI provider settings"
  ON ai_provider_settings FOR UPDATE
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true));

CREATE POLICY "Admins can delete AI provider settings"
  ON ai_provider_settings FOR DELETE
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true));

-- STEP 4: Verify everything
SELECT 
  'profiles table' as table_name,
  COUNT(*) as row_count
FROM profiles
WHERE is_admin = true
UNION ALL
SELECT 
  'ai_provider_settings table' as table_name,
  COUNT(*) as row_count
FROM ai_provider_settings;
