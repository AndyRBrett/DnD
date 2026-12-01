-- Keep a table open: the host can take a table off the 3-day idle limit, so
-- a campaign paused for a week or a month is still there with its fight,
-- story and party. A kept table never expires until the host ends it (or
-- turns the switch off, which starts the 3-day clock again from its last
-- activity). It still counts toward the host's three open tables.
-- Changes only dnd_ objects. Safe to re-run.

alter table public.dnd_rooms add column if not exists keep_open boolean not null default false;

create or replace function public.dnd_live_room(p_code text) returns public.dnd_rooms
language plpgsql stable security definer set search_path = public as $$
declare r public.dnd_rooms;
begin
  select * into r from public.dnd_rooms
    where code = p_code and (keep_open or last_active > now() - interval '3 days');
  if not found then
    raise exception 'This room has ended or expired.' using errcode = 'P0002';
  end if;
  return r;
end $$;

create or replace function public.dnd_create_room(p_party jsonb, p_recap text default null) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid := public.dnd_account(); new_code text;
begin
  if not exists (select 1 from public.dnd_hosts where user_id = uid) then
    raise exception 'Only your group''s DMs can start a table. Open the link your DM shares, or ask them to add you as a DM.' using errcode = '42501';
  end if;
  delete from public.dnd_rooms where not keep_open and last_active < now() - interval '3 days';
  if (select count(*) from public.dnd_rooms where host_id = uid) >= 3 then
    raise exception 'You already have three open tables. End one before starting another.' using errcode = '22023';
  end if;
  insert into public.dnd_rooms (host_id, party) values (uid, public.dnd_clean_party(p_party))
  returning code into new_code;
  if btrim(coalesce(p_recap, '')) <> '' then
    insert into public.dnd_scenes (code, text) values (new_code, left(btrim(p_recap), 1500));
  end if;
  return new_code;
end $$;

create or replace function public.dnd_my_rooms() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := public.dnd_account();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'code', code,
      'created', (extract(epoch from created_at) * 1000)::bigint,
      'active', (extract(epoch from last_active) * 1000)::bigint,
      'practice', practice,
      'fresh', fresh,
      'keep', keep_open
    ) order by last_active desc)
    from public.dnd_rooms where host_id = uid and (keep_open or last_active > now() - interval '3 days')
  ), '[]'::jsonb);
end $$;

-- The room as every phone reads it says whether it's kept open.
create or replace function public.dnd_room_v7(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_live_room(p_code);
begin
  return public.dnd_room_v6(p_code) || jsonb_build_object('practice', r.practice, 'fresh', r.fresh, 'keep', r.keep_open);
end $$;
revoke all on function public.dnd_room_v7(text) from public, anon;
grant execute on function public.dnd_room_v7(text) to authenticated;

-- Host only. Turning it on also counts as activity.
create or replace function public.dnd_room_keep(p_code text, p_keep boolean) returns boolean
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code);
begin
  update public.dnd_rooms set keep_open = coalesce(p_keep, false), last_active = now() where code = r.code;
  return coalesce(p_keep, false);
end $$;
revoke all on function public.dnd_room_keep(text, boolean) from public, anon;
grant execute on function public.dnd_room_keep(text, boolean) to authenticated;
