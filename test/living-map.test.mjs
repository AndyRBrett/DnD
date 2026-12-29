import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { mapLines, enemyStep, enemyRanged, readMapChanges, mapChangePlan, mapChangesEmpty, squareName, parseSquare, reachable, zoneOf } from "../src/encounter.js";
import { tableText, enemyMove, turnMapPlan, mapPiecesOf, mapZones } from "../src/autopilot.js";
import { readAiDm, aiDmRequest, aiDmSystem } from "../src/advice.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const tokens = { "pc:Arcturus": [1, 3], "pc:The Bram": [1, 4], "en:1": [9, 3], "en:2": [10, 6] };
const terrain = { walls: [[5, 2], [5, 3], [5, 4]], difficult: [[7, 3]] };
const room = {
  combat: { round: 2, turn: "en:1", enemies: [] },
  party: [{ name: "Arcturus" }, { name: "The Bram" }],
  hp: { Arcturus: { hp: 20, max: 30 }, "The Bram": { hp: 12, max: 25 } },
  actions: [], scenes: []
};
const goblin = { id: 1, name: "Goblin 1", hp: 7, speed: 30, attacks: [["Scimitar", 4, "1d6+2"]], conditions: ["📍 Far"] };
const archer = { id: 2, name: "Goblin Archer", hp: 7, speed: 30, attacks: [["Shortbow", 4, "1d6+2"]], conditions: ["📍 Far"] };

test("squares read the way the table says them: columns A-L, rows 1-8", () => {
  assert.equal(squareName([0, 0]), "A1");
  assert.equal(squareName([11, 7]), "L8");
  assert.deepEqual(parseSquare(" c4 "), [2, 3]);
  assert.equal(parseSquare("M1"), null);
  assert.equal(parseSquare("A9"), null);
});

test("the AI DM reads the map: a small grid, who is where, and each enemy's distance and line of sight", () => {
  const text = mapLines({ tokens, terrain, pieces: mapPiecesOf(room, [goblin, archer]) });
  const lines = text.split("\n");
  assert.match(lines[0], /^BATTLE MAP/);
  assert.equal(lines[1], "   ABCDEFGHIJKL");
  assert.equal(lines[5], " 4 .1...#.~.a..", "walls, difficult ground, the party as digits and enemies as letters");
  assert.ok(text.includes("1 Arcturus B4"));
  assert.ok(text.includes("a Goblin 1 J4: 40 ft from Arcturus, no line of sight"));
  assert.equal(mapLines({ tokens: {}, terrain, pieces: mapPiecesOf(room, [goblin]) }), "");
  assert.ok(text.length < 700, "small enough for TABLE STATE");
});

test("a melee enemy walks around walls toward its target and stops next to it when it can", () => {
  const far = enemyStep({ tokens, terrain, key: "en:1", target: "pc:Arcturus", speed: 30 });
  assert.equal(far.feet, 30);
  const before = reachable([9, 3], 999, terrain).size;
  assert.ok(before > 0);
  const near = enemyStep({ tokens, terrain, key: "en:1", target: "pc:Arcturus", speed: 60 });
  assert.equal(Math.max(Math.abs(near.to[0] - 1), Math.abs(near.to[1] - 3)), 1, "it ends next to Arcturus");
  assert.ok(!terrain.walls.some(([x, y]) => x === near.to[0] && y === near.to[1]));
  assert.equal(enemyStep({ tokens: { ...tokens, "en:1": [2, 3] }, terrain, key: "en:1", target: "pc:Arcturus" }), null, "already in reach: it stays");
  assert.equal(enemyStep({ tokens, terrain, key: "en:9", target: "pc:Arcturus" }), null, "not on the map: nothing to do");
});

test("an enemy can't walk through the party or stop on an ally", () => {
  const boxed = { "pc:A": [0, 0], "pc:B": [1, 0], "pc:C": [1, 1], "pc:D": [0, 1], "en:1": [5, 5] };
  const step = enemyStep({ tokens: boxed, terrain: {}, key: "en:1", target: "pc:A", speed: 60 });
  assert.ok(step, "every square next to A is taken by the party, so it closes in as far as it can");
  assert.ok(Math.max(step.to[0], step.to[1]) >= 2, "never onto or through a character's square");
  const ally = { "pc:A": [0, 3], "en:1": [4, 3], "en:2": [1, 3] };
  const moved = enemyStep({ tokens: ally, terrain: {}, key: "en:1", target: "pc:A", speed: 30 });
  assert.notDeepEqual(moved.to, [1, 3]);
});

