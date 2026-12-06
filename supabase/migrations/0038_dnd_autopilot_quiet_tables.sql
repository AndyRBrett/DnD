-- The server autopilot: quiet tables are looked at less often.
-- The sweep runs every 10 seconds and looks at every table with a post in the
-- last 2 hours, so a game that has ended was still picked up 360 times an
-- hour until its last post was 2 hours old. Those passes post nothing and
-- make no Claude calls (a DM turn needs a new post or an owed roll), but they
-- are wasted work. Now a table with nothing posted for 30 minutes is looked at
-- every 5 minutes instead; a new post brings it back at once. A host screen
-- doesn't take a quiet table over as a fallback just because the server is
-- between those 5-minute looks.
-- Changes only dnd_ objects. Safe to re-run.

-- Tables the server should look at now: as in 0037, plus the quiet-table rule.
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

-- Should a screen drive this table? As in 0037, but on a quiet table the
-- server only counts as missing once it is past its 5-minute look.
create or replace function public.dnd_ap_screen_may_drive(p_code text) returns boolean
language sql stable security definer set search_path = public as $$
  select not public.dnd_ap_server_ok() or coalesce((
    select a.wanted_at < now() - interval '60 seconds'
      and not (coalesce(a.lease_by, '') = 'server' and coalesce(a.lease_until > now(), false))
      and (a.server_at is null or a.server_at < now() - interval '6 minutes'
        or exists (select 1 from public.dnd_actions x where x.code = a.code and x.created_at > now() - interval '30 minutes')
        or exists (select 1 from public.dnd_scenes s where s.code = a.code and s.created_at > now() - interval '30 minutes'))
    from public.dnd_autopilot a where a.code = p_code), false)
$$;
revoke all on function public.dnd_ap_screen_may_drive(text) from public, anon, authenticated;
