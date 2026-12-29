// 🛡️ A player's own hero sits at the top of every tab (crest, name, live HP
// and AC), and the TV's party strip wears the class crests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { crestFor, CREST_CLASSES } from "../src/gamenight.js";

const read = name => readFile(new URL("../src/" + name, import.meta.url), "utf8");

test("players see one hero; a new player and the DM still see every name", async () => {
  const app = await read("app.js");
  assert.match(app, /const show = Boolean\(member\) && !isHost && !boardMode && !\(firstSteps\.active && !firstSteps\.picked\);/);
  assert.match(app, /\$\("hp-badge"\)\.hidden = !ready \|\| isHost \|\| !\$\("hero-bar"\)\.hidden;/, "HP shows once, not twice");
  const css = await read("style.css");
  assert.match(css, /\.char-bar\.is-hero:not\(\.is-open\) :is\(\.chip-row,\.stands-link\)\{display:none\}/, "Switch brings back the names and the way to the stands");
});

test("the bar's buttons are buttons, with room to tap and words for a screen reader", async () => {
  const html = await read("index.html");
  assert.match(html, /<button id="hero-me" class="hero-me" type="button">/);
  assert.match(html, /<button id="hero-switch"[^>]*aria-expanded="false" aria-controls="char-chips">Switch<\/button>/);
  const css = await read("style.css");
  assert.match(css, /\.hero-me\{[^}]*min-height:50px/);
  assert.match(css, /\.hero-switch\{[^}]*min-height:44px/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.hero-bar\{animation:none!important\}/);
});

test("every crest the bar and the TV can ask for ships, with initials if one won't load", async () => {
  for (const name of [...CREST_CLASSES, crestFor({ role: "Wandering cook" })]) assert.match(await read("art/crests/" + name + ".svg"), /^<svg/);
  assert.match(await read("app.js"), /crest\.onerror = \(\) => crest\.replaceWith\(element\("span", "", initials\(member\.name\)\)\);/);
});

test("a double tap on the one-tap attack is one swing", async () => {
  assert.match(await read("app.js"), /if \(performance\.now\(\) - fastTapAt < 800\) return;\n    fastTapAt = performance\.now\(\);\n    go\(\);/);
});
