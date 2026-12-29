/**
 * Supabase service-role client
 * Use ONLY in server-side background jobs   never expose to clients.
 * Bypasses Row Level Security, so only use where you own the operation.
 */
import { createClient } from "@supabase/supabase-js";

export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}
