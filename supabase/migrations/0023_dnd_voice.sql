-- Natural read-aloud voice: one row per DM update voiced by the dnd-voice
-- edge function (OpenAI text-to-speech), so it can cap how much a table, one
-- update, and the whole app use in a day. No link to dnd_rooms, so the counts
-- outlive the table. Written and read only with the service role.
-- Additive; safe to re-run.

create table if not exists public.dnd_voice_usage (
  id bigint generated always as identity primary key,
  code text not null,
  scene_id bigint not null,
  voice text not null default '',
  chars integer not null default 0,
  user_id uuid,
  created_at timestamptz not null default now()
);
alter table public.dnd_voice_usage enable row level security;
revoke all on public.dnd_voice_usage from anon, authenticated;
create index if not exists dnd_voice_usage_code on public.dnd_voice_usage (code, scene_id);
create index if not exists dnd_voice_usage_created on public.dnd_voice_usage (created_at);
