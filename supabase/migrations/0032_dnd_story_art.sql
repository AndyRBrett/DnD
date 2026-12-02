-- Campaign storybook pictures, for the dnd-storybook-art edge function
-- (OpenAI image generation, off unless the DND_STORYBOOK_ART secret is "on").
-- dnd_story_art keeps each picture (base64 JPEG), keyed by a fingerprint of
-- what was painted; dnd_story_art_usage logs every paid picture before it's
-- asked for, and is what the function's cap of new pictures in 30 days
-- counts. Both are written and read only with the service role.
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

create table if not exists public.dnd_story_art_usage (
  id bigint generated always as identity primary key,
  key text not null,
  user_id uuid,
  created_at timestamptz not null default now()
);
alter table public.dnd_story_art_usage enable row level security;
revoke all on public.dnd_story_art_usage from anon, authenticated;
create index if not exists dnd_story_art_usage_created on public.dnd_story_art_usage (created_at);
