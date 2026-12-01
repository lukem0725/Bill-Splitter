-- Run this once in your Supabase project: Dashboard > SQL Editor > New query.
-- Creates the table that stores saved splits. Row Level Security makes sure
-- each signed-in user can only see, add and delete their own splits.

create table if not exists public.splits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null default '',
  total_cents integer not null,
  data        jsonb not null,          -- people, items, tax/tip and per-person results
  created_at  timestamptz not null default now()
);

create index if not exists splits_user_created_idx
  on public.splits (user_id, created_at desc);

alter table public.splits enable row level security;

drop policy if exists "Users read own splits" on public.splits;
create policy "Users read own splits" on public.splits
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users add own splits" on public.splits;
create policy "Users add own splits" on public.splits
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own splits" on public.splits;
create policy "Users delete own splits" on public.splits
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Newer Supabase projects don't expose new tables to the API automatically,
-- so give signed-in users access. RLS above still limits them to their own rows.
-- Logged-out visitors (anon) get no access at all.
grant select, insert, delete on public.splits to authenticated;
