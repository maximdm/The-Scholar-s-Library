import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { ProgressRecordSchema } from "@/lib/progress/types";
import { parseProgressRecordValue } from "@/lib/progress/backup";

export const runtime = "nodejs";

/**
 * Optional cloud sync for the versioned ProgressRecord (ADR-0016 rule 5,
 * ADR-0027). The browser proves identity with its Supabase session token; the
 * secret-key client does the actual read/write. Clients never write the
 * `player_progress` table directly.
 */
async function authedUserId(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  const client = createServerSupabase();
  if (!client) return null;
  const { data, error } = await client.auth.getUser(token);
  return error ? null : (data.user?.id ?? null);
}

export async function GET(request: Request) {
  const userId = await authedUserId(request);
  if (!userId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const client = createServerSupabase();
  if (!client) return NextResponse.json({ error: "Sync is not configured" }, { status: 503 });

  const { data, error } = await client
    .from("player_progress")
    .select("record")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load synced progress" }, { status: 503 });
  const record = data ? parseProgressRecordValue(data.record) : null;
  return NextResponse.json({ record });
}

export async function PUT(request: Request) {
  const userId = await authedUserId(request);
  if (!userId) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const client = createServerSupabase();
  if (!client) return NextResponse.json({ error: "Sync is not configured" }, { status: 503 });

  const parsed = ProgressRecordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid progress record" }, { status: 400 });
  const record = parsed.data;
  if (record.owner.kind !== "account" || record.owner.userId !== userId) {
    return NextResponse.json({ error: "Record owner does not match the session" }, { status: 403 });
  }

  const { error } = await client.from("player_progress").upsert({
    user_id: userId,
    record,
    updated_at: new Date(record.updatedAt).toISOString(),
  });
  if (error) return NextResponse.json({ error: "Could not store progress" }, { status: 503 });
  return NextResponse.json({ stored: true });
}
