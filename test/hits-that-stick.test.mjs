// After the Dec 28 game: a phone and the server changing the same enemies,
// and a roll that answers the DM's request however it was made.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { mergeEncounter, answersRollAsk, postedRoll, parseRollAsk, riderSaveAnswer, ABILITY_FULL } from "../src/encounter.js";
import { openRollAsks } from "../src/autopilot.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const foe = (id, more = {}) => ({ id, name: "Ogre " + id, hp: 60, maxHp: 60, conditions: [], spent: [], ...more });

test("mergeEncounter lays this side's changes over the table's copy", () => {
  const base = [foe(1), foe(2)];
  const mine = [foe(1, { hp: 50, conditions: ["📍 Near"] }), foe(2)];
  const theirs = [foe(1, { hp: 47, conditions: ["Prone"], ran: 2, spent: [1] }), foe(2, { hp: 0 })];
  const [a, b] = mergeEncounter(base, mine, theirs);
  assert.equal(a.hp, 37, "both sides' damage counts");
  assert.deepEqual(a.conditions, ["Prone", "📍 Near"]);
  assert.equal(a.ran, 2);
  assert.deepEqual(a.spent, [1], "what its turn used up stays used");
  assert.equal(b.hp, 0, "untouched here: the table's");
  // Healing past full and damage past zero stop there.
  assert.equal(mergeEncounter([foe(1)], [foe(1, { hp: 5 })], [foe(1, { hp: 10 })])[0].hp, 0);
  assert.equal(mergeEncounter([foe(1, { hp: 10 })], [foe(1, { hp: 60 })], [foe(1, { hp: 40 })])[0].hp, 60);
});

test("mergeEncounter keeps one zone, removals and newcomers", () => {
  const base = [foe(1, { conditions: ["📍 Near", "Prone"] }), foe(2)];
  const mine = [foe(1, { conditions: [] }), foe(3)]; // stood up in melee; 2 removed, 3 added
  const theirs = [foe(1, { conditions: ["📍 Far", "Prone"] }), foe(2, { hp: 4 }), foe(4)];
  const merged = mergeEncounter(base, mine, theirs);
  assert.deepEqual(merged.map(enemy => enemy.id), [1, 4, 3]);
  assert.deepEqual(merged[0].conditions, [], "melee, and up again");
  assert.deepEqual(mergeEncounter(null, mine, theirs), mine, "nothing read yet: this phone's copy, as before");
  assert.deepEqual(mergeEncounter(base, mine, null), mine, "nothing saved yet");
  assert.deepEqual(mergeEncounter(base, base, theirs), theirs);
});

test("a roll from a skill chip or the plain tray answers the DM's request", () => {
  const save = parseRollAsk("🎲 DM asks: Wisdom save, DC 14 — Mirror's Gaze");
  for (const text of ["🎲 Wisdom save (DC 14): 21 (d20: 19 + 2) · ✓ meets DC 14", "🎲 Wisdom save: 21 (d20: 19 + 2)", "🎲 Saving throw (d20+2): 21 (d20: 19 + 2)", "🎲 WIS save: 3 (d20: 1 + 2)"]) assert.ok(answersRollAsk(text, save), text);
  for (const text of ["🎲 Survival: 20 (d20: 18 + 2)", "🎲 Dexterity save: 12 (d20: 11 + 1)", "🎲 Wisdom check: 12 (d20: 10 + 2)", "🎲 Wisdom save (DC 12): 13 (d20: 11 + 2)", "🎲 DM asks: Wisdom save, DC 14", "I save them all: 21"]) assert.ok(!answersRollAsk(text, save), text);
  assert.ok(answersRollAsk("🎲 Dexterity save: 14 (table dice: 13 + 1)", parseRollAsk("🎲 DM asks: Dex save, DC 12")));
  assert.ok(answersRollAsk("🎲 Perception: 14 (table dice: 8 + 6)", parseRollAsk("🎲 DM asks: Perception, DC 13")));
  assert.ok(!answersRollAsk("🎲 Longbow to hit: 19 (d20: 12 + 7)", parseRollAsk("🎲 DM asks: Attack roll, AC 14")));
  assert.deepEqual(postedRoll("🎲 Attack roll (AC 15) · Greataxe: 18 (d20: 10 + 8)"), { name: "Attack roll", target: 15, total: 18 });
  assert.equal(postedRoll("🎲 Initiative: -1 (d20: 1 - 2)").total, -1);
});

test("the server's save and the open requests settle on that roll too, once", () => {
  const actions = [
    { id: 1, name: "Roan", text: "🎲 DM asks: Wisdom save, DC 14 — Gaze" },
    { id: 2, name: "Roan", text: "🎲 Survival: 20 (d20: 18 + 2)" },
    { id: 3, name: "Roan", text: "🎲 Saving throw (d20+2): 21 (d20: 19 + 2)" }
  ];
  const ask = { roll: ABILITY_FULL.WIS + " save", target: { kind: "DC", value: 14 } };
  assert.deepEqual(riderSaveAnswer(actions, "Roan", ask, 1), { result: "saved", id: 3 });
  assert.equal(riderSaveAnswer(actions, "Roan", ask, 1, [3]), null);
  assert.equal(openRollAsks(actions, "Roan").length, 0);
  assert.equal(openRollAsks(actions.slice(0, 2), "Roan").length, 1);
});

test("the app merges before it saves, follows the server's fight, and says when nobody runs the enemies", async () => {
  const app = await read("src/app.js");
  const push = app.slice(app.indexOf("async function pushEncounter()"), app.indexOf("async function loadCloudEncounter()"));
  assert.ok(push.indexOf("backend.encounterGet(") < push.indexOf("mergeEncounter(") && push.indexOf("mergeEncounter(") < push.indexOf("backend.encounterSwap("));
  assert.ok(!app.includes("backend.encounterSave(room"), "never whole over the table's copy");
  assert.ok(app.includes("followFight(previous, fresh)"));
  assert.ok(app.includes("Tap to let the AI DM run the enemies"));
  const sql = await read("supabase/migrations/0056_dnd_encounter_swap.sql");
  assert.match(sql, /if seen is distinct from p_seen then return false/);
  assert.match(sql, /for update/);
  assert.match(sql, /revoke all on function public\.dnd_encounter_swap\(text, jsonb, bigint\) from public, anon;/);
  const edge = await read("supabase/functions/dnd-advise/index.ts");
  assert.ok(!edge.includes('"encounter_save"'));
});

test("the AI DM is told what the players can't know and what a map line means", async () => {
  const { aiDmSystem } = await import("../src/advice.js");
  assert.match(aiDmSystem, /never say how many hit points anyone has left/);
  assert.match(aiDmSystem, /the character it attacked stayed put/);
  assert.match(aiDmSystem, /A 📐 line only measures an area/);
});
