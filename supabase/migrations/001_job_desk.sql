-- One private row per person: profile, resume text and applications.
create table if not exists public.people (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 1000000),
  updated_at timestamptz not null default now()
);
alter table public.people enable row level security;
revoke all on public.people from anon, authenticated;
grant select, insert, update, delete on public.people to authenticated;
create policy "read own" on public.people for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own" on public.people for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own" on public.people for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own" on public.people for delete to authenticated using ((select auth.uid()) = user_id);

create or replace function public.touch_people() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = clock_timestamp(); return new; end $$;
create trigger touch_people before update on public.people for each row execute function public.touch_people();

-- Lets a signed-in person delete their own account and everything in it.
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Used only by the search function. No visitor can read or write these.
create table if not exists public.search_cache (key text primary key, at timestamptz not null default now(), jobs jsonb not null);
create table if not exists public.search_use (day date not null default current_date, who text not null, n int not null default 0, primary key (day, who));
alter table public.search_cache enable row level security;
alter table public.search_use enable row level security;
revoke all on public.search_cache, public.search_use from anon, authenticated;
grant select, insert, update, delete on public.search_cache, public.search_use to service_role;

create or replace function public.count_use(p_who text) returns int language plpgsql set search_path = '' as $$
declare v int;
begin
  delete from public.search_use where day < current_date - 1 and who not like 'month:%';
  delete from public.search_cache where at < now() - interval '3 days';
  insert into public.search_use as u (day, who, n)
    values (case when p_who like 'month:%' then date_trunc('month', current_date)::date else current_date end, p_who, 1)
    on conflict (day, who) do update set n = u.n + 1 returning u.n into v;
  return v;
end $$;
revoke all on function public.count_use(text) from public, anon, authenticated;
grant execute on function public.count_use(text) to service_role;
