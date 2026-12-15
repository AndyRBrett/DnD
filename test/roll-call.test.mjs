// Roll call on the TV: a hero's entrance when their phone joins
// (`rollCallNew`, `heroEntrance` in src/gamenight.js; `showHero` in src/app.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rollCallNew, heroEntrance } from "../src/gamenight.js";

test("only phones newly at the table, each once, real characters only", () => {
  const seen = new Set([0]);
  assert.deepEqual(rollCallNew(seen, [{ character: 0, seconds: 5 }, { character: 2, seconds: 3 }, { character: 2, seconds: 1 }, { character: 7, seconds: 1 }, { character: 1, seconds: 100 }, { character: "x" }], 3), [2]);
  assert.deepEqual(rollCallNew(new Set(), null, 3), []);
});

test("the entrance: name, emblem, class and what they're known for", () => {
  const item = heroEntrance({ name: "The White Wizard", role: "Elf Wizard 7 · Sage" }, { title: "Curse of the Bell" });
  assert.equal(item.kicker, "Now entering");
  assert.equal(item.name, "The White Wizard");
  assert.equal(item.initials, "WW");
  assert.equal(item.role, "Elf Wizard 7 · Sage");
  assert.deepEqual(item.lines, []);
  assert.equal(item.say, "Now entering: White Wizard!");
  assert.equal(heroEntrance({ name: "Roan" }).initials, "RO");
  assert.equal(heroEntrance({ name: "" }), null);
});

test("the TV plays it out of a fight, never for who's already here, text only", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../src/index.html", import.meta.url), "utf8");
  assert.match(app, /if \(!board\.here \|\| first\) board\.here = new Set\(rollCallNew\(new Set\(\), hereNow, state\.party\.length\)\);/);
  assert.match(app, /const entrance = !combat && !ended \? heroEntrance\(/);
  assert.match(app, /hero: "board-hero" \}\[item\.type\]/);
  const show = app.slice(app.indexOf("function showHero("), app.indexOf("function showCredits("));
  assert.ok(show.length > 100 && !/innerHTML/.test(show));
  assert.match(html, /id="board-hero" class="board-hero" hidden/);
});
