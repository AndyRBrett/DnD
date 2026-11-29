-- The table journal: open quests and the NPCs the party has met, on every
-- phone, kept from one session to the next like party HP (campaign tables
-- share the campaign's journal; a practice table keeps its own, by
-- dnd_hp_scope). Everyone at a live table reads it; only the host saves it
-- (by hand, or the AI DM through the host's phone).
--
-- data: { "quests": [{ "id", "title", "note", "done" }], "npcs": [{ "id",
-- "name", "note", "where" }] }, shaped and capped by the app; the save also
-- caps the whole document at 20,000 characters.
-- Additive; safe to re-run.

create table if not exists public.dnd_journal (
  scope text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.dnd_journal enable row level security;
revoke all on public.dnd_journal from anon, authenticated;

create or replace function public.dnd_journal_get(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := public.dnd_account(); r public.dnd_rooms := public.dnd_live_room(p_code);
begin
  return coalesce((select data from public.dnd_journal where scope = public.dnd_hp_scope(r.code)), '{}'::jsonb);
end $$;

create or replace function public.dnd_journal_save(p_code text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare r public.dnd_rooms := public.dnd_host_room(p_code);
begin
  if jsonb_typeof(p_data) <> 'object'
    or jsonb_typeof(coalesce(p_data -> 'quests', '[]'::jsonb)) <> 'array'
    or jsonb_typeof(coalesce(p_data -> 'npcs', '[]'::jsonb)) <> 'array' then
    raise exception 'Invalid journal.' using errcode = '22023';
  end if;
  if length(p_data::text) > 20000 then
    raise exception 'The journal is full: remove some quests or NPCs.' using errcode = '22023';
  end if;
  insert into public.dnd_journal (scope, data, updated_at)
  values (public.dnd_hp_scope(r.code), jsonb_build_object('quests', coalesce(p_data -> 'quests', '[]'::jsonb), 'npcs', coalesce(p_data -> 'npcs', '[]'::jsonb)), now())
  on conflict (scope) do update set data = excluded.data, updated_at = excluded.updated_at;
end $$;

revoke all on function public.dnd_journal_get(text), public.dnd_journal_save(text, jsonb) from public, anon;
grant execute on function public.dnd_journal_get(text), public.dnd_journal_save(text, jsonb) to authenticated;
