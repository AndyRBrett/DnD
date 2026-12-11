// Dot's idea: a private "next session" note on the Where we left off card,
// kept on the phone only: never in the journal, the recap picture, a post
// or a Claude prompt, and no database change.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cleanNextNote, nextNoteKey, NEXT_NOTE_MAX, lastTime, recapLines } from "../src/gamenight.js";

test("the note is tidied and capped, never dropped", () => {
  assert.equal(cleanNextNote("  Ask Mira about the map.\u0007  \n\n\n\nBuy rope. "), "Ask Mira about the map.\n\nBuy rope.");
  assert.equal(cleanNextNote(null), "");
  assert.equal(cleanNextNote("x".repeat(900)).length, NEXT_NOTE_MAX);
});

test("each table keeps its own note on this phone", () => {
  assert.equal(nextNoteKey("abcd"), "dnd-next-note:ABCD");
  assert.notEqual(nextNoteKey("ABCD"), nextNoteKey("WXYZ"));
});

test("the note never reaches the recap picture or the card's shared lines", () => {
  const scenes = [{ id: "1", text: "The party camped by the river.", created: Date.UTC(2026, 11, 1) }];
  const card = lastTime({ scenes, journal: null, now: Date.UTC(2026, 11, 11) });
  const lines = recapLines(card, { title: "Our Campaign", party: ["Mira"] });
  assert.doesNotMatch(JSON.stringify({ card, lines }), /note/i);
});

test("the app keeps the note in storage only: no post, journal save or network call", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const start = app.indexOf("const NOTE_BOXES");
  const block = app.slice(start, app.indexOf('$("last-time-done").onclick', start));
  assert.ok(start > 0 && block.length > 100, "the note block exists");
  assert.match(block, /storage\.set\(nextNoteKey\(room\)/);
  assert.doesNotMatch(block, /fetch|api\(|post|journal|saveJournal|addScene|advise/i);
  const share = app.slice(app.indexOf('$("last-time-share").onclick'), app.indexOf("// 📝 The player's own note"));
  assert.doesNotMatch(share, /note/i, "the picture never reads the note");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  assert.match(html, /id="last-time-note"/);
  assert.match(html, /id="sheet-next-note"/);
});
