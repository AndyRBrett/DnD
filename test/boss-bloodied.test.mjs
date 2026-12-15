// Boss bloodied on the TV: the first time a boss drops to half its hit points
// the hero card marks it (`bossBloodied` in src/gamenight.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bossBloodied } from "../src/gamenight.js";

const foe = (id, name, status) => ({ id, name, status });
let nextId = 1;
// A hit the DM applied that took the boss past half carries 🩸 (mark "" for one that didn't).
const hit = (name, text, how = "applied", mark = "🩸") => ({ id: nextId++, name, text: text + (how ? " · ✓ DM " + how + (how === "applied" && mark ? " " + mark : "") : "") });

test("a boss bloodied plays once, naming whose applied hit drew the blood", () => {
  const actions = [hit("Mira", "🎯 hit Grax the Cruel for 12 damage — critical hit"), hit("Roan", "🎯 hit Grax the Cruel for 30 damage", null)];
  const shows = bossBloodied([foe("g", "Grax the Cruel", "bloodied"), foe("o", "Orc 1", "ok")], new Set(), actions, ["Grax the Cruel"]);
  assert.equal(shows.length, 1);
  assert.equal(shows[0].kicker, "Bloodied!");
  assert.equal(shows[0].variant, "blood");
  assert.equal(shows[0].icon, "🩸");
  assert.equal(shows[0].role, "Drawn by Mira · 12 damage · critical!");
  assert.deepEqual(shows[0].lines, ["Half its strength is gone"]);
  assert.equal(shows[0].say, "Grax the Cruel is bloodied! Mira drew the blood.");
  assert.deepEqual(bossBloodied([foe("g", "Grax the Cruel", "bloodied")], new Set(["g"]), actions, ["Grax the Cruel"]), []);
});

test("only bosses, only bloodied, and no attribution without an applied hit", () => {
  assert.deepEqual(bossBloodied([foe("o", "Orc 1", "bloodied")], new Set(), [], ["Grax"]), []);
  assert.deepEqual(bossBloodied([foe("g", "Grax", "down")], new Set(), [], ["Grax"]), []);
  assert.deepEqual(bossBloodied([foe("g", "Grax", "bloodied")], new Set(), [], []), []);
  const shows = bossBloodied([foe("g", "Ogre Chief 2", "bloodied")], new Set(), [hit("Kael", "🎯 hit Ogre Chief 2 for 9 damage", "dismissed")], ["Ogre Chief"]);
  assert.equal(shows[0].role, "The tide is turning");
  assert.equal(shows[0].say, "Ogre Chief 2 is bloodied!");
});

test("a manual HP drop never credits an old hit", () => {
  const old = hit("Mira", "🎯 hit Grax for 8 damage");
  const t = 500000;
  const shows = bossBloodied([foe("g", "Grax", "bloodied")], new Set(), [old], ["Grax"], new Map([[String(old.id), t - 60000]]), t);
  assert.equal(shows[0].role, "The tide is turning");
  assert.equal(shows[0].say, "Grax is bloodied!");
  const fresh = bossBloodied([foe("g", "Grax", "bloodied")], new Set(), [old], ["Grax"], new Map([[String(old.id), t - 1500]]), t);
  assert.equal(fresh[0].role, "Drawn by Mira · 8 damage");
});

test("the TV notes who was already hurt on a fresh load, and styles it text only", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
  assert.match(app, /board\.blood = new Set\(foes\.filter\(enemy => enemy\?\.status && enemy\.status !== "ok"\)\.map\(enemy => enemy\.id\)\);/);
  assert.match(app, /for \(const show of ended \? \[\] : bossBloodied\(foes, board\.blood, state\.actions \?\? \[\], bosses, board\.appliedAt, now\)\) boardShow\(\{ type: "hero", \.\.\.show \}\);/);
  assert.match(app, /classList\.toggle\("is-blood", item\.variant === "blood"\)/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^{}]*\.board-hero\.is-blood \.hero-emblem\{animation:none\}/);
});

test("a manual HP edit right after a small hit never credits that hit", () => {
  const t = 800000;
  // Roan's 2-damage hit was applied a second ago, then the DM dropped Grax
  // past half by hand: Roan's hit didn't draw the blood.
  const small = hit("Roan", "🎯 hit Grax for 2 damage", "applied", "");
  const shows = bossBloodied([foe("g", "Grax", "bloodied")], new Set(), [small], ["Grax"], new Map([[String(small.id), t - 1000]]), t);
  assert.equal(shows[0].role, "The tide is turning");
  // A killing blow (💀) isn't the hit that bloodied it.
  const kill = hit("Kael", "🎯 hit Grax for 40 damage", "applied", "💀");
  assert.equal(bossBloodied([foe("g", "Grax", "bloodied")], new Set(), [kill], ["Grax"])[0].role, "The tide is turning");
  // The hit that crossed half, marked 🩸, gets it even with a newer small hit after it.
  const cross = hit("Mira", "🎯 hit Grax for 14 damage", "applied", "🩸");
  const later = hit("Roan", "🎯 hit Grax for 1 damage", "applied", "");
  const seen = new Map([[String(cross.id), t - 1500], [String(later.id), t - 500]]);
  assert.equal(bossBloodied([foe("g", "Grax", "bloodied")], new Set(), [cross, later], ["Grax"], seen, t)[0].role, "Drawn by Mira · 14 damage");
});
