import assert from "node:assert/strict";
import test from "node:test";
import { blastOf, blastSquares, blastLine, blastVictims, parseBlast } from "../src/gamenight.js";
import { sheets, heroes, party } from "../src/campaign.js";
import { sheetNames } from "../src/encounter.js";

const has = (cells, x, y) => cells.some(cell => cell[0] === x && cell[1] === y);

test("every area attack on a sheet has a blast, except a volley", () => {
  let seen = 0;
  for (const [who, sheet] of Object.entries(sheets)) for (const attack of sheet.attacks ?? []) {
    if (!attack.area) { assert.equal(blastOf(attack), null); continue; }
    const blast = blastOf(attack);
    if (attack.split) { assert.equal(blast, null, attack.name + " picks its targets"); continue; }
    seen += 1;
    assert.ok(blast?.feet >= 5, who + ": " + attack.name);
    const said = attack.note?.match(/(\d+)-ft (?:radius|aura|cone|line)|within (\d+) ft/);
    if (said) assert.equal(blast.feet, Number(said[1] ?? said[2]), attack.name + " matches its note");
  }
  assert.ok(seen >= 9);
});

test("a spell the table doesn't know is read from its words", () => {
  const of = words => blastOf({ name: "New", area: true, save: "Dex" }, words);
  assert.deepEqual(of("60 ft · 30-ft cone"), { name: "New", shape: "cone", feet: 30, self: true });
  assert.deepEqual(of("a 60-foot by 5-foot line of acid"), { name: "New", shape: "line", feet: 60, self: true });
  assert.deepEqual(of("a 10-foot-radius sphere"), { name: "New", shape: "radius", feet: 10 });
  assert.deepEqual(of("60 ft (20-ft cube)"), { name: "New", shape: "radius", feet: 10 });
  assert.deepEqual(of("Each enemy within 10 ft of you"), { name: "New", shape: "radius", feet: 10, self: true, spares: true });
  assert.equal(of("A big bang."), null);
});

test("the squares a blast covers, and what walls do to it", () => {
  const fireball = blastOf({ name: "Fireball", area: true });
  const open = blastSquares(fireball, null, [5, 4]);
  assert.ok(has(open, 5, 4) && has(open, 9, 4) && !has(open, 10, 4));
  const wall = Array.from({ length: 7 }, (_, y) => [6, y]); // a gap at the bottom row
  const round = blastSquares(fireball, null, [5, 6], wall);
  assert.ok(has(round, 7, 7) && !has(round, 6, 6), "Fireball goes round the corner");
  const sealed = blastSquares(fireball, null, [5, 6], [...wall, [6, 7]]);
  assert.ok(!sealed.some(([x]) => x > 6), "never through a wall");
  const strike = blastOf({ name: "Flame Strike", area: true });
  assert.ok(!has(blastSquares(strike, null, [5, 3], wall), 7, 3), "Flame Strike stops at the wall");
  const bolt = blastOf({ name: "Lightning Bolt", area: true });
  assert.equal(blastSquares(bolt, [0, 0], [3, 0]).length, 11, "to the map's edge, not the caster");
  assert.deepEqual(blastSquares(bolt, [0, 0], [0, 0]), []);
  assert.deepEqual(blastSquares(bolt, null, [3, 0]), [], "nobody on the map to cast it");
  const slash = blastOf({ name: "Shadow Slash (E)", area: true });
  assert.equal(blastSquares(slash, [4, 4], [4, 4]).length, 9, "within 5 ft counts the corners");
});

test("the story line carries the blast to every map", () => {
  const fireball = blastOf({ name: "Fireball", area: true });
  const line = blastLine(fireball, null, [5, 4], ["Ogre"], ["Dum Dum"]);
  assert.equal(line, "📐 Fireball · 20-ft radius at F5 · catches Ogre · ⚠️ and Dum Dum");
  const back = parseBlast(line);
  assert.deepEqual(blastSquares(back.blast, back.from, back.target), blastSquares(fireball, null, [5, 4]));
  assert.match(blastLine({ ...fireball, sculpts: true }, null, [5, 4], ["Ogre"], ["Dum Dum"]), /Sculpt Spells spares Dum Dum$/);
  const cone = blastOf({ name: "Cone of Cold", area: true });
  const cast = parseBlast(blastLine(cone, [1, 1], [5, 4], []));
  assert.deepEqual([cast.from, cast.target, cast.blast.shape], [[1, 1], [5, 4], "cone"]);
  const aura = parseBlast(blastLine(blastOf({ name: "Spirit Guardians", area: true }), [2, 2], [2, 2], ["Ogre"]));
  assert.ok(aura.blast.self && aura.blast.spares);
  assert.equal(parseBlast("📐 20-ft radius (Fireball) catches Ogre"), null, "the hand-picked area's line");
  assert.equal(parseBlast("I cast Fireball"), null);
});

test("only an evoker's sheet spares friends", () => {
  const evoker = heroes.find(hero => /Sculpt Spells/.test(hero.moves));
  assert.ok(sheetNames(evoker.moves).has("sculpt spells"));
  assert.ok(!sheetNames(party[0].moves).has("sculpt spells"));
});

test("a friend at 0 HP in the blast is still named, a fallen enemy isn't a target", () => {
  const inside = [{ kind: "pc", index: 0, name: "The White Wizard", status: "ok" }, { kind: "pc", index: 3, name: "Dum Dum", status: "down" },
    { kind: "en", name: "Ogre", status: "ok" }, { kind: "en", name: "Goblin 1", status: "down" }];
  assert.deepEqual(blastVictims(blastOf({ name: "Fireball", area: true }), inside, 0), { foes: ["Ogre"], friends: ["The White Wizard", "Dum Dum (down)"] });
  assert.deepEqual(blastVictims(blastOf({ name: "Cone of Cold", area: true }), inside, 0).friends, ["Dum Dum (down)"], "a cone never catches its caster");
  assert.deepEqual(blastVictims(blastOf({ name: "Spirit Guardians", area: true }), inside, 0).friends, []);
});
