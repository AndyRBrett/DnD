-- Campaign storybook pictures: one row per chapter picture painted by the
-- dnd-storybook-art edge function (OpenAI image generation, off unless the
-- DND_STORYBOOK_ART secret is "on"). The row is the picture (base64 JPEG) and
-- its count against the function's cap of new pictures in 30 days, so rows
-- are kept. Keyed by a fingerprint of what was painted. Written and read only
-- with the service role.
-- Additive; safe to re-run.

create table if not exists public.dnd_story_art (
  key text primary key,
  image text,
  user_id uuid,
  created_at timestamptz not null default now()
);
alter table public.dnd_story_art enable row level security;
revoke all on public.dnd_story_art from anon, authenticated;
create index if not exists dnd_story_art_created on public.dnd_story_art (created_at);
