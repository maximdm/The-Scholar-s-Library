-- Migration 0001: Verse Relay (M3, Phase 1c)
-- The Scholar's Library — 4-player real-time rooms on Supabase Realtime.
-- References: ADR-0003, docs/PLAN.md §5, milestones.md M3, agents.md.
--
-- Supabase Postgres best-practice rules applied here:
--   security-rls-basics          — RLS enabled on every table, policies match the access model
--   security-rls-performance     — auth.uid() wrapped in (select auth.uid()), indexed policy columns
--   schema-foreign-key-indexes   — every FK column has an index (also speeds ON DELETE CASCADE)
--   query-missing-indexes        — indexes for hot lookups: room code, membership, round, answer
--   schema-lowercase-identifiers — every identifier is unquoted lowercase snake_case
--   schema-primary-keys          — bigint GENERATED ALWAYS AS IDENTITY keys (sequential, no UUIDv4 fragmentation)
--   schema-constraints           — named NOT NULL / CHECK / UNIQUE / FK constraints declared up front
--   query-partial-indexes        — partial indexes for the two hot filtered lookups (open lobbies, live rounds)
--
-- SECURITY MODEL (ADR-0003, agents.md): clients must NOT be able to self-grant scores.
--   * All INSERT/UPDATE/DELETE on these tables happens in Next.js Route Handlers using the
--     SUPABASE_SECRET_KEY (sb_secret_...). That key resolves to the service_role Postgres role,
--     which has BYPASSRLS, so it is unaffected by ENABLE/FORCE ROW LEVEL SECURITY and by these policies.
--   * There are NO client-facing INSERT/UPDATE/DELETE policies and NO write GRANTs for anon/authenticated.
--     `TO authenticated` alone would be authentication without authorization (BOLA/IDOR), so every
--     policy below carries a real ownership/membership predicate.
--   * No SECURITY DEFINER function exists in public (or anywhere else) to work around this.
--   * An UPDATE policy would need both USING and WITH CHECK, and UPDATE also requires a SELECT policy.
--     No UPDATE policies are created at all; SELECT policies exist for the five readable tables.
--   * auth.role() is deprecated and breaks with anonymous sign-ins; only explicit TO clauses are used.
--   * Anonymous sign-ins create real auth.users rows with the `authenticated` Postgres role, so guests
--     match `TO authenticated` policies. No policies target `anon`; a publishable key with no session
--     resolves to `anon` and sees zero rows (RLS denies by default even where a GRANT exists).
--
-- Filename note: the Supabase CLI was not installed in this workspace, so the fallback convention
-- `0001_verse_relay.sql` was used. `supabase migration new verse_relay` produces
-- `<YYYYMMDDHHMMSS>_verse_relay.sql`; rename this file to that form if you adopt CLI-managed migrations.
-- See docs/SUPABASE_SETUP.md.

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

-- A match room. `code` is the six-character uppercase invite code and the suffix of the
-- Realtime topic `room:<CODE>` (docs/PLAN.md §5 step 1).
create table public.rooms (
  id             bigint generated always as identity primary key,
  code           text not null,
  status         text not null default 'lobby',
  passage_pack   text not null,
  host_user_id   uuid not null,
  round_count    smallint not null default 8,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  started_at     timestamptz,
  finished_at    timestamptz,
  constraint rooms_code_key unique (code),
  constraint rooms_code_format_check check (char_length(code) = 6 and code ~ '^[A-Z0-9]{6}$'),
  constraint rooms_status_check check (status in ('lobby', 'in_progress', 'finished', 'abandoned')),
  -- Eight synchronised rounds in Phase 1 (docs/PLAN.md §5); relax in a later migration if needed.
  constraint rooms_round_count_check check (round_count = 8),
  constraint rooms_passage_pack_check check (char_length(passage_pack) between 1 and 64),
  constraint rooms_host_user_id_fkey foreign key (host_user_id)
    references auth.users (id) on delete cascade,
  constraint rooms_timestamps_check check (started_at is null or started_at >= created_at)
);

