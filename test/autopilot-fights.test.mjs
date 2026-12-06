// The server's autopilot, stage 3: fights run by dnd-advise with no host
// screen open (the screen's aiDmFightStep, with its taps worked out here).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fightMemory, attackCalls, hitPlans, hitLine, handledText, initiativeStep, nextStep, turnEnded, enemyTarget,
  enemyTurn, landHit, saveAnswer, saveAskText, narrationDue, roundDue, alreadyRan, acFor, END_TURN } from "../src/autopilot.js";
import { attackAskText, hitReportText, parseHitReport, parseAttackAsk } from "../src/encounter.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const party = [{ name: "The Rogue", role: "Rogue", moves: "" }, { name: "The Cleric", role: "Cleric", moves: "" }];
const goblin = (id, extra = {}) => ({ id, name: "Goblin " + id, ac: 13, hp: 7, maxHp: 7, initiative: 12, saves: {}, attacks: [["Scimitar", 4, "1d6+2"]], conditions: [], ...extra });
const seq = (...values) => { let at = 0; return () => values[Math.min(at++, values.length - 1)]; };

test("an attack ask is called a hit unless it's under the enemy's AC; old ones only for enemies in this fight", () => {
  const enemies = [goblin("1")];
  const actions = [
    { id: 5, name: "The Rogue", character: 0, text: "🎯 attacks Goblin 1 — with Dagger, 12 to hit" },
    { id: 11, name: "The Rogue", character: 0, text: "🎯 attacks Goblin 1 — with Dagger, 15 to hit" },
    { id: 12, name: "The Cleric", character: 1, text: "🎯 attacks Orc 3 — with Mace, 9 to hit" },
    { id: 3, name: "The Cleric", character: 1, text: "🎯 attacks Orc 9 — with Mace, 20 to hit" }];
  const calls = attackCalls({ actions }, enemies, { seen: 10 });
  assert.deepEqual(calls.map(call => [call.action.id, call.verdict]), [[5, "miss"], [11, "hit"], [12, "hit"]]);
  assert.equal(parseAttackAsk(calls[1].text).verdict, "hit");
  assert.equal(parseAttackAsk(calls[0].text).verdict, "miss");
});

test("damage a player sends lands on the enemy, a miss is dismissed, a downed target moves to one standing", () => {
  const enemies = [goblin("1", { hp: 0 }), goblin("2")];
  const actions = [
    { id: 20, name: "The Rogue", text: "🎯 hit Goblin 1 for 5 damage — with Dagger, 16 to hit" },
    { id: 21, name: "The Rogue", text: "🎯 hit Goblin 2 for 4 damage — with Dagger, 9 to hit" },
    { id: 2, name: "The Rogue", text: "🎯 hit Bandit for 4 damage — with Dagger, 20 to hit" }];
  const { plans, enemies: after } = hitPlans({ actions }, enemies, { seen: 10 });
  assert.equal(plans.length, 2); // the old report names no enemy here: left alone
  assert.equal(plans[0].target.id, "2");
  assert.equal(plans[0].amount, 5);
  assert.match(plans[1].dismiss, /9 misses AC 13/);
  assert.equal(after.find(enemy => enemy.id === "2").hp, 2);
  assert.equal(parseHitReport(handledText(plans[0])).handled, true);
  assert.match(hitLine(plans[0]), /Applied: Rogue hit Goblin 2 for 5/);
  // Every enemy down: dismissed, not lost on a fallen one.
  const none = hitPlans({ actions: [{ id: 30, name: "The Rogue", text: hitReportText("Goblin 2", 3, "with Dagger") }] }, [goblin("2", { hp: 0 })], { seen: 10 });
  assert.match(none.plans[0].dismiss, /no enemy is standing/);
});

