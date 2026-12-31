// Roll call on the TV: a hero's entrance when their phone joins
// (`rollCallNew`, `heroEntrance` in src/gamenight.js; `showHero` in src/app.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { rollCallNew, heroEntrance, crestFor, CREST_CLASSES } from "../src/gamenight.js";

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

test("the TV plays it out of a fight or while one waits, never for who's already here, text only", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../src/index.html", import.meta.url), "utf8");
  assert.match(app, /if \(!board\.here \|\| first\) board\.here = new Set\(rollCallNew\(new Set\(\), hereNow, state\.party\.length\)\);/);
  assert.match(app, /const entrance = \(!combat \|\| heldNow\(\)\) && !ended \? heroEntrance\(/);
  assert.match(app, /hero: "board-hero"(?:, nemesis: "board-nemesis")? \}\[item\.type\]/);
  const show = app.slice(app.indexOf("function showHero("), app.indexOf("function showCredits("));
  assert.ok(show.length > 100 && !/innerHTML/.test(show));
  assert.match(html, /id="board-hero" class="board-hero" hidden/);
});

test("each hero enters under Dot's crest for their class, the adventurer's when none is known", () => {
  assert.equal(heroEntrance({ name: "The White Wizard", role: "Elf Wizard 7 · Sage" }).crest, "wizard");
  assert.equal(crestFor({ role: "Half-Orc Fighter 3 / Rogue 2" }), "fighter");
  assert.equal(crestFor({ role: "Tiefling Warlock 5 · Haunted One" }), "warlock");
  assert.equal(crestFor({ role: "Blood Hunter 4" }), "adventurer");
  assert.equal(crestFor({}), "adventurer");
  // A class word in the name alone doesn't count: only the role says the class.
  assert.equal(crestFor({ name: "Rogue One", role: "Human Cleric 2" }), "cleric");
  for (const name of [...CREST_CLASSES, "adventurer"]) {
    const svg = readFileSync(new URL("../src/art/crests/" + name + ".svg", import.meta.url), "utf8");
    assert.match(svg, /^<svg [^>]*viewBox="0 0 192 192"/);
    assert.ok(!/<script|href|on[a-z]+=|<foreignObject|<image/i.test(svg), name + " crest is plain shapes");
  }
  assert.ok(existsSync(new URL("../src/art/roll-call-sweep.webm", import.meta.url)));
  assert.ok(existsSync(new URL("../src/art/roll-call-sting.mp3", import.meta.url)));
});

test("the TV shows the crest, the sweep only with motion, and the sting only with sound already unlocked", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../src/index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
  const show = app.slice(app.indexOf("function showHero("), app.indexOf("function showCredits("));
  assert.match(show, /crest\.src = "art\/crests\/" \+ encodeURIComponent\(item\.crest\) \+ "\.svg";/);
  assert.match(show, /crest\.onerror = \(\) => \{ if \(board\.show === item\) \{ \$\("board-hero"\)\.classList\.remove\("is-crest"\); emblem\.textContent = item\.initials; \} \};/);
  assert.match(show, /if \(!item\.crest \|\| matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches/);
  assert.match(show, /if \(boardSoundOn\(\) && !\(item\.crest && rollCallSting\(item\)\)( && [^;]*)?\) boom\(\);/);
  assert.match(show, /if \(!ctx \|\| ctx\.state !== "running"\) return false;/);
  assert.match(html, /<video id="board-hero-sweep" class="hero-sweep" muted playsinline preload="none" aria-hidden="true" hidden><\/video>/);
  assert.match(css, /\.hero-sweep\{[^}]*mix-blend-mode:screen;pointer-events:none\}/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.hero-sweep\{display:none\}\}/);
  // The local server serves the art too.
  const build = readFileSync(new URL("../scripts/build.mjs", import.meta.url), "utf8");
  assert.match(build, /binary\("art\/crests", "\.svg"\)/);
});
