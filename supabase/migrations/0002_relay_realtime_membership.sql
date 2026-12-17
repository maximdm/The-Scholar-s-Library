-- 0002 — Realtime membership for the Phase 1 server-authoritative store
--
-- 0001 authored Realtime Authorization against the normalised `rooms` / `room_players`
-- tables (the Phase 2 analytics schema). Phase 1 does NOT write those tables: the Route
-- Handlers write the whole RoomState to `public.relay_room_state` (jsonb) and players are
-- identified by local guest ids, not auth.users UUIDs. That meant `(select auth.uid())`
-- membership checks could never succeed for an anonymous client joining `room:<CODE>`.
--
-- This migration adds the small membership bridge the server writes with the secret key,
-- and re-points the three realtime.messages policies at it. Apply AFTER 0001.
-- Rules applied: security-rls-basics, security-rls-performance, schema-foreign-key-indexes,
-- schema-constraints, schema-lowercase-identifiers, query-missing-indexes.

-- ---------------------------------------------------------------------------
-- 1. Membership bridge
-- ---------------------------------------------------------------------------
create table public.relay_room_members (
  code text not null,
  user_id uuid not null,
  guest_id text not null,
  seat integer not null,
  created_at timestamptz not null default now(),
  constraint relay_room_members_pkey primary key (code, user_id),
  constraint relay_room_members_code_check check (char_length(code) = 6 and code ~ '^[A-Z0-9]{6}$'),
  constraint relay_room_members_seat_check check (seat between 1 and 4),
  constraint relay_room_members_user_id_fkey
    foreign key (user_id) references auth.users (id) on delete cascade
);

-- Index the FK column explicitly (Postgres does not index FKs automatically).
create index relay_room_members_user_id_idx on public.relay_room_members (user_id);
create index relay_room_members_code_idx on public.relay_room_members (code);

alter table public.relay_room_members enable row level security;
alter table public.relay_room_members force row level security;

-- A signed-in (including anonymous) user may see only their own memberships.
-- (select auth.uid()) is evaluated once, not per row; the user_id index supports it.
create policy relay_room_members_select_own
on public.relay_room_members for select to authenticated
using (user_id = (select auth.uid()));

-- No INSERT/UPDATE/DELETE policies and no client grants: only the secret-key Route
-- Handlers write this table. UPDATE policies would need both USING and WITH CHECK; we
-- deliberately provide neither.
grant select on public.relay_room_members to authenticated;
grant select, insert, update, delete on public.relay_room_members to service_role;
revoke all on public.relay_room_members from anon;

-- ---------------------------------------------------------------------------
-- 2. Re-point Realtime Authorization at the bridge
-- ---------------------------------------------------------------------------
-- The realtime schema is locked down (2026-07-14), but RLS policies ON
-- realtime.messages are still manageable. Keep the safe `room:` prefix + code
-- format checks; swap the membership subquery for the bridge table.
drop policy if exists relay_members_receive_room_channel on "realtime"."messages";
drop policy if exists relay_members_send_and_persist_room_channel on "realtime"."messages";
drop policy if exists relay_members_track_presence on "realtime"."messages";

create policy relay_members_receive_room_channel
on "realtime"."messages" for select to authenticated
using (
  split_part((select realtime.topic()), ':', 1) = 'room'
  and split_part((select realtime.topic()), ':', 2) ~ '^[A-Z0-9]{6}$'
  and realtime.messages.extension in ('broadcast', 'presence', 'persistence')
  and exists (
    select 1
    from public.relay_room_members m
    where m.code = split_part((select realtime.topic()), ':', 2)
      and m.user_id = (select auth.uid())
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
    from public.relay_room_members m
    where m.code = split_part((select realtime.topic()), ':', 2)
      and m.user_id = (select auth.uid())
  )
);

create policy relay_members_track_presence
on "realtime"."messages" for insert to authenticated
with check (
  split_part((select realtime.topic()), ':', 1) = 'room'
  and split_part((select realtime.topic()), ':', 2) ~ '^[A-Z0-9]{6}$'
  and realtime.messages.extension in ('presence')
  and exists (
    select 1
    from public.relay_room_members m
    where m.code = split_part((select realtime.topic()), ':', 2)
      and m.user_id = (select auth.uid())
  )
);

-- ---------------------------------------------------------------------------
-- 3. Verification queries (run in SQL Editor after applying)
-- ---------------------------------------------------------------------------
-- select tablename, rowsecurity, forcerowsecurity from pg_tables
--   where schemaname = 'public' and tablename like 'relay_room%';
-- select indexname, tablename from pg_indexes
--   where schemaname = 'public' and tablename = 'relay_room_members';
-- select policyname, cmd, roles from pg_policies
--   where schemaname = 'realtime' and tablename = 'messages'
--     and policyname like 'relay_members%';
