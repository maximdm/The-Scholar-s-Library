import { createServerSupabase } from "@/lib/supabase/server";

/** Write the Realtime Authorization bridge row (migration 0002). Server-only, secret key. */
export async function recordMembership(input: {
  code: string;
  authUserId?: string | null;
  guestId: string;
  seat: number;
}): Promise<void> {
  if (!input.authUserId) return;
  const client = createServerSupabase();
  if (!client) return;
  await client.from("relay_room_members").upsert(
    { code: input.code, user_id: input.authUserId, guest_id: input.guestId, seat: input.seat },
    { onConflict: "code,user_id", ignoreDuplicates: true },
  );
}
