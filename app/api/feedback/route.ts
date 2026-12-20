import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** Same slug shape the content layer uses; the SQL constraints mirror it. */
const Slug = z.string().regex(/^[a-z0-9-]{1,64}$/);
const RoundId = z.string().regex(/^[a-z0-9-]{1,80}$/);

const FeedbackSchema = z.object({
  scenarioId: Slug,
  roundId: RoundId,
  quoteId: RoundId.optional(),
  verdict: z.enum(["fair", "obscure"]),
  playerId: z.string().min(1).max(64).optional(),
});

/**
 * ADR-0025 analytics loop: one small fairness vote per reveal.
 * Best-effort like the relay broadcast: without Supabase config the vote is
 * accepted and dropped, never an error the player sees.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = FeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid feedback" }, { status: 400 });
  }

  const client = createServerSupabase();
  if (!client) {
    return NextResponse.json({ stored: false, mode: "memory" }, { status: 202 });
  }

  const { scenarioId, roundId, quoteId, verdict, playerId } = parsed.data;
  const { error } = await client.from("round_feedback").insert({
    scenario_id: scenarioId,
    round_id: roundId,
    quote_id: quoteId ?? null,
    verdict,
    player_id: playerId ?? null,
  });

  if (error) {
    return NextResponse.json({ error: "Could not store feedback" }, { status: 503 });
  }
  return NextResponse.json({ stored: true }, { status: 201 });
}
