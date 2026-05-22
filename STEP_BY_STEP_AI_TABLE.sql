-- ============================================
-- STEP 1: Add is_admin column to profiles
-- ============================================
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- ============================================
-- STEP 2: Set yourself as admin
-- ============================================
UPDATE profiles 
SET is_admin = true 
WHERE id = (SELECT id FROM auth.users WHERE email = 'abdousentore@gmail.com');

-- ============================================
-- STEP 3: Create the ai_provider_settings table
-- ============================================
CREATE TABLE ai_provider_settings (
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

-- ============================================
-- STEP 4: Create indexes
-- ============================================
CREATE INDEX idx_ai_provider_active ON ai_provider_settings(is_active, priority DESC);
CREATE INDEX idx_ai_provider_default ON ai_provider_settings(is_default);

-- ============================================
-- STEP 5: Enable Row Level Security
-- ============================================
ALTER TABLE ai_provider_settings ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 6: Create RLS policies for admins
-- ============================================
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

-- ============================================
-- STEP 7: Verify setup
-- ============================================
SELECT 'Setup complete!' as status;
