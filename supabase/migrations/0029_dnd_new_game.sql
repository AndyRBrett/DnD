-- A New game (home screen): a table with its own story and party, separate
-- from the campaign. Its opening update starts with "NEW GAME", which marks
-- the table as both a practice table (so its HP, spell slots and journal are
-- its own, via dnd_hp_scope, and nothing goes into the campaign history) and
-- a fresh game (so the dnd-advise edge function sends Claude no campaign
-- history). dnd_my_rooms says which tables are new games, so the home screen
-- labels them and "Delete all practice tables" leaves them alone.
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
