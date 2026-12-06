import test from "node:test";
import assert from "node:assert/strict";
import { cleanLayout, layoutEmpty, layoutTerrain, layoutMoves, cleanTerrain, createEnemies, MAP_COLS, MAP_ROWS } from "../src/encounter.js";
import { fightLayout } from "../src/autopilot.js";
import { readAiDm, aiDmSchema, aiDmSystem } from "../src/advice.js";

const raw = {
  walls: [[4, 2], [4, 3], [0, 4], [1, 5], [4, 3], [12, 1]],
  difficult: [[6, 5], [4, 2], [1, 1]],
  enemies: [{ name: "Goblin", x: 3, y: 3 }, { name: "Goblin Archer", x: 9, y: 1 }, { name: "Ogre", x: 4, y: 2 }, { name: "Imp", x: 0, y: 0 }]
};

test("a layout stays on the grid and off the party's start line", () => {
  const layout = cleanLayout(raw);
  assert.deepEqual(layout.walls, [[4, 2], [4, 3]]);
  assert.deepEqual(layout.difficult, [[6, 5]]);
  assert.deepEqual(layout.spots.map(spot => spot.name), ["Goblin", "Goblin Archer"]);
  assert.equal(layoutEmpty(cleanLayout(null)), true);
  assert.equal(layoutEmpty(layout), false);
  const many = cleanLayout({ walls: Array.from({ length: 60 }, (_, i) => [2 + (i % 10), Math.floor(i / 10)]) });
  assert.equal(many.walls.length, 24);
});

test("the DM's layout never replaces one the host painted", () => {
  const layout = cleanLayout(raw);
  const fresh = layoutTerrain({ image: "https://example.com/inn.png", fog: true }, layout);
  assert.deepEqual(fresh.walls, layout.walls);
  assert.equal(fresh.ai, true);
  assert.equal(fresh.image, "https://example.com/inn.png");
  assert.equal(fresh.fog, true);
  assert.notEqual(layoutTerrain({ walls: [[9, 9 - 2]], ai: true }, layout), null, "the DM's own last layout is replaced");
  assert.equal(layoutTerrain({ walls: [[9, 7]] }, layout), null, "a painted layout stays");
  assert.equal(layoutTerrain({ walls: [[9, 7]], ai: false }, layout), null);
  assert.equal(layoutTerrain({}, cleanLayout({ enemies: [{ name: "Goblin", x: 5, y: 5 }] })), null, "no terrain drawn: nothing to save");
  assert.equal(cleanTerrain({ ai: true }).ai, true);
  assert.equal(cleanTerrain({ ai: "yes" }).ai, false);
});

test("everyone starts on a free square: party left, enemies where the DM put them", () => {
  const layout = cleanLayout(raw);
  const foes = [
    { key: "en:1", name: "Goblin 1", zone: "Melee" }, { key: "en:2", name: "Goblin 2", zone: "Melee" },
    { key: "en:3", name: "Goblin Archer", zone: "Far" }, { key: "en:4", name: "Wolf", zone: "Near" }
  ];
  const moves = layoutMoves(layout.walls, layout, ["pc:Oslo", "pc:Brin"], foes);
  const at = Object.fromEntries(moves.map(([key, x, y]) => [key, [x, y]]));
  assert.deepEqual(Object.keys(at).sort(), ["en:1", "en:2", "en:3", "en:4", "pc:Brin", "pc:Oslo"]);
  assert.equal(at["pc:Oslo"][0], 1);
  assert.deepEqual(at["en:1"], [3, 3]);
  assert.equal(Math.max(Math.abs(at["en:2"][0] - 3), Math.abs(at["en:2"][1] - 3)), 1, "the copy stands next to the first");
  assert.deepEqual(at["en:3"], [9, 1]);
  assert.equal(at["en:4"][0], 6, "no spot: placed by zone");
  const squares = Object.values(at).map(String);
  assert.equal(new Set(squares).size, squares.length, "one token a square");
  for (const [x, y] of Object.values(at)) {
    assert.ok(x >= 0 && x < MAP_COLS && y >= 0 && y < MAP_ROWS);
    assert.ok(!layout.walls.some(wall => wall[0] === x && wall[1] === y), "never inside a wall");
  }
});

test("the server lays out a new fight over the terrain in use", () => {
  const enemies = createEnemies({ name: "Goblin", ac: 13, hp: "2d6", init: 2, attacks: [] }, 2, () => 0.5, []);
  const party = [{ name: "Oslo" }, { name: "Brin" }];
  const plan = fightLayout(party, enemies, raw, {});
  assert.equal(plan.terrain.ai, true);
  assert.deepEqual(plan.tokens["en:" + enemies[0].id], [3, 3]);
  assert.ok(plan.tokens["pc:Oslo"] && plan.tokens["pc:Brin"]);
  const painted = { walls: [[3, 3]] };
  const kept = fightLayout(party, enemies, raw, painted);
  assert.equal(kept.terrain, null);
  assert.notDeepEqual(kept.tokens["en:" + enemies[0].id], [3, 3], "the host's wall is never stood in");
  assert.equal(fightLayout(party, enemies, { walls: [], difficult: [], enemies: [] }, {}), null);
});

test("the AI DM's schema asks for a map with a new fight, and readAiDm keeps it", async () => {
  const map = aiDmSchema.properties.combat.properties.map;
  assert.deepEqual(aiDmSchema.properties.combat.required, ["start", "end", "enemies", "map"]);
  assert.deepEqual(map.required, ["walls", "difficult", "enemies"]);
  assert.match(String(aiDmSystem), /combat\.map/);
  const goblin = { name: "Goblin", count: 2, cr: "1/4", ac: 15, hp: "2d6", init: 2, speed: 30, saves: [0, 2, 0, 0, 0, -1], attacks: [{ name: "Scimitar", hit: 4, damage: "1d6+2", extra_damage: "", extra_type: "", save: "", dc: 0, effect: "" }], routine: [0], legendary: 0, lair: [], phase: "", abilities: "Nimble.", recharge: 0 };
  const answer = { narration: "Goblins burst from the crates.", to: [], rolls: [], loot: [], milestone: "", host_note: "",
    combat: { start: true, end: false, enemies: [goblin], map: { walls: [{ x: 4, y: 2 }, { x: 40, y: 2 }], difficult: [{ x: 6, y: 5 }], enemies: [{ name: "Goblin", x: 8, y: 3 }] } } };
  const response = body => new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(body) }], usage: {} }), { status: 200 });
  const turn = await readAiDm(response(answer), [{ name: "Oslo" }]);
  assert.deepEqual(turn.combat.map, { walls: [[4, 2]], difficult: [[6, 5]], enemies: [{ name: "Goblin", x: 8, y: 3 }] });
  const calm = await readAiDm(response({ ...answer, combat: { ...answer.combat, start: false, enemies: [] } }), [{ name: "Oslo" }]);
  assert.deepEqual(calm.combat.map, { walls: [], difficult: [], enemies: [] });
});
