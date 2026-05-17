-- Run in Supabase SQL Editor (once per project).
-- Lets other riders see a departing member's last position for 2 minutes, then hide them.

alter table public.group_members
  add column if not exists left_at timestamptz;

comment on column public.group_members.left_at is
  'When set, member left the group; app hides live map marker after a short grace period.';
