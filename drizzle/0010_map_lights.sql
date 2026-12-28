-- Who carries a light on the battle map: { "pc:<name>": "torch" | "lantern" | "spell" }.
ALTER TABLE map ADD COLUMN lights TEXT NOT NULL DEFAULT '{}';