-- One row per seat. Seat is 1..4 (the Phase 1 cap); the (room_id, seat) unique constraint makes
-- the cap and the seat assignment race-safe at the database level.
create table public.room_players (
  id            bigint generated always as identity primary key,
  room_id       bigint not null,
  user_id       uuid not null,
  seat          smallint not null,
  display_name  text not null,
  is_ready      boolean not null default false,
  joined_at     timestamptz not null default now(),
  constraint room_players_room_id_fkey foreign key (room_id)
    references public.rooms (id) on delete cascade,
  constraint room_players_user_id_fkey foreign key (user_id)
    references auth.users (id) on delete cascade,
  constraint room_players_seat_check check (seat between 1 and 4),
  constraint room_players_display_name_check check (char_length(display_name) between 1 and 32),
  constraint room_players_room_id_seat_key unique (room_id, seat),
  constraint room_players_room_id_user_id_key unique (room_id, user_id)
);

-- One row per round. `id` is the monotonically increasing roundId that ADR-0006 requires for
-- idempotent reducers; it is the value sent in round:start / answer:accepted / round:reveal events.
-- `seed` is the deterministic server-side seed used to pick passage + four candidate lines.
-- `options` is exactly four verified, public-domain/cleared candidate lines (ADR-0013).
create table public.rounds (
  id              bigint generated always as identity primary key,
  room_id         bigint not null,
  round_number    smallint not null,
  passage_ref     text not null,
  seed            bigint not null,
  options         jsonb not null,
  correct_option  smallint not null,
  status          text not null default 'pending',
  started_at      timestamptz,
  revealed_at     timestamptz,
  constraint rounds_room_id_fkey foreign key (room_id)
    references public.rooms (id) on delete cascade,
  constraint rounds_round_number_check check (round_number between 1 and 8),
  constraint rounds_correct_option_check check (correct_option between 0 and 3),
  constraint rounds_options_check check (
    jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4
  ),
  constraint rounds_status_check check (status in ('pending', 'open', 'revealed', 'closed')),
  constraint rounds_passage_ref_check check (char_length(passage_ref) between 1 and 128),
  constraint rounds_room_id_round_number_key unique (room_id, round_number)
);

-- Server-recorded answers. `received_at` is SERVER receipt time (ADR-0003 risk mitigation) and
-- `score_delta` is server-computed; neither is ever derived from a client clock or client payload.
-- `room_id` is a deliberately denormalised FK so membership RLS is one indexed predicate away.
create table public.answers (
  id            bigint generated always as identity primary key,
  room_id       bigint not null,
  round_id      bigint not null,
  player_id     bigint not null,
  choice        smallint not null,
  is_correct    boolean not null,
  score_delta   integer not null default 0,
  received_at   timestamptz not null default now(),
  constraint answers_room_id_fkey foreign key (room_id)
    references public.rooms (id) on delete cascade,
  constraint answers_round_id_fkey foreign key (round_id)
    references public.rounds (id) on delete cascade,
  constraint answers_player_id_fkey foreign key (player_id)
    references public.room_players (id) on delete cascade,
  constraint answers_choice_check check (choice between 0 and 3),
  -- One lock per player per round: duplicate answer:accepted events cannot double-score.
  constraint answers_round_id_player_id_key unique (round_id, player_id)
);

