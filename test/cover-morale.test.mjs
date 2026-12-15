// Cover from walls (+2 / +5 AC) and enemy morale (losing its nerve, fleeing,
// escaping off the map).
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { coverBonus, coverWord, moraleDue, moraleCheck, fleeStep, publicEnemies, enemyOut, onMapEdge, mapLines, FLEEING, FLED, mapFeet, nextTurn } from "../src/encounter.js";
import { enemyFlee, enemyTurn, attackCalls, hitPlans, withCover, coverOn, FIGHT_OVER, combatOrderOf, nextStep } from "../src/autopilot.js";
import { aiDmSystem } from "../src/advice.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const seq = values => { let i = 0; return () => values[i++ % values.length]; };

test("cover: 5e's grid rule, from the attacker's best corner", () => {
  assert.equal(coverBonus([9, 3], [1, 3], []), 0, "open ground");
  assert.equal(coverBonus([9, 0], [1, 3], [[2, 2]]), 2, "a wall at a corner of the target: half cover");
  assert.equal(coverBonus([9, 3], [1, 3], [[2, 2]]), 0, "the same wall out of the line: none");
  assert.equal(coverBonus([9, 3], [1, 3], [[2, 3]]), 5, "a wall square right in front: three-quarters");
  assert.equal(coverBonus([2, 3], [1, 3], [[2, 2], [1, 2]]), 0, "side by side: walls behind don't count");
  assert.equal(coverWord(2), "half cover");
  assert.equal(coverWord(5), "three-quarters cover");
  assert.equal(coverWord(0), "");
  const ac = withCover({ low: 16, high: 16, unconfirmed: false, text: "16" }, 2);
  assert.deepEqual([ac.low, ac.high, ac.text], [18, 18, "18 with half cover"]);
  assert.equal(withCover(null, 2), null);
});

const room = {
  combat: { round: 2, turn: "en:1", enemies: [] },
  party: [{ name: "Arcturus", moves: "" }, { name: "Seraphine", moves: "" }],
  hp: { Arcturus: { hp: 30, max: 30, ac: 15 }, Seraphine: { hp: 30, max: 30, ac: 15 } },
  actions: [], scenes: []
};

test("an enemy's attack meets the target's AC plus cover, and the line says so", () => {
  const archer = { id: 1, name: "Goblin Archer", hp: 7, maxHp: 7, attacks: [["Shortbow", 4, "1d6+2"]], conditions: [] };
  // d20 rolls 12 + 4 = 16: hits AC 15, misses AC 17 (half cover).
  const plain = enemyTurn({ enemy: archer, room, index: 0, random: seq([0.55, 0.5]) });
  const covered = enemyTurn({ enemy: archer, room, index: 0, random: seq([0.55, 0.5]), cover: 2 });
  assert.match(plain.line, /16 hits/);
  assert.match(covered.line, /16 misses · Arcturus has half cover/);
});

test("players' attacks meet the enemy's AC plus cover on the map (server calls and hit reports)", () => {
  const goblin = { id: 7, name: "Goblin 1", ac: 15, hp: 7, maxHp: 7, conditions: [] };
  const map = { tokens: { "pc:Arcturus": [9, 0], "en:7": [1, 3] }, terrain: { walls: [[2, 2]] } };
  assert.equal(coverOn(map, "pc:Arcturus", "en:7"), 2);
  const ask = { id: 50, name: "Arcturus", character: 0, text: "🎯 attacks Goblin 1 — Longbow, 16 to hit" };
  const fight = { seen: 0 };
  const calls = attackCalls({ ...room, actions: [ask] }, [goblin], fight, map);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].verdict, "miss", "16 misses AC 17 behind half cover");
  assert.equal(attackCalls({ ...room, actions: [ask] }, [goblin], fight).every(call => call.verdict === "hit"), true, "no map: AC 15, a hit");
});

