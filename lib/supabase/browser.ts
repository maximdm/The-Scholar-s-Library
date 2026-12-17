import { createClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, hasPublicSupabaseConfig } from "./config";

/** Resolve the anonymous auth user id used by Realtime Authorization RLS policies. */
export async function getAnonymousUserId(): Promise<string | null> {
  if (!hasPublicSupabaseConfig()) return null;
  try {
    const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    const { data } = await client.auth.getSession();
    if (!data.session) await client.auth.signInAnonymously();
    const { data: userData } = await client.auth.getUser();
    return userData.user?.id ?? null;
  } catch {
    return null;
  }
}
