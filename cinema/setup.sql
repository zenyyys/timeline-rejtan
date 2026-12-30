-- Rejtan Cinema. Uruchom w SQL Editor nowego projektu Supabase Free.
begin;

-- Identyfikator Twitcha z tabeli zarządzanej przez Auth. Nigdy z nicku ani user_metadata.
create or replace function public.cinema_host() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.identities
    where user_id = auth.uid() and provider = 'twitch'
      and provider_id in ('155748632','983802396') -- rejtan2137 i thezenyx
  );
$$;

create table if not exists public.cinema_movies (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 100),
  src text not null check (src = '' or (src like 'https://%' and length(src) <= 4096)),
  bytes bigint not null check (bytes >= 0),
  duration double precision not null check (duration > 0 and duration <= 86400),
  added timestamptz not null default now(),
  check (src <> '' or bytes > 0)
);

create table if not exists public.cinema_room (
  id integer primary key check (id=1),
  revision bigint not null default 0,
  film jsonb,
  mode text not null default 'idle' check (mode in ('idle','playing','paused','break')),
  seconds double precision not null default 0,
  changed bigint not null default 0,
  upcoming jsonb,
  history jsonb not null default '[]'::jsonb
);
insert into public.cinema_room(id) values(1) on conflict do nothing;
alter table public.cinema_room enable row level security;
alter table public.cinema_movies enable row level security;
revoke all on public.cinema_movies, public.cinema_room from public, anon, authenticated;
grant select on public.cinema_room to anon, authenticated;
grant select,insert,delete on public.cinema_movies to authenticated;
drop policy if exists cinema_watch on public.cinema_room;
create policy cinema_watch on public.cinema_room for select to anon, authenticated using (true);
drop policy if exists cinema_library on public.cinema_movies;
create policy cinema_library on public.cinema_movies for all to authenticated
  using ((select public.cinema_host())) with check ((select public.cinema_host()));

create or replace function public.cinema_read() returns jsonb
language sql security invoker set search_path = '' as $$
  select jsonb_build_object('room',to_jsonb(r),'host',public.cinema_host(),
    'now',floor(extract(epoch from clock_timestamp())*1000)) from public.cinema_room r where id=1;
$$;

-- Blokada wiersza i numer wersji zapobiegają nadpisaniu nowszej komendy z drugiej karty.
create or replace function public.cinema_command(
  action text, expected bigint, movie uuid default null, point double precision default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r public.cinema_room%rowtype;
  m public.cinema_movies%rowtype;
  stamp bigint;
  length_s double precision;
begin
  if not public.cinema_host() then raise exception 'host only' using errcode='42501'; end if;
  select * into strict r from public.cinema_room where id=1 for update;
  if r.revision is distinct from expected then raise exception 'stale version'; end if;
  stamp := floor(extract(epoch from clock_timestamp())*1000);
  if action in ('start','schedule') then
    select * into strict m from public.cinema_movies where id=movie;
    if action='schedule' then
      if point is null or not (point>stamp and point<stamp+366::bigint*86400000) then raise exception 'invalid date'; end if;
      r.upcoming := jsonb_build_object('id',m.id,'title',m.title,'at',point);
    else
      if r.film is not null then raise exception 'already running'; end if;
      r.film := to_jsonb(m) - 'added';
      r.mode := 'playing';
      r.seconds := 0;
      r.changed := stamp;
      if r.upcoming->>'id'=movie::text then r.upcoming := null; end if;
    end if;
  elsif action='unschedule' then
    r.upcoming := null;
  elsif r.film is null then raise exception 'empty room';
  else
    length_s := (r.film->>'duration')::double precision;
    if r.mode='playing' then r.seconds := least(length_s,r.seconds+(stamp-r.changed)/1000.0); end if;
    r.changed := stamp;
    case action
      when 'pause' then r.mode := 'paused';
      when 'break' then r.mode := 'break';
      when 'play' then
        if r.seconds>=length_s then r.seconds := 0; end if;
        r.mode := 'playing';
      when 'seek' then
        if point is null or not (point>=0 and point<=length_s) then raise exception 'invalid position'; end if;
        r.seconds := point;
      when 'end' then
        r.history := (jsonb_build_array(jsonb_build_object('title',r.film->>'title','at',stamp)) || r.history) - 12;
        r.film := null;
        r.seconds := 0;
        r.mode := 'idle';
      else raise exception 'unknown action';
    end case;
  end if;
  update public.cinema_room set revision=r.revision+1, film=r.film, mode=r.mode, seconds=r.seconds,
    changed=r.changed, upcoming=r.upcoming, history=r.history where id=1;
  return public.cinema_read();
end;
$$;
revoke all on function public.cinema_host(), public.cinema_read(), public.cinema_command(text,bigint,uuid,double precision) from public,anon,authenticated;
grant execute on function public.cinema_host(), public.cinema_read() to anon,authenticated;
grant execute on function public.cinema_command(text,bigint,uuid,double precision) to authenticated;

do $$
begin
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='cinema_room') then
    alter publication supabase_realtime add table public.cinema_room;
  end if;
end $$;

-- Publiczny odczyt MP4 pod linkiem. Lista, zapis i kasowanie wyłącznie dla prowadzącego.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values ('rejtan-cinema','rejtan-cinema',true,50000000,array['video/mp4'])
  on conflict (id) do nothing;
drop policy if exists cinema_files on storage.objects;
create policy cinema_files on storage.objects for all to authenticated
  using (bucket_id='rejtan-cinema' and (select public.cinema_host()))
  with check (bucket_id='rejtan-cinema' and name ~ '^[0-9a-f-]{36}[.]mp4$' and (select public.cinema_host()));
commit;
