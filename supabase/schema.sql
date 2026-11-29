-- TensiTrack database schema.
-- Run once in Supabase Dashboard → SQL Editor → New query → paste → Run.

create table if not exists public.readings (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date        date not null,
  session     text not null check (session in ('Pagi', 'Malam')),
  systolic    int  not null check (systolic  between 40 and 300),
  diastolic   int  not null check (diastolic between 20 and 200),
  pulse       int  not null check (pulse     between 20 and 250),
  notes       text not null default '' check (char_length(notes) <= 500),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz,
  unique (user_id, date, session) -- one reading per session per day
);

-- Row Level Security: every user can only see and change their own readings.
alter table public.readings enable row level security;

drop policy if exists "readings_select_own" on public.readings;
drop policy if exists "readings_insert_own" on public.readings;
drop policy if exists "readings_update_own" on public.readings;
drop policy if exists "readings_delete_own" on public.readings;

create policy "readings_select_own" on public.readings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "readings_insert_own" on public.readings
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "readings_update_own" on public.readings
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "readings_delete_own" on public.readings
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Keep updated_at current on every edit.
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists readings_set_updated_at on public.readings;
create trigger readings_set_updated_at
  before update on public.readings
  for each row execute function public.set_updated_at();
