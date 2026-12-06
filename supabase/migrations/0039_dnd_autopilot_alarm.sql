-- The server autopilot's stuck-turn alarm.
-- Every 10 seconds the cron job's kick also checks each table the server
-- should be running: one that has been due for 2 minutes without the server
-- picking it up (the edge function is down or failing to start), or whose
-- server steps have failed 3 times in a row. For a stuck table it steps in:
-- an open host screen takes over at once (as a fallback driver) while the
-- server keeps retrying. It also tells the host: a line in the autopilot's
-- log on the host's card, and, when a Slack incoming webhook is saved in
-- Vault as dnd_slack_webhook, a message there. At most one alarm a table
-- every 15 minutes, and one "running again" line once the server has picked
-- the table up again (a screen covering for it doesn't count).
-- Changes only dnd_ objects. Safe to re-run.

alter table public.dnd_autopilot add column if not exists due_since timestamptz; -- due and not yet picked up since
alter table public.dnd_autopilot add column if not exists fails int not null default 0; -- server steps failed in a row
alter table public.dnd_autopilot add column if not exists alarm_at timestamptz;
alter table public.dnd_autopilot add column if not exists alarm_open boolean not null default false;

-- The server picks a free lease up (as in 0037): it's no longer waiting.
create or replace function public.dnd_ap_claim(p_code text, p_secs int default 150) returns jsonb
language plpgsql security definer set search_path = public as $$
declare got boolean;
begin
  update public.dnd_autopilot set lease_by = 'server', lease_until = now() + make_interval(secs => greatest(10, least(240, coalesce(p_secs, 150)))),
    server_at = now(), wanted_at = null, due_since = null
    where code = p_code and (lease_by is null or lease_until is null or lease_until < now() or lease_by = 'server');
  got := found;
  if not got then return jsonb_build_object('claimed', false); end if;
  return public.dnd_autopilot_row(p_code) || jsonb_build_object('claimed', true,
    'host', (select host_id from public.dnd_rooms where code = p_code),
    'practice', (select practice from public.dnd_rooms where code = p_code));
end $$;
revoke all on function public.dnd_ap_claim(text, int) from public, anon, authenticated;
grant execute on function public.dnd_ap_claim(text, int) to service_role;

-- The server's step is done (as in 0035), and whether it failed: failures in
-- a row are counted, and any other step clears the count.
drop function if exists public.dnd_ap_release(text, jsonb, jsonb, jsonb, int);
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
    memory = case when jsonb_typeof(p_memory) = 'object' and length(p_memory::text) < 20000 then p_memory else memory end,
    retry_at = case when p_retry_secs is not null then now() + make_interval(secs => greatest(1, least(600, p_retry_secs))) else null end,
    fails = case when coalesce(p_failed, false) then least(fails + 1, 1000) else 0 end,
    lease_by = case when lease_by = 'server' then null else lease_by end,
    lease_until = case when lease_by = 'server' then null else lease_until end,
    updated_at = now()
  where code = p_code;
end $$;
revoke all on function public.dnd_ap_release(text, jsonb, jsonb, jsonb, int, boolean) from public, anon, authenticated;
grant execute on function public.dnd_ap_release(text, jsonb, jsonb, jsonb, int, boolean) to service_role;

-- Tell the host: a line in the autopilot's log (their card shows it), and a
-- Slack message when a webhook is saved in Vault.
create or replace function public.dnd_ap_alarm(p_code text, p_text text) returns void
language plpgsql security definer set search_path = public as $$
declare hook text;
begin
  update public.dnd_autopilot set log = (select coalesce(jsonb_agg(line order by n), '[]'::jsonb) from (
      select line, n from jsonb_array_elements(jsonb_build_array(jsonb_build_object('at', (extract(epoch from now()) * 1000)::bigint, 'text', left(p_text, 300)))
        || coalesce(log, '[]'::jsonb)) with ordinality t(line, n) order by n limit 12) kept)
    where code = p_code;
  select decrypted_secret into hook from vault.decrypted_secrets where name = 'dnd_slack_webhook';
  if hook ~ '^https://hooks\.slack\.com/services/[A-Za-z0-9/_-]+$' then
    perform net.http_post(url := hook, body := jsonb_build_object('text', left(p_text, 300)),
      headers := jsonb_build_object('Content-Type', 'application/json'), timeout_milliseconds := 3000);
  end if;
end $$;
revoke all on function public.dnd_ap_alarm(text, text) from public, anon, authenticated;

-- Tables the autopilot is running and the server should have: on and set to
-- run by itself, a room still open, a post in the last 2 hours, and (as in
-- 0038) not a quiet table the server looked at in the last 5 minutes. A
-- screen's lease, a yield or a retry wait doesn't take a table off the list:
-- a screen covering for the server is still waiting on the server.
create or replace function public.dnd_ap_waiting() returns setof text
language sql stable security definer set search_path = public as $$
  select a.code from public.dnd_autopilot a join public.dnd_rooms r on r.code = a.code
  where coalesce((a.settings->>'on')::boolean, r.practice) and a.settings->>'auto' = 'true'
    and (r.keep_open or r.last_active > now() - interval '3 days')
    and (exists (select 1 from public.dnd_actions x where x.code = a.code and x.created_at > now() - interval '2 hours')
      or exists (select 1 from public.dnd_scenes s where s.code = a.code and s.created_at > now() - interval '2 hours'))
    and (a.server_at is null or a.server_at < now() - interval '5 minutes'
      or exists (select 1 from public.dnd_actions x where x.code = a.code and x.created_at > now() - interval '30 minutes')
      or exists (select 1 from public.dnd_scenes s where s.code = a.code and s.created_at > now() - interval '30 minutes'))
$$;
revoke all on function public.dnd_ap_waiting() from public, anon, authenticated;

-- Tables the server still serves at all (the same, without the quiet rule).
create or replace function public.dnd_ap_served() returns setof text
language sql stable security definer set search_path = public as $$
  select a.code from public.dnd_autopilot a join public.dnd_rooms r on r.code = a.code
  where coalesce((a.settings->>'on')::boolean, r.practice) and a.settings->>'auto' = 'true'
    and (r.keep_open or r.last_active > now() - interval '3 days')
    and (exists (select 1 from public.dnd_actions x where x.code = a.code and x.created_at > now() - interval '2 hours')
      or exists (select 1 from public.dnd_scenes s where s.code = a.code and s.created_at > now() - interval '2 hours'))
$$;
revoke all on function public.dnd_ap_served() from public, anon, authenticated;

-- The check, every kick: which tables are waiting on the server, which are
-- stuck, and which have recovered. The wait runs from when a table needs the
-- server until the server claims it, through any screen covering for it, and
-- pauses only while the server itself holds the table.
create or replace function public.dnd_ap_watchdog() returns void
language plpgsql security definer set search_path = public as $$
declare t record; why text; label text;
begin
  update public.dnd_autopilot set due_since = now()
    where due_since is null and code in (select w from public.dnd_ap_waiting() w)
      and not (coalesce(lease_by, '') = 'server' and coalesce(lease_until > now(), false));
  update public.dnd_autopilot set due_since = null
    where due_since is not null and (code not in (select w from public.dnd_ap_waiting() w)
      or (coalesce(lease_by, '') = 'server' and coalesce(lease_until > now(), false)));
  -- A table the server no longer serves (game over, room closed, autopilot
  -- off) gets no alarms; its failures and any open alarm are dropped quietly.
  update public.dnd_autopilot set fails = 0, alarm_open = false
    where (fails > 0 or alarm_open) and code not in (select s from public.dnd_ap_served() s);
  for t in
    select a.code, a.fails, a.due_since, a.alarm_at, a.alarm_open, a.server_at, r.practice
    from public.dnd_autopilot a join public.dnd_rooms r on r.code = a.code
    where (a.alarm_open or a.fails >= 3 or a.due_since < now() - interval '2 minutes')
      and a.code in (select s from public.dnd_ap_served() s)
  loop
    label := case when t.practice then 'practice table ' else 'table ' end || left(t.code, 6);
    why := case
      when t.fails >= 3 then 'the server''s DM turns at ' || label || ' have failed ' || t.fails || ' times in a row'
      when t.due_since < now() - interval '2 minutes' then 'the server hasn''t picked up ' || label || ' in ' || floor(extract(epoch from now() - t.due_since) / 60) || ' minutes'
    end;
    if why is not null and (not t.alarm_open or t.alarm_at < now() - interval '15 minutes') then
      perform public.dnd_ap_alarm(t.code, '⚠️ DnD autopilot is stuck: ' || why || '. An open host screen takes over now, and the server keeps retrying.');
      update public.dnd_autopilot set alarm_at = now(), alarm_open = true where code = t.code;
    elsif why is null and t.alarm_open and coalesce(t.server_at > t.alarm_at, false) then
      perform public.dnd_ap_alarm(t.code, '✅ DnD autopilot is running from the server again at ' || label || '.');
      update public.dnd_autopilot set alarm_open = false where code = t.code;
    end if;
  end loop;
end $$;
revoke all on function public.dnd_ap_watchdog() from public, anon, authenticated;

-- A stuck table (as above) also lets a watching screen drive at once;
-- otherwise as in 0038.
create or replace function public.dnd_ap_screen_may_drive(p_code text) returns boolean
language sql stable security definer set search_path = public as $$
  select not public.dnd_ap_server_ok() or coalesce((
    select (a.fails >= 3 or a.due_since < now() - interval '2 minutes'
        or (a.wanted_at < now() - interval '60 seconds'
          and (a.server_at is null or a.server_at < now() - interval '6 minutes'
            or exists (select 1 from public.dnd_actions x where x.code = a.code and x.created_at > now() - interval '30 minutes')
            or exists (select 1 from public.dnd_scenes s where s.code = a.code and s.created_at > now() - interval '30 minutes'))))
      and not (coalesce(a.lease_by, '') = 'server' and coalesce(a.lease_until > now(), false))
    from public.dnd_autopilot a where a.code = p_code), false)
$$;
revoke all on function public.dnd_ap_screen_may_drive(text) from public, anon, authenticated;

-- The cron job's step (as in 0035), with the check first.
create or replace function public.dnd_ap_kick() returns void
language plpgsql security definer set search_path = public as $$
declare key text;
begin
  perform public.dnd_ap_watchdog();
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
