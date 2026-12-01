-- A New game (home screen): a table with its own story and party, separate
-- from the campaign. Its opening update starts with "NEW GAME", which marks
-- the table as both a practice table (so its HP, spell slots and journal are
-- its own, via dnd_hp_scope, and nothing goes into the campaign history) and
-- a fresh game (so the dnd-advise edge function sends Claude no campaign
-- history). dnd_my_rooms says which tables are new games, so the home screen
-- labels them and "Delete all practice tables" leaves them alone, and
-- dnd_room_v7 tells every phone at the table, so a device that never saw the
-- opening update still treats it as a new game. Ending a practice table or a
-- new game never writes to the campaign history, whatever the client asks.
-- Changes only dnd_ objects. Safe to re-run.

alter table public.dnd_rooms add column if not exists fresh boolean not null default false;
update public.dnd_rooms r set practice = true, fresh = true
  where not r.fresh and exists (
    select 1 from public.dnd_scenes s
    where s.code = r.code and s.text like 'NEW GAME%'
      and s.id = (select min(id) from public.dnd_scenes where code = r.code));

create or replace function public.dnd_mark_practice() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.dnd_scenes where code = new.code and id <> new.id) then
    if new.text like 'PRACTICE TABLE%' then
      update public.dnd_rooms set practice = true where code = new.code;
    elsif new.text like 'NEW GAME%' then
      update public.dnd_rooms set practice = true, fresh = true where code = new.code;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.dnd_mark_practice() from public, anon, authenticated;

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
      'fresh', fresh
    ) order by last_active desc)
    from public.dnd_rooms where host_id = uid and last_active > now() - interval '3 days'
  ), '[]'::jsonb);
end $$;

-- The room as every phone reads it, plus whether it's a practice table or a
-- New game (the opening update scrolls out of the room's latest 30).
create or replace function public.dnd_room_v7(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_live_room(p_code);
begin
  return public.dnd_room_v6(p_code) || jsonb_build_object('practice', r.practice, 'fresh', r.fresh);
end $$;
revoke all on function public.dnd_room_v7(text) from public, anon;
grant execute on function public.dnd_room_v7(text) to authenticated;

-- Ending a table saves its session to the campaign history only for a
-- campaign table: a practice table or a new game is refused on the server too.
create or replace function public.dnd_end_table_v2(p_code text, p_save_history boolean default false) returns integer
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code); session text; saved integer := 0;
begin
  if p_save_history and not r.practice and public.dnd_default_campaign() is not null then
    select string_agg(line, E'\n' order by at, ord) into session from (
      select created_at as at, 0 as ord, 'DM: ' || text as line
        from public.dnd_scenes where code = r.code and created_at > r.created_at
      union all
      select created_at, 1, character_name || ': ' || text
        from public.dnd_actions where code = r.code
    ) timeline;
    if btrim(coalesce(session, '')) <> '' then
      saved := public.dnd_set_history(public.dnd_default_campaign(), right(
        (select history from public.dnd_campaigns where id = public.dnd_default_campaign())
        || E'\n\n## Session ' || to_char(r.created_at at time zone 'America/Chicago', 'YYYY-MM-DD')
        || E' (live transcript)\n' || session, 400000), r.host_id);
    end if;
  end if;
  delete from public.dnd_rooms where code = r.code;
  return saved;
end $$;
