import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({ createServerSupabase: () => null }));

import { GET, PUT } from "@/app/api/progress/route";
import { emptyProgress } from "@/lib/progress/types";

describe("/api/progress", () => {
  it("rejects unauthenticated reads", async () => {
    const response = await GET(new Request("http://localhost/api/progress"));
    expect(response.status).toBe(401);
  });

  it("rejects unauthenticated writes before parsing the body", async () => {
    const record = emptyProgress({ kind: "account", userId: "u1" });
    const response = await PUT(
      new Request("http://localhost/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      }),
    );
    expect(response.status).toBe(401);
  });
});
