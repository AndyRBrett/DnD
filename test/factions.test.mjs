import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cleanFactions, mergeFactions, factionLines, unlockedFavors, favorPost, parseFavor, sessionFavors, favorUsed, favorLines,
  cleanJournal, mergeJournal, journalLines, standingWord, FACTIONS_MAX, FAVOR_MARK } from "../src/encounter.js";
import { journalAfter, tableText, storyReady } from "../src/autopilot.js";
import { readAiDm, aiDmSchema, aiDmSystem } from "../src/advice.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const response = answer => new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(answer) }], usage: {} }), { status: 200 });
const baseTurn = { narration: "The tide turns.", to: [], rolls: [], combat: { start: false, end: false, enemies: [] }, loot: [], milestone: "",
  journal_quests: [], journal_npcs: [], nemesis: { name: "", note: "", grudge: "", escaped: false, beaten: false, taunt_to: "", taunt: "" }, clocks: [], host_note: "" };
const guild = { name: "The Dockworkers' Guild", note: "They run the harbor", standing: 0,
  perks: { friendly: "Free passage on a barge", trusted: "Smuggle the party past the gate", allied: "A crew to crew a ship" } };
const party = ["Mira", "Oslo"];

test("factions: standing stays −3 to +3, names don't repeat, at most four", () => {
  const factions = cleanFactions([
    { ...guild, standing: 9 },
    { name: "the dockworkers' guild", standing: 1 },
    { name: "Temple of Dawn", standing: -7 },
    { name: "  " },
    { name: "Night Market" }, { name: "City Watch" }, { name: "Thieves" }
  ]);
  assert.equal(factions.length, FACTIONS_MAX);
  assert.ok(!factions.some(faction => faction.name === "Thieves") || factions.length === FACTIONS_MAX);
  for (const faction of factions) assert.ok(faction.standing >= -3 && faction.standing <= 3);
  assert.equal(cleanFactions([{ name: "Temple", standing: -7 }])[0].standing, -3);
  assert.equal(standingWord(2), "Trusted");
  assert.equal(standingWord(-2), "Hostile");
});

test("factions: a DM turn starts one, moves standing by at most 2, and unlocks favors it already promised", () => {
  let { factions, changes } = mergeFactions([], [{ name: guild.name, note: guild.note, shift: 1, ...guild.perks }]);
  assert.equal(factions[0].standing, 1);
  assert.deepEqual(changes, ["New faction: The Dockworkers' Guild (Friendly)"]);
  assert.deepEqual(unlockedFavors(factions[0]).map(favor => favor.tier), ["friendly"]);
  ({ factions, changes } = mergeFactions(factions, [{ name: "dockworkers' guild", shift: 5, reason: "saved the foreman", trusted: "Something else" }]));
  assert.equal(factions[0].standing, 3, "a shift is clamped to 2");
  assert.equal(factions[0].perks.trusted, guild.perks.trusted, "a promised favor never changes");
  assert.match(changes[0], /Friendly → Allied \(saved the foreman\)\. Unlocked: Smuggle the party past the gate; A crew to crew a ship/);
  ({ factions, changes } = mergeFactions(factions, [{ name: guild.name, shift: 0 }]));
  assert.deepEqual(changes, [], "no shift, no change");
});

