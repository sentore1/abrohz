-- First drop the foreign key constraint from subscriptions table
ALTER TABLE IF EXISTS public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_user_id_fkey;

-- Drop the users table if it exists to recreate it with proper structure
DROP TABLE IF EXISTS public.users;

-- Create users table with proper structure
CREATE TABLE public.users (
  id UUID PRIMARY KEY,
  user_id UUID,
  full_name TEXT,
  email TEXT,
  avatar_url TEXT,
  image TEXT,
  credits TEXT,
  subscription TEXT,
  token_identifier TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE
);

-- Recreate the foreign key constraint
ALTER TABLE IF EXISTS public.subscriptions
  ADD CONSTRAINT subscriptions_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES public.users(user_id);

-- Enable row level security
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Create policy for users to read their own data
DROP POLICY IF EXISTS "Users can view their own data" ON public.users;
CREATE POLICY "Users can view their own data"
  ON public.users
  FOR SELECT
  USING (auth.uid()::text = id::text);

-- Create policy for users to update their own data
DROP POLICY IF EXISTS "Users can update their own data" ON public.users;
CREATE POLICY "Users can update their own data"
  ON public.users
  FOR UPDATE
  USING (auth.uid()::text = id::text);

-- Create policy for users to insert their own data
DROP POLICY IF EXISTS "Users can insert their own data" ON public.users;
CREATE POLICY "Users can insert their own data"
  ON public.users
  FOR INSERT
  WITH CHECK (auth.uid()::text = id::text);

-- Create policy for service role to manage all users
DROP POLICY IF EXISTS "Service role can manage all users" ON public.users;
CREATE POLICY "Service role can manage all users"
  ON public.users
  USING (true)
  WITH CHECK (true);

-- Enable realtime
alter publication supabase_realtime add table users;
