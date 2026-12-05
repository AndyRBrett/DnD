-- Game night: secret whispers and the party mood meter.
-- dnd_whispers: a private note from the DM to one character, kept with that
-- character's name so a roster change can't pass it to someone else. The
-- room read returns a whisper only to the account whose phone is playing
-- that character right now (dnd_presence), and every whisper to the host. The TV
-- board never shows them. The latest 30 per table are kept.
-- dnd_mood: a cheer, groan, gasp or laugh tapped on a phone. The room read
-- returns the last minute's taps (never who tapped), so the TV can show the
-- room's reaction live. A tap isn't table activity, and taps older than two
-- minutes are cleared as new ones come in.
-- Changes only dnd_ objects. Additive; safe to re-run.

create table if not exists public.dnd_whispers (
  id bigint generated always as identity primary key,
  code text not null references public.dnd_rooms(code) on delete cascade,
  character int not null check (character between 0 and 9),
  name text not null,
  text text not null check (char_length(text) between 1 and 600),
  created_at timestamptz not null default now()
);
alter table public.dnd_whispers enable row level security;
revoke all on public.dnd_whispers from anon, authenticated;
create index if not exists dnd_whispers_code on public.dnd_whispers (code, id);

create table if not exists public.dnd_mood (
  id bigint generated always as identity primary key,
  code text not null references public.dnd_rooms(code) on delete cascade,
  account uuid not null,
  kind text not null check (kind in ('cheer', 'groan', 'gasp', 'laugh')),
  created_at timestamptz not null default now()
);
alter table public.dnd_mood enable row level security;
revoke all on public.dnd_mood from anon, authenticated;
create index if not exists dnd_mood_code on public.dnd_mood (code, created_at);

-- Host only. Returns the new whisper's id.
create or replace function public.dnd_whisper_send(p_code text, p_character int, p_text text) returns bigint
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code); body text := left(btrim(coalesce(p_text, '')), 600); new_id bigint;
begin
  if p_character is null or p_character < 0 or r.party -> p_character is null then
    raise exception 'Pick a character.' using errcode = '22023';
  end if;
  if body = '' then
    raise exception 'Write the whisper first.' using errcode = '22023';
  end if;
  insert into public.dnd_whispers (code, character, name, text) values (r.code, p_character, r.party -> p_character ->> 'name', body) returning id into new_id;
  delete from public.dnd_whispers where code = r.code and id not in (
    select id from public.dnd_whispers where code = r.code order by id desc limit 30);
  update public.dnd_rooms set last_active = now() where code = r.code;
  return new_id;
end $$;

-- Anyone at the table. At most one tap a second and 40 a minute per account;
-- a tap past that is dropped quietly (returns false).
create or replace function public.dnd_mood_tap(p_code text, p_kind text) returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid := public.dnd_account(); r public.dnd_rooms := public.dnd_live_room(p_code);
begin
  if p_kind is null or p_kind not in ('cheer', 'groan', 'gasp', 'laugh') then
    raise exception 'Pick a reaction.' using errcode = '22023';
  end if;
  delete from public.dnd_mood where code = r.code and created_at < now() - interval '2 minutes';
  if exists (select 1 from public.dnd_mood where code = r.code and account = uid and created_at > now() - interval '1 second')
     or (select count(*) from public.dnd_mood where code = r.code and account = uid and created_at > now() - interval '1 minute') >= 40 then
    return false;
  end if;
  insert into public.dnd_mood (code, account, kind) values (r.code, uid, p_kind);
  return true;
end $$;

-- dnd_room_v7 plus "whispers" (this phone's own, or all for the host) and
-- "mood" (the last minute's taps, newest last).
create or replace function public.dnd_room_v8(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := public.dnd_account();
  r public.dnd_rooms := public.dnd_live_room(p_code);
  mine int;
begin
  select character into mine from public.dnd_presence where code = r.code and account = uid;
  return public.dnd_room_v7(p_code) || jsonb_build_object(
    'whispers', coalesce((
      select jsonb_agg(jsonb_build_object('id', w.id, 'character', w.character, 'name', w.name, 'text', w.text,
        'created', (extract(epoch from w.created_at) * 1000)::bigint) order by w.id)
      from public.dnd_whispers w
      where w.code = r.code and (r.host_id = uid or (mine is not null and w.name = r.party -> mine ->> 'name'))
    ), '[]'::jsonb),
    'mood', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind,
        'seconds', greatest(0, extract(epoch from now() - m.created_at))::int) order by m.id)
      from (select * from public.dnd_mood where code = r.code and created_at > now() - interval '1 minute'
            order by id desc limit 80) m
    ), '[]'::jsonb));
end $$;

revoke all on function public.dnd_whisper_send(text, int, text), public.dnd_mood_tap(text, text), public.dnd_room_v8(text) from public, anon;
grant execute on function public.dnd_whisper_send(text, int, text), public.dnd_mood_tap(text, text), public.dnd_room_v8(text) to authenticated;
