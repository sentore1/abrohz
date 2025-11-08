-- Fix and enhance the dna_analyses table structure
-- This migration ensures the table exists with all required columns

-- Create the dna_analyses table if it doesn't exist
CREATE TABLE IF NOT EXISTS dna_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  results JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  file_size INTEGER,
  analysis_version TEXT,
  status TEXT DEFAULT 'pending',
  file_hash TEXT,
  provider TEXT,
  metadata JSONB
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS dna_analyses_user_id_idx ON dna_analyses(user_id);
CREATE INDEX IF NOT EXISTS dna_analyses_status_idx ON dna_analyses(status);

-- Enable row-level security
ALTER TABLE dna_analyses ENABLE ROW LEVEL SECURITY;

-- Create policies for secure access
DROP POLICY IF EXISTS "Users can view their own DNA analyses" ON dna_analyses;
CREATE POLICY "Users can view their own DNA analyses"
  ON dna_analyses FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own DNA analyses" ON dna_analyses;
CREATE POLICY "Users can insert their own DNA analyses"
  ON dna_analyses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own DNA analyses" ON dna_analyses;
CREATE POLICY "Users can update their own DNA analyses"
  ON dna_analyses FOR UPDATE
  USING (auth.uid() = user_id);

-- Enable realtime subscriptions
ALTER PUBLICATION supabase_realtime ADD TABLE dna_analyses;
