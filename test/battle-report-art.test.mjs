// Dot's battle report art (Dec 16): the victory crest behind the title of a
// won fight, the MVP crown glint (a still crown under Reduce Motion), and a
// four-second victory sting only for a won fight.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const FILES = ["victory-crest.svg", "mvp-crown-loop.webm", "mvp-crown-static.png", "victory-sting.mp3"];

test("the battle report art is in the app and bundled for the local server", async () => {
  for (const name of FILES) assert.ok(existsSync(new URL("../src/art/battle-report/" + name, import.meta.url)), name);
  const svg = await read("src/art/battle-report/victory-crest.svg");
  assert.doesNotMatch(svg, /<script|\bhref=|\son[a-z]+=|foreignObject|<image/i, "the crest is plain shapes");
  const build = await read("scripts/build.mjs");
  assert.match(build, /\[".svg", ".webm", ".png", ".mp3"\]\.map\(extension => binary\("art\/battle-report", extension\)\)/);
});

test("the report shows the crest only for a victory, and the crown only with an MVP", async () => {
  const html = await read("src/index.html");
  assert.match(html, /<div class="report-banner">\s*<img id="board-report-crest" class="report-crest" alt="" aria-hidden="true" hidden>\s*<p id="board-report-title"/);
  assert.match(html, /<div id="board-report-crown" class="report-crown" aria-hidden="true" hidden><\/div>\s*<p id="board-report-mvp"/);
  const app = await read("src/app.js");
  const show = app.slice(app.indexOf("function showReport(item)"), app.indexOf("// A hero's entrance"));
  assert.match(show, /const won = item\.title === "Victory";/);
  assert.match(show, /crest\.hidden = !won;/);
  assert.match(show, /if \(boardSoundOn\(\) && !\(won && playSting\("art\/battle-report\/victory-sting\.mp3", item, 0\.8, SOUNDS\.gold\)\)\) SOUNDS\.gold\(\);/);
  assert.match(show, /crown\.hidden = !item\.mvp;/);
  assert.match(show, /prefers-reduced-motion: reduce\)"\)\.matches \|\| !probe\.canPlayType\('video\/webm; codecs="vp9"'\)\) \{ still\(\); return; \}/);
  assert.match(show, /probe\.onerror = \(\) => \{ if \(board\.show === item\) still\(\); \};/);
  const css = await read("src/style.css");
  assert.match(css, /\.report-lines,\.report-crest,\.report-crown\{animation:none!important\}/);
  // A 720p TV with five bars still fits: the crest is drawn behind the title,
  // sized off it, and the crown is bounded by the screen's height.
  assert.match(css, /\.report-crest\{position:absolute;[^}]*height:2\.2em;/);
  assert.match(css, /\.report-banner\{position:relative;[^}]*font-size:clamp\(2\.4rem,6vw,6rem\);padding-block:\.45em\}/);
  assert.match(css, /\.report-crown\{width:clamp\(3rem,min\(9vw,9vh\),9rem\)/);
});

test("stings share one player: only once unlocked, only while their show is up", async () => {
  const app = await read("src/app.js");
  const sting = app.slice(app.indexOf("function playSting("), app.indexOf("// The end credits:"));
  assert.match(sting, /if \(!ctx \|\| ctx\.state !== "running"\) return false;/);
  assert.match(sting, /if \(board\.show !== item\) return;/);
  assert.match(sting, /stingBuffers\.set\(url, buffer\)/);
  assert.match(app, /function rollCallSting\(item\) \{\n  return playSting\("art\/roll-call-sting\.mp3", item, 0\.8\);/);
});
