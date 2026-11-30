-- The battle map of a table's fight: { "pc:<name>": [x, y], "en:<id>": [x, y] }.
CREATE TABLE IF NOT EXISTS map (
  code TEXT PRIMARY KEY,
  tokens TEXT NOT NULL DEFAULT '{}'
);
