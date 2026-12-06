-- What a fight has used up, shared by the server and a host screen, and the
-- rules version the host's open tab runs.
--
-- Shield, reactions, legendary and lair actions were remembered by whichever
-- driver used them: the server in dnd_autopilot.memory, a screen in its own
-- browser storage. A hand-over (a screen taking over as a fallback, or
-- handing back) could then use one twice, or drop a reaction still being
-- chosen. Now both keep them in memory.used: the server through its step, a
-- screen through dnd_autopilot_used while it holds the lease (or nobody
-- drives). The server's step only writes memory while it still holds its
-- lease, so a late step can't undo what a screen saved after taking over.
--
-- A host screen's heartbeat also says which combat rules it runs
-- (src/rules-version.js), so the pre-game check can tell an open tab on
-- older rules ("Reload this tab") from a server awaiting its update.
-- Changes only dnd_ objects. Safe to re-run.

alter table public.dnd_autopilot add column if not exists screen_rules text;
alter table public.dnd_autopilot add column if not exists screen_rules_at timestamptz;

-- The server's step is done (as in 0039), but memory is kept only while the
-- step still holds the lease (or nobody does).
create or replace function public.dnd_ap_release(p_code text, p_mark jsonb default null, p_log jsonb default null,
  p_memory jsonb default null, p_retry_secs int default null, p_failed boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.dnd_autopilot set
    mark = case when p_mark is not null then public.dnd_autopilot_clean_mark(p_mark) else mark end,
    log = case when jsonb_typeof(p_log) = 'array' and jsonb_array_length(p_log) > 0
      then (select coalesce(jsonb_agg(line order by n), '[]'::jsonb) from (
        select line, n from jsonb_array_elements(p_log || coalesce(log, '[]'::jsonb)) with ordinality t(line, n)
        order by n limit 12) kept)
      else log end,
    memory = case when jsonb_typeof(p_memory) = 'object' and length(p_memory::text) < 20000
      and (lease_by is null or lease_by = 'server' or lease_until is null or lease_until < now()) then p_memory else memory end,
    retry_at = case when p_retry_secs is not null then now() + make_interval(secs => greatest(1, least(600, p_retry_secs))) else null end,
    fails = case when coalesce(p_failed, false) then least(fails + 1, 1000) else 0 end,
    lease_by = case when lease_by = 'server' then null else lease_by end,
    lease_until = case when lease_by = 'server' then null else lease_until end,
    updated_at = now()
  where code = p_code;
end $$;
revoke all on function public.dnd_ap_release(text, jsonb, jsonb, jsonb, int, boolean) from public, anon, authenticated;
grant execute on function public.dnd_ap_release(text, jsonb, jsonb, jsonb, int, boolean) to service_role;

-- A host screen saves what the fight has used (memory.used), only while it
-- drives: it holds the lease, or nobody does (the DM running a fight by hand).
-- Answers whether it was saved.
create or replace function public.dnd_autopilot_used(p_code text, p_screen text, p_used jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r public.dnd_rooms := public.dnd_host_room(p_code);
  me text := 'screen:' || left(coalesce(p_screen, ''), 40);
begin
  if coalesce(p_screen, '') !~ '^[a-z0-9]{6,40}$' then
    raise exception 'Invalid screen.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_used) <> 'object' or jsonb_typeof(p_used->'fight') <> 'string' or length(p_used::text) > 12000 then
    raise exception 'Invalid fight record.' using errcode = '22023';
  end if;
  insert into public.dnd_autopilot (code) values (r.code) on conflict (code) do nothing;
  update public.dnd_autopilot set memory = coalesce(memory, '{}'::jsonb) || jsonb_build_object('used', p_used), updated_at = now()
    where code = r.code and ((lease_by = me and lease_until > now()) or lease_by is null or lease_until is null or lease_until < now());
  return jsonb_build_object('saved', found);
end $$;
revoke all on function public.dnd_autopilot_used(text, text, jsonb) from public, anon;
grant execute on function public.dnd_autopilot_used(text, text, jsonb) to authenticated;

-- A tab from before this migration (the 3-argument heartbeat) runs older
-- rules: it shows as "old" until it's reloaded. Otherwise as in 0037.
create or replace function public.dnd_autopilot_beat(p_code text, p_screen text, p_drive boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r public.dnd_rooms := public.dnd_host_room(p_code);
  me text := 'screen:' || left(coalesce(p_screen, ''), 40);
  watch boolean := false;
begin
  if coalesce(p_screen, '') !~ '^[a-z0-9]{6,40}$' then
    raise exception 'Invalid screen.' using errcode = '22023';
  end if;
  insert into public.dnd_autopilot (code) values (r.code) on conflict (code) do nothing;
  update public.dnd_autopilot set screen_rules = 'old', screen_rules_at = now() where code = r.code;
  if p_drive then
    update public.dnd_autopilot set wanted_at = coalesce(wanted_at, now()) where code = r.code;
    if public.dnd_ap_screen_may_drive(r.code) and not (public.dnd_ap_server_ok()
      and exists (select 1 from public.dnd_autopilot where code = r.code and wanted_at < now() - interval '180 seconds')) then
      update public.dnd_autopilot set lease_by = me, lease_until = now() + interval '30 seconds'
        where code = r.code and (lease_by is null or lease_until is null or lease_until < now() or lease_by = me);
    else
      watch := true;
      update public.dnd_autopilot set wanted_at = now() where code = r.code and wanted_at < now() - interval '180 seconds';
      perform public.dnd_ap_yield(r.code, me);
    end if;
  else
    perform public.dnd_ap_yield(r.code, me);
  end if;
  return public.dnd_autopilot_row(r.code) || jsonb_build_object('watching', watch, 'held', exists(
    select 1 from public.dnd_autopilot where code = r.code and lease_by = me and lease_until > now()));
end $$;
grant execute on function public.dnd_autopilot_beat(text, text, boolean) to authenticated;

-- Today's tabs send their rules version with the heartbeat.
create or replace function public.dnd_autopilot_beat(p_code text, p_screen text, p_drive boolean, p_rules text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare out jsonb;
begin
  out := public.dnd_autopilot_beat(p_code, p_screen, p_drive);
  update public.dnd_autopilot set screen_rules = case when coalesce(p_rules, '') ~ '^r-[0-9a-f]{8}$' then p_rules else 'old' end,
    screen_rules_at = now() where code = p_code;
  return out;
end $$;
revoke all on function public.dnd_autopilot_beat(text, text, boolean, text) from public, anon;
grant execute on function public.dnd_autopilot_beat(text, text, boolean, text) to authenticated;
