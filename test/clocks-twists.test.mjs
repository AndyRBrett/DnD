import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cleanJournal, cleanClocks, mergeClocks, mergeJournal, clockLines, journalLines, clockFull, CLOCKS_MAX,
  twistPost, isTwistPost, sessionTwists, twistUsed, twistLines, TWIST_MARK } from "../src/encounter.js";
import { journalAfter, tableText, dmMadePost, storyReady } from "../src/autopilot.js";
import { readAiDm, aiDmSchema, aiDmSystem, aiDmRequest, claudeRequest, dmRequest } from "../src/advice.js";
import { useInspiration, inspirationSpender, inspireShown, inspirationHeld } from "../src/gamenight.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const response = answer => new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(answer) }], usage: {} }), { status: 200 });
const baseTurn = { narration: "The candles gutter.", to: [], rolls: [], combat: { start: false, end: false, enemies: [] }, loot: [], milestone: "",
  journal_quests: [], journal_npcs: [], nemesis: { name: "", note: "", grudge: "", escaped: false, beaten: false, taunt_to: "", taunt: "" }, host_note: "" };

// ── Clocks ──
test("clocks: sizes snap to 4, 6 or 8, filled stays in range, names don't repeat, at most four", () => {
  const clocks = cleanClocks([
    { name: "The ritual completes", size: 6, filled: 9 },
    { name: "the ritual completes", size: 4 },
    { name: "Guards arrive", size: 5, filled: -3 },
    { name: "Win the council", size: 12, kind: "progress" },
    { name: "  " },
    { name: "Storm", size: 4 },
    { name: "Flood", size: 4 }
  ]);
  assert.equal(clocks.length, CLOCKS_MAX);
  assert.deepEqual(clocks.map(clock => clock.name), ["Guards arrive", "Win the council", "Storm", "Flood"]);
  assert.equal(clocks[0].filled, 0);
  assert.ok([4, 6].includes(clocks[0].size));
  assert.equal(clocks[1].size, 8);
  assert.equal(clocks[1].kind, "progress");
  assert.equal(cleanClocks([{ name: "Ritual", size: 6, filled: 9 }])[0].filled, 6);
});

test("clocks: a DM turn starts, ticks (−2 to +3) and clears them by name", () => {
  let { clocks, changes } = mergeClocks([], [{ name: "The ritual completes", size: 6, kind: "danger", tick: 1 }]);
  assert.deepEqual(clocks.map(({ name, size, filled }) => ({ name, size, filled })), [{ name: "The ritual completes", size: 6, filled: 1 }]);
  assert.deepEqual(changes, ["New clock: The ritual completes (1/6)"]);
  ({ clocks, changes } = mergeClocks(clocks, [{ name: "Guards arrive", size: 4, tick: 0 }]));   // a new name: a new clock
  assert.equal(clocks.length, 2);
  ({ clocks, changes } = mergeClocks(clocks, [{ name: "ritual completes", tick: 9 }]));
  assert.equal(clocks[0].filled, 4, "the same clock (a leading \"the\" doesn't matter), and a tick is at most +3");
  ({ clocks, changes } = mergeClocks(clocks, [{ name: "The ritual completes", tick: 3 }]));
  assert.ok(clockFull(clocks[0]));
  assert.deepEqual(changes, ["The ritual completes: 6/6 (it happens!)"]);
  assert.match(clockLines({ clocks }), /The ritual completes \[danger\]: 6\/6 FULL: it happens now/);
  ({ clocks, changes } = mergeClocks(clocks, [{ name: "The ritual completes", clear: true }]));
  assert.deepEqual(clocks.map(clock => clock.name), ["Guards arrive"]);
  assert.deepEqual(changes, ["Clock cleared: The ritual completes"]);
  assert.deepEqual(mergeClocks(clocks, [{ name: "Unknown", clear: true }]).changes, [], "clearing a clock that isn't there does nothing");
  const full = cleanClocks(["A", "B", "C", "D"].map(name => ({ name })));
  assert.equal(mergeClocks(full, [{ name: "E", tick: 1 }]).clocks.length, CLOCKS_MAX, "no new clock once four are running");
});

test("clocks ride in the journal: kept, merged, read by the AI DM, and saved by the server only when they change", () => {
  const journal = cleanJournal({ quests: [], npcs: [], clocks: [{ name: "Reinforcements arrive", size: 4, filled: 2 }] });
  assert.equal(journal.clocks.length, 1);
  assert.equal(cleanJournal({ quests: [], npcs: [] }).clocks, undefined, "no clocks, no key");
  assert.match(journalLines(journal), /CLOCKS \(the table sees these on the TV\):\n- Reinforcements arrive \[danger\]: 2\/4/);
  const merged = mergeJournal(journal, { clocks: [{ name: "Reinforcements arrive", tick: 1 }] });
  assert.equal(merged.changed, true);
  assert.equal(merged.journal.clocks[0].filled, 3);
  assert.equal(journalAfter(journal, { quests: [], npcs: [], clocks: [{ name: "Reinforcements arrive", tick: 1 }] }).journal.clocks[0].filled, 3);
  assert.equal(journalAfter(journal, { quests: [], npcs: [], clocks: [{ name: "Reinforcements arrive", tick: 0 }] }), null);
  assert.match(tableText({ room: { party: [], actions: [], scenes: [] }, journal }), /Reinforcements arrive/);
});

