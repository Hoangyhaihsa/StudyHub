-- StudyHub database schema
-- Run this whole file in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Thành viên',
  created_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 48),
  invite_code text not null unique,
  jitsi_room text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  ended_at timestamptz,
  constraint valid_study_session_time check (ended_at is null or ended_at >= started_at)
);

create index if not exists study_sessions_user_idx on public.study_sessions(user_id);
create index if not exists study_sessions_room_idx on public.study_sessions(room_id);
create index if not exists rooms_created_by_idx on public.rooms(created_by);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Thành viên'))
  on conflict (id) do update set display_name = excluded.display_name;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.study_sessions enable row level security;

drop policy if exists "Profiles visible to signed in users" on public.profiles;
create policy "Profiles visible to signed in users" on public.profiles
for select to authenticated using (true);
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Signed in users view active rooms" on public.rooms;
create policy "Signed in users view active rooms" on public.rooms
for select to authenticated using (is_active = true or created_by = auth.uid());
drop policy if exists "Users create rooms" on public.rooms;
create policy "Users create rooms" on public.rooms
for insert to authenticated with check (created_by = auth.uid());
drop policy if exists "Room owners update rooms" on public.rooms;
create policy "Room owners update rooms" on public.rooms
for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

drop policy if exists "Users view own sessions" on public.study_sessions;
create policy "Users view own sessions" on public.study_sessions
for select to authenticated using (user_id = auth.uid());
drop policy if exists "Users start own sessions" on public.study_sessions;
create policy "Users start own sessions" on public.study_sessions
for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users update own sessions" on public.study_sessions;
create policy "Users update own sessions" on public.study_sessions
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.get_leaderboard(limit_count integer default 10)
returns table (user_id uuid, display_name text, total_seconds bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name,
    coalesce(sum(greatest(0, extract(epoch from (coalesce(s.ended_at, s.last_seen_at) - s.started_at)))::bigint), 0)::bigint as total_seconds
  from public.profiles p
  left join public.study_sessions s on s.user_id = p.id
  group by p.id, p.display_name
  order by total_seconds desc, p.display_name asc
  limit greatest(1, least(coalesce(limit_count, 10), 100));
$$;

create or replace function public.get_my_study_stats()
returns table (total_seconds bigint, sessions_count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    coalesce(sum(greatest(0, extract(epoch from (coalesce(ended_at, last_seen_at) - started_at)))::bigint), 0)::bigint,
    count(*)::bigint
  from public.study_sessions
  where user_id = auth.uid();
$$;

grant execute on function public.get_leaderboard(integer) to authenticated;
grant execute on function public.get_my_study_stats() to authenticated;
grant select, insert, update on public.rooms to authenticated;
grant select, insert, update on public.study_sessions to authenticated;
grant select, update on public.profiles to authenticated;
