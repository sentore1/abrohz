-- Ensure dna_analyses table exists with correct structure
CREATE TABLE IF NOT EXISTS dna_analyses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  results JSONB,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable realtime (only if not already added)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND tablename = 'dna_analyses'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE dna_analyses;
    END IF;
END $$;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_dna_analyses_user_id ON dna_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_dna_analyses_created_at ON dna_analyses(created_at DESC);