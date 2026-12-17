import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

/**
 * End-to-end M3 verification against the live Supabase project + local app.
 * Run with the app serving (npm start / npm run dev): npm run supabase:verify
 * Never prints key values or tokens.
 */
const root = process.cwd();
const env = {};
const envFile = path.join(root, ".env.local");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    env[m[1]] = v;
  }
}

const url = (env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const pub = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = env.SUPABASE_SECRET_KEY;
const app = process.env.APP_URL || "http://localhost:3000";
const results = [];
const check = (name, ok, detail) => results.push({ name, ok, detail });

if (!url || !pub || !secret) {
  console.error("Missing Supabase config in .env.local");
  process.exit(1);
}

async function request(target, pathname, { method = "GET", key = pub, bearer = false, body, token } = {}) {
  const headers = { apikey: key };
  if (bearer) headers.Authorization = `Bearer ${token ?? key}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${target}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text.slice(0, 200); }
  return { status: res.status, data };
}

const auth = await request(url, "/auth/v1/signup", { method: "POST", body: {} });
const userId = auth.data?.user?.id;
const token = auth.data?.access_token;
check("anonymous sign-in", auth.status === 200 && Boolean(userId), `HTTP ${auth.status}, user ${userId ? "created" : "missing"}`);

const created = await request(app, "/api/rooms", {
  method: "POST",
  body: { playerId: "v1", name: "Host", avatar: "Owl", authUserId: userId },
});
const code = created.data?.code;
check("room creation (supabase mode)", created.status === 201 && created.data?.mode === "supabase", `HTTP ${created.status}, mode=${created.data?.mode}, broadcast=${created.data?.broadcast?.mode}`);
check("Realtime broadcast delivered", (created.data?.broadcast?.errors?.length ?? 1) === 0, `delivered=${created.data?.broadcast?.delivered}`);
if (!code) { report(); process.exit(1); }

const members = await request(url, `/rest/v1/relay_room_members?select=code,user_id,guest_id,seat&code=eq.${code}`, { key: secret, bearer: true });
check("relay_room_members bridge row", members.status === 200 && Array.isArray(members.data) && members.data.length === 1, `HTTP ${members.status}, rows=${Array.isArray(members.data) ? members.data.length : "n/a"}`);

const state = await request(url, `/rest/v1/relay_room_state?select=code&code=eq.${code}`, { key: secret, bearer: true });
check("authoritative state persisted", state.status === 200 && Array.isArray(state.data) && state.data.length === 1, `HTTP ${state.status}`);

// Clients only SUBSCRIBE (the server sends via httpSend with the secret key), so the
// meaningful check is the WebSocket subscription, which Realtime authorises by probing
// the SELECT policy on realtime.messages with the user's JWT.
const client = createClient(url, pub, { auth: { persistSession: false, autoRefreshToken: false } });
await client.realtime.setAuth(token);
const channel = client.channel(`room:${code}`, { config: { private: true } });
const subscribeStatus = await new Promise((resolve) => {
  let settled = false;
  const finish = (status) => { if (!settled) { settled = true; resolve(status); } };
  channel.subscribe((status) => {
    if (["SUBSCRIBED", "CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(status)) finish(status);
  });
  setTimeout(() => finish("TIMEOUT"), 15000);
});
await client.removeChannel(channel);
check("private Realtime channel authorised for member", subscribeStatus === "SUBSCRIBED", subscribeStatus);

async function act(body) {
  return request(app, `/api/rooms/${code}/actions`, { method: "POST", body });
}
for (const p of ["v2", "v3", "v4"]) await act({ type: "join", playerId: p, name: p, avatar: "Quill" });
for (const p of ["v1", "v2", "v3", "v4"]) await act({ type: "ready", playerId: p, ready: true });
const start = await act({ type: "start", playerId: "v1" });
const started = start.data?.state;
check(
  "4 players, first turn started",
  started?.status === "playing" && started?.rounds?.length === 1 && Boolean(started?.passage),
  `players=${started?.players?.length}, turns=${started?.rounds?.length}`,
);

// A miss must pass the turn, keep the line open and not reveal the answer.
let room = (await request(app, `/api/rooms/${code}`)).data?.state;
const first = room?.rounds?.[room.currentRoundIndex];
const wrongIndex = first ? (first.correctIndex + 1) % first.options.length : 0;
const miss = first
  ? await act({ type: "answer", playerId: first.playerId, roundId: first.id, optionIndex: wrongIndex })
  : { data: {} };
const afterMiss = miss.data?.state;
const missRevealed = miss.data?.events?.some((e) => e.type === "round:reveal");
check(
  "a miss passes the turn and keeps the line",
  Boolean(first) &&
    afterMiss?.lineIndex === room.lineIndex &&
    afterMiss?.rounds?.at(-1)?.playerId !== first.playerId &&
    !missRevealed,
  `line=${afterMiss?.lineIndex}, next=${afterMiss?.rounds?.at(-1)?.playerId}, revealed=${missRevealed}`,
);

// Answer correctly on every turn until the passage is exhausted.
let reveals = 0;
let ended = false;
let turns = 0;
while (turns < 60) {
  const current = await request(app, `/api/rooms/${code}`);
  const state = current.data?.state;
  if (!state || state.status !== "playing") {
    ended = state?.status === "finished";
    break;
  }
  const turn = state.rounds[state.currentRoundIndex];
  const result = await act({
    type: "answer",
    playerId: turn.playerId,
    roundId: turn.id,
    optionIndex: turn.correctIndex,
  });
  if (result.data?.events?.some((e) => e.type === "round:reveal")) reveals++;
  if (result.data?.events?.some((e) => e.type === "match:end")) {
    ended = true;
    break;
  }
  turns++;
}
check(
  "turns until the passage ends + match:end",
  ended && reveals > 0,
  `turns=${turns}, reveals=${reveals}, ended=${ended}`,
);

const hydrated = await request(app, `/api/rooms/${code}`);
check("client hydration from state", Array.isArray(hydrated.data?.events) && hydrated.data.events.length > 0, `events=${hydrated.data?.events?.length ?? 0}`);

const rematch = await act({ type: "rematch", playerId: "v1" });
check("rematch", rematch.data?.state?.status === "waiting", `status=${rematch.data?.state?.status}`);

report();
process.exit(results.every((r) => r.ok) ? 0 : 1);

function report() {
  console.log("\nLive Verse Relay verification (M3)\n" + "=".repeat(48));
  for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name.padEnd(42)} ${r.detail}`);
  console.log("=".repeat(48));
  console.log(results.every((r) => r.ok) ? "All checks passed." : `${results.filter((r) => !r.ok).length} check(s) failed.`);
}
