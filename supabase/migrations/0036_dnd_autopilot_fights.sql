-- The server runs fights too (stage 3 of the server autopilot): dnd_ap_call
-- also lets it call to-hit rolls and mark hits handled (dnd_edit_action),
-- publish the enemies' HP (dnd_combat_enemies), take damage off a character
-- (dnd_hp_adjust) and keep their death saves (dnd_resources_set): the same
-- calls a host screen makes in a fight, and still only for the table's host.
-- A table whose saved settings don't say whether the AI DM is on goes by the
-- app's default (on at a practice table), so dnd_ap_due() and dnd_ap_claim
-- read it the same way. Changes only dnd_ objects. Safe to re-run.

create or replace function public.dnd_ap_due() returns setof text
language sql stable security definer set search_path = public as $$
  select a.code from public.dnd_autopilot a join public.dnd_rooms r on r.code = a.code
  where coalesce((a.settings->>'on')::boolean, r.practice) and a.settings->>'auto' = 'true'
    and (a.lease_until is null or a.lease_until < now())
    and (a.retry_at is null or a.retry_at < now())
    and (r.keep_open or r.last_active > now() - interval '3 days')
    and (exists (select 1 from public.dnd_actions x where x.code = a.code and x.created_at > now() - interval '2 hours')
      or exists (select 1 from public.dnd_scenes s where s.code = a.code and s.created_at > now() - interval '2 hours'))
    and not exists (select 1 from public.dnd_ai_usage u where u.code = a.code and u.character_index = -2 and u.created_at > now() - interval '30 seconds')
  order by a.updated_at
  limit 10
$$;

create or replace function public.dnd_ap_claim(p_code text, p_secs int default 150) returns jsonb
language plpgsql security definer set search_path = public as $$
declare got boolean;
begin
  update public.dnd_autopilot set lease_by = 'server', lease_until = now() + make_interval(secs => greatest(10, least(240, coalesce(p_secs, 150))))
    where code = p_code and (lease_by is null or lease_until is null or lease_until < now() or lease_by = 'server');
  got := found;
  if not got then return jsonb_build_object('claimed', false); end if;
  return public.dnd_autopilot_row(p_code) || jsonb_build_object('claimed', true,
    'host', (select host_id from public.dnd_rooms where code = p_code),
    'practice', (select practice from public.dnd_rooms where code = p_code));
end $$;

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
    when 'combat_enemies' then perform public.dnd_combat_enemies(p_code, p_args->'enemies');
    when 'edit_action' then perform public.dnd_edit_action(p_code, (p_args->>'id')::bigint, p_args->>'text');
    when 'hp_adjust' then perform public.dnd_hp_adjust(p_code, (p_args->>'character')::int, (p_args->>'change')::int);
    when 'resources_set' then perform public.dnd_resources_set(p_code, (p_args->>'character')::int, p_args->'state');
    else raise exception 'Not allowed: %', p_fn using errcode = '42501';
  end case;
  return out;
end $$;

revoke all on function public.dnd_ap_call(text, text, jsonb) from public, anon, authenticated;
revoke all on function public.dnd_ap_due() from public, anon, authenticated;
revoke all on function public.dnd_ap_claim(text, int) from public, anon, authenticated;
grant execute on function public.dnd_ap_call(text, text, jsonb) to service_role;
grant execute on function public.dnd_ap_due() to service_role;
grant execute on function public.dnd_ap_claim(text, int) to service_role;
