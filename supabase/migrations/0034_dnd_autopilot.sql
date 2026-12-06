-- The AI DM's autopilot, kept with the table instead of on one screen.
-- Until now its switches (AI DM on, autopilot on, pace, difficulty, fight
-- narration), the adventure notes and its memory of the last DM turn (the
-- "mark": the newest post it answered, who it asked to roll, the round) lived
-- in the host's browser, so play stopped whenever that screen locked. This
-- keeps them in the database, and adds a lease: the one place driving the
-- autopilot right now (a host screen, or the server once one runs it), so a
-- second driver never takes the same turn.
-- Reached only through definer functions; the host's own token for every
-- client call. Changes only dnd_ objects. Safe to re-run.

create table if not exists public.dnd_autopilot (
  code text primary key references public.dnd_rooms(code) on delete cascade,
  -- { on, auto, pace, difficulty, narrate, notes }
  settings jsonb not null default '{}'::jsonb,
  -- The last DM turn: { after, at (epoch ms, server clock), asked, round, down }
  mark jsonb,
  -- Who drives now ("screen:<id>" or "server") and until when.
  lease_by text,
  lease_until timestamptz,
  -- Recent autopilot lines for the host's card: [{ at, text }]
  log jsonb not null default '[]'::jsonb,
  -- What a fight needs remembered between steps (later stages).
  memory jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.dnd_autopilot enable row level security;
revoke all on public.dnd_autopilot from anon, authenticated;

-- Only known keys, each checked: a client can't store anything else here.
create or replace function public.dnd_autopilot_clean(p jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'on', case when jsonb_typeof(p->'on') = 'boolean' then p->'on' end,
    'auto', case when jsonb_typeof(p->'auto') = 'boolean' then p->'auto' end,
    'pace', case when p->>'pace' in ('quick', 'normal', 'patient') then p->'pace' end,
    'difficulty', case when p->>'difficulty' in ('easy', 'medium', 'hard') then p->'difficulty' end,
    'narrate', case when jsonb_typeof(p->'narrate') = 'number' and (p->>'narrate')::numeric between 0 and 9
      then to_jsonb(floor((p->>'narrate')::numeric)::int) end,
    'notes', case when jsonb_typeof(p->'notes') = 'string' then to_jsonb(left(p->>'notes', 3000)) end))
$$;

create or replace function public.dnd_autopilot_clean_mark(p jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select case when jsonb_typeof(p) <> 'object' then null else jsonb_build_object(
    'after', case when jsonb_typeof(p->'after') = 'number' then greatest(0, floor((p->>'after')::numeric))::bigint else 0 end,
    'asked', coalesce((select jsonb_agg(left(value, 60)) from (
        select jsonb_array_elements_text(case when jsonb_typeof(p->'asked') = 'array' then p->'asked' else '[]'::jsonb end) value limit 8) names), '[]'::jsonb),
    'round', case when jsonb_typeof(p->'round') = 'number' then greatest(0, least(999, floor((p->>'round')::numeric)))::int else 0 end,
    'down', coalesce((select jsonb_agg(left(value, 60)) from (
        select jsonb_array_elements_text(case when jsonb_typeof(p->'down') = 'array' then p->'down' else '[]'::jsonb end) value limit 48) names), '[]'::jsonb),
    'at', (extract(epoch from now()) * 1000)::bigint) end
$$;

-- What a host screen reads: the row, the server's clock (so the screen can
-- line up its own), and whether the lease is held and by whom.
create or replace function public.dnd_autopilot_row(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'settings', coalesce(a.settings, '{}'::jsonb),
    'mark', a.mark,
    'log', coalesce(a.log, '[]'::jsonb),
    'memory', coalesce(a.memory, '{}'::jsonb),
    'lease', case when a.lease_until > now() then a.lease_by end,
    'now', (extract(epoch from now()) * 1000)::bigint)
  from (select 1) one left join public.dnd_autopilot a on a.code = p_code
$$;
revoke all on function public.dnd_autopilot_row(text) from public, anon, authenticated;

create or replace function public.dnd_autopilot_get(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code);
begin
  return public.dnd_autopilot_row(r.code);
end $$;

-- The host changes a setting (or several): merged into what's stored.
create or replace function public.dnd_autopilot_save(p_code text, p_settings jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code);
begin
  insert into public.dnd_autopilot as a (code, settings) values (r.code, public.dnd_autopilot_clean(coalesce(p_settings, '{}'::jsonb)))
  on conflict (code) do update set settings = a.settings || public.dnd_autopilot_clean(coalesce(p_settings, '{}'::jsonb)), updated_at = now();
  return public.dnd_autopilot_row(r.code);
end $$;

-- A DM turn was taken (or the autopilot was started): the posts it answered.
-- p_mark null forgets the mark (Undo of the first turn).
create or replace function public.dnd_autopilot_mark(p_code text, p_mark jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code);
begin
  insert into public.dnd_autopilot as a (code, mark) values (r.code, public.dnd_autopilot_clean_mark(p_mark))
  on conflict (code) do update set mark = public.dnd_autopilot_clean_mark(p_mark), updated_at = now();
  return public.dnd_autopilot_row(r.code);
end $$;

-- A host screen that is open, visible and running the autopilot calls this
-- every few seconds. p_drive true asks for the lease (granted when it's free,
-- expired, or already this screen's) for 30 seconds; false lets it go. Either
-- way it answers with the row, so the screen sees turns another driver took.
create or replace function public.dnd_autopilot_beat(p_code text, p_screen text, p_drive boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r public.dnd_rooms := public.dnd_host_room(p_code);
  me text := 'screen:' || left(coalesce(p_screen, ''), 40);
begin
  if coalesce(p_screen, '') !~ '^[a-z0-9]{6,40}$' then
    raise exception 'Invalid screen.' using errcode = '22023';
  end if;
  insert into public.dnd_autopilot (code) values (r.code) on conflict (code) do nothing;
  if p_drive then
    update public.dnd_autopilot set lease_by = me, lease_until = now() + interval '30 seconds'
      where code = r.code and (lease_by is null or lease_until is null or lease_until < now() or lease_by = me);
  else
    update public.dnd_autopilot set lease_by = null, lease_until = null where code = r.code and lease_by = me;
  end if;
  return public.dnd_autopilot_row(r.code) || jsonb_build_object('held', exists(
    select 1 from public.dnd_autopilot where code = r.code and lease_by = me and lease_until > now()));
end $$;

grant execute on function public.dnd_autopilot_get(text) to authenticated;
grant execute on function public.dnd_autopilot_save(text, jsonb) to authenticated;
grant execute on function public.dnd_autopilot_mark(text, jsonb) to authenticated;
grant execute on function public.dnd_autopilot_beat(text, text, boolean) to authenticated;
revoke all on function public.dnd_autopilot_clean(jsonb) from public, anon;
revoke all on function public.dnd_autopilot_clean_mark(jsonb) from public, anon;
