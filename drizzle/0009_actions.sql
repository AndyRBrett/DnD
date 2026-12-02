-- Player actions on the local server: what a character is doing ("Logan kicks
-- the door"), roll requests and their answers, woven into the story between
-- the DM's updates. Like the hosted dnd_actions (supabase/migrations/0003):
-- phone is the browser that posted it (the local server has no accounts), so
-- that phone or the host can change or remove it.
CREATE TABLE IF NOT EXISTS actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
  character_index INTEGER NOT NULL,
  character_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  text TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS actions_room_id ON actions(code, id);
