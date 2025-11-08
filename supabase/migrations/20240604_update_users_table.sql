-- Add hidden_fields column to users table if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'users' 
                AND column_name = 'hidden_fields') THEN
    ALTER TABLE users ADD COLUMN hidden_fields TEXT[] DEFAULT '{}' NOT NULL;
  END IF;
END $$;

-- No need to add the table to supabase_realtime as it's already a member
