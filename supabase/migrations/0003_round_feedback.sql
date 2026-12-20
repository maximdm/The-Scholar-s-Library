-- 0003 — Round feedback for the analytics loop
--
-- Append-only votes from the reveal ("Fair round" / "Too obscure"), written by the
-- /api/feedback Route Handler with the secret key. There are no client grants or
-- policies: the browser never talks to this table directly.
-- Rules applied: security-rls-basics, security-rls-performance, query-missing-indexes,
-- schema-constraints, schema-lowercase-identifiers.

create table public.round_feedback (
  id bigint generated always as identity primary key,
  scenario_id text not null,
  round_id text not null,
  quote_id text,
  verdict text not null,
  player_id text,
  created_at timestamptz not null default now(),
  constraint round_feedback_scenario_id_check
    check (scenario_id ~ '^[a-z0-9-]{1,64}$'),
  constraint round_feedback_round_id_check
    check (round_id ~ '^[a-z0-9-]{1,80}$'),
  constraint round_feedback_quote_id_check
    check (quote_id is null or quote_id ~ '^[a-z0-9-]{1,80}$'),
  constraint round_feedback_player_id_check
    check (player_id is null or char_length(player_id) between 1 and 64),
  constraint round_feedback_verdict_check
    check (verdict in ('fair', 'obscure'))
);

comment on table public.round_feedback is
  'Append-only round fairness votes from the reveal; server-written only.';

-- Aggregating by round ("is this quote too obscure?") and by recency.
create index round_feedback_round_verdict_idx on public.round_feedback (round_id, verdict);
create index round_feedback_created_at_idx on public.round_feedback (created_at desc);

alter table public.round_feedback enable row level security;
alter table public.round_feedback force row level security;

-- No policies for anon/authenticated and no client grants: the secret-key Route
-- Handler is the only writer, and reads are for service-side analytics.
grant insert, select on public.round_feedback to service_role;
revoke all on public.round_feedback from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Verification queries (run in SQL Editor after applying)
-- ---------------------------------------------------------------------------
-- select relname, relrowsecurity, relforcerowsecurity
--   from pg_class where oid = 'public.round_feedback'::regclass;
-- select indexname from pg_indexes
--   where schemaname = 'public' and tablename = 'round_feedback';
-- select grantee, privilege_type from information_schema.role_table_grants
--   where table_schema = 'public' and table_name = 'round_feedback'
--   order by grantee, privilege_type;
