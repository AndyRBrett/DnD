// Muse's between-sessions catch-up: the first look at a table that's been
// quiet for hours says where the story left off, one quest still open and
// who to talk to next, from shared story posts and the journal only.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { lastTime, storyLeftOff, quietFor, LAST_TIME_QUIET } from "../src/gamenight.js";

const now = Date.UTC(2026, 11, 11, 20);
const hours = count => now - count * 3600000;
const scenes = [
  { id: "1", text: "PRACTICE TABLE: test freely.\n\nThe road to Thornwick is long.", created: hours(30) },
  { id: "2", text: "The party reached Thornwick Keep and met Captain Vela at the gate.", created: hours(29) },
  { id: "3", text: "🔒 To: Mira\nBehind the tapestry you spot a hidden door.", created: hours(28) },
  { id: "4", text: "👑 BOSS: The Ash Wyrm", created: hours(27) }
];
const journal = {
  quests: [{ title: "Ring the lost bell", note: "Captain Vela says it hangs in the crypt", done: false }, { title: "Pay the toll", done: true }],
  npcs: [{ name: "Old Brann", where: "the mill", note: "a miller" }, { name: "Captain Vela", where: "Thornwick Keep", note: "gruff but fair" }, { name: "Sister Ode" }]
};

test("a quiet table gets where it left off, one open quest and who to talk to", () => {
  const card = lastTime({ scenes, journal, now });
  assert.equal(card.id, "4");
  assert.equal(card.story, "The party reached Thornwick Keep and met Captain Vela at the gate.");
  assert.deepEqual(card.quest, { title: "Ring the lost bell", note: "Captain Vela says it hangs in the crypt" });
  assert.equal(card.npc.name, "Captain Vela", "the NPC the open quest names");
  assert.equal(card.where, "");
});

test("a private line, a picture or a machine post is never the story", () => {
  assert.equal(storyLeftOff(scenes).id, "2");
  assert.equal(storyLeftOff([{ id: "9", text: "🔒 To: Mira\nOnly you hear the whisper." }]), null);
  assert.equal(storyLeftOff([{ id: "1", text: "PRACTICE TABLE: test freely.\n\nThe road is long." }]).text, "The road is long.");
  const card = lastTime({ scenes, journal, now });
  assert.doesNotMatch(JSON.stringify(card), /hidden door|tapestry|Ash Wyrm/);
  const long = "word ".repeat(200);
  assert.ok(storyLeftOff([{ id: "1", text: long }]).text.length <= 241);
});

test("the chapter and its place lead, and someone at that place comes first", () => {
  const card = lastTime({ scenes, journal: { ...journal, quests: [] }, now,
    chapter: { title: "Back to the mill" }, place: { name: "The Mill" } });
  assert.equal(card.where, "🎬 Back to the mill · The Mill");
  assert.equal(card.npc.name, "Old Brann");
  assert.equal(card.quest, null);
  assert.equal(lastTime({ scenes: [scenes[1]], journal: { quests: [], npcs: [] }, now }).npc, null);
  assert.equal(lastTime({ scenes: [scenes[1]], journal: { quests: [], npcs: journal.npcs.slice(2) }, now }).npc.name, "Sister Ode", "else the newest");
});

test("a table that posted in the last few hours, or never, gets no card", () => {
  assert.equal(lastTime({ scenes: [{ ...scenes[1], created: now - LAST_TIME_QUIET + 60000 }], journal, now }), null);
  assert.equal(lastTime({ scenes: [], journal, now }), null);
  assert.equal(lastTime({ scenes: [{ id: "1", text: "🔒 To: Mira\nhush", created: hours(30) }], journal: null, now }), null);
});

test("how long it's been reads in words", () => {
  assert.equal(quietFor(hours(8), now), "earlier today");
  assert.equal(quietFor(hours(26), now), "yesterday");
  assert.equal(quietFor(hours(24 * 5), now), "5 days ago");
  assert.equal(quietFor(hours(24 * 21), now), "3 weeks ago");
  assert.equal(quietFor(hours(24 * 90), now), "a while ago");
});

test("the Scene tab opens on the card, with no Claude call, and Got it keeps it shut", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  const scene = html.slice(html.indexOf('data-panel="scene"'));
  assert.ok(scene.indexOf('id="last-time"') < scene.indexOf('id="catch-up"'), "it leads the Scene tab");
  const draw = app.slice(app.indexOf("function drawLastTime()"), app.indexOf("let catchUpCount = 0;"));
  assert.doesNotMatch(draw, /backend\.|askClaude|claude\(|whisper|sessionLog/i);
  assert.match(draw, /storage\.get\(LAST_TIME\(\)\) === card\.id/);
  assert.match(draw, /storage\.set\(LAST_TIME\(\), lastTimeShown\.id\)/);
  // Got it holds across the 1.5-second refreshes, not only across a reload (Codex review).
  assert.match(draw, /if \(lastTimeShown && lastTimeShown\.room === room\) \{ if \(!lastTimeShown\.done\) fillLastTime\(\); return; \}/);
  assert.match(draw, /lastTimeShown\.done = true;/);
  assert.match(app, /step\(\(\) => \{ if \(!boardMode && !cached\) drawLastTime\(\); \}\);/);
  assert.match(app, /function drawJournal\(\) \{\n  drawChapterPlaces\(\);\n  if \(lastTimeShown\?\.room === room/);
});