test("factions ride in the journal: kept, merged, read by the AI DM, and saved by the server only when they change", () => {
  const journal = cleanJournal({ quests: [], npcs: [], factions: [{ ...guild, standing: 2 }] });
  assert.equal(journal.factions.length, 1);
  assert.equal(cleanJournal({ quests: [], npcs: [] }).factions, undefined, "no factions, no key");
  const lines = journalLines(journal);
  assert.match(lines, /FACTIONS \(standing −3 to \+3/);
  assert.match(lines, /The Dockworkers' Guild: Trusted \(\+2\).*Favors the party can call in: Friendly: Free passage on a barge; Trusted: Smuggle the party past the gate\. At Allied: A crew to crew a ship/);
  assert.match(factionLines({ factions: [{ name: "Temple", standing: -2 }] }), /They work against the party/);
  assert.equal(mergeJournal(journal, { factions: [{ name: guild.name, shift: 1 }] }).journal.factions[0].standing, 3);
  assert.equal(journalAfter(journal, { quests: [], npcs: [], factions: [{ name: guild.name, shift: -1 }] }).journal.factions[0].standing, 1);
  assert.equal(journalAfter(journal, { quests: [], npcs: [], factions: [{ name: guild.name, shift: 0 }] }), null);
  assert.match(tableText({ room: { party: [], actions: [], scenes: [] }, journal }), /Dockworkers' Guild/);
});

test("favors: posted from the phone, read back, and the first call per favor each session counts", () => {
  const faction = cleanFactions([{ ...guild, standing: 2 }])[0];
  const text = favorPost(faction, "trusted");
  assert.equal(text, FAVOR_MARK + "The Dockworkers' Guild (Trusted): Smuggle the party past the gate");
  assert.deepEqual(parseFavor(text), { faction: "The Dockworkers' Guild", tier: "trusted", text: "Smuggle the party past the gate" });
  assert.equal(parseFavor("I call in a favor"), null);
  const actions = [
    { id: 2, name: "Mira", text, created: 20 },
    { id: 3, name: "Oslo", text, created: 30 },
    { id: 4, name: "Stranger", text: favorPost(faction, "friendly"), created: 40 }
  ];
  assert.deepEqual(sessionFavors(actions, party).map(({ name, tier }) => [name, tier]), [["Mira", "trusted"]]);
  assert.ok(favorUsed(actions, "the dockworkers' guild", "trusted", party));
  assert.ok(!favorUsed(actions, guild.name, "friendly", party));
});

test("favors: TABLE STATE has the faction deliver a fresh one, only while it's unlocked, and a call wakes the AI DM", () => {
  const journal = { factions: [{ ...guild, standing: 2 }] };
  const faction = cleanFactions(journal.factions)[0];
  const actions = [{ id: 5, name: "Mira", text: favorPost(faction, "trusted"), created: 50 }];
  assert.match(favorLines(actions, [{ id: 1, created: 40 }], journal, party),
    /FAVOR CALLED: Mira calls in The Dockworkers' Guild's Trusted favor \(Smuggle the party past the gate\)\. The faction delivers it in this narration\./);
  assert.equal(favorLines(actions, [{ id: 1, created: 40 }], { factions: [{ ...guild, standing: 1 }] }, party), "", "standing fell: no longer delivered");
  assert.match(favorLines(actions, [{ id: 1, created: 60 }], journal, party), /FAVORS ALREADY CALLED THIS SESSION: The Dockworkers' Guild \(Trusted\)/);
  // Called while a DM turn was in flight: that turn read actions up to id 4, so
  // its later scene doesn't spend the favor; the next turn still delivers it.
  assert.match(favorLines(actions, [{ id: 1, created: 60 }], journal, party, 4), /FAVOR CALLED: Mira/);
  assert.match(favorLines(actions, [{ id: 1, created: 60 }], journal, party, 5), /FAVORS ALREADY CALLED THIS SESSION/);
  assert.match(tableText({ room: { party: party.map(name => ({ name })), actions, scenes: [{ id: 1, created: 60 }] }, journal, mark: { after: 4 } }), /FAVOR CALLED: Mira/);
  const room = { party: party.map(name => ({ name })), actions, scenes: [{ id: 1, text: "The gate looms.", created: 40 }], here: [{ character: 0 }] };
  assert.match(tableText({ room, journal }), /FAVOR CALLED: Mira/);
  assert.match(aiDmSystem, /FAVOR CALLED/);
  const waiting = { ...room, actions: [{ ...actions[0], created: Date.now() - 600000 }] };
  assert.equal(storyReady({ room: waiting, mark: { after: 0 } }).go, true, "unlike a secret twist, a called favor is a move the AI DM answers");
});

test("readAiDm keeps the factions the DM sent, shift clamped to ±2", async () => {
  assert.ok(aiDmSchema.required.includes("factions"));
  assert.ok(aiDmSchema.properties.factions);
  assert.match(aiDmSystem, /factions:/);
  assert.match(aiDmSystem, /never decides? a roll|never decide a roll/i);
  const turn = await readAiDm(response({ ...baseTurn, factions: [
    { name: guild.name, note: guild.note, shift: 9, reason: "rescued the foreman", ...guild.perks },
    { name: "", note: "", shift: 1, reason: "", friendly: "", trusted: "", allied: "" }
  ] }), [{ name: "Mira" }]);
  assert.equal(turn.journal.factions.length, 1);
  assert.equal(turn.journal.factions[0].shift, 2);
  assert.equal(turn.journal.factions[0].trusted, guild.perks.trusted);
  const quiet = await readAiDm(response({ ...baseTurn, factions: [] }), [{ name: "Mira" }]);
  assert.equal(quiet.journal.factions, undefined);
});

test("factions: the local journal keeps them, migration 0046 keeps them hosted, the phone and TV show them, and the copies match", async () => {
  const sql = await read("supabase/migrations/0046_dnd_journal_factions.sql");
  assert.match(sql, /p_data \? 'factions' and jsonb_typeof\(p_data -> 'factions'\) not in \('array', 'null'\)/);
  assert.match(sql, /jsonb_build_object\('factions', p_data -> 'factions'\)/);
  assert.match(sql, /jsonb_build_object\('clocks', p_data -> 'clocks'\)/, "the clocks key is still kept");
  assert.match(sql, /jsonb_build_object\('nemesis', p_data -> 'nemesis'\)/, "the nemesis key is still kept");
  assert.match(sql, /dnd_host_room\(p_code\)/, "host only");
  assert.match(sql, /revoke all on function public\.dnd_journal_save\(text, jsonb\) from public, anon/);
  const worker = await read("src/worker.js");
  assert.match(worker, /data\.factions\?\.length \? \{ factions: data\.factions \}/);
  const html = await read("src/index.html");
  for (const id of ["board-factions", "journal-factions-box", "journal-factions", "journal-faction-form"]) assert.match(html, new RegExp('id="' + id + '"'));
  const app = await read("src/app.js");
  assert.match(app, /function drawFactions\(\)/);
  assert.match(app, /function drawBoardFactions\(\)/);
  assert.match(app, /favorUsed\(twistActions\(\)/, "the phone checks the session's calls before posting one");
  assert.match(app, /favorLines\(.*prevMark\?\.after\)/, "the host's screen goes by what the last DM turn read");
  assert.match(await read("supabase/functions/dnd-advise/index.ts"), /tableText\(\{[^}]*mark: prevMark/, "so does the server's");
  for (const name of ["advice.js", "autopilot.js", "encounter.js", "rules-version.js"]) {
    assert.equal(await read("supabase/functions/dnd-advise/" + name), await read("src/" + name));
  }
});