test("a spell's save is rolled for the enemy, half on a save", () => {
  const enemies = [goblin("1", { hp: 30, maxHp: 30 })];
  const text = hitReportText("Goblin 1", 20, "with Fireball, Dex save, DC 5, half on a save");
  const { plans } = hitPlans({ actions: [{ id: 40, name: "The Cleric", text }] }, enemies, { seen: 1 }, () => 0.5);
  assert.equal(plans[0].amount, 10);
  assert.match(plans[0].note, /Dex save \d+ vs DC 5: saved/);
});

test("initiative: the first turn once everyone rolls, or after a minute", () => {
  const combat = { round: 1, turn: null, party: { 0: 18 }, enemies: [] };
  const room = { party, combat };
  const enemies = [goblin("1", { initiative: 12 })];
  assert.match(initiativeStep(room, enemies, { at: 1000 }, 2000).wait, /Cleric/);
  const late = initiativeStep(room, enemies, { at: 1000 }, 70000);
  assert.equal(late.turn, "pc:0");
  assert.deepEqual(late.missing, ["Cleric"]);
  const ready = initiativeStep({ party, combat: { ...combat, party: { 0: 5, 1: 9 } } }, enemies, { at: 1000 }, 2000);
  assert.equal(ready.turn, "en:1");
  assert.deepEqual(nextStep({ party, combat: { ...combat, party: { 0: 5, 1: 9 }, turn: "en:1" } }, enemies), { turn: "pc:1", round: 1 });
});

test("a player's end-turn line moves the turn on only when it's theirs", () => {
  const room = { combat: { turn: "pc:1" }, actions: [{ id: 50, character: 0, text: END_TURN }, { id: 51, character: 1, text: END_TURN }] };
  assert.deepEqual(turnEnded(room, 49), { newest: 51, now: true });
  assert.deepEqual(turnEnded({ ...room, combat: { turn: "pc:0" } }, 50), { newest: 51, now: false });
  assert.equal(turnEnded(room, 51), null);
});

test("an enemy's turn: targets someone standing, rolls against their AC, rage halves weapon damage", () => {
  const room = { party, hp: { "The Rogue": { hp: 10, max: 10, ac: 14 }, "The Cleric": { hp: 0, max: 10, ac: 18 } },
    resources: { "The Rogue": { used: {}, raging: true } }, actions: [], combat: { round: 1, turn: "en:1", party: { 0: 10, 1: 5 }, enemies: [] } };
  assert.equal(enemyTarget(room, "medium", 0.9), 0); // the Cleric is down
  assert.equal(acFor(room, 0).low, 14);
  // d20 → 0.95 (20, a crit); damage dice at 0.5.
  const run = enemyTurn({ enemy: goblin("1", { conditions: ["📍 Melee"] }), room, index: 0, random: seq(0.95, 0.5, 0.5) });
  assert.match(run.line, /^⚔️ Goblin 1 attacks Rogue \(Scimitar\): 24 \(crit\) · \d+ damage$/);
  assert.equal(run.hits.length, 1);
  assert.equal(run.hits[0].crit, true);
  assert.equal(run.hits[0].amount, Math.floor((4 + 4 + 2) / 2)); // 2d6+2 at 0.5 each, halved by rage
  const miss = enemyTurn({ enemy: goblin("1"), room, index: 0, random: seq(0.05, 0.5) });
  assert.match(miss.line, /misses/);
  assert.equal(miss.hits.length, 0);
});

