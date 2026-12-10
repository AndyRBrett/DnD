-- Spectator seats: friends who aren't playing watch from the stands.
-- dnd_spectators: one seat per account at a table, with the name it chose
-- (1-24 characters) and when its phone last checked in. A seat is counted
-- for two minutes after its last check-in; seats idle ten minutes are cleared
-- as new ones come in; at most 40 seats are counted at a table.
-- dnd_chants: a chant for one hero ("go", "bravo", "lookout", "legend") from
-- a seat in the stands, kept with the hero's and the spectator's names so a
-- roster change can't move it. One every 3 seconds and 12 a minute per
-- account; chants older than two minutes are cleared as new ones come in.
-- dnd_room_v9 adds "stands" (how many seats are counted) and "chants" (the
-- last minute's, newest last) to dnd_room_v8. Watching and chanting aren't
-- table activity, never touch the game, and the AI DM never reads them.
-- Changes only dnd_ objects. Additive; safe to re-run.
-- Rollback: drop function public.dnd_room_v9(text), public.dnd_cheer(text, int, text),
--   public.dnd_spectate(text, text); drop table public.dnd_chants, public.dnd_spectators;

create table if not exists public.dnd_spectators (
  code text not null references public.dnd_rooms(code) on delete cascade,
  account uuid not null,
  name text not null check (char_length(name) between 1 and 24),
  seen_at timestamptz not null default now(),
  primary key (code, account)
);
alter table public.dnd_spectators enable row level security;
revoke all on public.dnd_spectators from anon, authenticated;

create table if not exists public.dnd_chants (
  id bigint generated always as identity primary key,
  code text not null references public.dnd_rooms(code) on delete cascade,
  account uuid not null,
  character int not null check (character between 0 and 9),
  hero text not null,
  name text not null,
  kind text not null check (kind in ('go', 'bravo', 'lookout', 'legend')),
  created_at timestamptz not null default now()
);
alter table public.dnd_chants enable row level security;
revoke all on public.dnd_chants from anon, authenticated;
create index if not exists dnd_chants_code on public.dnd_chants (code, created_at);

-- Anyone signed in at a live table. Takes or keeps this account's seat.
create or replace function public.dnd_spectate(p_code text, p_name text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := public.dnd_account();
  r public.dnd_rooms := public.dnd_live_room(p_code);
  nm text := left(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), 24);
begin
  if nm = '' then
    raise exception 'Pick a name for the stands.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('dnd_spectators:' || r.code));
  delete from public.dnd_spectators where code = r.code and seen_at < now() - interval '10 minutes';
  if not exists (select 1 from public.dnd_spectators where code = r.code and account = uid)
     and (select count(*) from public.dnd_spectators where code = r.code and seen_at > now() - interval '2 minutes') >= 40 then
    raise exception 'The stands are full.' using errcode = '22023';
  end if;
  insert into public.dnd_spectators (code, account, name, seen_at) values (r.code, uid, nm, now())
    on conflict (code, account) do update set name = excluded.name, seen_at = excluded.seen_at;
  return true;
end $$;

-- A chant from this account's seat (checked in within two minutes) for a
-- hero in the party. A chant past the rate limit is dropped quietly (false).
create or replace function public.dnd_cheer(p_code text, p_character int, p_kind text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := public.dnd_account();
  r public.dnd_rooms := public.dnd_live_room(p_code);
  seat text;
begin
  if p_kind is null or p_kind not in ('go', 'bravo', 'lookout', 'legend') then
    raise exception 'Pick a chant.' using errcode = '22023';
  end if;
  if p_character is null or p_character < 0 or p_character > 9 or r.party -> p_character is null then
    raise exception 'Pick a hero.' using errcode = '22023';
  end if;
  select name into seat from public.dnd_spectators
    where code = r.code and account = uid and seen_at > now() - interval '2 minutes';
  if seat is null then
    raise exception 'Take a seat in the stands first.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('dnd_chants:' || r.code || ':' || uid::text));
  delete from public.dnd_chants where code = r.code and created_at < now() - interval '2 minutes';
  if exists (select 1 from public.dnd_chants where code = r.code and account = uid and created_at > now() - interval '3 seconds')
     or (select count(*) from public.dnd_chants where code = r.code and account = uid and created_at > now() - interval '1 minute') >= 12 then
    return false;
  end if;
  insert into public.dnd_chants (code, account, character, hero, name, kind)
    values (r.code, uid, p_character, r.party -> p_character ->> 'name', seat, p_kind);
  return true;
end $$;

-- dnd_room_v8 plus "stands" and "chants" (never who's behind a seat's account).
create or replace function public.dnd_room_v9(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_live_room(p_code);
begin
  return public.dnd_room_v8(p_code) || jsonb_build_object(
    'stands', (select count(*) from (select 1 from public.dnd_spectators
      where code = r.code and seen_at > now() - interval '2 minutes' limit 40) s),
    'chants', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'character', c.character, 'hero', c.hero, 'kind', c.kind, 'by', c.name,
        'seconds', greatest(0, extract(epoch from now() - c.created_at))::int) order by c.id)
      from (select * from public.dnd_chants where code = r.code and created_at > now() - interval '1 minute'
            order by id desc limit 30) c
    ), '[]'::jsonb));
end $$;

revoke all on function public.dnd_spectate(text, text), public.dnd_cheer(text, int, text), public.dnd_room_v9(text) from public, anon;
grant execute on function public.dnd_spectate(text, text), public.dnd_cheer(text, int, text), public.dnd_room_v9(text) to authenticated;
