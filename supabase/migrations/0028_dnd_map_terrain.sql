-- The battle map's terrain: walls and difficult terrain squares, and an
-- optional picture (an https link) under the grid. The host sets it; everyone
-- at a live table reads it with the tokens (dnd_map_get returns it under the
-- "_terrain" key, which older phones ignore). Clearing the map at the start
-- of a fight now clears only the tokens, so the room's layout stays.
-- Additive; safe to re-run.

alter table public.dnd_maps add column if not exists terrain jsonb not null default '{}'::jsonb;

create or replace function public.dnd_map_get(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := public.dnd_account(); r public.dnd_rooms := public.dnd_live_room(p_code);
begin
  return coalesce((select tokens || jsonb_build_object('_terrain', terrain) from public.dnd_maps where code = r.code), '{}'::jsonb);
end $$;

create or replace function public.dnd_map_terrain(p_code text, p_terrain jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code); image text := coalesce(p_terrain->>'image', '');
begin
  if jsonb_typeof(p_terrain) <> 'object'
    or jsonb_typeof(coalesce(p_terrain->'walls', '[]'::jsonb)) <> 'array'
    or jsonb_typeof(coalesce(p_terrain->'difficult', '[]'::jsonb)) <> 'array'
    or length(p_terrain::text) > 6000
    or (image <> '' and image !~ '^https://\S{1,490}$') then
    raise exception 'Invalid terrain.' using errcode = '22023';
  end if;
  insert into public.dnd_maps (code) values (r.code) on conflict (code) do nothing;
  update public.dnd_maps set terrain = jsonb_build_object('image', image,
      'walls', coalesce(p_terrain->'walls', '[]'::jsonb), 'difficult', coalesce(p_terrain->'difficult', '[]'::jsonb)),
    updated_at = now()
  where code = r.code;
end $$;

create or replace function public.dnd_map_reset(p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code);
begin
  update public.dnd_maps set tokens = '{}'::jsonb, updated_at = now() where code = r.code;
end $$;

revoke all on function public.dnd_map_terrain(text, jsonb) from public, anon;
grant execute on function public.dnd_map_terrain(text, jsonb) to authenticated;
