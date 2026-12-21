import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { CHAPTER, chapterPost, parseChapter, skyChapter, CHAPTER_TITLE_MAX, CHAPTER_LINE_MAX } from "../src/gamenight.js";

test("a chapter post carries its title and an optional line, and reads back", () => {
  const text = chapterPost("  The Drowned Bell ", "Three days north,   where the fog never lifts");
  assert.equal(text, CHAPTER + "The Drowned Bell\nThree days north, where the fog never lifts");
  assert.deepEqual(parseChapter(text), { title: "The Drowned Bell", line: "Three days north, where the fog never lifts" });
  assert.deepEqual(parseChapter(chapterPost("Interlude")), { title: "Interlude", line: "" });
});

test("no title means no post, and long words are cut to fit the screen", () => {
  assert.equal(chapterPost("   ", "a line"), "");
  const parsed = parseChapter(chapterPost("x".repeat(200), "y".repeat(400)));
  assert.equal(parsed.title.length, CHAPTER_TITLE_MAX);
  assert.equal(parsed.line.length, CHAPTER_LINE_MAX);
});

test("an ordinary DM update is not a chapter", () => {
  assert.equal(parseChapter("The bell tolls somewhere below."), null);
  assert.equal(parseChapter(CHAPTER), null);
  assert.equal(parseChapter(null), null);
});

test("the sky only gets a card when the time of day moves on", () => {
  assert.deepEqual(skyChapter("dusk", "night"), { time: "night", title: "Night falls" });
  assert.deepEqual(skyChapter("night", "dawn"), { time: "dawn", title: "Dawn breaks" });
  assert.equal(skyChapter(undefined, "night"), null, "the board's first look at the sky");
  assert.equal(skyChapter(null, "night"), null, "a sky set for the first time");
  assert.equal(skyChapter("night", "night"), null, "the weather changing alone");
  assert.equal(skyChapter("night", null), null, "the sky cleared");
});

test("the TV, the phones and the DM tools are wired up", async () => {
  const [app, html, css] = await Promise.all(["app.js", "index.html", "style.css"].map(name => readFile(new URL("../src/" + name, import.meta.url), "utf8")));
  for (const id of ["board-chapter", "board-chapter-kicker", "board-chapter-title", "board-chapter-line", "chapter-title", "chapter-line", "chapter-post", "chapter-status"]) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  assert.match(app, /chapter: "board-chapter"/, "the show queue knows the chapter box");
  assert.match(app, /\$\("board-chapter"\)\.hidden = (?:\$\("board-nemesis"\)\.hidden = )?true/, "and hides it between shows");
  assert.match(app, /chapter: \d{4}/, "the card has a running time");
  assert.match(app, /type: "chapter", kicker: "A new chapter"/, "a posted chapter rolls its card");
  assert.match(app, /chapter && !first && !board\.chapters\.has\(latest\.id\)/, "once per post, never on a fresh load");
  assert.match(app, /const chapter = !ended && latest \? parseChapter/, "a chapter already up on a fresh load is still noted, so an edit doesn't replay it");
  assert.match(app, /skyChapter\(board\.skyTime/, "the time of day moving on rolls a card");
  assert.match(app, /className = "story-chapter"/, "phones show a divider");
  assert.match(app, /backend\.postScene\(room, text\)[\s\S]{0,200}sync\(\)/, "the DM's button posts and syncs");
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.board-chapter[^}]*animation:none!important/, "Reduce Motion gets a still card");
});
