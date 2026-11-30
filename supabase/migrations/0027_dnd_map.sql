-- The battle map: where each token stands on the fight's grid, on every phone.
-- tokens: { "pc:<character name>": [x, y], "en:<enemy id>": [x, y] } (the app
-- draws a 12 x 8 grid of 5-ft squares). Everyone at a live table reads it; a
-- player can move a character's token (like party HP, anyone at the table);
-- only the host moves enemies or clears the map. Each move changes one token
-- at a time with the map locked, so two phones moving at once don't undo each
-- other or end up on one square.
-- Removed with the table. Additive; safe to re-run.

create table if not exists public.dnd_maps (
  code text primary key references public.dnd_rooms(code) on delete cascade,
  tokens jsonb not null default '{}'::jsonb check (jsonb_typeof(tokens) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.dnd_maps enable row level security;
revoke all on public.dnd_maps from anon, authenticated;

create or replace function public.dnd_map_get(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := public.dnd_account(); r public.dnd_rooms := public.dnd_live_room(p_code);
begin
  return coalesce((select tokens from public.dnd_maps where code = r.code), '{}'::jsonb);
end $$;

-- p_x null takes the token off the map.
create or replace function public.dnd_map_move(p_code text, p_key text, p_x int, p_y int) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := public.dnd_account(); r public.dnd_rooms := public.dnd_live_room(p_code); current jsonb;
begin
  if p_key is null or p_key !~ '^(pc|en):.{1,60}$' then
    raise exception 'Invalid token.' using errcode = '22023';
  end if;
  if p_key like 'en:%' then perform public.dnd_host_room(p_code); end if;
  if p_x is not null and (p_x < 0 or p_x > 29 or p_y is null or p_y < 0 or p_y > 29) then
    raise exception 'That square is off the map.' using errcode = '22023';
  end if;
  insert into public.dnd_maps (code) values (r.code) on conflict (code) do nothing;
  -- The row is locked while it's checked, so two phones can't both take
  -- the same empty square.
  select tokens into current from public.dnd_maps where code = r.code for update;
  if p_x is not null then
    if exists (select 1 from jsonb_each(current) t where t.key <> p_key and t.value = jsonb_build_array(p_x, p_y)) then
      raise exception 'Someone is already on that square.' using errcode = '22023';
    end if;
    if not current ? p_key and (select count(*) from jsonb_object_keys(current)) >= 60 then
      raise exception 'The map is full.' using errcode = '22023';
    end if;
  end if;
  update public.dnd_maps
    set tokens = case when p_x is null then tokens - p_key else tokens || jsonb_build_object(p_key, jsonb_build_array(p_x, p_y)) end,
        updated_at = now()
    where code = r.code;
end $$;

create or replace function public.dnd_map_reset(p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code);
begin
  delete from public.dnd_maps where code = r.code;
end $$;

revoke all on function public.dnd_map_get(text), public.dnd_map_move(text, text, int, int), public.dnd_map_reset(text) from public, anon;
grant execute on function public.dnd_map_get(text), public.dnd_map_move(text, text, int, int), public.dnd_map_reset(text) to authenticated;
