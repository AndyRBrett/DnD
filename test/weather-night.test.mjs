// Weather and night on the battle map: how far eyes reach, lights, rain and
// torches, what an enemy does when it can't see, and that a table that never
// switched it on plays exactly as before (host screen and server).
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cleanSky, cleanTerrain, cleanLayout, cleanLights, layoutTerrain, darkvisionOf, torchFolk, mapSight, sightFn, lightOn, sightLabel, sightNotes, sightText, unseenEdge, enemyStep, canStrike, enemyAttackMode, buildAttack, mapLines, journalLines, publicEnemies } from "../src/encounter.js";
import { withSight, sightEdge, seesFrom, strikeFrom, noStrikeLine, enemyTurn, enemyTarget, enemyMove, tableText, fightLayout } from "../src/autopilot.js";
import { fightSkyCard } from "../src/gamenight.js";
import { aiDmSystem } from "../src/advice.js";
import { openDatabase } from "../scripts/sqlite-db.mjs";
import worker from "../dist/server/index.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const room = {
  combat: { round: 1, turn: "en:g", enemies: [], order: [] },
  party: [{ name: "Bran", role: "Human Fighter · Level 5", moves: "" }, { name: "Ilsa", role: "Hill Dwarf Cleric · Level 5", moves: "explore | Light — cantrip" }],
  hp: { Bran: { hp: 30, max: 30 }, Ilsa: { hp: 30, max: 30 } }, actions: [], scenes: []
};
const goblin = { id: "g", name: "Goblin Archer", hp: 7, speed: 30, ac: 13, attacks: [["Shortbow", 4, "1d6+2"]], conditions: ["📍 Far"] };
const bandit = { id: "b", name: "Bandit 1", hp: 11, speed: 30, ac: 12, attacks: [["Light Crossbow", 3, "1d8+1"]], conditions: ["📍 Far"] };
const night = { time: "night", weather: "clear", sight: true };
const see = (sky, { place, lights, enemies = [goblin], tokens, walls = [] } = {}) => {
  const terrain = withSight(cleanTerrain({ place, walls }), room, enemies, cleanSky(sky), lights);
  return { terrain, look: sightFn({ tokens, terrain }) };
};

test("off by default: no switch, no sight, and every rule answers as before", () => {
  for (const sky of [null, { time: "night", weather: "fog" }, { time: "day", weather: "clear", sight: true }]) {
    const terrain = withSight(cleanTerrain({}), room, [goblin], cleanSky(sky), { "pc:Bran": "torch" });
    assert.equal("sight" in terrain, false, JSON.stringify(sky));
    const tokens = { "pc:Bran": [0, 0], "en:g": [11, 0] };
    assert.equal(sightFn({ tokens, terrain })("pc:Bran", [0, 0], [11, 0]), 2);
    assert.equal(canStrike({ tokens, terrain, key: "en:g", target: "pc:Bran", ranged: true }), true);
    assert.deepEqual(unseenEdge({ tokens, terrain }, "en:g", "pc:Bran"), { unseen: false, blind: false });
    assert.equal(mapLines({ tokens, terrain, pieces: [{ key: "pc:Bran", name: "Bran" }, { key: "en:g", name: "Goblin Archer" }] }).includes("SIGHT"), false);
  }
  assert.deepEqual(cleanSky({ time: "night", weather: "rain" }), { time: "night", weather: "rain" }, "a saved sky keeps its shape");
  assert.deepEqual(cleanTerrain({}), { image: "", walls: [], difficult: [], hazards: [], fog: false, ai: false }, "so does a saved map");
});

test("night: 20 ft of moonlight for human eyes, darkvision to its range, a torch shows the rest", () => {
  const tokens = { "pc:Bran": [0, 0], "pc:Ilsa": [0, 7], "en:g": [11, 0] };
  const { look } = see(night, { tokens });
  assert.deepEqual([2, 4, 5].map(x => look("pc:Bran", [0, 0], [x, 0])), [2, 1, 0], "10 ft clear, 20 ft a shape, then nothing");
  assert.deepEqual([6, 11].map(x => look("pc:Ilsa", [0, 7], [x, 7])), [2, 1], "a dwarf sees 30 ft clearly and shapes to 60");
  const lit = see(night, { tokens, lights: { "pc:Bran": "torch" } }).look;
  assert.equal(lit("pc:Bran", [0, 0], [4, 0]), 2, "bright light to 20 ft");
  assert.equal(lit("pc:Bran", [0, 0], [8, 0]), 1, "dim light to 40 ft: past 30, a shape");
  assert.equal(lit("pc:Bran", [0, 0], [11, 0]), 0, "past the torch");
  // The light doesn't pass a wall.
  const walls = Array.from({ length: 8 }, (_, y) => [2, y]);
  assert.equal(see(night, { tokens, walls, lights: { "pc:Bran": "torch" } }).look("pc:Bran", [0, 0], [6, 0]), 0);
});

