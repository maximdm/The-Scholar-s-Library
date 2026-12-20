import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({ createServerSupabase: () => null }));

import { POST } from "@/app/api/feedback/route";

function request(body: unknown) {
  return new Request("http://localhost/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const valid = {
  scenarioId: "king-of-elements",
  roundId: "king-of-elements-r1",
  quoteId: "all-things-are-water",
  verdict: "fair",
};

describe("POST /api/feedback", () => {
  it("rejects an unknown verdict", async () => {
    const response = await POST(request({ ...valid, verdict: "meh" }));
    expect(response.status).toBe(400);
  });

  it("rejects a malformed round id", async () => {
    const response = await POST(request({ ...valid, roundId: "not a round id!" }));
    expect(response.status).toBe(400);
  });

  it("accepts a valid vote when Supabase is not configured", async () => {
    const response = await POST(request(valid));
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ stored: false, mode: "memory" });
  });
});
