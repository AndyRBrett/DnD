-- The server runs the AI DM's autopilot when no host screen is open.
-- Every 10 seconds a pg_cron job (dnd_autopilot) asks dnd_ap_due() for tables
-- whose autopilot is on and that no screen is driving (migration 0034's
-- lease is free); only when there is one does it call the dnd-advise edge
-- function, which takes the lease ("server"), reads the table and, when a DM
-- turn is due, takes it through the same caps and one-at-a-time lock as a
-- screen's turn, then posts it through the host's own functions.
-- The edge function proves itself with a key kept in Vault (made here, never
-- in the repo). Every function below is for the service role only: clients
-- can't call them. Changes only dnd_ objects (plus the dnd_autopilot cron
-- job). Safe to re-run.

alter table public.dnd_autopilot add column if not exists retry_at timestamptz;

-- The key the cron job sends and the edge function checks.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'dnd_autopilot_key') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'dnd_autopilot_key', 'D&D autopilot: cron to dnd-advise');
  end if;
end $$;

create or replace function public.dnd_ap_key_ok(p_key text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(p_key, '') <> '' and exists (
    select 1 from vault.decrypted_secrets where name = 'dnd_autopilot_key' and decrypted_secret = p_key)
$$;

-- Tables the server should look at now: autopilot on, no screen (or server
-- step) holding the lease, not backing off after a failure, the room still
-- open and played in the last two hours, and no DM turn taken by anyone in
-- the last 30 seconds.
create or replace function public.dnd_ap_due() returns setof text
language sql stable security definer set search_path = public as $$
  select a.code from public.dnd_autopilot a join public.dnd_rooms r on r.code = a.code
  where a.settings->>'on' = 'true' and a.settings->>'auto' = 'true'
    and (a.lease_until is null or a.lease_until < now())
    and (a.retry_at is null or a.retry_at < now())
    and (r.keep_open or r.last_active > now() - interval '3 days')
    and (exists (select 1 from public.dnd_actions x where x.code = a.code and x.created_at > now() - interval '2 hours')
      or exists (select 1 from public.dnd_scenes s where s.code = a.code and s.created_at > now() - interval '2 hours'))
    and not exists (select 1 from public.dnd_ai_usage u where u.code = a.code and u.character_index = -2 and u.created_at > now() - interval '30 seconds')
  order by a.updated_at
  limit 10
$$;

-- The server takes the lease for one step (when it's free, or already the
-- server's): answers with the row and the host, or claimed false.
create or replace function public.dnd_ap_claim(p_code text, p_secs int default 150) returns jsonb
language plpgsql security definer set search_path = public as $$
declare got boolean;
begin
  update public.dnd_autopilot set lease_by = 'server', lease_until = now() + make_interval(secs => greatest(10, least(240, coalesce(p_secs, 150))))
    where code = p_code and (lease_by is null or lease_until is null or lease_until < now() or lease_by = 'server');
  got := found;
  if not got then return jsonb_build_object('claimed', false); end if;
  return public.dnd_autopilot_row(p_code) || jsonb_build_object('claimed', true,
    'host', (select host_id from public.dnd_rooms where code = p_code));
end $$;

-- The server's step is done: the new mark (if it took a turn), lines for the
-- host's log, what it keeps between steps, and a back-off after a failure.
create or replace function public.dnd_ap_release(p_code text, p_mark jsonb default null, p_log jsonb default null,
  p_memory jsonb default null, p_retry_secs int default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.dnd_autopilot set
    mark = case when p_mark is not null then public.dnd_autopilot_clean_mark(p_mark) else mark end,
    log = case when jsonb_typeof(p_log) = 'array' and jsonb_array_length(p_log) > 0
      then (select coalesce(jsonb_agg(line order by n), '[]'::jsonb) from (
        select line, n from jsonb_array_elements(p_log || coalesce(log, '[]'::jsonb)) with ordinality t(line, n)
        order by n limit 12) kept)
      else log end,
    memory = case when jsonb_typeof(p_memory) = 'object' and length(p_memory::text) < 20000 then p_memory else memory end,
    retry_at = case when p_retry_secs is not null then now() + make_interval(secs => greatest(1, least(600, p_retry_secs))) else null end,
    lease_by = case when lease_by = 'server' then null else lease_by end,
    lease_until = case when lease_by = 'server' then null else lease_until end,
    updated_at = now()
  where code = p_code;
end $$;

-- The server acts as the table's host through the host's own functions, so
-- every check and write is the one a host screen makes: only these calls.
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
    else raise exception 'Not allowed: %', p_fn using errcode = '42501';
  end case;
  return out;
end $$;

revoke all on function public.dnd_ap_key_ok(text) from public, anon, authenticated;
revoke all on function public.dnd_ap_due() from public, anon, authenticated;
revoke all on function public.dnd_ap_claim(text, int) from public, anon, authenticated;
revoke all on function public.dnd_ap_release(text, jsonb, jsonb, jsonb, int) from public, anon, authenticated;
revoke all on function public.dnd_ap_call(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.dnd_ap_key_ok(text) to service_role;
grant execute on function public.dnd_ap_due() to service_role;
grant execute on function public.dnd_ap_claim(text, int) to service_role;
grant execute on function public.dnd_ap_release(text, jsonb, jsonb, jsonb, int) to service_role;
grant execute on function public.dnd_ap_call(text, text, jsonb) to service_role;

-- The cron job's step: wakes the edge function only when a table is due.
create or replace function public.dnd_ap_kick() returns void
language plpgsql security definer set search_path = public as $$
declare key text;
begin
  if not exists (select 1 from public.dnd_ap_due()) then return; end if;
  select decrypted_secret into key from vault.decrypted_secrets where name = 'dnd_autopilot_key';
  if key is null then return; end if;
  perform net.http_post(
    url := 'https://gkccophrdqtqcowmblre.supabase.co/functions/v1/dnd-advise',
    body := jsonb_build_object('autopilot', 'sweep'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      -- The public anon key (as in src/config.js): dnd-advise checks for a JWT.
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdrY2NvcGhyZHF0cWNvd21ibHJlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk0NzAyMTAsImV4cCI6MjA5NTA0NjIxMH0.zSi-PcQL_ti5KXRq3YRQX4RbsP6HhQ5bAqh5x5kKkbE',
      'x-dnd-autopilot', key),
    timeout_milliseconds := 3000);
end $$;
revoke all on function public.dnd_ap_kick() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'dnd_autopilot') then
    perform cron.unschedule('dnd_autopilot');
  end if;
  perform cron.schedule('dnd_autopilot', '10 seconds', 'select public.dnd_ap_kick()');
end $$;