-- Final leaderboard for a finished match. A rematch creates a new room (new code), so one result
-- set per room. Server-written only, like every other table here.
create table public.match_results (
  id             bigint generated always as identity primary key,
  room_id        bigint not null,
  player_id      bigint not null,
  rank           smallint not null,
  total_score    integer not null default 0,
  correct_count  smallint not null default 0,
  best_streak    smallint not null default 0,
  created_at     timestamptz not null default now(),
  constraint match_results_room_id_fkey foreign key (room_id)
    references public.rooms (id) on delete cascade,
  constraint match_results_player_id_fkey foreign key (player_id)
    references public.room_players (id) on delete cascade,
  constraint match_results_rank_check check (rank between 1 and 4),
  constraint match_results_correct_count_check check (correct_count between 0 and 8),
  constraint match_results_best_streak_check check (best_streak between 0 and 8),
  constraint match_results_room_id_player_id_key unique (room_id, player_id),
  constraint match_results_room_id_rank_key unique (room_id, rank)
);

-- Phase 1 server-authoritative working state, used by the Route Handlers.
--
-- WHY THIS COEXISTS WITH THE NORMALISED TABLES:
--   public.relay_room_state holds the whole serialised RoomState as one jsonb document. Phase 1
--   Route Handlers read/modify/write a single row per room code, so the authoritative snapshot and
--   the event broadcast can be produced in one round trip without reconstructing state from five
--   tables. The normalised rooms / room_players / rounds / answers / match_results tables are the
--   analytics and source-of-truth schema for Phase 2 (cloud progress, leaderboards, reporting,
--   ADR-0003 "persistent campaign progress and leaderboards later"); they are also what the
--   server writes for a durable audit trail. They are not the live working set in Phase 1.
--   RoomState is ephemeral: a stale row is harmless, and `code` is the join key with rooms.code.
--
-- ACCESS: no GRANTs and no policies for anon/authenticated. Only the secret key can touch this
-- table. The app reads room state through Route Handlers, never from the browser.
create table public.relay_room_state (
  code        text primary key,
  state       jsonb not null,
  updated_at  timestamptz not null default now(),
  constraint relay_room_state_code_check check (char_length(code) = 6 and code ~ '^[A-Z0-9]{6}$'),
  constraint relay_room_state_state_check check (jsonb_typeof(state) = 'object')
);

-- ---------------------------------------------------------------------------
-- 2. Indexes
-- ---------------------------------------------------------------------------
-- UNIQUE constraints above already create unique btree indexes. These cover the required hot
-- lookups: rooms(code) [rooms_code_key], answers(round_id, player_id)
-- [answers_round_id_player_id_key], room_players(room_id, seat) [room_players_room_id_seat_key],
-- plus rounds(room_id, round_number) and match_results(room_id, player_id).

-- 2a. One explicit index per foreign key column (schema-foreign-key-indexes). Indexing FKs also
--     makes ON DELETE CASCADE cheap instead of scanning the child table.
create index rooms_host_user_id_idx on public.rooms (host_user_id);
create index room_players_room_id_idx on public.room_players (room_id);
create index room_players_user_id_idx on public.room_players (user_id);
create index rounds_room_id_idx on public.rounds (room_id);
create index answers_room_id_idx on public.answers (room_id);
create index answers_round_id_idx on public.answers (round_id);
create index answers_player_id_idx on public.answers (player_id);
create index match_results_room_id_idx on public.match_results (room_id);
create index match_results_player_id_idx on public.match_results (player_id);

-- 2b. RLS policy / membership probes. Every rooms/rounds/answers/match_results SELECT policy and
--     the three Realtime Authorization policies probe "is auth.uid() a member of this room?" through
--     (user_id, room_id); a leading user_id column keeps that an index lookup, not a scan.
create index room_players_user_id_room_id_idx on public.room_players (user_id, room_id);
create index answers_room_id_received_at_idx on public.answers (room_id, received_at);

-- 2c. Partial indexes (query-partial-indexes): the lobby list and the current-round lookup are
--     always filtered on a status, and finished/abandoned rows dominate over time.
create index rooms_lobby_created_at_idx on public.rooms (created_at) where status = 'lobby';
create index rounds_open_room_idx on public.rounds (room_id, round_number)
  where status in ('pending', 'open');

