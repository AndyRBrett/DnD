-- Sky over the table (src/encounter.js cleanSky): the journal keeps one more
-- key, "sky": { "time", "weather" }, set by the host and shaped by the app
-- like the rest of the journal. Only the save changes: it keeps the key when
-- it's an object (or drops it when absent), under the same 20,000-character
-- cap and host-only rule. The nemesis (0042), clocks (0045), factions (0046),
-- places (0047), stronghold (0048) and hall (0050) keys are kept as before.
-- Additive; safe to re-run. Rollback: re-run 0050.

create or replace function public.dnd_journal_save(p_code text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code);
begin
  if jsonb_typeof(p_data) <> 'object'
    or jsonb_typeof(coalesce(p_data -> 'quests', '[]'::jsonb)) <> 'array'
    or jsonb_typeof(coalesce(p_data -> 'npcs', '[]'::jsonb)) <> 'array'
    or (p_data ? 'nemesis' and jsonb_typeof(p_data -> 'nemesis') not in ('object', 'null'))
    or (p_data ? 'clocks' and jsonb_typeof(p_data -> 'clocks') not in ('array', 'null'))
    or (p_data ? 'factions' and jsonb_typeof(p_data -> 'factions') not in ('array', 'null'))
    or (p_data ? 'places' and jsonb_typeof(p_data -> 'places') not in ('array', 'null'))
    or (p_data ? 'stronghold' and jsonb_typeof(p_data -> 'stronghold') not in ('object', 'null'))
    or (p_data ? 'hall' and jsonb_typeof(p_data -> 'hall') not in ('object', 'null'))
    or (p_data ? 'sky' and jsonb_typeof(p_data -> 'sky') not in ('object', 'null')) then
    raise exception 'Invalid journal.' using errcode = '22023';
  end if;
  if length(p_data::text) > 20000 then
    raise exception 'The journal is full: remove some quests or NPCs.' using errcode = '22023';
  end if;
  insert into public.dnd_journal (scope, data, updated_at)
  values (public.dnd_hp_scope(r.code),
          jsonb_build_object('quests', coalesce(p_data -> 'quests', '[]'::jsonb), 'npcs', coalesce(p_data -> 'npcs', '[]'::jsonb))
            || case when jsonb_typeof(p_data -> 'nemesis') = 'object' then jsonb_build_object('nemesis', p_data -> 'nemesis') else '{}'::jsonb end
            || case when jsonb_typeof(p_data -> 'clocks') = 'array' and jsonb_array_length(p_data -> 'clocks') > 0 then jsonb_build_object('clocks', p_data -> 'clocks') else '{}'::jsonb end
            || case when jsonb_typeof(p_data -> 'factions') = 'array' and jsonb_array_length(p_data -> 'factions') > 0 then jsonb_build_object('factions', p_data -> 'factions') else '{}'::jsonb end
            || case when jsonb_typeof(p_data -> 'places') = 'array' and jsonb_array_length(p_data -> 'places') > 0 then jsonb_build_object('places', p_data -> 'places') else '{}'::jsonb end
            || case when jsonb_typeof(p_data -> 'stronghold') = 'object' then jsonb_build_object('stronghold', p_data -> 'stronghold') else '{}'::jsonb end
            || case when jsonb_typeof(p_data -> 'hall') = 'object' then jsonb_build_object('hall', p_data -> 'hall') else '{}'::jsonb end
            || case when jsonb_typeof(p_data -> 'sky') = 'object' then jsonb_build_object('sky', p_data -> 'sky') else '{}'::jsonb end,
          now())
  on conflict (scope) do update set data = excluded.data, updated_at = excluded.updated_at;
end $$;

revoke all on function public.dnd_journal_save(text, jsonb) from public, anon;
grant execute on function public.dnd_journal_save(text, jsonb) to authenticated;
