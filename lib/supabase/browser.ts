import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, hasPublicSupabaseConfig } from "./config";

let cached: SupabaseClient | null | undefined;

/** Singleton browser client (session persisted in localStorage by default). */
export function getBrowserSupabase(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  cached = hasPublicSupabaseConfig() ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null;
  return cached;
}

/** Resolve the anonymous auth user id used by Realtime Authorization RLS policies. */
export async function getAnonymousUserId(): Promise<string | null> {
  const client = getBrowserSupabase();
  if (!client) return null;
  try {
    const { data } = await client.auth.getSession();
    if (!data.session) await client.auth.signInAnonymously();
    const { data: userData } = await client.auth.getUser();
    return userData.user?.id ?? null;
  } catch {
    return null;
  }
}