test("readAiDm keeps the clocks the DM sent, clamped", async () => {
  assert.ok(aiDmSchema.required.includes("clocks"));
  assert.match(aiDmSystem, /clocks: countdowns the whole table watches on the TV/);
  const turn = await readAiDm(response({ ...baseTurn, clocks: [
    { name: "The ritual completes", kind: "danger", size: 6, tick: 7, clear: false },
    { name: "", kind: "danger", size: 6, tick: 1, clear: false },
    { name: "Win the council", kind: "progress", size: 99, tick: -9, clear: false }
  ] }), [{ name: "Mira" }]);
  assert.deepEqual(turn.journal.clocks, [
    { name: "The ritual completes", kind: "danger", size: 6, tick: 3, clear: false },
    { name: "Win the council", kind: "progress", size: 8, tick: -2, clear: false }
  ]);
  const quiet = await readAiDm(response({ ...baseTurn, clocks: [] }), [{ name: "Mira" }]);
  assert.equal(quiet.journal.clocks, undefined);
});

test("clocks: the local journal keeps them, migration 0045 keeps them hosted, and the copies match", async () => {
  const sql = await read("supabase/migrations/0045_dnd_journal_clocks.sql");
  assert.match(sql, /p_data \? 'clocks' and jsonb_typeof\(p_data -> 'clocks'\) not in \('array', 'null'\)/);
  assert.match(sql, /jsonb_build_object\('nemesis', p_data -> 'nemesis'\)/, "the nemesis key is still kept");
  assert.match(sql, /dnd_host_room\(p_code\)/, "host only");
  assert.match(sql, /revoke all on function public\.dnd_journal_save\(text, jsonb\) from public, anon/);
  const worker = await read("src/worker.js");
  assert.match(worker, /data\.clocks\?\.length \? \{ clocks: data\.clocks \}/);
  for (const name of ["advice.js", "autopilot.js", "encounter.js"]) {
    assert.equal(await read("supabase/functions/dnd-advise/" + name), await read("src/" + name));
  }
});

// ── Plot twists ──
const party = ["Mira", "The Bram", "Oslo"];
const twistAt = (id, name, text, created) => ({ id, name, text: twistPost(text), created });

test("plot twists: one per character per session (the first counts), short and tagged", () => {
  assert.ok(isTwistPost(twistPost("the innkeeper is a spy")));
  assert.equal(twistPost("x".repeat(400)).length, TWIST_MARK.length + 160);
  const actions = [
    twistAt(3, "Mira", "the innkeeper is a spy", 30),
    { id: 4, name: "Oslo", text: "I open the door.", created: 40 },
    twistAt(5, "Mira", "the king is dead", 50),
    twistAt(6, "Bram", "the map is a forgery", 60),
    twistAt(7, "Stranger", "not at this table", 70)
  ];
  assert.deepEqual(sessionTwists(actions, party).map(({ name, text }) => [name, text]),
    [["Mira", "the innkeeper is a spy"], ["The Bram", "the map is a forgery"]]);
  assert.ok(twistUsed(actions, "Mira", party));
  assert.ok(!twistUsed(actions, "Oslo", party));
});

