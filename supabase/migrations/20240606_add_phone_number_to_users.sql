ALTER TABLE public.users ADD COLUMN IF NOT EXISTS phone_number TEXT;
alter publication supabase_realtime add table users;