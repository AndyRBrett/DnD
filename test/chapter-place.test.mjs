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
  assert.match(app, /\$\("board-chapter-place"\)\.textContent = place \? placeReminder\(place\) : "";/);
  assert.match(app, /worldMapSvg\(laid, \{[^}]*here: here\?\.id \?\? ""/);
  assert.match(app, /const key = JSON\.stringify\(\[here\?\.id \?\? "",/, "a new chapter's place redraws the TV map");
  assert.match(app, /function drawJournal\(\) \{\n  drawChapterPlaces\(\);/, "dividers fill in once the journal loads");
  // Built from the journal and the story alone: no model call anywhere in the
  // place helpers, and the only read is the session log.
  const helpers = app.slice(app.indexOf("const placeReminder ="), app.indexOf("// The TV: the map of shown pins"));
  assert.doesNotMatch(helpers, /dmAsk|claude|advise/i);
  assert.deepEqual([...new Set(helpers.match(/backend\.\w+/g))], ["backend.sessionLog"]);
});

test("the place holds after the chapter scrolls out of the 30-update room read", async () => {
  const { default: vm } = await import("node:vm");
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const code = app.slice(app.indexOf("const ROOM_SCENES = 30;"), app.indexOf("const chapterHere ="));
  const chapter = { id: 5, text: chapterPost("Back to Thornwick") };
  const filler = Array.from({ length: 30 }, (_, index) => ({ id: 100 + index, text: "The rain keeps on." }));
  let reads = 0, redraws = 0;
  const context = vm.createContext({ latestChapter, room: "ABCD", boardMode: true, drawBoardWorld: () => { redraws++; },
    state: { scenes: filler },
    backend: { sessionLog: async code => { reads++; assert.equal(code, "ABCD"); return { scenes: [{ id: 1, text: "Opening" }, chapter, ...filler] }; } } });
  vm.runInContext(code + "\nthis.chapterNow = chapterNow;", context);
  assert.equal(context.chapterNow(), null, "nothing yet while the session is read");
  assert.equal(context.chapterNow(), null);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(reads, 1, "read once, not on every draw");
  assert.equal(redraws, 1, "the TV map redraws when it arrives");
  assert.deepEqual({ ...context.chapterNow() }, { title: "Back to Thornwick", line: "", id: 5 });
  assert.equal(reads, 1);
  // A newer chapter in the live read wins at once, with no read.
  context.state = { scenes: [...filler, { id: 200, text: chapterPost("Storming Thornwick Keep") }] };
  assert.equal(context.chapterNow().title, "Storming Thornwick Keep");
  // A short room read already holds the whole session: no read at all.
  context.state = { scenes: filler.slice(0, 5) };
  assert.equal(context.chapterNow(), null);
  assert.equal(reads, 1);
});

test("phone links focus only a currently shown pin and never save it", async () => {
  const { default: vm } = await import("node:vm");
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const code = app.slice(app.indexOf("let focusedChapterPin"), app.indexOf("const CHAPTER_ETCHINGS"));
  const events = [];
  const map = { focus: () => events.push("focus"), scrollIntoView: () => events.push("scroll") };
  const journalBox = { hidden: false };
  const button = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
  const shown = places[0], hidden = places[3];
  const context = vm.createContext({
    cleanPlaces, journal: { places }, room: "room-one", ended: false, boardMode: false,
    drawPlaces: () => events.push("draw"), $: id => id === "journal-world" ? map : journalBox
  });
  vm.runInContext(code + "\nthis.link = setChapterMapLink; this.focus = focusChapterPin;", context);
  context.link(button, shown);
  assert.equal(button.hidden, false);
  assert.equal(button.attrs["aria-label"], "Find Thornwick on world map");
  button.onclick();
  assert.deepEqual(events, ["draw", "focus", "scroll"]);
  context.focus(hidden.id);
  context.journal = { places: places.map(place => place.id === shown.id ? { ...place, shown: false } : place) };
  button.onclick(); // stale link after the host hides the pin
  assert.equal(events.length, 3);
  context.link(button, hidden);
  assert.equal(button.hidden, true);
  assert.equal(button.onclick, null);
  assert.deepEqual(button.attrs, {});
  assert.doesNotMatch(code, /backend|saveJournal|postScene/);
  assert.match(app, /const publicScenes = state\.scenes\.filter\(scene => !sceneAudience\(scene\.text\)\);\n  const latest = publicScenes\.at\(-1\);/);
  assert.match(app, /const before = publicScenes\.at\(-2\);/);
});
