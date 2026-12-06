// A monk's bonus strike is limited: one a turn from Martial Arts, two with
// Flurry of Blows, none once the bonus action went elsewhere (Dec 6 game
// night: Brother Oslo made six Flurry strikes in one turn).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { sheets } from "../src/campaign.js";

const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
const source = app.match(/function bonusStrikeBlock\(index, attack\) \{[\s\S]*?\n\}/)[0];
const blockFor = (uses, features = []) => new Function("usesThisTurn", "featuresThisTurn", source + "; return bonusStrikeBlock;")(() => uses, () => features);
const strike = sheets["Brother Oslo"].attacks.find(attack => attack.name === "Extra unarmed strike");

test("Brother Oslo's extra strike counts against his turn", () => {
  assert.equal(strike.bonusStrike, "Flurry of Blows");
  assert.ok(!strike.free, "a free attack has no limit at all");
});

test("one bonus strike without Flurry of Blows, two with it, never more", () => {
  const fresh = { bonus: 0, lastBonus: "", strikes: 0 };
  assert.equal(blockFor(fresh)(0, strike), "");
  assert.match(blockFor({ bonus: 1, lastBonus: "Extra unarmed strike", strikes: 1 })(0, strike), /one bonus strike a turn/);
  // Flurry used (it takes the bonus action): two strikes.
  assert.equal(blockFor({ bonus: 1, lastBonus: "Flurry of Blows", strikes: 0 }, ["Flurry of Blows"])(0, strike), "");
  assert.equal(blockFor({ bonus: 1, lastBonus: "Flurry of Blows", strikes: 1 }, ["Flurry of Blows"])(0, strike), "");
  assert.match(blockFor({ bonus: 1, lastBonus: "Flurry of Blows", strikes: 2 }, ["Flurry of Blows"])(0, strike), /made both/);
  assert.match(blockFor({ bonus: 1, lastBonus: "Flurry of Blows", strikes: 6 }, ["Flurry of Blows"])(0, strike), /made both/);
  // The bonus action spent on something else: no bonus strike.
  assert.match(blockFor({ bonus: 1, lastBonus: "Patient Defense", strikes: 0 }, ["Patient Defense"])(0, strike), /already used your bonus action/);
});

test("each bonus strike is counted when it's made", () => {
  assert.match(app, /if \(attack\.bonusStrike\) \{\n\s+\/\/[^\n]+\n\s+Object\.assign\(uses, \{ strikes: \(uses\.strikes \?\? 0\) \+ 1 \}\);/);
  assert.match(app, /if \(attack\.bonusStrike\) return bonusStrikeBlock\(index, attack\);/);
});