test("plot twists: TABLE STATE marks the new ones, and the AI DM never takes a turn just for a twist", () => {
  const scenes = [{ id: 1, text: "The tavern is loud.", created: 45 }];
  const actions = [twistAt(3, "Mira", "the innkeeper is a spy", 30), twistAt(6, "Oslo", "the map is a forgery", 60)];
  const lines = twistLines(actions, scenes, party);
  assert.match(lines, /PLOT TWISTS \(secret, new; only you see these\):\n- from Oslo's player: the map is a forgery/);
  assert.match(lines, /PLOT TWISTS ALREADY GIVEN \(keep them true once used\): the innkeeper is a spy/);
  assert.equal(twistLines([], scenes, party), "");
  const room = { party: party.map(name => ({ name })), actions, scenes, here: [{ character: 0 }, { character: 2 }] };
  assert.match(tableText({ room }), /from Oslo's player: the map is a forgery/);
  assert.ok(dmMadePost(actions[1]));
  assert.equal(storyReady({ room: { ...room, actions: [{ ...actions[1], created: Date.now() - 600000 }] }, mark: { after: 0 } }).go, false);
  assert.match(aiDmSystem, /PLOT TWISTS in TABLE STATE are secret ideas the players slipped you/);
});

test("plot twists stay secret: no story prompt, recap or advice ever carries one", () => {
  const scenes = [{ id: 1, text: "You stand before the vault.", created: 10 }];
  const actions = [{ id: 2, name: "Mira", text: "I pick the lock.", created: 20 }, twistAt(3, "Oslo", "the vault is empty", 30)];
  const sheet = { name: "Mira", role: "Rogue", moves: [] };
  const bodies = [
    aiDmRequest("k", { scenes, actions, party: [sheet] }).body,
    claudeRequest("k", sheet, scenes, "", actions).body,
    dmRequest("k", "dm", { scenes, actions, party: [sheet] }).body
  ];
  for (const body of bodies) {
    assert.ok(body.includes("I pick the lock."));
    assert.ok(!body.includes("the vault is empty"), "a twist only reaches the AI DM through TABLE STATE");
  }
});

test("plot twists: the phone hides them from the story and the TV, and a human DM's phone lists them", async () => {
  const app = await read("src/app.js");
  assert.match(app, /!parseBallot\(action\.text\) && !isTwistPost\(action\.text\) && !isRoundCall\(action\.text\)\)\.map\(action => \(\{ \.\.\.action, text: (?:campShown\()?inspireShown/);
  assert.match(app, /\(!latest \|\| action\.created >= latest\.created\) && !parseBallot\(action\.text\) && !isTwistPost\(action\.text\)/);
  assert.match(app, /const humanDm = isHost && !aiDmEnabled\(\);/);
  assert.match(app, /if \(twistUsed\(twistActions\(\), partyName\(index\), partyNames\(\)\)\)/, "checked against the whole session before sending");
  assert.match(app, /const twists = twistLines\(state\.actions \?\? \[\], state\.scenes \?\? \[\], partyNames\(\)\);/);
});

// ── Inspiration: two devices can't both spend one award ──
test("Inspiration: each use is tagged, the story hides the tag, and only the first use after the award gets advantage", () => {
  const names = ["Mira", "Oslo"];
  const scenes = [{ id: 1, text: "⭐ Inspiration: Mira earns Inspiration (2 votes): advantage on one roll of their choice.", created: 100 }];
  const phone = useInspiration("Stealth", "aaaa11");
  const tab = useInspiration("Stealth", "bbbb22");
  assert.equal(phone, "⭐ Uses Inspiration for advantage on Stealth. · use aaaa11");
  assert.equal(inspireShown(phone), "⭐ Uses Inspiration for advantage on Stealth.");
  assert.equal(inspireShown("I say · use aaaa11"), "I say · use aaaa11", "only Inspiration lines lose the tag");
  assert.equal(useInspiration("Stealth", "NOPE!"), "⭐ Uses Inspiration for advantage on Stealth.", "a bad tag is left off");
  const actions = [{ id: 7, name: "Mira", text: phone, created: 120 }, { id: 8, name: "Mira", text: tab, created: 121 }];
  assert.deepEqual(inspirationSpender(scenes, actions, "Mira", names), { id: 7, tag: "aaaa11" });
  assert.equal(inspirationHeld(scenes, actions, "Mira", names), false);
  const older = [{ id: 2, name: "Mira", text: useInspiration("Athletics", "cccc33"), created: 50 }];
  assert.equal(inspirationSpender(scenes, older, "Mira", names), null, "a use before this award doesn't count");
  assert.equal(inspirationSpender(scenes, actions, "Oslo", names), null);
});

// ── The nemesis only escapes when there's a way out ──
test("the nemesis escapes only through a way out the scene allows; cornered, they're captured or ended", () => {
  assert.match(aiDmSystem, /only when the scene as established leaves them a believable way out/);
  assert.match(aiDmSystem, /don't invent one: the party captures or ends them, so set beaten true/);
});

test("plot twists stay out of the copied party prompt too", async () => {
  const { partyPrompt } = await import("../src/scene-options.js");
  const me = { name: "Mira", role: "Rogue", moves: [] };
  const text = partyPrompt(me, [me], [{ id: 1, text: "The vault.", created: 10 }],
    [{ id: 2, name: "Mira", text: "I pick the lock.", created: 20 }, { id: 3, name: "Oslo", text: twistPost("the vault is empty"), created: 30 }]);
  assert.ok(text.includes("I pick the lock."));
  assert.ok(!text.includes("the vault is empty"));
});

test("Inspiration: advantage only after a fresh read shows this device's use spent the award", async () => {
  const app = await read("src/app.js");
  assert.match(app, /const fresh = await backend\.room\(room\)\.catch\(\(\) => null\);\n      if \(!fresh\) continue;/);
  assert.match(app, /if \(spender\?\.tag !== tag\) \{/, "no confirmed spend, no advantage");
});