-- ---------------------------------------------------------------------------
-- 3. Row Level Security
-- ---------------------------------------------------------------------------
alter table public.rooms            enable row level security;
alter table public.room_players     enable row level security;
alter table public.rounds           enable row level security;
alter table public.answers          enable row level security;
alter table public.match_results    enable row level security;
alter table public.relay_room_state enable row level security;

-- FORCE RLS on all six: FORCE also subjects the table owner (postgres) to the policies. The
-- secret key's service_role has BYPASSRLS, so server writes are unaffected.
alter table public.rooms            force row level security;
alter table public.room_players     force row level security;
alter table public.rounds           force row level security;
alter table public.answers          force row level security;
alter table public.match_results    force row level security;
alter table public.relay_room_state force row level security;

-- 3a. Client SELECT policies. All explicitly TO authenticated and all with a membership
--     predicate. There are deliberately NO to anon policies (an unauthenticated publishable-key
--     request therefore returns zero rows), and NO INSERT/UPDATE/DELETE policies at all: every
--     mutation goes through a Route Handler using SUPABASE_SECRET_KEY.
--
--     Recursion note: room_players_select_own is intentionally self-contained (it references only
--     auth.uid()), so the exists(...) subqueries on room_players in the other policies terminate
--     there. A membership policy on room_players that queried rooms would mutually recurse with
--     rooms_select_member and Postgres would abort with "infinite recursion detected in policy".
--     Consequently a guest reads their own player row directly; the four-player lobby roster comes
--     from Realtime presence and the server-authoritative Route Handler, as specified in ADR-0003.
create policy rooms_select_member
on public.rooms for select to authenticated
using (
  exists (
    select 1 from public.room_players rp
    where rp.room_id = rooms.id
      and rp.user_id = (select auth.uid())
  )
);

create policy room_players_select_own
on public.room_players for select to authenticated
using (
  (select auth.uid()) = room_players.user_id
);

create policy rounds_select_member
on public.rounds for select to authenticated
using (
  exists (
    select 1 from public.room_players rp
    where rp.room_id = rounds.room_id
      and rp.user_id = (select auth.uid())
  )
);

create policy answers_select_member
on public.answers for select to authenticated
using (
  exists (
    select 1 from public.room_players rp
    where rp.room_id = answers.room_id
      and rp.user_id = (select auth.uid())
  )
);

create policy match_results_select_member
on public.match_results for select to authenticated
using (
  exists (
    select 1 from public.room_players rp
    where rp.room_id = match_results.room_id
      and rp.user_id = (select auth.uid())
  )
);

-- ---------------------------------------------------------------------------
-- 4. Realtime Authorization (private channels)
-- ---------------------------------------------------------------------------
-- Changelog 2026-07-14 "Realtime schema is now fully locked down against modifications": creating,
-- altering or dropping objects in the realtime schema fails with a permission error, but RLS
-- policies ON realtime.messages still work (supautils lets postgres manage them without ownership).
-- We therefore do NOT emit `alter table realtime.messages enable row level security` — RLS is
-- already enabled there and that statement fails with "must be owner of table messages", aborting
-- the whole transaction before the create policy statements run.
--
-- Topic convention: `room:<CODE>` with CODE matching ^[A-Z0-9]{6}$. Because the code is dynamic,
-- the policy uses a safe `room:` prefix check on (select realtime.topic()) AND an exact membership
-- check against the code parsed out of that same topic. A guessed code grants nothing: the caller
-- must have a room_players row in that specific room. No `using (true)` anywhere.
--
-- Replay-friendly: Realtime Replay went GA on 2026-12-11. `persistence` is a separate extension
-- value from `broadcast`: the INSERT policy below allows a member to send AND to persist, and the
-- SELECT policy allows join + replay. The app opts in with persist: true / { ttl } on a private
-- channel with broadcast: { ack: true, replay: { since, limit } }; replay returns up to 100
-- messages from the last 72 hours (supabase-js 2.119.0+; this project pins 2.120.1). Replayed
-- events carry the roundId so the ADR-0006 reducers stay idempotent.
-- To actually enforce private channels, disable "Allow public access" in Realtime Settings
-- (docs/SUPABASE_SETUP.md) and create the channel with config: { private: true }.