test("fog hides everyone until they're close, darkvision or not; storms and snow see farther", () => {
  const tokens = { "pc:Ilsa": [0, 0], "en:g": [11, 0] };
  const tiers = weather => { const { look } = see({ time: "day", weather, sight: true }, { tokens }); return [2, 4, 5, 6, 8, 9].map(x => look("pc:Ilsa", [0, 0], [x, 0])); };
  assert.deepEqual(tiers("fog"), [2, 1, 0, 0, 0, 0]);
  assert.deepEqual(tiers("storm"), [2, 2, 2, 2, 1, 0]);
  assert.deepEqual(tiers("snow"), [2, 2, 2, 2, 1, 0]);
  assert.equal(see({ time: "day", weather: "rain", sight: true }, { tokens }).terrain.sight, undefined, "rain by day hides nobody");
});

test("rain and storms put out torches, not a lantern or a Light spell", () => {
  const tokens = { "pc:Bran": [0, 0], "en:g": [4, 0] };
  const at = (weather, light) => { const { terrain } = see({ time: "night", weather, sight: true }, { tokens, lights: { "pc:Bran": light } }); return lightOn({ tokens, terrain }).lightAt([4, 0]); };
  assert.equal(at("clear", "torch"), 2);
  assert.equal(at("rain", "torch"), 0);
  assert.equal(at("storm", "torch"), 0);
  assert.equal(at("rain", "lantern"), 2);
  assert.equal(at("rain", "spell"), 2);
  assert.match(sightNotes(see({ time: "night", weather: "rain", sight: true }, { tokens }).terrain.sight).join(" "), /rain has put the torches out/);
});

test("where the fight is: a lit room ignores the sky, a cave is dark at noon", () => {
  const tokens = { "pc:Bran": [0, 0], "en:g": [11, 0] };
  assert.equal(see({ time: "night", weather: "storm", sight: true }, { place: "lit", tokens }).terrain.sight, undefined);
  const cave = see({ time: "day", weather: "rain", sight: true }, { place: "dark", tokens, lights: { "pc:Bran": "torch" } });
  assert.equal(cave.look("pc:Bran", [0, 0], [4, 0]), 2, "the rain is outside: the torch burns");
  assert.equal(cave.terrain.sight.caps, null);
  const black = see({ time: "day", weather: "clear", sight: true }, { place: "dark", tokens });
  assert.deepEqual([1, 2].map(x => black.look("pc:Bran", [0, 0], [x, 0])), [1, 0], "only who's right beside you");
  assert.equal(cleanTerrain({ place: "space" }).place, undefined);
  assert.equal(cleanTerrain({ place: "dark" }).place, "dark");
});

test("whoever stands beside you is never unseen, in any sky", () => {
  for (const time of ["dawn", "day", "dusk", "night"]) for (const weather of ["clear", "rain", "storm", "fog", "snow", "wind"]) for (const place of ["", "dark"]) {
    const { look } = see({ time, weather, sight: true }, { place, tokens: { "pc:Bran": [3, 3] } });
    assert.ok(look("pc:Bran", [3, 3], [4, 4]) > 0, time + " " + weather + " " + place);
  }
});

test("darkvision comes from the sheet, the role or the stat block; the spell doesn't count", () => {
  assert.equal(darkvisionOf("explore | Umbral Sight — Darkvision to 90 ft at this table"), 90);
  assert.equal(darkvisionOf("any | Tiefling traits — 60 ft darkvision"), 60);
  assert.equal(darkvisionOf("explore | Darkvision, Fey Ancestry — traits."), 60);
  assert.equal(darkvisionOf("explore | Devil's Sight — magical darkness to 120 ft."), 120);
  assert.equal(darkvisionOf("explore | Darkvision — 2nd-level spell: a creature you touch sees in the dark"), 0);
  assert.equal(darkvisionOf("", "Half-Elf Bard · Level 3"), 60);
  assert.equal(darkvisionOf("", "Human Fighter"), 0);
  assert.equal(darkvisionOf("", "Halfling Rogue"), 0);
  assert.equal(torchFolk({ name: "Bandit Captain" }), true);
  assert.equal(torchFolk({ name: "Orc Raider" }), false);
  assert.equal(torchFolk({ name: "Shield Guardian" }), false);
  assert.equal(torchFolk({ name: "Wolf" }), false);
});

