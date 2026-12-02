-- Fog of war: the room's layout keeps a "fog" switch (the host turns it on;
-- the TV and the players then see only what the party can see). Same checks
-- as 0028, plus the switch. Phones without fog support ignore it.
-- Additive; safe to re-run.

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
      'walls', coalesce(p_terrain->'walls', '[]'::jsonb), 'difficult', coalesce(p_terrain->'difficult', '[]'::jsonb),
      'fog', coalesce(p_terrain->'fog', 'false'::jsonb) = 'true'::jsonb),
    updated_at = now()
  where code = r.code;
end $$;

revoke all on function public.dnd_map_terrain(text, jsonb) from public, anon;
grant execute on function public.dnd_map_terrain(text, jsonb) to authenticated;