create policy relay_members_receive_room_channel
on "realtime"."messages" for select to authenticated
using (
  split_part((select realtime.topic()), ':', 1) = 'room'
  and split_part((select realtime.topic()), ':', 2) ~ '^[A-Z0-9]{6}$'
  and realtime.messages.extension in ('broadcast', 'presence', 'persistence')
  and exists (
    select 1
    from public.room_players rp
    join public.rooms r on r.id = rp.room_id
    where rp.user_id = (select auth.uid())
      and r.code = split_part((select realtime.topic()), ':', 2)
  )
);

create policy relay_members_send_and_persist_room_channel
on "realtime"."messages" for insert to authenticated
with check (
  split_part((select realtime.topic()), ':', 1) = 'room'
  and split_part((select realtime.topic()), ':', 2) ~ '^[A-Z0-9]{6}$'
  and realtime.messages.extension in ('broadcast', 'persistence')
  and exists (
    select 1
    from public.room_players rp
    join public.rooms r on r.id = rp.room_id
    where rp.user_id = (select auth.uid())
      and r.code = split_part((select realtime.topic()), ':', 2)
  )
);

-- ADR-0003 uses presence for ready states. channel.track() needs an INSERT policy on the
-- 'presence' extension as well; kept separate so the broadcast/persistence policy matches the
-- Replay agent-prompt shape exactly. Same membership and topic predicates.
create policy relay_members_track_presence
on "realtime"."messages" for insert to authenticated
with check (
  split_part((select realtime.topic()), ':', 1) = 'room'
  and split_part((select realtime.topic()), ':', 2) ~ '^[A-Z0-9]{6}$'
  and realtime.messages.extension in ('presence')
  and exists (
    select 1
    from public.room_players rp
    join public.rooms r on r.id = rp.room_id
    where rp.user_id = (select auth.uid())
      and r.code = split_part((select realtime.topic()), ':', 2)
  )
);

-- ---------------------------------------------------------------------------
-- 5. Grants (Data API exposure)
-- ---------------------------------------------------------------------------
-- Changelog 2026-04-28 "Tables not exposed to Data and GraphQL API automatically": new public
-- tables no longer get default grants, so a missing GRANT yields "permission denied for table".
-- Grant SELECT ONLY to the client roles on the five tables clients may read. RLS remains a separate
-- layer that governs WHICH rows are visible; grants alone never expose a row. No INSERT/UPDATE/DELETE
-- grants to anon or authenticated exist here (and no such policies either), so clients cannot write.
grant select on
  public.rooms, public.room_players, public.rounds, public.answers, public.match_results
to anon, authenticated;

-- The secret key resolves to service_role (BYPASSRLS) but still needs table privileges, so grant
-- the server path the full DML set explicitly. Same breaking change applies to that role.
grant select, insert, update, delete on
  public.rooms, public.room_players, public.rounds, public.answers,
  public.match_results, public.relay_room_state
to service_role;

-- relay_room_state is server-only. Revoke even legacy auto-exposure grants defensively, and do not
-- create a membership SELECT policy for it: no grant + no policy + FORCE RLS = deny by default.
revoke all on public.relay_room_state from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. Publication
-- ---------------------------------------------------------------------------
-- We deliberately do NOT run:
--   alter publication supabase_realtime add table public.rooms;  (or any of the other five)
-- Verse Relay uses Broadcast + Presence (ADR-0003), not Postgres Changes / CDC. Adding these
-- tables to the publication would stream their WAL to Realtime for no consumer, increasing cost
-- and widening the surface for accidental data exposure. Broadcast from the Database relies on
-- the publication of realtime.messages, which Supabase manages and which is locked down (2026-07-14).
