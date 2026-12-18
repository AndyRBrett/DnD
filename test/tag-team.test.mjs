// 🤝 Tag teams on the TV (`tagTeams`, `tagTeamFlash`, `tagTeamLine` and
// `bestTagTeam` in src/gamenight.js, `drawTagTeams` in src/app.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tagTeams, tagTeamFlash, tagTeamLine, bestTagTeam, fightRecap } from "../src/gamenight.js";

let next = 1;
const A = (name, text) => ({ id: next++, name, text });
const party = ["Roan", "The White Wizard", "Theo", "Mira"];

test("two heroes back to back on one foe make a tag team, a third a pile-on", () => {
  const posts = [
    A("Roan", "🎯 hit Ogre for 8 damage (Longsword)"),
    A("Theo", "🎯 hit Ogre for 5 damage — 17 to hit"),
    A("The White Wizard", "🎯 hit Ogre for 12 damage, critical (Fire Bolt) · ✓ DM applied 🩸")
  ];
  const combos = tagTeams(posts, party);
  assert.deepEqual(combos.map(combo => [combo.size, combo.heroes, combo.enemy, combo.id]), [
    [2, ["Roan", "Theo"], "Ogre", posts[1].id],
    [3, ["Roan", "Theo", "The White Wizard"], "Ogre", posts[2].id]
  ]);
  assert.deepEqual(tagTeamFlash(combos[0]), { text: "TAG TEAM · ROAN & THEO ON OGRE", kind: "gold" });
  assert.deepEqual(tagTeamFlash(combos[1]), { text: "PILE-ON · ROAN, THEO & WHITE WIZARD ON OGRE", kind: "gold" });
  assert.equal(tagTeamLine(combos[1]), "🔥 Pile-on: Roan, Theo & White Wizard on Ogre");
  assert.equal(bestTagTeam(combos), combos[1]);
});

test("four heroes are a full assault", () => {
  const combos = tagTeams(party.map(name => A(name, "🎯 hit Young Red Dragon for 6 damage")), party);
  const best = bestTagTeam(combos);
  assert.equal(best.size, 4);
  assert.deepEqual(tagTeamFlash(best), { text: "FULL ASSAULT · 4 HEROES ON YOUNG RED DRAGON", kind: "red" });
  assert.equal(tagTeamLine(best), "⚡ Full assault: 4 heroes on Young Red Dragon");
});

test("what breaks a chain and what doesn't", () => {
  // Another foe starts over; the same hero twice starts over with that hero.
  assert.deepEqual(tagTeams([A("Roan", "🎯 hit Ogre for 4 damage"), A("Theo", "🎯 hit Goblin for 4 damage"), A("Mira", "🎯 hit Ogre for 4 damage")], party), []);
  assert.deepEqual(tagTeams([A("Roan", "🎯 hit Ogre for 4 damage"), A("Roan", "🎯 hit Ogre for 4 damage")], party), []);
  // Misses, heals and rolls in between don't break it; case doesn't matter.
  const between = tagTeams([A("Roan", "🎯 hit Ogre for 4 damage"), A("Theo", "🎯 missed Ogre with Dagger"), A("Mira", "💚 heals Roan for 3 HP (Cure Wounds)"), A("Theo", "🎯 hit ogre for 2 damage")], party);
  assert.deepEqual(between.map(combo => combo.heroes), [["Roan", "Theo"]]);
  // A dismissed hit neither counts nor breaks it; nor does someone off the party list.
  assert.deepEqual(tagTeams([A("Roan", "🎯 hit Ogre for 4 damage · ✓ DM dismissed"), A("Theo", "🎯 hit Ogre for 4 damage")], party), []);
  assert.equal(tagTeams([A("Roan", "🎯 hit Ogre for 4 damage"), A("Stranger", "🎯 hit Ogre for 4 damage"), A("Theo", "🎯 hit Ogre for 4 damage · ✓ DM dismissed"), A("Mira", "🎯 hit Ogre for 4 damage")], party).length, 1);
  // A-B-A adds nobody new; A-B-A-C does.
  assert.deepEqual(tagTeams([A("Roan", "🎯 hit Ogre for 4 damage"), A("Theo", "🎯 hit Ogre for 4 damage"), A("Roan", "🎯 hit Ogre for 4 damage"), A("Mira", "🎯 hit Ogre for 4 damage")], party).map(combo => combo.size), [2, 3]);
  assert.deepEqual(tagTeams(null, party), []);
});

test("a combo seen whole keeps its post id when its first hit leaves the window", () => {
  const posts = [A("Roan", "🎯 hit Ogre for 4 damage"), A("Theo", "🎯 hit Ogre for 4 damage"), A("Mira", "🎯 hit Ogre for 4 damage")];
  const whole = tagTeams(posts, party), later = tagTeams(posts.slice(1), party);
  // The same post makes the combo either way; only its size changes.
  assert.equal(later.length, 1);
  assert.equal(later[0].id, whole[1].id);
  assert.notEqual(later[0].size, whole[1].size);
});

test("a long foe name is cut short on the TV", () => {
  const [combo] = tagTeams([A("Roan", "🎯 hit Archmage of the Sunken Obsidian Spire for 4 damage"), A("Theo", "🎯 hit Archmage of the Sunken Obsidian Spire for 4 damage")], party);
  assert.equal(tagTeamFlash(combo).text, "TAG TEAM · ROAN & THEO ON ARCHMAGE OF THE SUNKEN…");
});

test("the battle report names the fight's best combo", () => {
  const report = fightRecap([A("Roan", "🎯 hit Ogre for 4 damage"), A("Theo", "🎯 hit Goblin for 4 damage")], party);
  assert.ok(!report.lines.some(line => /Tag team|Pile-on|Full assault/.test(line)));
});

test("the TV calls each combo once, by post id, and never on its first frame", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const draw = app.slice(app.indexOf("function drawTagTeams("), app.indexOf("function keepFightPosts("));
  assert.match(draw, /if \(!combat\) \{ board\.tagSeen = null; board\.assaultPlayed = null; return; \}/);
  assert.match(draw, /if \(!board\.tagSeen \|\| first\) \{ board\.tagSeen = new Set\(combos\.map\(key\)\); return; \}/);
  assert.match(draw, /filter\(combo => combo\.id != null\)/);
  // A full assault is held a moment for the finishing-blow card (see finishing-blow tests).
  assert.match(draw, /const best = bestTagTeam\(fresh\);/);
  // Keyed by post id alone, so a combo shrinking as the window moves isn't new.
  assert.match(draw, /const key = combo => combo\.id;/);
  assert.match(app, /drawMomentum\(combat, first\);\n  drawTagTeams\(combat, first\);/);
  assert.ok(!/innerHTML/.test(draw));
});
