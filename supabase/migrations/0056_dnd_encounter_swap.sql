-- Hits that stick (src/encounter.js mergeEncounter): the host's screen and
-- the server's autopilot both change a fight's enemies, and each used to save
-- the whole list over whatever the other had just written. On Dec 28 the
-- host's phone put back enemy HP the server had taken off for the players.
-- dnd_encounter_swap saves only when the table's copy is still the one the
-- caller read ("updated" from dnd_encounter_get); otherwise it answers false
-- and the caller reads again, merges and retries. Host only, as
-- dnd_encounter_save. dnd_ap_call gains it for the server; everything else in
-- it is as in 0052. Also: the three-argument dnd_autopilot_beat (0037) was
-- still open to anon by default (it refused them inside); it's closed now.
-- And dnd_ap_due (0038): after a narration the server left a table alone for
-- 30 seconds, so every enemy turn in a fight waited half a minute. In a fight
-- it's 15 now (time to hear the narration); a DM turn still has its own
-- one-at-a-time lock, so this adds no Claude call.
-- Additive; safe to re-run.

create or replace function public.dnd_encounter_swap(p_code text, p_enemies jsonb, p_seen bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  r public.dnd_rooms := public.dnd_host_room(p_code);
  mine jsonb := coalesce(p_enemies, '[]'::jsonb);
  seen bigint;
begin
  if jsonb_typeof(mine) <> 'array' or jsonb_array_length(mine) > 40 then
    raise exception 'Use up to 40 enemies.' using errcode = '22023';
  end if;
  select (extract(epoch from updated_at) * 1000)::bigint into seen from public.dnd_encounters where code = r.code for update;
  if not found then
    insert into public.dnd_encounters (code, enemies, updated_at) values (r.code, mine, clock_timestamp()) on conflict (code) do nothing;
    return found;
  end if;
  if seen is distinct from p_seen then return false; end if;
  -- Always a later stamp, so two saves in one millisecond can't look the same.
  update public.dnd_encounters set enemies = mine, updated_at = greatest(clock_timestamp(), updated_at + interval '2 milliseconds') where code = r.code;
  return true;
end $$;

revoke all on function public.dnd_encounter_swap(text, jsonb, bigint) from public, anon;
grant execute on function public.dnd_encounter_swap(text, jsonb, bigint) to authenticated;

revoke all on function public.dnd_autopilot_beat(text, text, boolean) from public, anon;
grant execute on function public.dnd_autopilot_beat(text, text, boolean) to authenticated;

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
    when 'encounter_swap' then out := to_jsonb(public.dnd_encounter_swap(p_code, p_args->'enemies', (p_args->>'seen')::bigint));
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

create or replace function public.dnd_ap_due() returns setof text
language sql stable security definer set search_path = public as $$
  select a.code from public.dnd_autopilot a join public.dnd_rooms r on r.code = a.code
  where coalesce((a.settings->>'on')::boolean, r.practice) and a.settings->>'auto' = 'true'
    and (a.lease_until is null or a.lease_until < now())
    and (a.retry_at is null or a.retry_at < now())
    and (r.keep_open or r.last_active > now() - interval '3 days')
    and (exists (select 1 from public.dnd_actions x where x.code = a.code and x.created_at > now() - interval '2 hours')
      or exists (select 1 from public.dnd_scenes s where s.code = a.code and s.created_at > now() - interval '2 hours'))
    and not exists (select 1 from public.dnd_ai_usage u where u.code = a.code and u.character_index = -2 and u.created_at > now() - case
      when exists (select 1 from public.dnd_combats c where c.code = a.code) then interval '15 seconds' else interval '30 seconds' end)
    -- A quiet table (nothing posted for 30 minutes, often a game that has
    -- ended) is looked at every 5 minutes, not every 10 seconds. A new post
    -- makes it busy again at once, and the post's nudge wakes the server.
    and (a.server_at is null or a.server_at < now() - interval '5 minutes'
      or exists (select 1 from public.dnd_actions x where x.code = a.code and x.created_at > now() - interval '30 minutes')
      or exists (select 1 from public.dnd_scenes s where s.code = a.code and s.created_at > now() - interval '30 minutes'))
  order by a.updated_at
  limit 10
$$;

revoke all on function public.dnd_ap_due() from public, anon, authenticated;
grant execute on function public.dnd_ap_due() to service_role;
