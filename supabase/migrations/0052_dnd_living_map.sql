-- The living battle map (src/encounter.js enemyStep / mapChangePlan): with
-- no host screen open, the server autopilot moves an enemy's token on its
-- own turn and applies the AI DM's map changes (an enemy flees, a bridge
-- collapses). dnd_ap_call gains two calls to the host's own functions:
-- map_move (one token, dnd_map_move: the same square checks as a phone) and
-- map_terrain (dnd_map_terrain). Everything else is as in 0043.
-- Additive; safe to re-run.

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
    when 'map_move' then perform public.dnd_map_move(p_code, p_args->>'key', (p_args->>'x')::int, (p_args->>'y')::int);
    when 'map_terrain' then perform public.dnd_map_terrain(p_code, p_args->'terrain');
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
