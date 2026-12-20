# Supabase setup — M3 Verse Relay

Step-by-step provisioning for the four-player, real-time Verse Relay mode (M3, Phase 1c).
Read alongside `supabase/migrations/0001_verse_relay.sql`, `docs/adr/0003-supabase-realtime.md`,
`docs/PLAN.md` §5, `milestones.md` M3 and `agents.md`.

**You can skip all of this for local UI work.** If the three environment variables below are not
set, the app falls back to an in-memory dev store (built by the application code), so the lobby,
live round, reveal and results screens are testable locally with no Supabase project. The dev store
is process-local and non-authoritative: it is *not* a substitute for the server-authoritative
Route Handlers in production.

## Why the schema looks the way it does

- Scoring authority is server-side (ADR-0003). Route Handlers use the **secret** key, which maps to
  the `service_role` Postgres role (`BYPASSRLS`), to write rooms, players, rounds, answers and
  results. There are no client-facing `INSERT`/`UPDATE`/`DELETE` policies or grants on any table,
  so a browser cannot award itself points. Every RLS policy is `TO authenticated` with a real
  membership predicate; `TO authenticated` alone would be a BOLA/IDOR hole.
- Two 2026 platform changes are baked into the migration:
  - **2026-04-28 — "Tables not exposed to Data and GraphQL API automatically"**: new `public`
    tables get no default grants. The migration contains explicit `GRANT SELECT` statements for the
    tables clients read, plus DML grants for `service_role`. RLS still governs *which rows* are
    visible; grants govern whether the table is reachable at all.
  - **2026-07-14 — "Realtime schema is now fully locked down against modifications"**: you cannot
    create/alter/drop objects in `realtime`, but RLS policies on `realtime.messages` still work.
    The migration adds Realtime Authorization policies there and deliberately does **not** run
    `alter table realtime.messages enable row level security` (that fails with "must be owner of
    table messages" and aborts the whole transaction).
- **2026-12-11 — Realtime Replay GA**: `persist`/`replay` need a `persistence` RLS policy separate
  from `broadcast`, and private channels. The migration includes the persistence insert policy;
  private channels are enforced in Realtime Settings (step 6). `@supabase/supabase-js` is pinned at
  **2.120.1** for Replay/persist support (`persist` shipped in 2.119.0); do not downgrade it when
  resolving dependency conflicts.
- Migration filename: the Supabase CLI was **not available** in the authoring workspace, so the
  fallback convention `0001_verse_relay.sql` was used. If you install the CLI and want CLI-managed
  migrations, run `supabase migration new verse_relay` (it emits
  `<YYYYMMDDHHMMSS>_verse_relay.sql`) and rename the file to that exact timestamped name before
  `supabase db push`. The SQL itself is identical in both paths.

## 1. Create the project

1. Sign in at <https://supabase.com/dashboard> and create a new project (any region close to the
   players; keep the database password somewhere safe).
2. Note the **Project URL** (`https://<project-ref>.supabase.co`) and the **project ref**.
3. Project creation now includes an "Automatically expose new tables" / Data API exposure setting.
   Leave it off (the default for new projects since 2026-05-30, enforced on all projects since
   2026-10-30). The migration's explicit `GRANT`s assume this behaviour.

## 2. Run the migration

Two options — pick one.

**Option A — SQL Editor (no CLI needed)**

1. Open **SQL Editor → New query** in the dashboard.
2. Paste the entire contents of `supabase/migrations/0001_verse_relay.sql` and run it.
3. Confirm "Success. No rows returned". The file is a single imperative migration; do not run only
   part of it (the `create policy` statements on `realtime.messages` come last).

**Option B — Supabase CLI**

```powershell
supabase login
supabase link --project-ref <project-ref>
supabase db push
```

`supabase db push` applies files from `supabase/migrations/` in version order. If you adopt CLI
migrations, first rename the file to the timestamped form from `supabase migration new verse_relay`
(see the filename note above). Afterwards, `supabase migration list` should show it applied.
Optionally run `supabase db advisors` (CLI v2.81.3+) and clear any RLS / missing-FK-index findings.

The migration creates six tables:

| Table | Purpose |
| --- | --- |
| `public.rooms` | Room metadata, six-character uppercase `code`, status, passage pack, host |
| `public.room_players` | Seats 1–4, display name, ready state (four-player cap enforced by `check` + `unique`) |
| `public.rounds` | Eight rounds, deterministic seed, four candidate lines, correct option, status |
| `public.answers` | Server-recorded locks with `received_at` (server receipt time) and `score_delta` |
| `public.match_results` | Final leaderboard per room |
| `public.relay_room_state` | **Phase 1 server-authoritative working state**: one `jsonb` RoomState document per `code`, written only by the Route Handlers with the secret key |

`relay_room_state` is worth calling out: it is the live, whole-state snapshot the Route Handlers
read and write in one round trip (plus `updated_at`). It is **not** exposed to clients — no grants,
no policies, `force row level security`. The app reads room state through Route Handlers only. The
normalised `rooms` / `room_players` / `rounds` / `answers` / `match_results` tables are the
analytics and source-of-truth schema for Phase 2 (cloud progress, leaderboards, reporting), and
also the durable audit trail the server writes. They are not the live working set in Phase 1.

## 3. Enable anonymous sign-ins

Verse Relay channels are **private** (Realtime Authorization). Private does not mean "logged in with
an account": Supabase Auth anonymous sign-ins give each guest an `auth.users` row and the
`authenticated` Postgres role, which is exactly what the migration's `TO authenticated` policies and
Realtime policies match. Without this step a browser has only the `anon` role, which has no policies
and therefore sees zero rows / cannot join.

1. **Authentication → Sign In / Providers → Anonymous Sign-Ins → enable**.
2. On a local/self-hosted CLI stack, set the equivalent in `supabase/config.toml` instead.
3. Consider enabling CAPTCHA (Authentication → Rate Limits / Auth protection) — anonymous sign-ins
   are IP-rate-limited at 30/hour by default and create real user rows.

In the app: `supabase.auth.signInAnonymously()` on the client, then `await supabase.realtime.setAuth()`
before subscribing. Use dynamic rendering for any Next.js page that reads anonymous user metadata.

## 4. Get the API keys

**Project Settings → API Keys** (or the **Connect** dialog). Use the new key types:

- **Publishable key** `sb_publishable_...` — safe in the browser.
- **Secret key** `sb_secret_...` — server only; bypasses RLS. Never prefix its env var with
  `NEXT_PUBLIC_`, never commit it, never send it to the browser, and never put it in a URL.

The legacy `anon` and `service_role` JWT keys (the long `eyJ...` strings) are **deprecated in early
2027** in favour of publishable/secret keys; do not use them for new work. A secret key resolves to
the `service_role` Postgres role, whose `BYPASSRLS` attribute is why Route Handlers can write even
though `force row level security` is on.

## 5. Set environment variables

Create `.env.local` at the repository root (it is gitignored):

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
```

Those are the exact names read by the app. `NEXT_PUBLIC_*` values are bundled into client code; the
secret key is read only in server-side Route Handlers. Restart `npm run dev` after changing them.
On a hosting provider, set the same three names as project environment variables.

## 6. Enable / configure Realtime

1. Realtime is enabled by default on hosted projects; open the dashboard's **Realtime Settings**
   screen (`/project/_/realtime/settings`) to confirm and to review channel restrictions, the
   connection pool size and max concurrent clients.
2. In that same **Realtime Settings** screen, **disable "Allow public access"**. This is required
   to enforce private channels; otherwise Realtime Authorization policies can be bypassed by a
   public channel.
3. Create channels with `config: { private: true }` and topic `room:<CODE>`. The migration's
   `realtime.messages` policies check the `room:` prefix plus an exact `room_players` → `rooms.code`
   membership match for `(select auth.uid())`, so guessing a code grants nothing.
4. Do **not** add the six tables to `supabase_realtime` (the migration deliberately omits
   `alter publication supabase_realtime add table ...`). Verse Relay uses Broadcast and Presence,
   not Postgres Changes; publishing our tables would stream their WAL for no consumer.
5. Broadcast events are `round:start`, `answer:accepted`, `round:reveal`, `match:end` (ADR-0003).
   With Replay GA (2026-12-11) the client subscribes with
   `broadcast: { ack: true, replay: { since, limit } }` and sends `persist: true`; messages are kept
   up to 72 hours and replay returns at most 100. Put the monotonically increasing `roundId` in each
   payload so the idempotent reducers (ADR-0006) ignore duplicates.

## 7. Verify with test queries

Run these in the SQL Editor after the migration (catalog queries are not subject to RLS, so they
work even though the SQL Editor's `postgres` role is subject to `FORCE ROW LEVEL SECURITY`):

```sql
-- 1. All six tables exist with RLS enabled and forced.
select relname, relrowsecurity, relforcerowsecurity
from pg_class
where oid in (
  'public.rooms'::regclass, 'public.room_players'::regclass, 'public.rounds'::regclass,
  'public.answers'::regclass, 'public.match_results'::regclass,
  'public.relay_room_state'::regclass
)
order by relname;

