// Finishing blow on the TV: a boss or the last enemy going down plays on the
// hero card (`newlyDown`, `finalBlow`, `finishingBlows` in src/gamenight.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newlyDown, finalBlow, finishingBlows } from "../src/gamenight.js";

const foe = (id, name, status) => ({ id, name, status });
const hit = (name, text) => ({ name, text });

test("only enemies newly down", () => {
  const seen = new Set(["a"]);
  assert.deepEqual(newlyDown([foe("a", "Goblin 1", "down"), foe("b", "Goblin 2", "down"), foe("c", "Ogre", "ok")], seen).map(e => e.id), ["b"]);
  assert.deepEqual(newlyDown(null, seen), []);
});

test("the final blow is the newest hit on that enemy", () => {
  const actions = [hit("Mira", "🎯 hit Ogre for 9 damage — 17 to hit"), hit("Roan", "🎯 hit Goblin 1 for 4 damage"), hit("The White Wizard", "🎯 hit Ogre for 14 damage — critical hit")];
  assert.deepEqual(finalBlow("Ogre", actions), { who: "The White Wizard", amount: 14, crit: true });
  assert.deepEqual(finalBlow("the ogre", actions).amount, 14);
  assert.equal(finalBlow("Dragon", actions), null);
});

test("a boss going down mid-fight plays; an ordinary foe doesn't", () => {
  const actions = [hit("Mira", "🎯 hit Grax the Cruel for 11 damage")];
  const seen = new Set();
  const shows = finishingBlows([foe("g", "Grax the Cruel", "down"), foe("o", "Orc 1", "ok"), foe("p", "Orc 2", "ok")], seen, actions, ["Grax the Cruel"]);
  assert.equal(shows.length, 1);
  assert.equal(shows[0].kicker, "Boss down!");
  assert.equal(shows[0].variant, "down");
  assert.equal(shows[0].initials, "☠");
  assert.equal(shows[0].role, "Final blow: Mira · 11 damage");
  assert.deepEqual(shows[0].lines, ["2 enemies still standing"]);
  assert.equal(shows[0].say, "Grax the Cruel is down! Final blow, Mira.");
  assert.deepEqual(finishingBlows([foe("o", "Orc 1", "down"), foe("p", "Orc 2", "ok")], new Set(), actions, ["Grax the Cruel"]), []);
});

test("numbered copies of a boss count by their base name", () => {
  const shows = finishingBlows([foe("x", "Ogre Chief 2", "down"), foe("y", "Ogre Chief 1", "ok")], new Set(), [], ["Ogre Chief"]);
  assert.equal(shows.length, 1);
  assert.equal(shows[0].role, "Defeated");
  assert.deepEqual(shows[0].lines, ["1 enemy still standing"]);
});

test("the last enemy down is the victory, and a boss last is one card", () => {
  const actions = [hit("Roan", "🎯 hit Orc 2 for 6 damage")];
  const won = finishingBlows([foe("o", "Orc 1", "down"), foe("p", "Orc 2", "down")], new Set(["o"]), actions);
  assert.equal(won.length, 1);
  assert.equal(won[0].kicker, "Victory!");
  assert.deepEqual(won[0].lines, ["The last enemy falls"]);
  const boss = finishingBlows([foe("g", "Grax", "down")], new Set(), [], ["Grax"]);
  assert.equal(boss.length, 1);
  assert.equal(boss[0].kicker, "Victory!");
  assert.deepEqual(boss[0].lines, ["The last enemy falls, and it was the boss"]);
  assert.deepEqual(finishingBlows([], new Set(), []), []);
});

test("the TV plays it from the fight's own state, text only, never on a fresh load", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
  assert.match(app, /if \(!board\.down \|\| first \|\| !board\.combat\) board\.down = new Set\(newlyDown\(foes, new Set\(\)\)\.map\(enemy => enemy\.id\)\);/);
  assert.match(app, /for \(const show of ended \? \[\] : finishingBlows\(foes, board\.down, state\.actions \?\? \[\], bosses\)\) boardShow\(\{ type: "hero", \.\.\.show \}\);/);
  assert.match(app, /filter\(scene => !sceneAudience\(scene\.text\)\)\.map\(scene => parseBoss\(sceneText\(scene\)\)\?\.name\)/);
  const show = app.slice(app.indexOf("function showHero("), app.indexOf("function showCredits("));
  assert.ok(!/innerHTML/.test(show));
  assert.match(show, /classList\.toggle\("is-down", item\.variant === "down"\)/);
  assert.match(css, /\.board-hero\.is-down \.hero-emblem\{animation:none\}/);
});
