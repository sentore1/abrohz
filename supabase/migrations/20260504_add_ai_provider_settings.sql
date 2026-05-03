-- Create AI provider settings table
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

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_ai_provider_active ON ai_provider_settings(is_active, priority DESC);
CREATE INDEX IF NOT EXISTS idx_ai_provider_default ON ai_provider_settings(is_default);

-- Add RLS policies
ALTER TABLE ai_provider_settings ENABLE ROW LEVEL SECURITY;

-- Only admins can view and modify AI provider settings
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

-- Insert default OpenAI configuration (if not exists)
INSERT INTO ai_provider_settings (provider_name, api_key, model_name, is_active, is_default, priority)
VALUES ('openai', '', 'gpt-4o-mini', true, true, 1)
ON CONFLICT (provider_name) DO NOTHING;

-- Add comment
COMMENT ON TABLE ai_provider_settings IS 'Stores AI provider configurations for the application';
