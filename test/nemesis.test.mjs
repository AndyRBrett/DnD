import test from "node:test";
import assert from "node:assert/strict";
import { cleanJournal, cleanNemesis, mergeNemesis, mergeJournal, journalLines, nemesisTauntReady, nemesisTauntScene, nemesisLines, sceneIsFor, NEMESIS_GRUDGES } from "../src/encounter.js";
import { tauntPost, journalAfter, tableText } from "../src/autopilot.js";
import { readAiDm, aiDmSchema, aiDmSystem } from "../src/advice.js";

const journal = (nemesis) => cleanJournal({ quests: [], npcs: [], nemesis });
const vex = { name: "Countess Vex", note: "Runs the casino's vault", grudges: ["Oslo burned her ledger"], escapes: 1, beaten: false };

test("the journal keeps a nemesis only when it has a name", () => {
  assert.equal(cleanJournal({ quests: [], npcs: [] }).nemesis, undefined);
  assert.equal(cleanJournal({ nemesis: { name: "  " } }).nemesis, undefined);
  const kept = journal({ ...vex, escapes: 40, grudges: Array.from({ length: 9 }, (_, i) => "grudge " + i) });
  assert.equal(kept.nemesis.escapes, 9);
  assert.equal(kept.nemesis.grudges.length, NEMESIS_GRUDGES);
  assert.equal(kept.nemesis.grudges.at(-1), "grudge 8");
});

test("the AI DM names a nemesis, adds grudges and escapes", () => {
  let next = mergeNemesis(null, { name: "Countess Vex", note: "Runs the vault" });
  assert.deepEqual(next.changes, ["New nemesis: Countess Vex"]);
  next = mergeNemesis(next.nemesis, { name: "countess vex", grudge: "Oslo burned her ledger", escaped: true });
  assert.equal(next.nemesis.escapes, 1);
  assert.deepEqual(next.nemesis.grudges, ["Oslo burned her ledger"]);
  next = mergeNemesis(next.nemesis, { name: "Countess Vex", grudge: "oslo burned her ledger" });
  assert.equal(next.nemesis.grudges.length, 1, "the same grudge isn't kept twice");
  assert.deepEqual(next.changes, []);
});

test("a standing nemesis isn't replaced until beaten", () => {
  const other = mergeNemesis(vex, { name: "Grub the Ogre", grudge: "x" });
  assert.equal(other.nemesis.name, "Countess Vex");
  assert.deepEqual(other.changes, []);
  const beaten = mergeNemesis(vex, { name: "Countess Vex", beaten: true, escaped: true });
  assert.equal(beaten.nemesis.beaten, true);
  assert.equal(beaten.nemesis.escapes, 1, "no escape on the turn she's beaten");
  const fresh = mergeNemesis(beaten.nemesis, { name: "Grub the Ogre" });
  assert.equal(fresh.nemesis.name, "Grub the Ogre");
  assert.equal(fresh.nemesis.escapes, 0);
});

test("mergeJournal folds the nemesis in with quests and NPCs", () => {
  const merged = mergeJournal({ quests: [], npcs: [] }, { npcs: [{ name: "Bram" }], nemesis: { name: "Countess Vex", note: "Vault boss" } });
  assert.equal(merged.changed, true);
  assert.equal(merged.journal.nemesis.name, "Countess Vex");
  assert.ok(merged.changes.includes("New nemesis: Countess Vex"));
  assert.ok(journalAfter({ quests: [], npcs: [] }, { nemesis: { name: "Countess Vex" } }));
  assert.equal(journalAfter(journal(vex), { nemesis: { name: "Countess Vex" } }), null, "nothing new: no save");
});

test("a taunt is ready once per stretch of updates, never in a fight", () => {
  const j = journal(vex);
  assert.equal(nemesisTauntReady(j, [{ text: "You enter the hall." }], null), true);
  assert.equal(nemesisTauntReady(j, [], { round: 2 }), false);
  const whisper = nemesisTauntScene(j.nemesis, "Oslo", "I haven't forgotten the ledger.");
  assert.equal(nemesisTauntReady(j, [{ text: whisper }], null), false);
  assert.equal(nemesisTauntReady(journal({ ...vex, beaten: true }), [], null), false);
  assert.equal(nemesisTauntReady({ quests: [] }, [], null), false);
});

test("the whisper goes to one character only", () => {
  const whisper = nemesisTauntScene(vex, "Oslo", "“I haven't forgotten the ledger.”");
  assert.ok(sceneIsFor({ text: whisper }, "Oslo"));
  assert.ok(!sceneIsFor({ text: whisper }, "Mira"));
  assert.match(whisper, /🦹 Countess Vex whispers: “I haven't forgotten the ledger\.”$/);
  assert.equal(nemesisTauntScene(vex, "", "hi"), "");
});

test("tauntPost only posts when the table state offered a taunt", () => {
  const j = journal(vex);
  const turn = { taunt: { to: "Oslo", text: "Soon." } };
  assert.ok(tauntPost(j, turn, [], null));
  assert.equal(tauntPost(j, turn, [], { round: 1 }), "");
  assert.equal(tauntPost(j, { taunt: null }, [], null), "");
});

test("the AI DM reads the nemesis first in the journal, taunt ready or not", () => {
  const j = journal(vex);
  const lines = journalLines(j, 1200, true);
  assert.match(lines, /^NEMESIS: Countess Vex: Runs the casino's vault\nEscaped 1 time\. Remembers: Oslo burned her ledger\.\nTaunt ready/);
  assert.match(journalLines(j, 1200, false), /No taunt this turn\./);
  assert.match(nemesisLines(journal({ ...vex, beaten: true })), /beaten for good/);
  const table = tableText({ room: { party: [{ name: "Oslo" }], scenes: [] }, journal: j });
  assert.match(table, /Taunt ready/);
});

test("readAiDm keeps the nemesis fields and a taunt to a real character", async () => {
  assert.ok(aiDmSchema.required.includes("nemesis"));
  assert.match(aiDmSystem, /escape instead of dying/);
  const party = [{ name: "Oslo" }, { name: "Mira" }];
  const answer = { narration: "She vanishes in smoke.", to: [], rolls: [], combat: { start: false, end: true, enemies: [] }, loot: [], milestone: "",
    journal_quests: [], journal_npcs: [], host_note: "",
    nemesis: { name: "Countess Vex", note: "", grudge: "Mira cut her down", escaped: true, beaten: false, taunt_to: "oslo", taunt: "Next time." } };
  const response = new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(answer) }], usage: {} }), { status: 200 });
  const turn = await readAiDm(response, party);
  assert.deepEqual(turn.journal.nemesis, { name: "Countess Vex", note: "", grudge: "Mira cut her down", escaped: true, beaten: false });
  assert.deepEqual(turn.taunt, { to: "Oslo", text: "Next time." });
  const none = { ...answer, nemesis: { name: "", note: "", grudge: "", escaped: false, beaten: false, taunt_to: "Nobody", taunt: "x" } };
  const quiet = await readAiDm(new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(none) }], usage: {} }), { status: 200 }), party);
  assert.equal(quiet.journal.nemesis, undefined);
  assert.equal(quiet.taunt, null);
});
