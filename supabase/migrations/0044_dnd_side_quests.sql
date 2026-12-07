-- Side quests between game nights: one short solo quest a week for each
-- character at a live table, played on the player's phone through the
-- dnd-advise edge function (mode "sidequest"). One row per character per week
-- (week = that week's Monday, UTC), so a character can't start two in a week.
-- steps holds each scene with its three choices and the one picked; outcome
-- is set by the last scene. busy_until keeps one Claude call at a time.
-- posted_at marks the finished quest as added to the table, once for every
-- device the player uses.
-- Written and read only with the service role. Additive; safe to re-run.

create table if not exists public.dnd_side_quests (
  id bigint generated always as identity primary key,
  code text not null references public.dnd_rooms(code) on delete cascade,
  character_index integer not null check (character_index between 0 and 7),
  user_id uuid not null,
  week date not null,
  title text not null default '',
  steps jsonb not null default '[]'::jsonb,
  outcome jsonb,
  busy_until timestamptz,
  posted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (code, character_index, week)
);
alter table public.dnd_side_quests add column if not exists posted_at timestamptz;
alter table public.dnd_side_quests enable row level security;
revoke all on public.dnd_side_quests from anon, authenticated;
create index if not exists dnd_side_quests_week on public.dnd_side_quests (code, week);
