-- Run in Supabase Dashboard → SQL → New query

create table if not exists public.activities (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  distance_m double precision not null default 0,
  duration_sec double precision not null default 0,
  elevation_gain_m double precision not null default 0,
  points jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activities_user_id_ended_at_idx
  on public.activities (user_id, ended_at desc);

alter table public.activities enable row level security;

create policy "Users read own activities"
  on public.activities for select
  using (auth.uid() = user_id);

create policy "Users insert own activities"
  on public.activities for insert
  with check (auth.uid() = user_id);

create policy "Users update own activities"
  on public.activities for update
  using (auth.uid() = user_id);

create policy "Users delete own activities"
  on public.activities for delete
  using (auth.uid() = user_id);
