import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, hasPublicSupabaseConfig } from "./config";

/** Server-only client using the secret key; bypasses RLS on behalf of Route Handlers. */
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY ?? "";

export function hasServerSupabaseConfig(): boolean {
  return hasPublicSupabaseConfig() && Boolean(SUPABASE_SECRET_KEY);
}

export function createServerSupabase() {
  if (!hasServerSupabaseConfig()) return null;
  return createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
