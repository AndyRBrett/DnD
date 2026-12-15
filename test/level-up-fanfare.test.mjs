// Level up on the TV: the hero card plays a level-up post
// (`parseLevelUp`, `levelUpShow` in src/gamenight.js; `showHero` in src/app.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseLevelUp, levelUpShow } from "../src/gamenight.js";

test("reads the post the level-up tool puts in the feed", () => {
  assert.deepEqual(parseLevelUp("⬆️ reaches level 5: Extra Attack; +9 max HP; Proficiency +3"), { level: 5, changes: ["Extra Attack", "+9 max HP", "Proficiency +3"] });
  assert.deepEqual(parseLevelUp("⬆️ reaches level 2"), { level: 2, changes: [] });
  assert.deepEqual(parseLevelUp("⬆️ reaches level 4: a; b; c; d").changes, ["a", "b", "c"]);
  assert.equal(parseLevelUp("⬆️ reaches level 1"), null);
  assert.equal(parseLevelUp("⬆️ reaches level 21"), null);
  assert.equal(parseLevelUp("I reach level 5"), null);
  assert.equal(parseLevelUp(""), null);
});

test("the card: the new level in the emblem, what changed under the name", () => {
  const item = levelUpShow({ name: "The White Wizard", role: "Elf Wizard 5 · Sage" }, parseLevelUp("⬆️ reaches level 5: Fireball; +6 max HP"));
  assert.equal(item.kicker, "Level up!");
  assert.equal(item.icon, "⬆️");
  assert.equal(item.variant, "level");
  assert.equal(item.initials, "5");
  assert.equal(item.role, "Elf Wizard 5 · Sage");
  assert.deepEqual(item.lines, ["Fireball", "+6 max HP"]);
  assert.equal(item.say, "White Wizard reaches level 5!");
  assert.deepEqual(levelUpShow({ name: "Roan" }, parseLevelUp("⬆️ reaches level 3")).lines, ["Now level 3"]);
  assert.equal(levelUpShow({ name: "Roan" }, parseLevelUp("⬆️ reaches level 3")).role, "Level 3");
  assert.equal(levelUpShow({ name: "" }, { level: 3, changes: [] }), null);
  assert.equal(levelUpShow({ name: "Roan" }, null), null);
});

test("the post the app makes is the one the TV reads, played once, text only", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
  assert.match(app, /tellTable\(index, "⬆️ reaches level " \+ draft\.level \+ \(draft\.changes\.length \? ": " \+ draft\.changes\.slice\(0, 3\)\.join\("; "\) : ""\)\)/);
  // In the big-moment loop, which skips posts the TV has already seen.
  const loop = app.slice(app.indexOf("if (board.seen.has(entry.id)) continue;"), app.indexOf("for (const entry of actions) board.seen.add(entry.id);"));
  assert.match(loop, /const levelUp = parseLevelUp\(entry\.raw\);/);
  assert.match(loop, /if \(show\) boardShow\(\{ type: "hero", \.\.\.show \}\);/);
  const show = app.slice(app.indexOf("function showHero("), app.indexOf("function showCredits("));
  assert.ok(!/innerHTML/.test(show));
  assert.match(show, /classList\.toggle\("is-level", item\.variant === "level"\)/);
  assert.match(show, /\(item\.icon \?\? "⚔️"\) \+ " " \+ item\.kicker/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^{}]*\.board-hero\.is-level \.hero-emblem[,{][^}]*animation:none\}/);
});