test("a save spell or a rider's save is asked, and settled from the roll", () => {
  const room = { party, hp: { "The Rogue": { hp: 10, max: 10, ac: 14 } }, actions: [], combat: { round: 1, turn: "en:1", party: {}, enemies: [] } };
  const mage = goblin("1", { attacks: [["Frost Ray", 0, "0", { save: "Con", dc: 13, damage: "2d6", type: "cold", half: true }]] });
  const run = enemyTurn({ enemy: mage, room, index: 0, random: () => 0.5 });
  assert.equal(run.hits.length, 0);
  assert.equal(run.saves.length, 1);
  assert.deepEqual(run.saves[0].save, { roll: "Constitution save", target: { kind: "DC", value: 13 } });
  assert.equal(run.saves[0].failed, 8);
  assert.equal(run.saves[0].saved, 4);
  const ruling = { ...run.saves[0], name: "The Rogue", asked: 60 };
  assert.match(saveAskText(ruling), /^🎲 DM asks: Constitution save, DC 13 — Goblin 1's Frost Ray$/);
  assert.equal(saveAnswer({ actions: [] }, ruling), null);
  assert.deepEqual(saveAnswer({ actions: [{ id: 61, name: "The Rogue", text: "🎲 Constitution save (DC 13): 9" }] }, ruling), { result: "failed", id: 61 });
});

test("a recharge move still used up sits out the routine", () => {
  const room = { party, hp: { "The Rogue": { hp: 30, max: 30, ac: 14 } }, actions: [], combat: { round: 2, turn: "en:1", party: {}, enemies: [] } };
  const keeper = goblin("1", { spent: [1], routine: [0, 1], attacks: [["Lash", 8, "2d8+4"], ["Toll", 0, "0", { dc: 15, half: true, save: "Con", damage: "4d8", recharge: 5 }]] });
  const run = enemyTurn({ enemy: keeper, room, index: 0, random: () => 0.1 }); // the d6 comes up 1: not back
  assert.match(run.line, /attacks Rogue \(Lash\)/);
  assert.equal(run.saves.length, 0);
  const back = enemyTurn({ enemy: keeper, room, index: 0, random: () => 0.9 }); // 6: it's back, and it's the turn
  assert.match(back.line, /unleashes Toll/);
  assert.equal(back.saves.length, 1);
});

test("a hit on a character: HP, the line for their phone, and death saves at 0", () => {
  const up = landHit({ hp: 10, max: 20, temp: 3 }, { used: {} }, 5);
  assert.equal(up.record.hp, 8);
  assert.equal(up.record.temp, 0);
  assert.deepEqual(up.lines, ["🩸 takes 5 damage"]);
  const down = landHit({ hp: 0, max: 20 }, { used: { "Death failures": 1 } }, 4, true);
  assert.equal(down.res.used["Death failures"], 3);
  assert.match(down.lines[0], /two death save failures \(3 ✗\)/);
  const dead = landHit({ hp: 5, max: 10 }, null, 20);
  assert.match(dead.lines[0], /massive damage/);
  assert.equal(dead.res, null);
});

test("fight narration, the new round, and a turn a screen already ran", () => {
  const enemies = [goblin("1")];
  const room = { party, hp: {}, combat: { round: 2, turn: "pc:0" }, actions: [
    { id: 70, name: "The Rogue", text: "⚔️ Goblin 1 attacks Rogue (Scimitar): 25 (crit) · 9 damage" }] };
  assert.equal(narrationDue(room, enemies, { after: 60, round: 2, at: 0, down: [] }, 3, 100000), "a critical hit");
  assert.equal(narrationDue(room, enemies, { after: 60, round: 1, at: 0, down: [] }, 3, 100000), "");
  assert.equal(roundDue(room, { after: 60, round: 1 }), true);
  assert.equal(roundDue(room, { after: 70, round: 1 }), false);
  assert.equal(alreadyRan(room, enemies[0]), true);
  assert.equal(alreadyRan(room, goblin("2")), false);
  assert.equal(fightMemory({}, { combat: { enemies: [{ id: "abc" }] }, actions: [{ id: 9 }] }).seen, 9);
  assert.deepEqual(fightMemory({ fight: { tag: "abc", seen: 3, at: 1 } }, { combat: { enemies: [{ id: "abc" }] } }), { tag: "abc", seen: 3, at: 1 });
});

test("the server's fight step and its migration", async () => {
  const index = await read("supabase/functions/dnd-advise/index.ts");
  assert.match(index, /async function fightSteps\(/);
  assert.doesNotMatch(index, /The server runs the story, not fights yet/);
  for (const call of ["edit_action", "combat_enemies", "hp_adjust", "resources_set", "combat_set", "combat_end"]) assert.match(index, new RegExp('"' + call + '"'));
  const sql = await read("supabase/migrations/0036_dnd_autopilot_fights.sql");
  for (const call of ["edit_action", "combat_enemies", "hp_adjust", "resources_set"]) assert.match(sql, new RegExp("when '" + call + "'"));
  assert.match(sql, /revoke all on function public\.dnd_ap_call\(text, text, jsonb\) from public, anon, authenticated/);
  // A table that never saved the AI DM switch goes by the app's default (on at a practice table).
  assert.match(sql, /coalesce\(\(a\.settings->>'on'\)::boolean, r\.practice\)/);
  assert.match(sql, /'practice', \(select practice from public\.dnd_rooms/);
  assert.match(index, /typeof settings\.on === "boolean" \? settings\.on : row\.practice === true/);
  const app = await read("src/app.js");
  assert.match(app, /out\.on = aiDmEnabled\(\);/);
});

test("a driver taking over mid-fight neither repeats an enemy's turn nor loses an ended turn", async () => {
  const { enemyTurnTaken, turnEndCursor } = await import("../src/encounter.js");
  // The live order: the attack, its save ask, the save, the damage.
  const ran = [
    { id: 1101, character: 0, text: "⚔️ Hollow Bell Keeper unleashes Third Toll on White Wizard: Con save, DC 15" },
    { id: 1102, character: 0, text: "🎲 DM asks: Constitution save, DC 15 — Hollow Bell Keeper's Third Toll" },
    { id: 1103, character: 0, text: "🎲 Constitution save (DC 15): 20 (d20: 18 + 2) · ✓ meets DC 15" },
    { id: 1104, character: 0, text: "🩸 takes 9 damage" }];
  assert.equal(enemyTurnTaken(ran, "Hollow Bell Keeper"), true);
  assert.equal(enemyTurnTaken([...ran, { id: 1105, character: 3, text: "🎯 attacks Hollow Bell Keeper — with Unarmed strike, 18 to hit" }], "Hollow Bell Keeper"), false);
  assert.equal(enemyTurnTaken([...ran, { id: 1105, character: 1, text: END_TURN }], "Hollow Bell Keeper"), false);
  assert.equal(enemyTurnTaken([...ran, { id: 1105, character: 0, text: "⚔️ Goblin 1 attacks Rogue (Scimitar): 9" }], "Hollow Bell Keeper"), false);
  assert.equal(enemyTurnTaken(ran, "Hollow Bell"), false); // "Goblin" is not "Goblin Boss"
  // The current player's end of turn, sent just before the takeover, still counts.
  const actions = [{ id: 50, character: 1, text: END_TURN }, { id: 55, character: 0, text: "🎯 attacks Goblin 1" }, { id: 60, character: 0, text: END_TURN }];
  assert.equal(turnEndCursor(actions, "pc:0"), 50);
  assert.equal(turnEndCursor(actions, "pc:1"), 60);
  assert.equal(turnEndCursor([{ id: 40, character: 0, text: END_TURN }, { id: 41, character: 0, text: "⚔️ Goblin 1 attacks Rogue" }], "pc:0"), 41);
  assert.equal(turnEndCursor([{ id: 40, character: 0, text: END_TURN }], "pc:0"), null);
  assert.deepEqual(turnEnded({ combat: { turn: "pc:0" }, actions }, turnEndCursor(actions, "pc:0")), { newest: 60, now: true });
  const index = await read("supabase/functions/dnd-advise/index.ts");
  assert.match(index, /memory\.turnEnd = turnEndCursor\(room\.actions, room\.combat\?\.turn\) \?\? fight\.seen;/);
  assert.match(index, /if \(amount > 0\) room = await hurt\(/);
  assert.match(await read("src/app.js"), /if \(enemyTurnTaken\(state\.actions, enemy\.name\)\) return true;/);
});

test("the server runs the rest of a fight: reactions, Shield, legendary and lair actions, phases, resistances", async () => {
  const { reactionReply, reactionOutcome, shieldOn, shieldedAc, lairDue, lairTurn, lairDamage, legendaryDue, phaseStep, resistedType } = await import("../src/autopilot.js");
  const { reactionAskFrom, reactionUsedText, reactionDeclinedText } = await import("../src/encounter.js");
  const wizard = { name: "The Wizard", role: "Wizard", moves: "combat | Shield, Magic Missile — reactions and spells" };
  const rogue = { name: "The Rogue", role: "Rogue", moves: "combat | Uncanny Dodge — halve a hit" };
  const room = { party: [wizard, rogue], hp: { "The Wizard": { hp: 20, max: 20, ac: 14 }, "The Rogue": { hp: 20, max: 20, ac: 14 } },
    actions: [], combat: { round: 1, turn: "en:1", party: { 0: 15, 1: 10 }, enemies: [] } };
  // d20 at 0.5 is 11 (+4 = 15): hits AC 14, and Shield's +5 would stop it.
  const run = enemyTurn({ enemy: goblin("1"), room, index: 0, random: () => 0.5 });
  assert.equal(run.hits.length, 0);
  assert.equal(run.held.length, 1);
  assert.equal(run.reaction.name, "Shield");
  const ask = reactionAskFrom(run.reaction.line);
  assert.equal(ask.name, "Shield");
  assert.equal(ask.id, run.reaction.id);
  assert.match(run.line, /Wizard may use Shield/);
  const pending = { id: run.reaction.id, name: "Shield", hits: run.held, saves: run.heldSaves };
  assert.equal(reactionReply(room, pending), null);
  const used = { ...room, actions: [{ id: 9, character: 0, text: reactionUsedText("Shield", run.reaction.id) }] };
  assert.deepEqual(reactionReply(used, pending), { used: true, name: "Shield" });
  assert.deepEqual(reactionOutcome(pending, true), { hits: [], saves: [] });
  assert.deepEqual(reactionOutcome(pending, false).hits, run.held);
  const declined = { ...room, actions: [{ id: 9, character: 0, text: reactionDeclinedText(run.reaction.id) }] };
  assert.equal(reactionReply(declined, pending).used, false);
  // No ask once their reaction is spent, or for someone down.
  assert.equal(enemyTurn({ enemy: goblin("1"), room, index: 0, random: () => 0.5, canReact: false }).reaction, null);
  // Uncanny Dodge halves.
  const dodge = enemyTurn({ enemy: goblin("1"), room, index: 1, random: () => 0.5 });
  assert.equal(dodge.reaction.name, "Uncanny Dodge");
  const halved = reactionOutcome({ name: "Uncanny Dodge", hits: [{ amount: 9, crit: false }], saves: [] }, true);
  assert.equal(halved.hits[0].amount, 4);
  // Shield stays up (AC +5) until the caster's next turn, in this fight only.
  const enemies = [goblin("1", { initiative: 12 })];
  const mark = { round: 1, turn: "en:1", fight: fightMemory({}, room).tag };
  assert.equal(shieldOn(room, enemies, mark, 0), true);
  assert.equal(shieldOn({ ...room, combat: { ...room.combat, round: 2, turn: "pc:0" } }, enemies, mark, 0), false);
  assert.equal(shieldOn(room, enemies, { ...mark, fight: "old" }, 0), false);
  assert.equal(shieldedAc({ low: 14, high: 14, text: "14" }, true).low, 19);
  const shielded = enemyTurn({ enemy: goblin("1"), room, index: 0, random: () => 0.5, shielded: true });
  assert.match(shielded.line, /15 misses/);
  // A legendary action: right after a player's turn, one swing, three a round.
  const boss = goblin("9", { name: "Bell Keeper", legendary: 3, initiative: 12, attacks: [["Claw", 4, "1d6+2"], ["Bite", 4, "1d8"]] });
  const after = { ...room, combat: { round: 1, turn: "pc:1", party: { 0: 15, 1: 10 }, enemies: [] } };
  const legend = legendaryDue(after, [boss], "pc:0@1", {});
  assert.equal(legend.boss.id, "9");
  assert.equal(legend.used["9"].count, 1);
  assert.equal(legendaryDue(after, [boss], "pc:1@1", {}), null); // the turn hasn't moved on
  assert.equal(legendaryDue(after, [boss], "en:9@1", {}), null); // only after a player's turn
  assert.equal(legendaryDue(after, [boss], "pc:0@1", { 9: { ...legend.used["9"], count: 3 } }), null);
  const swing = enemyTurn({ enemy: boss, room: after, index: 1, random: () => 0.5, legendary: true, canReact: false });
  assert.match(swing.line, /^👑 Bell Keeper takes a legendary action: Claw at Rogue: 15 hits · \d+ damage$/);
  // The lair: once a round, its effect for the round, a save asked.
  const lair = goblin("7", { name: "Drowned King", lair: [["Tide surge", 0, "0", { save: "Dex", dc: 14, damage: "2d6", type: "cold", effect: "knocked Prone" }]] });
  assert.equal(lairDue(room, [lair], {}).id, "7");
  assert.equal(lairDue(room, [lair], { 7: 1 }), null);
  const tide = lairTurn({ enemy: lair, room, index: 1, round: 1 });
  assert.match(tide.line, /^🏰 Drowned King's lair acts \(initiative 20\): Tide surge at Rogue: Dex save, DC 14 · 2d6 cold · knocked Prone$/);
  const owed = lairDamage(tide, rogue, () => 0.5);
  assert.equal(owed[0].failed, 8);
  assert.equal(owed[0].condition, "Prone");
  // A boss bloodied for the first time: its next phase, recharge moves back.
  const bloodied = goblin("5", { hp: 10, maxHp: 30, phase: "the bells ring backward", spent: [1] });
  const phased = phaseStep([bloodied, goblin("6")]);
  assert.deepEqual(phased.lines, ["🔥 Goblin 5 is bloodied, and the fight changes: the bells ring backward"]);
  assert.equal(phased.enemies[0].phased, true);
  assert.deepEqual(phased.enemies[0].spent, []);
  assert.deepEqual(phaseStep(phased.enemies).lines, []);
  // An enemy that resists the attack's damage type takes half.
  const fighter = { name: "Dum Dum", role: "Fighter", moves: "" };
  const skeleton = goblin("3", { hp: 30, maxHp: 30, abilities: "Undead. Resistant to slashing and piercing damage." });
  assert.equal(resistedType(skeleton, fighter, "with Longsword, 18 to hit"), "slashing");
  assert.equal(resistedType(goblin("3"), fighter, "with Longsword, 18 to hit"), "");
  const report = { id: 70, name: "Dum Dum", text: hitReportText("Goblin 3", 11, "with Longsword, 18 to hit") };
  const { plans } = hitPlans({ party: [fighter], actions: [report] }, [skeleton], { seen: 1 });
  assert.equal(plans[0].amount, 5);
  assert.match(plans[0].note, /resists slashing/);
  // Wired into the server's fight loop, with no new Claude call.
  const index = await read("supabase/functions/dnd-advise/index.ts");
  for (const piece of [/reactionReply\(room, ask\)/, /phaseStep\(enemies\)/, /"post_scene", \{ text: line \}/, /lairDue\(room, enemies/, /legendaryDue\(room, enemies, before/, /strike\(legend\.boss, index, true\)/, /shieldOn\(room, enemies, memory\.shields/])
    assert.match(index, piece);
  // A reaction comes back at the character's own turn, and saves a settled
  // reaction lets through hold the fight like any other.
  assert.match(index, /canReact: !memory\.reacted\?\.\[index\]/);
  assert.match(index, /before !== now && mine\.startsWith\("pc:"\) && memory\.reacted\?\.\[mine\.slice\(3\)\]/);
  assert.match(index, /if \(released\) return \{ retry: 10 \};/);
  assert.equal(await read("src/autopilot.js"), await read("supabase/functions/dnd-advise/autopilot.js"));
});