test("a ranged enemy keeps its distance and only moves to get a clear shot", () => {
  assert.equal(enemyRanged(archer), true);
  assert.equal(enemyRanged(goblin), false);
  assert.equal(enemyRanged({ attacks: [["Fireball (spell)", 0, "0", { save: "Dex", dc: 14 }]] }), true);
  const open = { "pc:Arcturus": [1, 3], "en:2": [8, 3] };
  assert.equal(enemyStep({ tokens: open, terrain: {}, key: "en:2", target: "pc:Arcturus", ranged: true }), null, "it can already see its target from afar");
  const step = enemyStep({ tokens, terrain, key: "en:2", target: "pc:Arcturus", speed: 30, ranged: true });
  assert.ok(step, "behind the wall it moves");
  assert.ok(Math.max(Math.abs(step.to[0] - 1), Math.abs(step.to[1] - 3)) >= 2, "but not into melee");
});

test("enemyMove: an enemy's own turn steps toward the character it attacks, with a note for its attack line", () => {
  const step = enemyMove({ tokens, terrain }, room, [goblin, archer], goblin, 0);
  assert.equal(step.key, "en:1");
  assert.match(step.note, /^🗺️ .+ moved 30 ft to [A-L][1-8]$/);
  const down = { ...room, hp: { ...room.hp, "The Bram": { hp: 0, max: 25 } } };
  const near = enemyMove({ tokens: { ...tokens, "en:1": [3, 4] }, terrain }, down, [goblin], goblin, 0);
  assert.ok(near, "a character who is down doesn't block the way");
  assert.equal(enemyMove({ tokens, terrain }, room, [goblin], goblin, 5), null);
});

test("the AI DM's battlemap line: enemies move and AI-drawn ground changes, never a character or the host's own map", () => {
  const changes = readMapChanges("move Goblin 1 to C4; wall F2 F3, G2; difficult D5; clear E4; move Arcturus to A1; nonsense");
  assert.deepEqual(changes.moves, [{ name: "Goblin 1", to: [2, 3] }, { name: "Arcturus", to: [0, 0] }]);
  assert.deepEqual(changes.walls, [[5, 1], [5, 2], [6, 1]]);
  assert.ok(mapChangesEmpty(readMapChanges("")));
  const enemies = [goblin, archer];
  const plan = mapChangePlan({ tokens, terrain: { ...terrain, ai: true }, enemies }, readMapChanges("move Goblin 1 to C4; move Arcturus to A1; wall B4 G2; clear F4"));
  assert.deepEqual(plan.moves, [["en:1", 2, 3]], "only enemies move");
  assert.ok(plan.terrain.ai);
  assert.ok(!plan.terrain.walls.some(([x, y]) => x === 1 && y === 3), "no wall on a square someone is standing on");
  assert.ok(plan.terrain.walls.some(([x, y]) => x === 6 && y === 1));
  assert.ok(!plan.terrain.walls.some(([x, y]) => x === 5 && y === 3), "cleared");
  const painted = mapChangePlan({ tokens, terrain: { ...terrain, ai: false }, enemies }, readMapChanges("wall G2"));
  assert.equal(painted.terrain, null, "the host's own layout is never repainted");
  const blocked = mapChangePlan({ tokens, terrain: { ...terrain, ai: true }, enemies }, readMapChanges("move Goblin 1 to F3; move Goblin Archer to B5"));
  assert.deepEqual(blocked.moves, [], "never into a wall or onto someone");
  assert.equal(turnMapPlan({ tokens, terrain }, enemies, ""), null);
  assert.equal(turnMapPlan({ tokens, terrain }, [{ ...goblin, hp: 0 }], "move Goblin 1 to C4"), null, "the fallen stay where they fell");
});

test("TABLE STATE carries the map in a fight, and not out of one", () => {
  const map = { tokens, terrain };
  const inFight = tableText({ room, enemies: [goblin, archer], map });
  assert.match(inFight, /BATTLE MAP/);
  assert.ok(inFight.length <= 3000);
  const calm = tableText({ room: { ...room, combat: null }, enemies: [], map });
  assert.doesNotMatch(calm, /BATTLE MAP/);
});

test("the AI DM is told to use the map, and its battlemap line rides in updates_json (no bigger grammar)", async () => {
  assert.match(aiDmSystem, /BATTLE MAP: a grid with columns A-L and rows 1-8/);
  assert.match(aiDmSystem, /Never move a character: the players move their own tokens/);
  assert.match(aiDmSystem, /places and battlemap in updates_json/);
  const body = JSON.parse(aiDmRequest("k", { scenes: [], actions: [], party: [{ name: "Arcturus", role: "", moves: "" }] }).body);
  const wire = body.output_config.format.schema;
  assert.deepEqual(Object.keys(wire.properties).sort(), ["host_note", "narration", "rolls", "to", "updates_json"]);
  const answer = { narration: "The goblin bolts for the door.", to: [], rolls: [], host_note: "", updates_json: JSON.stringify({ battlemap: "move Goblin 1 to L1; difficult C3" }) };
  const response = new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(answer) }], usage: {} }), { status: 200 });
  const turn = await readAiDm(response, [{ name: "Arcturus" }]);
  assert.equal(turn.battlemap, "move Goblin 1 to L1; difficult C3");
});

