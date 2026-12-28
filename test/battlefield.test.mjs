// Round two of the living battle map: enemies pick targets they can reach,
// hazards on the grid (fire, acid, poison, spikes), and the TV's movement trails.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { canStrike, cleanTerrain, cleanHazards, hazardAt, hazardIcon, HAZARDS_MAX, enemyStep, mapLines, readMapChanges, mapChangePlan, mapChangesEmpty } from "../src/encounter.js";
import { enemyTarget, inReach, turnMapPlan, enemyMove, strikeFrom, strikesFromAfar, noStrikeLine } from "../src/autopilot.js";
import { aiDmSystem } from "../src/advice.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const room = {
  combat: { round: 1, turn: "en:1", enemies: [], order: [] },
  party: [{ name: "Arcturus" }, { name: "Seraphine" }],
  hp: { Arcturus: { hp: 30, max: 30 }, Seraphine: { hp: 30, max: 30 } },
  actions: [], scenes: []
};
const goblin = { id: 1, name: "Goblin 1", hp: 7, speed: 30, attacks: [["Scimitar", 4, "1d6+2"]], conditions: [] };
const archer = { id: 2, name: "Goblin Archer", hp: 7, speed: 30, attacks: [["Shortbow", 4, "1d6+2"]], conditions: [] };

test("canStrike: melee needs to get beside the target this turn; ranged needs a clear shot", () => {
  const tokens = { "pc:Arcturus": [0, 0], "pc:Seraphine": [10, 6], "en:1": [8, 6] };
  assert.equal(canStrike({ tokens, key: "en:1", target: "pc:Seraphine" }), true, "10 ft away: reachable");
  assert.equal(canStrike({ tokens, key: "en:1", target: "pc:Arcturus" }), false, "40 ft away with 30 ft of speed: not this turn");
  const walls = Array.from({ length: 8 }, (_, y) => [5, y]);
  assert.equal(canStrike({ tokens: { "pc:Arcturus": [1, 1], "en:2": [9, 1] }, terrain: { walls }, key: "en:2", target: "pc:Arcturus", ranged: true }), false, "a solid wall: no shot");
  assert.equal(canStrike({ tokens: { "pc:Arcturus": [1, 1], "en:2": [9, 1] }, key: "en:2", target: "pc:Arcturus", ranged: true }), true, "open ground: a shot");
});

test("enemies go after someone they can reach on the map, by difficulty among those", () => {
  const tokens = { "pc:Arcturus": [0, 0], "pc:Seraphine": [10, 6], "en:1": [8, 6] };
  const near = { tokens, terrain: {}, enemies: [goblin], enemy: goblin };
  for (const random of [0, 0.3, 0.6, 0.99]) assert.equal(enemyTarget(room, "medium", random, near), 1, "only Seraphine is in reach");
  // Hard goes for the weakest, but only among those it can reach.
  const hurt = { ...room, hp: { Arcturus: { hp: 2, max: 30 }, Seraphine: { hp: 30, max: 30 } } };
  assert.equal(enemyTarget(hurt, "hard", 0, near), 1, "the weak one across the room is out of reach this turn");
  assert.equal(enemyTarget(hurt, "hard", 0), 0, "with no map it picks as before");
  // Nobody in reach: everyone is fair game, and it walks toward its pick.
  const far = { tokens: { "pc:Arcturus": [0, 0], "pc:Seraphine": [0, 7], "en:1": [11, 3] }, terrain: {}, enemies: [goblin], enemy: goblin };
  assert.equal(inReach(far, room, [{ name: "Arcturus" }, { name: "Seraphine" }]).length, 2);
  // Not on the map: unchanged.
  assert.equal(inReach({ tokens: {}, enemies: [goblin], enemy: goblin }, room, [{ name: "Arcturus" }]).length, 1);
});

test("the host screen and the server both target through the map", async () => {
  const app = await read("src/app.js");
  assert.match(app, /inReach\(\{ tokens: visibleTokens\(\), terrain: mapTerrain, enemies, enemy \}, state, standing\)/);
  const index = await read("supabase/functions/dnd-advise/index.ts");
  assert.match(index, /enemyTarget\(room, String\(settings\.difficulty \?\? "medium"\), Math\.random\(\), near\)/);
});

