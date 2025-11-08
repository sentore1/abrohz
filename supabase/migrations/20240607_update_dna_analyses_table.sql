-- Update dna_analyses table with additional columns and indexes
CREATE TABLE IF NOT EXISTS public.dna_analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  results JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  file_size INTEGER,
  analysis_version TEXT,
  status TEXT DEFAULT 'pending'
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS dna_analyses_user_id_idx ON public.dna_analyses(user_id);
CREATE INDEX IF NOT EXISTS dna_analyses_status_idx ON public.dna_analyses(status);
CREATE INDEX IF NOT EXISTS dna_analyses_created_at_idx ON public.dna_analyses(created_at);

-- Enable row-level security
ALTER TABLE public.dna_analyses ENABLE ROW LEVEL SECURITY;

-- Create policies for dna_analyses table
DROP POLICY IF EXISTS "Users can view their own analyses" ON public.dna_analyses;
CREATE POLICY "Users can view their own analyses"
  ON public.dna_analyses
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own analyses" ON public.dna_analyses;
CREATE POLICY "Users can insert their own analyses"
  ON public.dna_analyses
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own analyses" ON public.dna_analyses;
CREATE POLICY "Users can update their own analyses"
  ON public.dna_analyses
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Enable realtime for this table
alter publication supabase_realtime add table dna_analyses;
