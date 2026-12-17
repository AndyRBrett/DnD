// A TV that opens mid-fight reads the room's latest posts. The Momentum bar
// and tag teams must count only this fight's, never the last fight's hits
// (`fightPostsAfter` in src/gamenight.js, `currentFightPosts` in src/app.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fightPostsAfter, momentum, tagTeams } from "../src/gamenight.js";

const A = (id, name, text) => ({ id, name, text });
const party = ["Roan", "Theo"];
const room = [
  A(10, "Roan", "🎯 hit Ogre for 30 damage — Greatsword, critical · ✓ DM applied 💀"),
  A(11, "Theo", "🎯 hit Ogre for 9 damage — Dagger"),
  A(12, "Roan", "🎲 Insight: 14 (d20: 11 + 3)"),
  A(13, "Theo", "🎯 hit Goblin for 4 damage — Dagger")
];

test("only posts after the last fight ended count", () => {
  assert.deepEqual(fightPostsAfter(room, 12).map(action => action.id), [13]);
  assert.deepEqual(fightPostsAfter(room, "11").map(action => action.id), [12, 13]);
  // The last fight's crit and knockout no longer pin the bar.
  assert.ok(momentum(fightPostsAfter(room, 12), party).value < momentum(room, party).value);
  // Roan's hit on the Ogre last fight can't pair with this fight's first.
  assert.deepEqual(tagTeams(fightPostsAfter(room, 11), party), []);
  assert.equal(tagTeams(room, party).length, 1);
});

test("no fight has ended in this room: every post counts", () => {
  assert.equal(fightPostsAfter(room, null).length, 4);
  assert.equal(fightPostsAfter(room, undefined).length, 4);
  assert.equal(fightPostsAfter(room, 0).length, 4);
  assert.deepEqual(fightPostsAfter(null, 5), []);
});

test("Momentum and tag teams read the same fight posts", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const read = app.slice(app.indexOf("function currentFightPosts("), app.indexOf("function drawMomentum("));
  assert.match(read, /if \(board\.fightFrom != null\) return \[\];/);
  assert.match(read, /return fightPostsAfter\(state\.actions, state\.fightEnd\);/);
  assert.equal((app.match(/const posts = currentFightPosts\(\);/g) ?? []).length, 2);
});