test("morale: who checks, who never does", () => {
  const goblin = id => ({ id, name: "Goblin " + id, hp: 7, maxHp: 7, conditions: [] });
  const hurt = { ...goblin(1), hp: 1 };
  assert.equal(moraleDue(hurt, [hurt, goblin(2)]), true, "a quarter HP or less");
  assert.equal(moraleDue({ ...goblin(1), hp: 3 }, [goblin(1), goblin(2), goblin(3)]), false, "bloodied, but its side stands");
  const down = id => ({ ...goblin(id), hp: 0 });
  assert.equal(moraleDue({ ...goblin(1), hp: 3 }, [goblin(1), down(2), down(3)]), true, "bloodied with half its side down");
  assert.equal(moraleDue({ ...hurt, legendary: 3 }, [hurt]), false, "a boss never");
  assert.equal(moraleDue({ ...hurt, name: "Skeleton 1" }, [hurt]), false, "a mindless thing never");
  assert.equal(moraleDue({ ...hurt, morale: "held" }, [hurt]), false, "once only");
  assert.equal(moraleCheck({ ...hurt, saves: [0, 0, 0, 0, 0, 0] }, () => 0.99).broke, false, "a 20 holds");
  assert.equal(moraleCheck({ ...hurt, saves: [0, 0, 0, 0, 0, 0] }, () => 0).broke, true, "a 1 breaks");
});

test("fleeing: runs from the party toward the edge, never onto a hazard", () => {
  const tokens = { "pc:Arcturus": [3, 3], "en:1": [5, 3] };
  const step = fleeStep({ tokens, terrain: {}, key: "en:1", speed: 30 });
  assert.ok(step);
  assert.ok(mapFeet(step.to, [3, 3]) > mapFeet([5, 3], [3, 3]), "farther from Arcturus");
  assert.ok(onMapEdge(step.to), "to the edge when it can: " + step.to);
  const burning = fleeStep({ tokens, terrain: { hazards: [[step.to[0], step.to[1], "fire"]] }, key: "en:1", speed: 30 });
  assert.notDeepEqual(burning.to, step.to, "not onto the fire");
});

test("enemyFlee: hold, break and run, then escape from the edge", () => {
  const hurt = { id: 1, name: "Goblin 1", hp: 1, maxHp: 7, speed: 30, saves: [0, 0, 0, 0, 0, 0], attacks: [["Scimitar", 4, "1d6+2"]], conditions: ["📍 Melee"] };
  const map = { tokens: { "pc:Arcturus": [3, 3], "en:1": [4, 3] }, terrain: {} };
  const held = enemyFlee(map, room, [hurt], hurt, () => 0.99);
  assert.equal(held.kind, "hold");
  assert.equal(held.enemy.morale, "held");
  assert.match(held.note, /holds its nerve \(Wis save 20 vs DC 10\)/);
  const broke = enemyFlee(map, room, [hurt], hurt, () => 0);
  assert.equal(broke.kind, "flee");
  assert.ok(broke.enemy.conditions.includes(FLEEING));
  assert.match(broke.line, /^🏃 Goblin 1 loses its nerve \(Wis save 1 vs DC 10\) and flees \(Disengage\) · 🗺️ ran \d+ ft to [A-L][1-8]\.$/);
  const running = broke.enemy;
  const again = enemyFlee({ tokens: { ...map.tokens, "en:1": [6, 3] } }, room, [running], running);
  assert.equal(again.kind, "flee", "still running mid-map");
  const out = enemyFlee({ tokens: { ...map.tokens, "en:1": [11, 3] } }, room, [running], running);
  assert.equal(out.kind, "escape");
  assert.equal(out.enemy.fled, true);
  assert.ok(out.enemy.conditions.includes(FLED) && !out.enemy.conditions.includes(FLEEING));
  assert.equal(enemyFlee({}, room, [running], running).kind, "escape", "no map: it gets away on its next turn");
  assert.equal(enemyFlee(map, room, [{ ...hurt, hp: 7 }], { ...hurt, hp: 7 }), null, "healthy: fights on");
});

