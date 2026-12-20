import fs from "node:fs";
import path from "node:path";

/**
 * Non-destructive Supabase setup check for M3. Never prints key values.
 * Usage: npm run supabase:check
 */
const root = process.cwd();
const file = path.join(root, ".env.local");

function readEnv() {
  const out = {};
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      let value = match[2].trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      out[match[1]] = value;
    }
  }
  for (const key of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"]) {
    if (!out[key] && process.env[key]) out[key] = process.env[key];
  }
  return out;
}

const mask = (v) => (v ? `${v.slice(0, 8)}… (${v.length} chars)` : "MISSING");
const env = readEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const pub = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = env.SUPABASE_SECRET_KEY;

const results = [];
const check = (name, ok, detail) => results.push({ name, ok, detail });

check(".env.local exists", fs.existsSync(file), fs.existsSync(file) ? file : "create it from .env.example");
check("NEXT_PUBLIC_SUPABASE_URL", Boolean(url), url || "missing");
check("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", Boolean(pub), mask(pub));
check("SUPABASE_SECRET_KEY", Boolean(secret), mask(secret));

if (!url || !pub || !secret) {
  report();
  process.exit(1);
}

async function get(pathname, key, { bearer = false } = {}) {
  try {
    const headers = { apikey: key };
    if (bearer) headers.Authorization = `Bearer ${key}`;
    const response = await fetch(`${url}${pathname}`, { headers, signal: AbortSignal.timeout(10000) });
    const text = await response.text();
    let body = null;
    try { body = JSON.parse(text); } catch { /* non-JSON */ }
    return { status: response.status, body, text: text.slice(0, 300) };
  } catch (error) {
    return { status: 0, error: error.message };
  }
}

const settings = await get("/auth/v1/settings", pub);
check("Project reachable (Auth settings)", settings.status === 200, `HTTP ${settings.status}`);

const table = await get("/rest/v1/relay_room_state?select=code&limit=1", secret, { bearer: true });
const missingTable = table.status === 404 && /schema cache|Could not find the table/i.test(table.body?.message ?? table.text ?? "");
check(
  "relay_room_state table + secret key",
  table.status === 200,
  table.status === 200
    ? "OK (migration applied)"
    : missingTable
      ? "HTTP 404 — migrations NOT applied; run supabase/migrations/0001_verse_relay.sql then 0002_relay_realtime_membership.sql in the SQL Editor"
      : `HTTP ${table.status} ${table.body?.message ?? table.text ?? ""}`,
);

const members = await get("/rest/v1/relay_room_members?select=code&limit=1", secret, { bearer: true });
const missingMembers = members.status === 404 && /schema cache|Could not find the table/i.test(members.body?.message ?? members.text ?? "");
check(
  "relay_room_members bridge (0002)",
  members.status === 200,
  members.status === 200
    ? "OK (Realtime membership migration applied)"
    : missingMembers
      ? "HTTP 404 — apply migration 0002_relay_realtime_membership.sql"
      : `HTTP ${members.status} ${members.body?.message ?? members.text ?? ""}`,
);

const feedback = await get("/rest/v1/round_feedback?select=id&limit=1", secret, { bearer: true });
const missingFeedback = feedback.status === 404 && /schema cache|Could not find the table/i.test(feedback.body?.message ?? feedback.text ?? "");
check(
  "round_feedback table (0003)",
  feedback.status === 200,
  feedback.status === 200
    ? "OK (analytics migration applied)"
    : missingFeedback
      ? "HTTP 404 — apply migration 0003_round_feedback.sql"
      : `HTTP ${feedback.status} ${feedback.body?.message ?? feedback.text ?? ""}`,
);

const clientRead = await get("/rest/v1/relay_room_state?select=code&limit=1", pub);
check(
  "client cannot read state table",
  clientRead.status !== 200,
  clientRead.status === 200
    ? "WARNING: publishable key can read state — check RLS/grants"
    : missingTable
      ? "not conclusive yet (table does not exist); re-check after migration"
      : `HTTP ${clientRead.status} (denied, expected)`,
);

const anonEnabled = settings.body?.external?.anonymous_users;
check(
  "anonymous sign-ins enabled",
  anonEnabled === true,
  settings.status !== 200
    ? `settings unavailable (HTTP ${settings.status})`
    : anonEnabled === true
      ? "OK"
      : "OFF — enable in Dashboard → Auth → Sign In / Providers → Anonymous Sign-Ins",
);

report();
process.exit(results.every((r) => r.ok) ? 0 : 1);

function report() {
  console.log("\nSupabase setup check (M3)\n" + "=".repeat(40));
  for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name.padEnd(34)} ${r.detail}`);
  const failed = results.filter((r) => !r.ok);
  console.log("=".repeat(40));
  console.log(failed.length === 0 ? "All checks passed." : `${failed.length} check(s) need attention.`);
  if (!fs.existsSync(file) || !url || !pub || !secret) {
    console.log("\nNext: copy .env.example to .env.local and fill in the three values from");
    console.log("your project's Connect dialog. See docs/SUPABASE_SETUP.md.");
    console.log("Afterwards run `npm run build` again (NEXT_PUBLIC_* vars are inlined at build time).");
  }
}
