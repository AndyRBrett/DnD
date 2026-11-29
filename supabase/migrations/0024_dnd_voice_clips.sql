-- Natural voice, voiced once: every clip the dnd-voice edge function makes is
-- kept here (mp3 as base64) and served again to the board and every phone,
-- so a DM update costs one OpenAI call however many screens play it. A row
-- with no audio yet is a claim: the first request is making it, and others
-- wait for it instead of paying again. Keyed by table, update, voice and a
-- fingerprint of the text (an edited update is voiced afresh); voice previews
-- are "sample:<voice>:<version>". Clips older than a week (not previews) are
-- cleared by the function. Service role only.
-- Additive; safe to re-run.

create table if not exists public.dnd_voice_clips (
  key text primary key,
  code text not null default '',
  audio text,
  created_at timestamptz not null default now()
);
alter table public.dnd_voice_clips enable row level security;
revoke all on public.dnd_voice_clips from anon, authenticated;
create index if not exists dnd_voice_clips_created on public.dnd_voice_clips (created_at);
