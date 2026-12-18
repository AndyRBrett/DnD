// ⚖️ Momentum: the TV's tug-of-war bar in a fight, read from the fight's posts.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { momentum, momentumPull, momentumSurge, momentumPercent, MOMENTUM_MAX, MOMENTUM_SURGE, MOMENTUM_REARM } from "../src/gamenight.js";

const names = ["Mira", "Ash"];
const post = (name, text) => ({ name, text });

test("each post pulls the right way", () => {
  assert.equal(momentumPull("🎯 hit Goblin for 7 damage"), 1);
  assert.equal(momentumPull("🎯 hit Ogre for 22 damage — with Greataxe, critical · ✓ DM applied 💀"), 6, "a big crit that knocks it out");
  assert.equal(momentumPull("🎯 hit Goblin for 7 damage · ✓ DM dismissed"), 0, "a dismissed hit doesn't count");
  assert.equal(momentumPull("🎯 missed Goblin with Dagger (natural 1)"), -3);
  assert.ok(momentumPull("🎯 missed Goblin with Dagger") < 0);
  assert.equal(momentumPull("💚 heals Ash for 9 HP (Cure Wounds)"), 1);
  assert.equal(momentumPull("💚 regains 7 HP (Second Wind)"), 1, "a hero's own healing counts too");
  assert.equal(momentumPull("🩸 takes 6 damage"), -1);
  assert.equal(momentumPull("🩸 takes 18 damage"), -2);
  assert.ok(momentumPull("💀 took 7 damage while down: a death save failure (1 ✗)") < 0);
  assert.equal(momentumPull("💀 death save 20: natural 20 — back up with 1 HP!"), 3);
  assert.equal(momentumPull("🎲 Perception: 25 (d20: 20 + 5)"), 2);
  assert.equal(momentumPull("🎲 Perception: 2 (d20: 1 + 1)"), -2);
  assert.equal(momentumPull("🎲 Damage: 8 (1d8: 8)"), 0);
  assert.equal(momentumPull("Hello table"), 0);
});
test("only the party's posts move it, and quiet posts don't count as moves", () => {
  assert.deepEqual(momentum([post("Ogre", "🎯 hit Mira for 30 damage"), post("Mira", "hi")], names), { value: 0, moves: 0 });
  const { value, moves } = momentum([post("Mira", "🎯 hit Goblin for 7 damage"), post("Ash", "🩸 takes 6 damage")], names);
  assert.equal(moves, 2);
  assert.ok(Math.abs(value - -0.2) < 1e-9, "1 × 0.85 − 1");
});
test("older swings fade and the knob stays on the bar", () => {
  const crits = Array.from({ length: 12 }, () => post("Mira", "🎯 hit Ogre for 22 damage — critical · ✓ DM applied 💀"));
  assert.equal(momentum(crits, names).value, MOMENTUM_MAX);
  const turned = [...crits, ...Array.from({ length: 8 }, () => post("Ash", "🩸 takes 20 damage"))];
  assert.ok(momentum(turned, names).value < 0, "a run of heavy hits on the party turns the tide");
  assert.equal(momentum(Array.from({ length: 30 }, () => post("Ash", "🩸 takes 20 damage")), names).value, -MOMENTUM_MAX);
});
test("surges call once per end, and re-arm back near the middle", () => {
  let armed = true;
  let step = momentumSurge(MOMENTUM_SURGE, armed);
  assert.equal(step.surge, "party"); armed = step.armed;
  step = momentumSurge(MOMENTUM_MAX, armed);
  assert.equal(step.surge, null, "still up there: no second call"); armed = step.armed;
  step = momentumSurge(MOMENTUM_REARM + 1, armed);
  assert.equal(step.surge, null); assert.equal(step.armed, false);
  step = momentumSurge(MOMENTUM_REARM, step.armed);
  assert.equal(step.armed, true, "back toward the middle re-arms");
  assert.equal(momentumSurge(-MOMENTUM_SURGE, true).surge, "foes");
});
test("the knob's place on the bar", () => {
  assert.equal(momentumPercent(0), 50);
  assert.equal(momentumPercent(MOMENTUM_MAX), 100);
  assert.equal(momentumPercent(-MOMENTUM_MAX), 0);
  assert.equal(momentumPercent(99), 100);
  assert.equal(momentumPercent("x"), 50);
});
test("TV wiring: the bar reads the fight's posts and calls a surge once", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../src/style.css", import.meta.url), "utf8");
  assert.match(html, /id="board-momentum" class="board-momentum" hidden role="img" aria-label="Momentum"/);
  assert.match(app, /\n  drawMomentum\(combat, first\);\n/);
  const fn = app.slice(app.indexOf("function drawMomentum("), app.indexOf("function keepFightPosts("));
  assert.match(fn, /if \(!combat\) \{ bar\.hidden = true; board\.momentumArmed = true; board\.momentumPin = null; return; \}/, "hidden and re-armed out of a fight");
  assert.match(fn, /const posts = currentFightPosts\(\);/, "reads this fight's posts only (see fight-start.test.mjs)");
  assert.match(app, /function currentFightPosts\(\) \{\n  if \(board\.fightLog\?\.size\)/, "the whole fight when the TV saw it begin");
  assert.match(fn, /if \(surge && !first\) boardFlash\(/, "a TV opening mid-surge doesn't call it");
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.mom-fill,\.mom-knob\{transition:none\}/);
});

test("⏳ a side that holds the knob pinned into a third round gets a quiet tag", async () => {
  const { momentumPin, momentumHeld, MOMENTUM_SURGE } = await import("../src/gamenight.js");
  let pin = momentumPin(null, MOMENTUM_SURGE, 2);
  assert.deepEqual(pin, { side: "party", since: 2 });
  assert.equal(momentumHeld(pin, 2), "");
  pin = momentumPin(pin, 9.5, 3);
  assert.equal(momentumHeld(pin, 3), "", "two rounds isn't the tag yet");
  pin = momentumPin(pin, 10, 4);
  assert.equal(momentumHeld(pin, 4), "3 rounds");
  assert.equal(momentumHeld(momentumPin(pin, 9, 5), 5), "4 rounds", "it counts up");
  assert.equal(momentumPin(pin, 7.9, 5), null, "leaving the end drops it");
  const flipped = momentumPin(pin, -MOMENTUM_SURGE, 5);
  assert.deepEqual(flipped, { side: "foes", since: 5 }, "the other side starts its own count");
  assert.equal(momentumPin(null, 10, 0), null, "no round, no count");
  assert.equal(momentumHeld(null, 9), "");
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const draw = app.slice(app.indexOf("function drawMomentum("), app.indexOf("function drawTagTeams("));
  assert.match(draw, /board\.momentumPin = momentumPin\(board\.momentumPin, value, round\);/);
  assert.match(draw, /tag\.textContent = held;/);
  assert.ok(!/boardFlash\([^)]*held/.test(draw), "quiet: no flash");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  assert.match(html, /<span id="board-momentum-held" class="mom-held" hidden><\/span>/);
});
