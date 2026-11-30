-- The battle map's terrain: { image, walls: [[x, y]], difficult: [[x, y]] }.
ALTER TABLE map ADD COLUMN terrain TEXT NOT NULL DEFAULT '{}';