test("both drivers use the living map: the host screen and the server, with migration 0052 for the server's moves", async () => {
  const app = await read("src/app.js");
  assert.match(app, /const step = state\?\.combat && !mapMissing \? enemyMove\(/);
  assert.match(app, /\(step \? " · " \+ step\.note : ""\)/);
  assert.match(app, /if \(state\?\.combat && turn\.battlemap\) aiDmMapChanges\(turn\.battlemap\);/);
  assert.match(app, /const grid = state\.combat \? mapLines\(/);
  const index = await read("supabase/functions/dnd-advise/index.ts");
  assert.match(index, /asHost\(code, "map_move", \{ key: move\.key, x: move\.to\[0\], y: move\.to\[1\] \}\)/);
  assert.match(index, /await tell\(index, run\.line \+ note\);/);
  assert.match(index, /turnMapPlan\(map, enemies, turn\.battlemap\)/);
  assert.match(index, /tableText\(\{ room, difficulty: String\(settings\.difficulty \?\? "medium"\), journal, enemies, map,/);
  const sql = await read("supabase/migrations/0052_dnd_living_map.sql");
  assert.match(sql, /when 'map_move' then perform public\.dnd_map_move\(p_code, p_args->>'key', \(p_args->>'x'\)::int, \(p_args->>'y'\)::int\);/);
  assert.match(sql, /when 'map_terrain' then perform public\.dnd_map_terrain\(p_code, p_args->'terrain'\);/);
  assert.match(sql, /revoke all on function public\.dnd_ap_call\(text, text, jsonb\) from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.dnd_ap_call\(text, text, jsonb\) to service_role;/);
  for (const name of ["advice.js", "autopilot.js", "encounter.js"]) {
    assert.equal(await read("supabase/functions/dnd-advise/" + name), await read("src/" + name));
  }
});

test("a ranged enemy with no clear shot this turn works around the wall (Codex #230)", () => {
  const wall = Array.from({ length: 7 }, (_, y) => [5, y]); // F1-F7, open at F8
  const board = { "pc:Arcturus": [1, 0], "en:1": [9, 0] };
  let at = board["en:1"];
  const seen = [];
  for (let turn = 0; turn < 4; turn++) {
    const step = enemyStep({ tokens: { ...board, "en:1": at }, terrain: { walls: wall }, key: "en:1", target: "pc:Arcturus", speed: 30, ranged: true });
    if (!step) break;
    seen.push(squareName(step.to));
    at = step.to;
  }
  assert.ok(seen.length >= 1, "it moves on the first turn instead of standing still");
  const last = enemyStep({ tokens: { ...board, "en:1": at }, terrain: { walls: wall }, key: "en:1", target: "pc:Arcturus", speed: 30, ranged: true });
  assert.equal(last, null, "within a few turns it has a clear shot and stays put: " + seen.join(" → "));
});

test("enemies the DM moved get their zone, and leaving melee calls for opportunity attacks (Codex #230)", () => {
  const foes = [{ id: 1, name: "Goblin 1", hp: 7, conditions: ["📍 Far"] }, { id: 2, name: "Goblin 2", hp: 7, conditions: [] }, { id: 3, name: "Goblin 3", hp: 0, conditions: [] }];
  const after = { "pc:Arcturus": [1, 3], "pc:The Bram": [1, 4], "en:1": [2, 3], "en:2": [10, 6], "en:3": [10, 0] };
  const zones = mapZones(after, room, foes, ["1", "2", "3"]);
  assert.equal(zones.changed, true);
  assert.equal(zoneOf(zones.enemies[0]), "Melee", "moved beside the party: Melee");
  assert.equal(zoneOf(zones.enemies[1]), "Far", "moved away: Far");
  assert.deepEqual(zones.left, ["Goblin 2"], "only a standing enemy that left melee draws opportunity attacks");
  assert.equal(mapZones(after, room, zones.enemies, []).changed, false, "nothing new, nothing changed");
});

test("the server reconciles zones after the DM's map moves", async () => {
  const index = await read("supabase/functions/dnd-advise/index.ts");
  const block = index.slice(index.indexOf("const mapPlan ="), index.indexOf("if (turn.milestone)"));
  assert.match(block, /mapZones\(tokens, room, enemies, movedIds\)/);
  assert.match(block, /saveFoes\(code, enemies, zones\.enemies\)/);
  assert.match(block, /OPPORTUNITY\(name\)/);
});
