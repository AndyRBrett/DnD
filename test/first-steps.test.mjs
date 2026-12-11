// Muse's guided first character: a phone at its first table is walked
// through picking who it plays, that character's first moves and how a
// turn works, and it claims no seat until it picks.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { seatsFor, firstMoves } from "../src/gamenight.js";

test("seats say which characters another phone is on", () => {
  const party = [{ name: "The Rogue", role: "Halfling rogue" }, { name: "Mira", role: "Wood elf ranger" }, { name: "" }];
  assert.deepEqual(seatsFor(party, [{ character: 1, seconds: 12 }]), [
    { index: 0, name: "The Rogue", role: "Halfling rogue", taken: false },
    { index: 1, name: "Mira", role: "Wood elf ranger", taken: true }
  ]);
  assert.equal(seatsFor(party, undefined).every(seat => !seat.taken), true);
  assert.deepEqual(seatsFor(null, []), []);
});

test("first moves are the ability names, three at most", () => {
  assert.deepEqual(firstMoves(["Longbow — 1d8+3 piercing", "Hunter's Mark — bonus action", "Longbow — again", "Dash", "Hide"]), ["Longbow", "Hunter's Mark", "Dash"]);
  assert.deepEqual(firstMoves([]), []);
  assert.deepEqual(firstMoves(null), []);
});

test("the Scene tab opens on the steps for a phone's first table only", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  const scene = html.slice(html.indexOf('data-panel="scene"'));
  assert.ok(scene.indexOf('id="first-steps"') < scene.indexOf('id="catch-up"'), "first on the Scene tab");
  for (const id of ["first-steps-seats", "first-steps-moves", "first-steps-done", "first-steps-skip"]) assert.match(html, new RegExp('id="' + id + '"'));
  // Only a phone that has never picked or opened anything, and never the DM or the TV.
  assert.match(app, /active: storage\.get\(FIRST_STEPS\) === null && storage\.get\("dnd-character"\) === null && storage\.get\("dnd-tab"\) === null/);
  assert.ok(app.indexOf("const firstSteps = ") < app.indexOf("function showOptions()"), "read before anything stores a pick");
  const draw = app.slice(app.indexOf("function drawFirstSteps()"), app.indexOf("function endFirstSteps()"));
  assert.match(draw, /firstSteps\.active && !isHost && !boardMode && !ended/);
  assert.doesNotMatch(draw, /backend\.|dmAsk|askClaude/, "no Claude call");
  // Every seat taken points at the DM's one-tap mid-game add (#168).
  assert.match(draw, /Add a character mid-game/);
  // The seat buttons are only replaced when a seat changes (focus survives the refresh).
  assert.match(draw, /if \(\$\("first-steps-seats"\)\.dataset\.key !== key\)/);
  assert.match(html, /<summary>➕ Add a character mid-game<\/summary>/);
  // No seat is claimed before the pick; done is remembered for good.
  assert.match(app, /if \(firstSteps\.active && !firstSteps\.picked\) return; \/\/ a new player hasn't picked yet/);
  assert.match(app, /storage\.set\(FIRST_STEPS, "done"\)/);
  assert.match(app, /chip\.onclick = \(\) => \{\n      firstSteps\.picked = true;/);
});