-- 2. Policies: expect only SELECT policies in public (all TO authenticated) and the
--    three Realtime Authorization policies on realtime.messages.
select schemaname, tablename, policyname, roles, cmd
from pg_policies
where (schemaname = 'public' and tablename in
       ('rooms','room_players','rounds','answers','match_results','relay_room_state'))
   or (schemaname = 'realtime' and tablename = 'messages')
order by schemaname, tablename, policyname;

-- 3. Grants: anon/authenticated get SELECT only on the five readable tables;
--    relay_room_state has none; service_role has the server-side DML set.
select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon', 'authenticated', 'service_role')
group by table_name, grantee
order by table_name, grantee;

-- 4. No foreign key is missing an index (schema-foreign-key-indexes rule).
select c.conrelid::regclass as table_name, a.attname as fk_column
from pg_constraint c
join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
where c.contype = 'f'
  and c.connamespace = 'public'::regnamespace
  and not exists (
    select 1 from pg_index i
    where i.indrelid = c.conrelid and a.attnum = any(i.indkey)
  );
-- Expected: zero rows.
```

Then check the client path with the publishable key (or the dashboard's **RLS Tester**):

```sql
-- As an unauthenticated request there is no auth.uid(), so every policy returns no rows.
set role anon;
select count(*) from public.rooms;          -- 0, no error
reset role;

set role authenticated;
select count(*) from public.answers;        -- 0, no error (auth.uid() is null)
reset role;
```

Run this one separately (it intentionally errors, which aborts the rest of a multi-statement
editor run):

```sql
set role authenticated;
select count(*) from public.relay_room_state; -- permission denied for table (no grant) — expected
reset role;
```

A real membership read needs an actual anonymous-sign-in JWT: sign in with
`supabase.auth.signInAnonymously()`, create a room through the app (server writes the
`rooms` and `room_players` rows with the secret key), then query `rooms` from that browser session
and confirm only that room is visible. Finally confirm the channel:

```ts
const channel = supabase.channel(`room:${code}`, {
  config: { private: true, broadcast: { ack: true, replay: { since: Date.now() - 3_600_000, limit: 100 } } },
})
channel.subscribe((status) => console.log(status)) // expect SUBSCRIBED for a member
```

## CLI push path (instead of the SQL Editor)

The Supabase CLI is installed as a pinned dev dependency (`supabase` 3.6.0, CLI v3). To push the
migrations from the terminal instead of pasting SQL:

```powershell
# 1. Authenticate — do this in YOUR terminal (browser flow needs a human)
npx supabase login

# 2. Link the project (project ref is the subdomain of NEXT_PUBLIC_SUPABASE_URL)
npx supabase link --project-ref wprbjtgzbwxjsehgeakz

