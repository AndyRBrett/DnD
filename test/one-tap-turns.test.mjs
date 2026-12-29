// One-tap attacks (drawAttack in src/app.js, laterOption in src/gamenight.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { laterOption } from "../src/gamenight.js";
import { sheets } from "../src/campaign.js";

const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const draw = app.slice(app.indexOf("function drawAttack()"), app.indexOf('$("attack-target").onchange'));
const option = name => Object.values(sheets).flatMap(sheet => sheet.attackOptions ?? []).find(entry => entry.name.startsWith(name));

test("only damage that's decided on a hit stops the one tap", () => {
  for (const name of ["Sneak Attack", "Contempt for the Weak", "Divine Smite (1st)"]) assert.equal(laterOption(option(name)), true, name);
  // These change the roll, last past the attack or are cast first: picked before it.
  for (const name of ["Reckless", "Berserk", "Dread Ambusher", "Hex", "Sacred Weapon", "Raging"]) assert.equal(laterOption(option(name)), false, name);
  assert.equal(laterOption(undefined), false);
});

test("each automatic step runs once, on the attack that asked for it", () => {
  assert.match(draw, /if \(!run \|\| run\.rolled\) return;\n\s+run\.rolled = true;/);
  assert.match(draw, /attackFlow\.fast !== run \|\| !\["hit", "rolled"\]\.includes\(attackFlow\.step\)\) return;/, "a new attack, a miss or a sent one is left alone");
  assert.match(draw, /attackFlow\.step === "damage" && !attackFlow\.fast\.sent\) \{\n\s+attackFlow\.fast\.sent = true;/);
  assert.match(draw, /if \(!later\.length\) goOn\(\);/);
  assert.match(app, /blastTold: false, ask: null, rolledAt: null, shared: null, fast: null \}\);/, "moving on ends it");
});

test("real dice and rolls with a choice to make are never rolled for the player", () => {
  assert.match(draw, /const canFast = !realDice\(\) &&/);
  const now = app.slice(app.indexOf("function rollNow("), app.indexOf('$("dice-fab").onclick'));
  assert.match(now, /dice\.locked \|\| realDice\(\)\) return false;/);
  assert.match(now, /dice-conditions[\s\S]*dice-inspire[\s\S]*dice-training/);
  assert.match(draw, /"One roll at a time · "/, "the old way stays");
});

test("once-a-turn extras are forgotten with the fight, so round 1 of the next one offers them again", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  assert.match(app, /function forgetTurns\(\) \{[^\n]*laterUsed\.clear\(\);/);
});
