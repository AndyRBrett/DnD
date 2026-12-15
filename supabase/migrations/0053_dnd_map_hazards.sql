-- Hazards on the battle map (src/encounter.js cleanHazards): squares of fire,
-- acid, poison or spikes, [[x, y, kind]], that the AI DM (its battlemap line)
-- or the host's brush puts down. dnd_map_terrain keeps them under `hazards`;
-- everything else is as in 0043 (dnd_map_layout and the server autopilot's
-- map_terrain go through this function, so they keep them too). Phones
-- without hazard support ignore the key. Additive; safe to re-run.

create or replace function public.dnd_map_terrain(p_code text, p_terrain jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code); image text := coalesce(p_terrain->>'image', '');
begin
  if jsonb_typeof(p_terrain) <> 'object'
    or jsonb_typeof(coalesce(p_terrain->'walls', '[]'::jsonb)) <> 'array'
    or jsonb_typeof(coalesce(p_terrain->'difficult', '[]'::jsonb)) <> 'array'
    or jsonb_typeof(coalesce(p_terrain->'hazards', '[]'::jsonb)) <> 'array'
    or length(p_terrain::text) > 6000
    or (image <> '' and image !~ '^https://\S{1,490}$') then
    raise exception 'Invalid terrain.' using errcode = '22023';
  end if;
  insert into public.dnd_maps (code) values (r.code) on conflict (code) do nothing;
  update public.dnd_maps set terrain = jsonb_build_object('image', image,
      'walls', coalesce(p_terrain->'walls', '[]'::jsonb), 'difficult', coalesce(p_terrain->'difficult', '[]'::jsonb),
      'hazards', coalesce(p_terrain->'hazards', '[]'::jsonb),
      'fog', coalesce(p_terrain->'fog', 'false'::jsonb) = 'true'::jsonb,
      'ai', coalesce(p_terrain->'ai', 'false'::jsonb) = 'true'::jsonb),
    updated_at = now()
  where code = r.code;
end $$;

revoke all on function public.dnd_map_terrain(text, jsonb) from public, anon;
grant execute on function public.dnd_map_terrain(text, jsonb) to authenticated;