test("hazards: cleaned, one per square, known kinds only, kept by cleanTerrain", () => {
  const hazards = cleanHazards([[1, 1, "fire"], [1, 1, "acid"], [2, 2, "lava"], [40, 1, "fire"], "x", [3, 3, "spikes"]]);
  assert.deepEqual(hazards, [[1, 1, "fire"], [3, 3, "spikes"]]);
  assert.equal(cleanHazards(Array.from({ length: 40 }, (_, i) => [i % 12, Math.floor(i / 12), "fire"])).length, HAZARDS_MAX);
  assert.deepEqual(cleanTerrain({ hazards: [[0, 0, "poison"]] }).hazards, [[0, 0, "poison"]]);
  assert.equal(hazardAt(hazards, 3, 3), "spikes");
  assert.equal(hazardAt(hazards, 0, 0), "");
  assert.equal(hazardIcon("fire"), "🔥");
});

test("an enemy never stops on a hazard", () => {
  const tokens = { "pc:Arcturus": [1, 3], "en:1": [4, 3] };
  // Every square beside Arcturus on the enemy's side is on fire except one.
  const fire = [[2, 2, "fire"], [2, 3, "fire"], [2, 4, "fire"], [1, 2, "fire"], [0, 2, "fire"], [0, 3, "fire"], [0, 4, "fire"]];
  const step = enemyStep({ tokens, terrain: { hazards: fire }, key: "en:1", target: "pc:Arcturus" });
  assert.ok(step, "it still reaches him");
  assert.equal(hazardAt(fire, ...step.to), "", "on a square that isn't burning: " + step.to);
});

test("the AI DM reads hazards on the grid and who is standing in one", () => {
  const text = mapLines({ tokens: { "pc:Arcturus": [1, 3], "en:1": [6, 3] }, terrain: { hazards: [[1, 3, "fire"], [2, 3, "fire"], [5, 5, "acid"]] },
    pieces: [{ key: "pc:Arcturus", name: "Arcturus" }, { key: "en:1", name: "Goblin 1" }] });
  assert.match(text, /! hazard/);
  assert.match(text, /HAZARDS: fire B4 C4; acid F6/);
  assert.match(text, /1 Arcturus B4 \(standing in fire\)/);
  assert.match(text.split("\n")[5], /^ 4 \.1!/, "the grid marks the burning square beside him");
});

test("the AI DM's battlemap can light, spread and clear hazards, even on the host's own room", () => {
  const changes = readMapChanges("fire C4 D4; acid F6; clear B2");
  assert.deepEqual(changes.hazards, [[2, 3, "fire"], [3, 3, "fire"], [5, 5, "acid"]]);
  assert.equal(mapChangesEmpty(readMapChanges("poison A1")), false);
  const hostRoom = { walls: [[6, 0]], difficult: [], hazards: [[1, 1, "fire"]], ai: false };
  const plan = mapChangePlan({ tokens: { "pc:Arcturus": [2, 3] }, terrain: hostRoom, enemies: [] }, readMapChanges("fire C4 G1; wall E5; clear B2"));
  assert.ok(plan.terrain);
  assert.deepEqual(plan.terrain.hazards, [[2, 3, "fire"]], "fire under a character is fine; never on a wall; clear puts one out");
  assert.deepEqual(plan.terrain.walls, [[6, 0]], "the host's walls are left alone");
  assert.equal(plan.terrain.ai, false, "the host's room stays the host's");
  const swap = mapChangePlan({ tokens: {}, terrain: { hazards: [[1, 1, "fire"]], ai: true }, enemies: [] }, readMapChanges("acid B2"));
  assert.deepEqual(swap.terrain.hazards, [[1, 1, "acid"]], "a new hazard on a square replaces the old");
  assert.equal(turnMapPlan({ tokens: {}, terrain: { hazards: [[1, 1, "fire"]] } }, [], "fire B2"), null, "no change, nothing to save");
});

test("the prompt names the hazard commands, the wire grammar is unchanged, and the copies match", async () => {
  assert.match(aiDmSystem, /\\"fire <squares>\\"|"fire <squares>"/);
  assert.match(aiDmSystem, /A hazard is a square that hurts/);
  for (const file of ["encounter.js", "autopilot.js", "advice.js", "rules-version.js"])
    assert.equal(await read("supabase/functions/dnd-advise/" + file), await read("src/" + file), file + " matches");
});

