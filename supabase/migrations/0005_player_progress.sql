-- Migration 0005: player progress sync (ADR-0027, ADR-0016 rule 5)
-- One row per authenticated user holding the whole versioned ProgressRecord as
-- jsonb. Writes happen only through the /api/progress Route Handler with the
-- secret key; the policies below are defence in depth for direct access.
-- Rules applied: security-rls-basics, security-rls-performance (auth.uid()
-- wrapped in (select auth.uid())), schema-foreign-key-indexes (the PK indexes
-- user_id), schema-lowercase-identifiers, schema-constraints.

create table public.player_progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  record     jsonb not null,
  updated_at timestamptz not null default now(),
  constraint player_progress_record_object_check
    check (jsonb_typeof(record) = 'object')
);

comment on table public.player_progress is
  'One versioned ProgressRecord (ADR-0016/0027) per authenticated user; server-written only via /api/progress.';

alter table public.player_progress enable row level security;
alter table public.player_progress force row level security;

create policy player_progress_select_own
  on public.player_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy player_progress_insert_own
  on public.player_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy player_progress_update_own
  on public.player_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.player_progress to authenticated;
revoke all on public.player_progress from anon;
