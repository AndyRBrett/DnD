-- AI-built battle maps: when the AI DM starts a fight it lays out the room
-- (walls and cover, difficult terrain) and places everyone in one write.
--   * dnd_map_terrain keeps an `ai` flag: true when the DM drew the layout.
--     A host who paints over it saves false, and the DM never replaces a
--     layout the host painted (src/encounter.js layoutTerrain).
--   * dnd_map_layout(p_code, p_terrain, p_tokens): host only. Saves the
--     terrain when given (null keeps it) and sets every token at once, for a
--     new fight on a cleared map.
--   * dnd_ap_call (the server autopilot) can read the map and lay one out.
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
      'fog', coalesce(p_terrain->'fog', 'false'::jsonb) = 'true'::jsonb,
      'ai', coalesce(p_terrain->'ai', 'false'::jsonb) = 'true'::jsonb),
    updated_at = now()
  where code = r.code;
end $$;

create or replace function public.dnd_map_layout(p_code text, p_terrain jsonb, p_tokens jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code);
begin
  if jsonb_typeof(p_tokens) <> 'object' or (select count(*) from jsonb_object_keys(p_tokens)) > 60
    or exists (select 1 from jsonb_each(p_tokens) t
      where t.key !~ '^(pc|en):.{1,60}$' or jsonb_typeof(t.value) <> 'array' or jsonb_array_length(t.value) <> 2
        or jsonb_typeof(t.value->0) <> 'number' or jsonb_typeof(t.value->1) <> 'number'
        or (t.value->>0)::numeric not between 0 and 29 or (t.value->>1)::numeric not between 0 and 29
        or (t.value->>0)::numeric % 1 <> 0 or (t.value->>1)::numeric % 1 <> 0)
    or (select count(*) from jsonb_each(p_tokens)) <> (select count(distinct value) from jsonb_each(p_tokens)) then
    raise exception 'Invalid layout.' using errcode = '22023';
  end if;
  if p_terrain is not null and jsonb_typeof(p_terrain) <> 'null' then perform public.dnd_map_terrain(p_code, p_terrain); end if;
  insert into public.dnd_maps (code) values (r.code) on conflict (code) do nothing;
  update public.dnd_maps set tokens = p_tokens, updated_at = now() where code = r.code;
end $$;

revoke all on function public.dnd_map_layout(text, jsonb, jsonb) from public, anon;
grant execute on function public.dnd_map_layout(text, jsonb, jsonb) to authenticated;

create or replace function public.dnd_ap_call(p_code text, p_fn text, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  host uuid := (select host_id from public.dnd_rooms where code = p_code);
  claims text;
  out jsonb;
begin
  if host is null then raise exception 'No such table.' using errcode = 'P0002'; end if;
  claims := json_build_object('sub', host, 'role', 'authenticated', 'is_anonymous', false, 'aud', 'authenticated')::text;
  perform set_config('request.jwt.claims', claims, true);
  perform set_config('request.jwt.claim.sub', host::text, true);
  case p_fn
    when 'room' then out := public.dnd_room_v8(p_code);
    when 'journal_get' then out := public.dnd_journal_get(p_code);
    when 'journal_save' then perform public.dnd_journal_save(p_code, p_args->'data');
    when 'encounter_get' then out := public.dnd_encounter_get(p_code);
    when 'encounter_save' then perform public.dnd_encounter_save(p_code, p_args->'enemies');
    when 'post_scene' then perform public.dnd_post_scene(p_code, p_args->>'text', null);
    when 'post_action' then perform public.dnd_post_action(p_code, (p_args->>'character')::int, p_args->>'text');
    when 'save_party' then perform public.dnd_save_party(p_code, p_args->'party');
    when 'combat_set' then perform public.dnd_combat_set(p_code, (p_args->>'round')::int, p_args->>'turn', p_args->'enemies', coalesce((p_args->>'reset')::boolean, false));
    when 'combat_end' then perform public.dnd_combat_end(p_code);
    when 'map_reset' then perform public.dnd_map_reset(p_code);
    when 'map_get' then out := public.dnd_map_get(p_code);
    when 'map_layout' then perform public.dnd_map_layout(p_code, p_args->'terrain', coalesce(p_args->'tokens', '{}'::jsonb));
    when 'combat_enemies' then perform public.dnd_combat_enemies(p_code, p_args->'enemies');
    when 'edit_action' then perform public.dnd_edit_action(p_code, (p_args->>'id')::bigint, p_args->>'text');
    when 'hp_adjust' then perform public.dnd_hp_adjust(p_code, (p_args->>'character')::int, (p_args->>'change')::int);
    when 'resources_set' then perform public.dnd_resources_set(p_code, (p_args->>'character')::int, p_args->'state');
    else raise exception 'Not allowed: %', p_fn using errcode = '42501';
  end case;
  return out;
end $$;

revoke all on function public.dnd_ap_call(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.dnd_ap_call(text, text, jsonb) to service_role;