# 3. Push both migrations
npm run supabase:push        # supabase db push --remote --yes
```

Notes:

- CLI v3 targets the **local** stack by default; `--remote` is required, and `--yes` (or an exported
  `SUPABASE_YES`) is required for hosted changes in a non-interactive shell. `--yes` cannot come
  from a `.env` file.
- `supabase login` browser flow creates a classic token with full account access. Prefer a **scoped
  personal access token** with `project_admin_read`, `projects_read`, `database_write` and
  `database_pooling_config_read`, then either `npx supabase login --token <token>` or export
  `SUPABASE_ACCESS_TOKEN`. `supabase db push --remote` can then run without a DB password.
- Alternatively pass `--password` / `SUPABASE_DB_PASSWORD` (the project's database password).
- The local stack (`supabase start`, `db push --dry-run`) needs Docker; it is not available in this
  workspace, so validate against the remote only.
- `supabase db query --remote --file <path>` is an alternative for a single SQL file.

After a successful push, run `npm run supabase:check`; the two table checks should turn PASS.

## After pushing — verification

```powershell
npm run supabase:check     # config, tables, RLS, anonymous sign-ins (prints no secrets)
npm start                  # in one terminal
npm run supabase:verify    # in another; full live 4-player / 8-round verification
```

`supabase:verify` creates an anonymous user, creates a room through the app (passing
`authUserId`), checks the `relay_room_members` bridge and `relay_room_state` persistence,
subscribes to the private `room:<CODE>` channel over WebSocket with that user's JWT, then plays
eight rounds, checks hydration from state and rematch. All 10 checks passed on 2026-12-16.

Note: a **REST** broadcast with `?private=true` using a user JWT returns 403 `Unauthorized`
(`realtime.topic()` is not set on that path). The app does not use it — the server publishes via
`httpSend` with the secret key, and clients only subscribe. The WebSocket `SUBSCRIBED` check is
the meaningful Realtime Authorization test.

## Migration order (important)

Apply **all three** files, in this order:

1. `supabase/migrations/0001_verse_relay.sql` — the six tables, indexes, RLS and initial
   `realtime.messages` policies.
2. `supabase/migrations/0002_relay_realtime_membership.sql` — the `relay_room_members` bridge that
   Phase 1 Route Handlers write with the secret key. It re-points the three Realtime Authorization
   policies at that bridge, because Phase 1 uses `relay_room_state` (jsonb) + local guest ids and
   never writes the normalised `rooms` / `room_players` tables. Without 0002, private channels are
   denied even with anonymous sign-ins enabled.
3. `supabase/migrations/0003_round_feedback.sql` — the server-only `round_feedback` table behind the
   reveal's "Fair round / Too obscure" votes (ADR-0025 analytics loop). No client grants; the
   `/api/feedback` Route Handler writes it with the secret key.

## Quick verification from this workspace

Run `npm run supabase:check` (implemented in `scripts/check-supabase.mjs`). It reads `.env.local`
without printing key values and checks: the project is reachable, `relay_room_state` and
`relay_room_members` exist and the
secret key works, the publishable key **cannot** read the state table (RLS/grants), and anonymous
sign-ins are enabled. Use it before the manual checklist below.

Note: `NEXT_PUBLIC_*` values are inlined by Next at **build** time, so after creating `.env.local`
run `npm run build` (or restart `npm run dev`) before testing the browser side.

## Known Realtime behaviours

- **`Missing messages partition`**: `realtime.messages` is partitioned by day, and a client
  connecting over WebSocket creates today's partition. A `persist` send before any client has
  connected can fail with this message. `lib/realtime/broadcast.ts` treats publishing as
  **best-effort** — a delivery failure is reported in the response but never fails room creation
  or a command. Clients hydrate from `GET /api/rooms/[code]` via
  `lib/realtime/hydrate.ts`, which rebuilds a renderable event log from the authoritative
  `relay_room_state` jsonb state.
- **Private channels** need anonymous sign-ins and the `relay_room_members` row written by the
  Route Handlers (migration 0002). If a client cannot subscribe, check that the anonymous user id
  was passed in the `join` command and that the row exists.

## Verification checklist — M3 exit criteria

Maps to `milestones.md` §M3. Do not mark M3 Done until all three exit criteria are checked and
`npm test` is green.

| # | Check | M3 criterion / provisioning gate |
| --- | --- | --- |
| 1 | Migration applied; six tables with `enable`+`force` RLS; zero missing-FK-index rows | Supabase project, schema, indexes and RLS (Postgres best-practices skill loaded first) |
| 2 | Anonymous sign-ins on; publishable + secret keys in `.env.local`; Realtime "Allow public access" off | Provisioning |
| 3 | Publishable-key client returns zero rows on `rooms` without a room membership; secret-key Route Handler can insert | Clients cannot self-grant |
| 4 | Four browsers join by code (seats 1–4) and complete eight synchronised rounds | **Four browsers join by code and complete eight synchronised rounds** |
| 5 | `answers.received_at` comes from server `now()` on the Route Handler path; no client timestamp is persisted | **Scores use server receipt time, not client time** |
| 6 | No `anon`/`authenticated` write grants or policies; `answers` has `unique (round_id, player_id)`; replayed/duplicate broadcast events leave the reducer state unchanged | **Clients cannot self-grant; reducers idempotent on duplicate events** |
| 7 | Passage packs are public-domain/cleared only; no `restricted` or uncleared modern line in a pack (ADR-0013) | Public-domain passage packs |
| 8 | `npm test`, `npm run typecheck`, `npm run build` clean | Standard gate before a milestone is marked done |

**Local fallback reminder:** with no env vars the app uses the in-memory dev store, so checks 4–6
can be exercised visually but are not authoritative until the Supabase project is provisioned.