test("human foes bring torches in the dark, so the party sees them coming", () => {
  const tokens = { "pc:Bran": [0, 0], "en:b": [11, 0] };
  const { look, terrain } = see(night, { tokens, enemies: [bandit] });
  assert.equal(terrain.sight.lights["en:b"], "torch");
  assert.equal(look("pc:Bran", [0, 0], [11, 0]), 2);
  assert.equal(look("en:b", [11, 0], [0, 0]), 0, "but the bandit can't see past its own light");
  // A phone knows the enemy only by name and status: the same torch.
  const phone = withSight(cleanTerrain({}), room, [{ id: "b", name: "Bandit 1", status: "healthy" }], cleanSky(night), {});
  assert.equal(phone.sight.lights["en:b"], "torch");
  assert.equal(withSight(cleanTerrain({}), room, [{ id: "b", name: "Bandit 1", status: "down" }], cleanSky(night), {}).sight.lights["en:b"], undefined, "a downed one's goes out");
});

test("an archer that can't see its target closes in instead of shooting", () => {
  const tokens = { "pc:Bran": [0, 0], "en:g": [11, 0] };
  const { terrain } = see({ time: "day", weather: "fog", sight: true }, { tokens });
  assert.equal(seesFrom({ tokens, terrain }, "en:g", [11, 0], "pc:Bran"), false);
  assert.equal(canStrike({ tokens, terrain, key: "en:g", target: "pc:Bran", ranged: true, speed: 30 }), false, "55 ft of fog: not this turn");
  const step = enemyMove({ tokens, terrain }, room, [goblin], goblin, 0);
  assert.equal(step.feet, 30, "it walks toward them");
  assert.equal(strikeFrom(step.to, [0, 0], [], true, seesFrom({ tokens, terrain }, "en:g", step.to, "pc:Bran")), false);
  assert.equal(noStrikeLine(goblin, "Bran", true, false), "🌑 Goblin Archer can't see Bran this turn");
  // Next turn it's near enough: it stops where it can see and shoots.
  const near = { ...tokens, "en:g": step.to };
  const next = enemyStep({ tokens: near, terrain, key: "en:g", target: "pc:Bran", speed: 30, ranged: true });
  assert.ok(next && sightFn({ tokens: near, terrain })("en:g", next.to, [0, 0]) > 0);
  assert.equal(canStrike({ tokens: near, terrain, key: "en:g", target: "pc:Bran", ranged: true }), true);
  // By clear day it shoots from where it stands.
  assert.equal(enemyMove({ tokens, terrain: {} }, room, [goblin], goblin, 0), null);
});

test("enemies pick someone they can see: the one with the torch", () => {
  const tokens = { "pc:Bran": [0, 0], "pc:Ilsa": [9, 7], "en:b": [11, 3] };
  const terrain = withSight(cleanTerrain({}), { ...room, combat: { ...room.combat, turn: "en:b" } }, [{ ...bandit, speed: 5 }], cleanSky(night), { "pc:Ilsa": "torch" });
  for (const random of [0, 0.4, 0.99]) assert.equal(enemyTarget(room, "medium", random, { tokens, terrain, enemies: [bandit], enemy: { ...bandit, speed: 5 } }), 1);
});

