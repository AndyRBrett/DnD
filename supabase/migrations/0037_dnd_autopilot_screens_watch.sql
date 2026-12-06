-- The server autopilot, stage 4: open screens only watch.
-- Until now an open, visible host screen held the autopilot's lease and drove
-- it, and the server drove only while no screen did, so a screen that locked
-- mid-step left the table waiting for the lease to lapse. Now the server
-- drives every table it can, and a host screen asking to drive only watches.
-- A screen takes over only as a fallback: when the server isn't set up here
-- (no cron job or no key), or when a screen has asked for a minute and the
-- server hasn't picked the table up in that time. When the server comes back
-- it takes the lease from a screen (the turn lock and the fight's own checks
-- keep one turn from being taken twice).
-- A player's post also nudges the server, so a turn doesn't wait for the
-- next 10-second sweep (at most once every 3 seconds a table, and only when
-- the table is due: the same turns, the same caps, no extra Claude calls).
-- Changes only dnd_ objects. Safe to re-run.

alter table public.dnd_autopilot add column if not exists server_at timestamptz; -- the server last picked the table up
alter table public.dnd_autopilot add column if not exists wanted_at timestamptz; -- a screen has asked to drive since then
alter table public.dnd_autopilot add column if not exists nudged_at timestamptz;

-- Is the server autopilot set up in this project (its cron job and its key)?
create or replace function public.dnd_ap_server_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from cron.job where jobname = 'dnd_autopilot' and active)
    and exists (select 1 from vault.secrets where name = 'dnd_autopilot_key')
$$;
revoke all on function public.dnd_ap_server_ok() from public, anon, authenticated;

-- Should a screen drive this table? Only as a fallback (see above).
create or replace function public.dnd_ap_screen_may_drive(p_code text) returns boolean
language sql stable security definer set search_path = public as $$
  select not public.dnd_ap_server_ok() or coalesce((
    select a.wanted_at < now() - interval '60 seconds'
      and not (coalesce(a.lease_by, '') = 'server' and coalesce(a.lease_until > now(), false))
    from public.dnd_autopilot a where a.code = p_code), false)
$$;
revoke all on function public.dnd_ap_screen_may_drive(text) from public, anon, authenticated;

-- A host screen's beat (as before), but a screen is granted the lease only
-- when it may drive; otherwise it watches ("watching": true) and its ask is
-- noted, so a server that stops picking the table up is noticed.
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
  if p_drive then
    update public.dnd_autopilot set wanted_at = coalesce(wanted_at, now()) where code = r.code;
    if public.dnd_ap_screen_may_drive(r.code) then
      update public.dnd_autopilot set lease_by = me, lease_until = now() + interval '30 seconds'
        where code = r.code and (lease_by is null or lease_until is null or lease_until < now() or lease_by = me);
    else
      watch := true;
      update public.dnd_autopilot set lease_by = null, lease_until = null where code = r.code and lease_by = me;
    end if;
  else
    update public.dnd_autopilot set lease_by = null, lease_until = null where code = r.code and lease_by = me;
  end if;
  return public.dnd_autopilot_row(r.code) || jsonb_build_object('watching', watch, 'held', exists(
    select 1 from public.dnd_autopilot where code = r.code and lease_by = me and lease_until > now()));
end $$;
grant execute on function public.dnd_autopilot_beat(text, text, boolean) to authenticated;

-- Tables the server should look at now (as in 0036), except that a screen's
-- lease no longer keeps the server out.
create or replace function public.dnd_ap_due() returns setof text
language sql stable security definer set search_path = public as $$
  select a.code from public.dnd_autopilot a join public.dnd_rooms r on r.code = a.code
  where coalesce((a.settings->>'on')::boolean, r.practice) and a.settings->>'auto' = 'true'
    and (a.lease_until is null or a.lease_until < now() or a.lease_by like 'screen:%')
    and (a.retry_at is null or a.retry_at < now())
    and (r.keep_open or r.last_active > now() - interval '3 days')
    and (exists (select 1 from public.dnd_actions x where x.code = a.code and x.created_at > now() - interval '2 hours')
      or exists (select 1 from public.dnd_scenes s where s.code = a.code and s.created_at > now() - interval '2 hours'))
    and not exists (select 1 from public.dnd_ai_usage u where u.code = a.code and u.character_index = -2 and u.created_at > now() - interval '30 seconds')
  order by a.updated_at
  limit 10
$$;
revoke all on function public.dnd_ap_due() from public, anon, authenticated;
grant execute on function public.dnd_ap_due() to service_role;

-- The server takes the lease (from a screen too) and notes that it picked
-- the table up.
create or replace function public.dnd_ap_claim(p_code text, p_secs int default 150) returns jsonb
language plpgsql security definer set search_path = public as $$
declare got boolean;
begin
  update public.dnd_autopilot set lease_by = 'server', lease_until = now() + make_interval(secs => greatest(10, least(240, coalesce(p_secs, 150)))),
    server_at = now(), wanted_at = null
    where code = p_code and (lease_by is null or lease_until is null or lease_until < now() or lease_by = 'server' or lease_by like 'screen:%');
  got := found;
  if not got then return jsonb_build_object('claimed', false); end if;
  return public.dnd_autopilot_row(p_code) || jsonb_build_object('claimed', true,
    'host', (select host_id from public.dnd_rooms where code = p_code),
    'practice', (select practice from public.dnd_rooms where code = p_code));
end $$;
revoke all on function public.dnd_ap_claim(text, int) from public, anon, authenticated;
grant execute on function public.dnd_ap_claim(text, int) to service_role;

-- A player (or the host) posted: wake the server now if the table is due.
create or replace function public.dnd_ap_nudge(p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_live_room(p_code);
begin
  update public.dnd_autopilot set nudged_at = now()
    where code = r.code and (nudged_at is null or nudged_at < now() - interval '3 seconds');
  if found and exists (select 1 from public.dnd_ap_due() d(code) where d.code = r.code) then
    perform public.dnd_ap_kick();
  end if;
end $$;
revoke all on function public.dnd_ap_nudge(text) from public, anon;
grant execute on function public.dnd_ap_nudge(text) to authenticated;
