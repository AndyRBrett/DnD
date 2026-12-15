-- Where the last fight ended: the newest story post when combat ended, kept
-- on the room and read with it, so the TV's battle report counts only the
-- fight's own posts (never a hit posted after the end) even when the TV
-- missed the fight's last updates. Additive only.

alter table public.dnd_rooms add column if not exists fight_end bigint;

create or replace function public.dnd_combat_end(p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code);
begin
  update public.dnd_rooms
  set fight_end = coalesce((select max(a.id) from public.dnd_actions a where a.code = r.code), 0)
  where code = r.code;
  delete from public.dnd_combats where code = r.code;
end $$;

create or replace function public.dnd_room_v3(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  return public.dnd_room_v2(p_code) || jsonb_build_object('combat', (
    select jsonb_build_object('round', c.round, 'turn', c.turn, 'enemies', c.enemies, 'party', c.party_init)
    from public.dnd_combats c where c.code = p_code),
    'fightEnd', (select r.fight_end from public.dnd_rooms r where r.code = p_code));
end $$;
