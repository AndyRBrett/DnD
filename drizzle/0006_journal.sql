-- The table journal (open quests and the NPCs met), shared by every phone and
-- kept like party HP: one for the campaign, and one per practice table
-- (scope "room:<code>").
CREATE TABLE IF NOT EXISTS journal (
  scope TEXT PRIMARY KEY,
  data TEXT NOT NULL DEFAULT '{}'
);