test("unseen attackers have advantage, blind ones disadvantage, and Alert gives nothing away", () => {
  const tokens = { "pc:Bran": [0, 0], "en:g": [9, 0] };
  const { terrain } = see(night, { tokens });
  assert.deepEqual(sightEdge({ tokens, terrain }, "en:g", "pc:Bran"), { unseen: true, blind: false }, "the goblin sees Bran, not the other way round");
  assert.deepEqual(sightEdge({ tokens, terrain }, "en:g", "pc:Bran", "combat | Alert — +5 initiative"), { unseen: false, blind: false });
  assert.deepEqual(sightEdge({ tokens, terrain }, "pc:Bran", "en:g"), { unseen: false, blind: true });
  assert.equal(enemyAttackMode({ melee: false, unseen: true }).mode, "advantage");
  assert.equal(enemyAttackMode({ melee: false, blind: true }).mode, "disadvantage");
  assert.equal(enemyAttackMode({ melee: false, unseen: true, blind: true }).mode, "normal");
  const run = enemyTurn({ enemy: goblin, room, index: 0, random: () => 0.5, unseen: true });
  assert.match(run.line, /unseen by Bran \(advantage\)/);
  assert.doesNotMatch(enemyTurn({ enemy: goblin, room, index: 0, random: () => 0.5 }).line, /unseen|can't see/);
});

test("a player's roll: advantage and disadvantage cancel out", () => {
  const bow = { name: "Longbow", hit: 5, damage: "1d8+3" };
  assert.equal(buildAttack(bow, [{ mode: "disadvantage" }]).mode, "disadvantage");
  assert.equal(buildAttack(bow, [{ mode: "advantage" }]).mode, "advantage");
  assert.equal(buildAttack(bow, [{ mode: "advantage" }, { mode: "disadvantage" }]).mode, "normal");
  assert.equal(buildAttack(bow).mode, "normal");
});

test("the AI DM reads who sees whom, and says where a new fight is", () => {
  const tokens = { "pc:Bran": [0, 0], "en:g": [9, 0] };
  const { terrain } = see({ time: "night", weather: "rain", sight: true }, { tokens, lights: { "pc:Bran": "torch" } });
  const text = tableText({ room, enemies: [goblin], map: { tokens, terrain }, journal: { quests: [], npcs: [], sky: { time: "night", weather: "rain", sight: true } } });
  assert.match(text, /SIGHT: Night, Rain\. Without darkvision or a light you see 20 ft\. The rain has put the torches out\./);
  assert.match(text, /Goblin Archer J1: 45 ft from Bran, unseen by the party/);
  assert.doesNotMatch(text, /carries a torch/);
  assert.match(aiDmSystem, /place is where the fight is: outdoors, lit .* or dark/);
  assert.match(aiDmSystem, /Describe an unseen enemy only by sound/);
  assert.equal(cleanLayout({ place: "dark" }).place, "dark");
  assert.equal(cleanLayout({ place: "moon" }).place, undefined);
  // A new fight outdoors leaves the last one's cave behind; the host's own walls stay.
  assert.equal(layoutTerrain({ place: "dark", walls: [[5, 5]] }, cleanLayout({ place: "outdoors", walls: [[6, 6]] })).place, undefined);
  assert.deepEqual(layoutTerrain({ place: "dark", walls: [[5, 5]] }, cleanLayout({ place: "outdoors", walls: [[6, 6]] })).walls, [[5, 5]]);
  assert.equal(layoutTerrain({ walls: [[5, 5]] }, cleanLayout({ walls: [[6, 6]] })), null, "nothing to change: the host's layout stays, unsaved");
  assert.equal(fightLayout(room.party, [goblin], { place: "dark" }, {}).terrain.place, "dark");
  assert.equal(fightLayout(room.party, [goblin], {}, {}), null);
});

test("the TV's card and the words under the map", () => {
  const sight = (sky, place = "") => mapSight({ sky: { ...sky, sight: true }, place });
  assert.equal(fightSkyCard(null), null);
  const wet = sight({ time: "night", weather: "rain" });
  assert.equal(sightLabel(wet), "🌙 Night · 🌧️ Rain");
  assert.deepEqual(fightSkyCard(wet, sightNotes(wet)), { icon: "🌙 🌧️", title: "A black, wet night", line: "Without darkvision or a light you see 20 ft. The rain has put the torches out." });
  assert.equal(fightSkyCard(sight({ time: "day", weather: "fog" })).title, "Fog closes in");
  assert.equal(fightSkyCard(sight({ time: "day", weather: "clear" }, "dark")).title, "Into the dark");
  for (const time of ["dawn", "day", "dusk", "night"]) for (const weather of ["clear", "rain", "storm", "fog", "snow", "wind"]) for (const place of ["", "dark"]) {
    const now = sight({ time, weather }, place);
    if (!now) continue;
    assert.ok(sightLabel(now) && sightNotes(now).length && fightSkyCard(now).title && fightSkyCard(now).icon, time + " " + weather);
    assert.doesNotMatch(sightText(now), /undefined|\p{Extended_Pictographic}/u);
  }
});

test("local server: anyone lights a character's torch, nobody lights an enemy's, and the place is the host's", async () => {
  const env = { DB: openDatabase() };
  const call = async (path, init = {}) => { const response = await worker.fetch(new Request("http://localhost" + path, init), env); return { status: response.status, body: await response.json() }; };
  const table = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const map = "/api/rooms/" + table.code + "/map";
  const post = (body, host) => call(map, { method: "POST", headers: { "content-type": "application/json", ...(host ? { "x-table-host": table.host } : {}) }, body: JSON.stringify(body) });
  assert.equal((await post({ key: "pc:Bran", light: "torch" })).status, 200);
  assert.equal((await post({ key: "en:g", light: "torch" }, true)).status, 400);
  assert.equal((await post({ key: "pc:Bran", light: "sun" })).status, 400);
  assert.deepEqual((await call(map)).body._lights, { "pc:Bran": "torch" });
  assert.equal((await post({ terrain: { walls: [], difficult: [], place: "dark" } })).status, 403);
  assert.equal((await post({ terrain: { walls: [], difficult: [], place: "dark" } }, true)).status, 200);
  await post({ reset: true }, true);
  const now = (await call(map)).body;
  assert.deepEqual([now._terrain.place, now._lights], ["dark", { "pc:Bran": "torch" }], "a new fight keeps both");
  await post({ key: "pc:Bran", light: "" });
  assert.deepEqual((await call(map)).body._lights, {});
  assert.deepEqual(cleanLights({ "pc:A": "torch", "en:x": "torch", "pc:B": "sun", "pc:C": "constructor" }), { "pc:A": "torch" });
});

test("host screen, phones, TV and server all go through the same sight", async () => {
  const app = await read("src/app.js");
  assert.match(app, /mapTerrain = withSight\(mapTerrain, state, isHost && !boardMode \? enemies : state\?\.combat\?\.enemies \?\? \[\], cleanSky\(journal\?\.sky\), mapLights\);/);
  assert.match(app, /const layout = cleanTerrain\(mapTerrain\);/, "what everyone sees is never saved with the map");
  const index = await read("supabase/functions/dnd-advise/index.ts");
  assert.equal(index.match(/await battlefield\(code, room, enemies\)/g).length, 2, "the target and the strike");
  assert.match(index, /withSight\(cleanTerrain\(battle\._terrain\), room, enemies, cleanSky\(journal\?\.sky\), battle\._lights\)/, "and the DM's turn");
  const sql = await read("supabase/migrations/0055_dnd_map_sight.sql");
  for (const [name] of sql.matchAll(/(?:function|table|update|into|from) public\.(\w+)/g)) assert.match(name, /public\.dnd_/);
  assert.match(sql, /revoke all on function public\.dnd_map_get\(text\), public\.dnd_map_light\(text, text, text\), public\.dnd_map_terrain\(text, jsonb\) from public, anon;/);
  assert.match(journalLines({ quests: [], npcs: [], sky: { time: "night", weather: "rain", sight: true } }), /SKY .*night/);
});

test("a phone knows how far an enemy sees, from what the DM's screen publishes", () => {
  const scout = { id: "1", name: "Bandit", hp: 11, maxHp: 11, conditions: [], abilities: "Darkvision 60 ft. Half-orc." };
  const plain = { id: "2", name: "Bandit", hp: 11, maxHp: 11, conditions: [], abilities: "Scimitar." };
  const wolf = { id: "3", name: "Wolf", hp: 11, maxHp: 11, conditions: [], abilities: "Darkvision 60 ft." };
  const seen = publicEnemies([scout, plain, wolf]);
  assert.deepEqual(seen.map(enemy => enemy.eyes), [60, undefined, undefined], "only when the name doesn't say it");
  const room = { combat: { enemies: seen }, party: [] };
  const sky = { time: "night", weather: "clear", sight: true };
  assert.deepEqual(withSight(cleanTerrain({}), room, seen, sky).sight.eyes, withSight(cleanTerrain({}), room, [scout, plain, wolf], sky).sight.eyes, "phone and DM agree");
});

test("a torch, a step or a new place redraws an attack card still waiting to roll", async () => {
  const app = await read("src/app.js");
  const redraw = app.slice(app.indexOf("function redrawSeen()"), app.indexOf("let mapArea = "));
  assert.match(redraw, /if \(attackFlow\.step === "ready"\) drawAttack\(\);/);
  assert.match(app.slice(app.indexOf("function drawMap()"), app.indexOf("function drawMapSight(")), /redrawSeen\(\);/);
});
