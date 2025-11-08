-- Disable RLS on users table to allow insertions during signup
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations for authenticated users
DROP POLICY IF EXISTS "Allow all operations for authenticated users" ON users;
CREATE POLICY "Allow all operations for authenticated users"
ON users
FOR ALL
TO authenticated
USING (true);

-- Create policy to allow select operations for anonymous users
DROP POLICY IF EXISTS "Allow select for anonymous users" ON users;
CREATE POLICY "Allow select for anonymous users"
ON users
FOR SELECT
TO anon
USING (true);

-- Enable realtime for users table
alter publication supabase_realtime add table users;