test("hazards: brush, drawing, storage and the TV's movement trails", async () => {
  const [html, app, css, worker, sql] = await Promise.all(["src/index.html", "src/app.js", "src/style.css", "src/worker.js", "supabase/migrations/0053_dnd_map_hazards.sql"].map(read));
  for (const kind of ["fire", "acid", "poison", "spikes"]) assert.match(html, new RegExp('value="hazard-' + kind + '"'));
  assert.match(app, /cell\.classList\.add\("is-hazard", "is-hazard-" \+ hazard\)/);
  assert.match(app, /class: "map-trail is-" \+ kind/);
  assert.match(css, /\.map-trails\{display:none\}/, "no trails with Reduce Motion");
  assert.match(app, /from\.classList\.contains\("is-fog"\) \|\| from\.classList\.contains\("is-remembered"\)/, "no trail out of a square the party can't see now");
  assert.match(worker, /hazards: terrain\.hazards \?\? \[\]/);
  assert.match(sql, /'hazards', coalesce\(p_terrain->'hazards', '\[\]'::jsonb\)/);
  assert.match(sql, /jsonb_typeof\(coalesce\(p_terrain->'hazards', '\[\]'::jsonb\)\) <> 'array'/);
});

// Dot, Dec 14: a solid wall across the grid, the archer on one side and the
// hero on the other. It can't walk round to a clear shot, so it can't shoot.
test("after its move an enemy strikes only from beside its target or with a clear shot", () => {
  const walls = Array.from({ length: 8 }, (_, y) => [5, y]);
  const tokens = { "pc:Arcturus": [1, 1], "pc:Seraphine": [1, 6], "en:2": [9, 1] };
  const move = enemyMove({ tokens, terrain: { walls } }, room, [archer], archer, 0);
  const spot = move ? move.to : tokens["en:2"];
  assert.equal(strikeFrom(spot, tokens["pc:Arcturus"], walls, true), false, "no line of sight through the wall: no shot");
  assert.equal(strikeFrom([9, 1], [1, 1], [], true), true, "open ground: a shot");
  assert.equal(strikeFrom([9, 1], [1, 1], walls, false), false, "a melee enemy across the room can't swing");
  assert.equal(strikeFrom([2, 1], [1, 1], walls, false), true, "beside the target: a swing");
  assert.equal(strikeFrom([4, 1], [3, 1], walls, true), true, "an archer beside its target still shoots");
  assert.equal(strikeFrom(undefined, [1, 1], walls, true), true, "off the map: the map has no say");
  assert.equal(noStrikeLine(archer, "Arcturus", true), "🧱 Goblin Archer has no clear shot at Arcturus this turn");
  assert.equal(noStrikeLine(goblin, "Arcturus", false), "🧱 Goblin 1 can't reach Arcturus this turn");
});

// Codex on #243: a dragon whose breath is ready breathes from where it
// stands (planTurn picks the breath first), so it isn't held to melee reach.
test("a ready breath counts as striking from afar; a spent one doesn't", () => {
  const dragon = { id: 3, name: "Young Green Dragon", speed: 40, conditions: [], attacks: [["Claw (×2)", 7, "2d6+4"], ["Bite", 7, "2d10+4"],
    ["Poison Breath", 0, "0", { damage: "12d6", type: "poison", save: "Con", dc: 14, half: true, recharge: 5 }]] };
  assert.equal(strikesFromAfar(dragon), true);
  assert.equal(strikesFromAfar({ ...dragon, spent: [2] }), false, "breath used: claws and bite need reach");
  assert.equal(strikesFromAfar(goblin), false);
  assert.equal(strikesFromAfar(archer), true);
  assert.equal(strikeFrom([3, 0], [0, 0], [], strikesFromAfar(dragon)), true, "15 ft off with its breath ready: it breathes");
});

test("the server and the host screen check the shot after the move, before any roll", async () => {
  const index = await read("supabase/functions/dnd-advise/index.ts");
  const strike = index.slice(index.indexOf("const strike = async"), index.indexOf("const run = enemyTurn({ enemy, room, index"));
  assert.match(strike, /const at = moved \? move\.to : tokens\["en:" \+ enemy\.id\];/);
  assert.match(strike, /if \(battle && !strikeFrom\(at, tokens\[target\], terrain\.walls \?\? \[\], ranged, sees\)\)[\s\S]*return \{ line, damage: 0, held: true \};/);
  assert.match(strike, /const ranged = strikesFromAfar\(enemy\);/);
  assert.match(index, /log\(run\.fled \|\| run\.held \? run\.line :/);
  const app = await read("src/app.js");
  assert.match(app, /const ranged = strikesFromAfar\(latest\);/);
  const run = app.slice(app.indexOf("if (step) moveToken(step.key, step.to);"), app.indexOf("const plan = planTurn(latest);"));
  assert.match(run, /!strikeFrom\(mapTokens\["en:" \+ enemy\.id\], mapTokens\["pc:" \+ partyName\(index\)\], mapTerrain\.walls \?\? \[\], ranged, sees\)[\s\S]*return;/);
});
