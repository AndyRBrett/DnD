// The server's autopilot (stage 2): the pure logic in src/autopilot.js that
// dnd-advise runs when no host screen is open, and the copies it ships with.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { storyReady, openRollAsks, presentNames, tableText, turnPosts, lootPlan, journalAfter, fightJoin, newFoes, downNow, logWith, dmMadePost } from "../src/autopilot.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("dnd-advise ships the same autopilot and encounter rules as the app", async () => {
  for (const name of ["autopilot.js", "encounter.js", "dice.js", "rules.js", "cast.js", "campaign.js"]) {
    assert.equal(await read("supabase/functions/dnd-advise/" + name), await read("src/" + name),
      "copy src/" + name + " to supabase/functions/dnd-advise/" + name + " and redeploy dnd-advise");
  }
  const edge = await read("supabase/functions/dnd-advise/index.ts");
  // Only the cron job's key opens the server path, checked before anything else.
  assert.match(edge, /if \(req\.headers\.get\("x-dnd-autopilot"\)\) return await autopilotSweep\(req, reply\);/);
  assert.match(edge, /rpcService\("dnd_ap_key_ok"/);
  // The server's turn goes through the same per-table cap and 20-second lock as a screen's.
  assert.match(edge, /dmCount >= AI_DM_TABLE_LIMIT/);
  assert.match(edge, /created_at=gte\." \+ since\(20000\) \+ "&id=lt\." \+ mine/);
});

