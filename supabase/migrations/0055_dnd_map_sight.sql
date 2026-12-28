-- Weather and night on the battle map (src/encounter.js mapSight). The switch
-- itself is in the journal's sky ("sight": true), which dnd_journal_save
-- already keeps whole. The map gains two things:
--   * terrain "place": where the fight is, "lit" or "dark" (absent: outdoors).
--     dnd_map_terrain keeps it; everything else there is as in 0053.
--   * lights: who carries one, { "pc:<name>": "torch" | "lantern" | "spell" },
--     in a column of its own so a player's torch and the host's brush never
--     overwrite each other. dnd_map_light sets it: anyone at a live table, for
--     a character, as dnd_map_move does for tokens. dnd_map_get returns it
--     under "_lights", and clearing the map (dnd_map_reset) leaves it.
-- Only dnd_ objects change. Additive; safe to re-run.

alter table public.dnd_maps add column if not exists lights jsonb not null default '{}'::jsonb;

create or replace function public.dnd_map_get(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := public.dnd_account(); r public.dnd_rooms := public.dnd_live_room(p_code);
begin
  return coalesce((select tokens || jsonb_build_object('_terrain', terrain, '_lights', lights) from public.dnd_maps where code = r.code), '{}'::jsonb);
end $$;

create or replace function public.dnd_map_light(p_code text, p_key text, p_light text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := public.dnd_account(); r public.dnd_rooms := public.dnd_live_room(p_code); current jsonb;
begin
  if p_key is null or p_key !~ '^pc:.{1,60}$' or coalesce(p_light, '') not in ('', 'torch', 'lantern', 'spell') then
    raise exception 'Invalid light.' using errcode = '22023';
  end if;
  insert into public.dnd_maps (code) values (r.code) on conflict (code) do nothing;
  -- Locked while it's checked, so two phones never drop each other's light.
  select lights into current from public.dnd_maps where code = r.code for update;
  if coalesce(p_light, '') <> '' and not current ? p_key and (select count(*) from jsonb_object_keys(current)) >= 12 then
    raise exception 'Too many lights.' using errcode = '22023';
  end if;
  update public.dnd_maps
    set lights = case when coalesce(p_light, '') = '' then lights - p_key else lights || jsonb_build_object(p_key, p_light) end,
        updated_at = now()
    where code = r.code;
end $$;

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
      'ai', coalesce(p_terrain->'ai', 'false'::jsonb) = 'true'::jsonb)
      || case when p_terrain->>'place' in ('lit', 'dark') then jsonb_build_object('place', p_terrain->>'place') else '{}'::jsonb end,
    updated_at = now()
  where code = r.code;
end $$;

revoke all on function public.dnd_map_get(text), public.dnd_map_light(text, text, text), public.dnd_map_terrain(text, jsonb) from public, anon;
grant execute on function public.dnd_map_get(text), public.dnd_map_light(text, text, text), public.dnd_map_terrain(text, jsonb) to authenticated;
