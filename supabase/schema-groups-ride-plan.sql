-- Shared group ride destination + synchronized start (run after schema-groups.sql)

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

alter table public.group_ride_plans enable row level security;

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
