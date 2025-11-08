-- Create the dna_analyses table if it doesn't exist
CREATE TABLE IF NOT EXISTS dna_analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  results JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable row-level security
ALTER TABLE dna_analyses ENABLE ROW LEVEL SECURITY;

-- Create policies
DROP POLICY IF EXISTS "Users can view their own analyses" ON dna_analyses;
CREATE POLICY "Users can view their own analyses"
  ON dna_analyses
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own analyses" ON dna_analyses;
CREATE POLICY "Users can insert their own analyses"
  ON dna_analyses
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own analyses" ON dna_analyses;
CREATE POLICY "Users can update their own analyses"
  ON dna_analyses
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Enable realtime
alter publication supabase_realtime add table dna_analyses;