test("a fled enemy is out: off the TV and the turn order, and the fight can end", () => {
  const a = { id: 1, name: "Goblin 1", hp: 5, maxHp: 7, fled: true, initiative: 15, conditions: [FLED] };
  const b = { id: 2, name: "Goblin 2", hp: 0, maxHp: 7, initiative: 10, conditions: [] };
  assert.deepEqual(publicEnemies([a, b]).map(enemy => enemy.id), [2]);
  assert.equal([a, b].every(enemyOut), true);
  assert.equal(enemyOut({ hp: 3 }), false);
  assert.match(FIGHT_OVER, /every enemy is down or has fled/);
  // The turn moves on from the escaping enemy's own place in the order.
  const fight = { ...room, combat: { round: 1, turn: "en:1", enemies: [], party: { 0: 20, 1: 5 } } };
  const before = nextStep(fight, [{ ...a, fled: false }, { ...b, hp: 3 }]);
  assert.equal(before.turn, "en:2");
});

test("the AI DM is told about cover and routs; the map notes cover", () => {
  assert.match(aiDmSystem, /Walls give cover/);
  assert.match(aiDmSystem, /lose its nerve/);
  const text = mapLines({ tokens: { "pc:Arcturus": [9, 1], "en:1": [1, 3] }, terrain: { walls: [[2, 2]] },
    pieces: [{ key: "pc:Arcturus", name: "Arcturus" }, { key: "en:1", name: "Goblin 1" }] });
  assert.match(text, /a Goblin 1 B4: 40 ft from Arcturus, half cover from them/);
});

test("both drivers run morale and cover, and the copies match", async () => {
  const app = await read("src/app.js");
  assert.match(app, /const flee = state\?\.combat \? enemyFlee\(/);
  assert.match(app, /moveToken\("en:" \+ enemy\.id, flee\.step\.to, \{ disengage: true \}\)/);
  assert.match(app, /const ac = attackAc\(index, enemy\);/);
  assert.match(app, /enemies\.every\(enemyOut\)/);
  const index = await read("supabase/functions/dnd-advise/index.ts");
  assert.match(index, /const flee = enemyFlee\(\{ tokens, terrain \}, room, enemies, enemy\);/);
  assert.match(index, /if \(next\) await step\(next\);/);
  assert.match(index, /enemyTurn\(\{ enemy, room, index, random: undefined, legendary, cover,/);
  assert.match(index, /attackCalls\(room, enemies, fight, await mapNow\(\)\)/);
  assert.match(index, /enemies\.every\(enemyOut\)/);
  for (const file of ["encounter.js", "autopilot.js", "advice.js", "rules-version.js"])
    assert.equal(await read("supabase/functions/dnd-advise/" + file), await read("src/" + file), file + " matches");
});

test("damage never lands on an enemy that fled, and the host's calls use cover (Codex #233)", async () => {
  const fled = { id: 1, name: "Goblin 1", ac: 12, hp: 1, maxHp: 7, fled: true, conditions: [FLED] };
  const standing = { id: 2, name: "Goblin 2", ac: 12, hp: 7, maxHp: 7, conditions: [] };
  const report = (id, enemy) => ({ id, name: "Arcturus", character: 0, text: "🎯 hit " + enemy + " for 5 damage" });
  const fight = { seen: 0 };
  for (const name of ["Goblin 1", "Goblin 9"]) {
    const plans = hitPlans({ ...room, actions: [report(60, name)] }, [fled, standing], fight).plans;
    assert.equal(plans.length, 1);
    assert.equal(plans[0].target?.id, 2, name + ": goes to the one still fighting");
  }
  const app = await read("src/app.js");
  assert.match(app, /hit\.className = target && ask\.toHit !== null && ask\.toHit < ac \? "ghost" : "cta";/);
  assert.match(app, /miss\.className = target && ask\.toHit !== null && ask\.toHit < ac \? "cta" : "ghost";/);
  assert.match(app, /report\.toHit >= ac \? " · " \+ report\.toHit \+ " vs " \+ acText \+ " ✓"/);
  assert.match(app, /enemies\.filter\(enemy => !enemyOut\(enemy\)\)\.map\(enemy => new Option/);
});
