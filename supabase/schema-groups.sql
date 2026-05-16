-- Optional: run after schema.sql for multi-user group activities + cloud sync
-- Re-run supabase/schema-groups-fix-rls.sql if you already applied an older version.

create table if not exists public.group_sessions (
  id text primary key,
  invite_code text unique not null,
  host_user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id text not null references public.group_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  activity_id text,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.group_live_locations (
  group_id text not null references public.group_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text,
  latitude double precision not null,
  longitude double precision not null,
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.group_ride_plans (
  group_id text primary key references public.group_sessions (id) on delete cascade,
  destination_id text not null,
  destination_name text not null,
  destination_lat double precision not null,
  destination_lng double precision not null,
  set_by_user_id uuid not null references auth.users (id) on delete cascade,
  set_by_name text not null,
  updated_at timestamptz not null default now(),
  ride_started_at timestamptz,
  started_by_user_id uuid references auth.users (id) on delete set null,
  started_by_name text
);

alter table public.group_sessions enable row level security;
alter table public.group_members enable row level security;
alter table public.group_live_locations enable row level security;
alter table public.group_ride_plans enable row level security;

-- Avoid RLS recursion: policies must not SELECT from the same table they protect.
-- These helpers run as owner and bypass RLS for the membership check only.
create or replace function public.is_group_member(check_group_id text)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = check_group_id
      and user_id = auth.uid()
  );
$$;

grant execute on function public.is_group_member(text) to authenticated;

create or replace function public.group_session_exists(check_group_id text)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.group_sessions where id = check_group_id
  );
$$;

grant execute on function public.group_session_exists(text) to authenticated;

-- ── group_sessions ───────────────────────────────────────────────────────────

drop policy if exists "Members read group sessions" on public.group_sessions;
drop policy if exists "Authenticated lookup session by invite code" on public.group_sessions;
drop policy if exists "Host creates group sessions" on public.group_sessions;
drop policy if exists "group_sessions_select" on public.group_sessions;
drop policy if exists "group_sessions_insert" on public.group_sessions;

create policy "group_sessions_select"
  on public.group_sessions for select
  to authenticated
  using (
    auth.uid() is not null
    and (
      public.is_group_member(id)
      or auth.uid() = host_user_id
    )
  );

-- Joiners must resolve a session by invite code before they are members.
create policy "group_sessions_select_by_invite"
  on public.group_sessions for select
  to authenticated
  using (auth.uid() is not null);

create policy "group_sessions_insert"
  on public.group_sessions for insert
  to authenticated
  with check (auth.uid() = host_user_id);

-- ── group_members ──────────────────────────────────────────────────────────────

drop policy if exists "Members read group members" on public.group_members;
drop policy if exists "Users upsert own membership" on public.group_members;
drop policy if exists "Users update own membership" on public.group_members;
drop policy if exists "group_members_select" on public.group_members;
drop policy if exists "group_members_insert" on public.group_members;
drop policy if exists "group_members_update" on public.group_members;

create policy "group_members_select"
  on public.group_members for select
  to authenticated
  using (
    public.is_group_member(group_id)
    or user_id = auth.uid()
  );

create policy "group_members_insert"
  on public.group_members for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and public.group_session_exists(group_id)
  );

create policy "group_members_update"
  on public.group_members for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── group_live_locations ───────────────────────────────────────────────────────

drop policy if exists "Members read live locations" on public.group_live_locations;
drop policy if exists "Users upsert own live location" on public.group_live_locations;
drop policy if exists "Users update own live location" on public.group_live_locations;
drop policy if exists "group_live_select" on public.group_live_locations;
drop policy if exists "group_live_insert" on public.group_live_locations;
drop policy if exists "group_live_update" on public.group_live_locations;

create policy "group_live_select"
  on public.group_live_locations for select
  to authenticated
  using (public.is_group_member(group_id));

create policy "group_live_insert"
  on public.group_live_locations for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "group_live_update"
  on public.group_live_locations for update
  to authenticated
  using (auth.uid() = user_id);

-- ── group_ride_plans (shared destination + group start) ─────────────────────

drop policy if exists "group_ride_plan_select" on public.group_ride_plans;
drop policy if exists "group_ride_plan_insert" on public.group_ride_plans;
drop policy if exists "group_ride_plan_update" on public.group_ride_plans;
drop policy if exists "group_ride_plan_delete" on public.group_ride_plans;

create policy "group_ride_plan_select"
  on public.group_ride_plans for select
  to authenticated
  using (public.is_group_member(group_id));

create policy "group_ride_plan_insert"
  on public.group_ride_plans for insert
  to authenticated
  with check (
    public.is_group_member(group_id)
    and auth.uid() = set_by_user_id
  );

create policy "group_ride_plan_update"
  on public.group_ride_plans for update
  to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

create policy "group_ride_plan_delete"
  on public.group_ride_plans for delete
  to authenticated
  using (public.is_group_member(group_id));
