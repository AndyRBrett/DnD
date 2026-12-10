// Dot's "give chapter cards a sense of place": a chapter set at a pin the TV
// already shows lights that pin and carries its journal line, with no Claude
// call and never for a pin still hidden.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chapterPlace, latestChapter, chapterPost, parseChapter } from "../src/gamenight.js";
import { cleanPlaces } from "../src/encounter.js";

const places = cleanPlaces([
  { name: "Thornwick", kind: "town", line: "Mira's inn, where the bell was stolen", shown: true },
  { name: "Thornwick Keep", kind: "castle", line: "The baron owes the party a favor", shown: true },
  { name: "The Drowned Bell", kind: "water", shown: true },
  { name: "Ash Vale", kind: "wild", line: "The nemesis's lair", shown: false },
  { name: "Inn", kind: "town", shown: true },
]);

test("a chapter finds the shown pin it's set at", () => {
  const at = title => chapterPlace(parseChapter(chapterPost(title)), places)?.name ?? null;
  assert.equal(at("Back to Thornwick"), "Thornwick");
  assert.equal(at("Storming Thornwick Keep"), "Thornwick Keep", "the longest name wins");
  assert.equal(at("Under the drowned bell"), "The Drowned Bell", "case and a leading The don't matter");
  assert.equal(at("Into Ash Vale"), null, "a pin hidden from the TV gives nothing away");
  assert.equal(at("Thornwickshire"), null, "only whole words match");
  assert.equal(at("The Long Road"), null);
  assert.equal(chapterPlace(parseChapter(chapterPost("The Fall", "Rain over Thornwick.")), places)?.name, "Thornwick", "the line under the title counts");
  assert.equal(chapterPlace(null, places), null);
  assert.equal(chapterPlace({ title: "Back to Thornwick" }, null), null);
  assert.equal(chapterPlace({ title: "Ruins (old) again" }, cleanPlaces([{ name: "Ruins (old)", shown: true }]))?.name, "Ruins (old)", "names with symbols are matched literally");
});

test("the table is in the newest chapter", () => {
  const scenes = [{ id: 1, text: chapterPost("Back to Thornwick") }, { id: 2, text: "The rain starts." }, { id: 3, text: chapterPost("Storming Thornwick Keep", "At dawn") }, { id: 4, text: "Guards!" }];
  assert.deepEqual(latestChapter(scenes), { title: "Storming Thornwick Keep", line: "At dawn", id: 3 });
  assert.equal(latestChapter([{ id: 1, text: "No chapters here" }]), null);
  assert.equal(latestChapter(undefined), null);
});

test("the TV card, the map pin and the phones' story carry the place", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  assert.match(html, /<p id="board-chapter-place" class="chapter-place" hidden><\/p>/);
  assert.match(html, /<p id="scene-place" class="scene-place" hidden><\/p>/);
  assert.match(app, /boardShow\(\{ type: "chapter", kicker: "A new chapter", \.\.\.chapter, place: chapterPlace\(chapter, cleanPlaces\(journal\?\.places\)\) \}\)/);
  assert.match(app, /\$\("board-chapter-place"\)\.textContent = item\.place \? placeReminder\(item\.place\) : "";/);
  assert.match(app, /worldMapSvg\(laid, \{[^}]*here: here\?\.id \?\? ""/);
  assert.match(app, /const key = JSON\.stringify\(\[here\?\.id \?\? "",/, "a new chapter's place redraws the TV map");
  assert.match(app, /function drawJournal\(\) \{\n  drawChapterPlaces\(\);/, "dividers fill in once the journal loads");
  // Built from the journal alone: no model call anywhere in the place helpers.
  const helpers = app.slice(app.indexOf("const placeReminder ="), app.indexOf("// The TV: the map of shown pins"));
  assert.doesNotMatch(helpers, /dmAsk|claude|backend\./i);
});