test("migration 0035: the server's functions are service-only and the cron job is a dnd_ job", async () => {
  const sql = await read("supabase/migrations/0035_dnd_autopilot_server.sql");
  for (const fn of ["dnd_ap_key_ok(text)", "dnd_ap_due()", "dnd_ap_claim(text, int)", "dnd_ap_release(text, jsonb, jsonb, jsonb, int)", "dnd_ap_call(text, text, jsonb)", "dnd_ap_kick()"]) {
    assert.ok(sql.includes("revoke all on function public." + fn + " from public, anon, authenticated;"), fn + " is not for clients");
  }
  assert.match(sql, /cron\.schedule\('dnd_autopilot', '10 seconds', 'select public\.dnd_ap_kick\(\)'\)/);
  // The impersonation calls only the host's own functions, by name.
  assert.match(sql, /else raise exception 'Not allowed: %'/);
  // No key in the repo: Vault makes it.
  assert.match(sql, /vault\.create_secret\(encode\(extensions\.gen_random_bytes\(24\), 'hex'\)/);
});

const party = [{ name: "The Rogue", role: "Rogue", moves: "" }, { name: "The Cleric", role: "Cleric", moves: "" }];
const at = (seconds, now) => now - seconds * 1000;

test("the server takes a story turn by the same rule as a screen, with ages from the database", () => {
  const now = 1_000_000_000;
  const room = {
    party,
    here: [{ character: 0, seconds: 3 }, { character: 1, seconds: 5 }],
    actions: [
      { id: 10, name: "The Rogue", text: "I pick the lock.", created: at(40, now) },
      { id: 11, name: "The Cleric", text: "I keep watch.", created: at(20, now) }
    ]
  };
  // Both present characters acted, the newest a while ago: go.
  assert.equal(storyReady({ room, mark: { after: 9, asked: [] }, now }).go, true);
  // Nothing new since the last turn: wait.
  assert.equal(storyReady({ room, mark: { after: 11, asked: [] }, now }).go, false);
  // Only the Rogue acted, 5 seconds ago: wait for the Cleric (quick pace).
  const one = { ...room, actions: [{ id: 12, name: "The Rogue", text: "I listen.", created: at(5, now) }] };
  const wait = storyReady({ room: one, mark: { after: 11, asked: [] }, now });
  assert.equal(wait.go, false);
  assert.match(wait.wait, /Cleric/);
  // A roll it asked for and still owed holds the turn.
  const owed = { ...room, actions: [...room.actions,
    { id: 12, name: "The Rogue", text: "🎲 DM asks: Dexterity save, DC 13", created: at(10, now) }] };
  assert.equal(storyReady({ room: owed, mark: { after: 9, asked: [] }, now }).go, false);
  // Answered: go (the rolls are in).
  const rolled = { ...owed, actions: [...owed.actions, { id: 13, name: "The Rogue", text: "🎲 Dexterity save (DC 13): 15", created: at(4, now) }] };
  const go = storyReady({ room: rolled, mark: { after: 11, asked: [] }, now });
  assert.equal(go.go, true);
});

test("open roll requests close with an answer; the AI DM's own lines are told apart", () => {
  const actions = [
    { id: 1, name: "The Rogue", text: "🎲 DM asks: Perception, DC 12" },
    { id: 2, name: "The Rogue", text: "🎲 DM asks: Perception, DC 12" },
    { id: 3, name: "The Rogue", text: "🎲 Perception (DC 12): 9" }
  ];
  assert.equal(openRollAsks(actions, "The Rogue").length, 1);
  assert.equal(dmMadePost(actions[0]), true);
  assert.equal(dmMadePost({ text: "🎒 found a key" }), true);
  assert.equal(dmMadePost({ text: "I open the door." }), false);
  assert.deepEqual(presentNames({ party, here: [{ character: 1 }, { character: 7 }] }), ["The Cleric"]);
});

test("a server turn posts the update, addresses it, and asks for rolls under each character", () => {
  const posts = turnPosts({ narration: "The door creaks open.", to: ["The Rogue"], rolls: [
    { character: "The Rogue", roll: "Dexterity save", dc: 14 },
    { character: "Nobody", roll: "Perception", dc: 10 }] }, party);
  assert.match(posts.scene, /The door creaks open\./);
  assert.notEqual(posts.scene, "The door creaks open."); // addressed
  assert.deepEqual(posts.asks, [{ index: 0, name: "The Rogue", text: "🎲 DM asks: Dexterity save, DC 14" }]);
  assert.deepEqual(posts.callOut, ["Nobody: Perception 10"]);
  assert.equal(turnPosts({ narration: "Hi.", to: [], rolls: [] }, party).scene, "Hi.");
});

test("loot, the journal and a new fight, as the host's screen applies them", () => {
  const loot = lootPlan(party, [{ character: "The Rogue", item: "Silver key", detail: "cold to the touch" }, { character: "Nobody", item: "x" }]);
  assert.equal(loot.added.length, 1);
  assert.match(loot.party[0].moves, /🎒 Silver key — cold to the touch/);
  assert.equal(journalAfter(null, { quests: [{ title: "Find it" }] }), null);
  const merged = journalAfter({ quests: [], npcs: [] }, { quests: [{ title: "Find the jewel" }] });
  assert.deepEqual(merged.changes, ["New quest: Find the jewel"]);
  const fight = fightJoin([{ id: "x", name: "Old", hp: 0, init: 0, initiative: 4 }],
    { enemies: [{ name: "Goblin", count: 2, ac: 13, hp: "7", init: 2, attacks: [["Scimitar", 4, "1d6+2"]] }] }, false, () => 0.5);
  assert.deepEqual(fight.names, ["2 × Goblin"]);
  assert.equal(fight.enemies.length, 2); // the fallen one is cleared
  assert.ok(fight.enemies.every(enemy => Number.isFinite(enemy.initiative)));
  assert.deepEqual(downNow({ party, hp: { "The Rogue": { hp: 0, max: 9 } } }), ["The Rogue"]);
  const lines = logWith(logWith([], "one", 1), "two", 2);
  assert.deepEqual(lines.map(line => line.text), ["two", "one"]);
});

test("TABLE STATE: difficulty first, HP, the journal", () => {
  const text = tableText({ room: { party, hp: { "The Rogue": { hp: 5, max: 9 } }, resources: { "The Rogue": { raging: true } } }, difficulty: "hard", journal: { quests: [{ title: "Find the jewel" }], npcs: [] } });
  assert.match(text, /^DIFFICULTY: Hard\./);
  assert.match(text, /The Rogue: 5\/9 HP, raging/);
  assert.match(text, /The Cleric: HP not set/);
  assert.match(text, /QUESTS OPEN:\n- Find the jewel/);
});

test("a fight sent twice in its first round adds nobody; newcomers and later reinforcements still join", async () => {
  const here = [{ name: "The Hollow Guest" }, { name: "Nutcracker Soldier 1" }, { name: "Nutcracker Soldier 2" }];
  const names = (enemies, round) => newFoes(here, { start: true, enemies: enemies.map(name => ({ name })) }, round).enemies.map(enemy => enemy.name);
  assert.deepEqual(names(["The Hollow Guest", "Nutcracker Soldier"], 1), []);
  assert.deepEqual(names(["the hollow guest", "Ice Wolf"], 1), ["Ice Wolf"]);
  assert.deepEqual(names(["Nutcracker Soldier"], 2), ["Nutcracker Soldier"]);
  // Both drivers check before anyone joins.
  const { readFile } = await import("node:fs/promises");
  assert.match(await readFile(new URL("../src/app.js", import.meta.url), "utf8"), /fight = newFoes\(enemies, fight, state\.combat\.round\);/);
  assert.match(await readFile(new URL("../supabase/functions/dnd-advise/index.ts", import.meta.url), "utf8"), /newFoes\(enemies, turn\.combat, room\.combat\.round\)/);
});
