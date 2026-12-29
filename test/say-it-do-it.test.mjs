// An attack typed in the story box, read for the enemy and the weapon
// (src/gamenight.js readMove).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readMove, moveLabel } from "../src/gamenight.js";

const enemies = [
  { name: "Clay Golem 1", status: "ok" }, { name: "Clay Golem 2", status: "bloodied" }, { name: "Clay Golem 3", status: "down" },
  { name: "Clay Golem 4", status: "ok" }, { name: "The Toymaker", status: "ok" }
];
const attacks = ["Longbow", "Longbow (Surprise Attack)", "Shortsword", "Handaxe (thrown)", "Fireball"].map(name => ({ name }));
const read = text => readMove(text, { enemies, attacks });
const label = text => { const move = read(text); return move && moveLabel(move, attacks); };

test("the enemy and the weapon are read from plain words", () => {
  assert.equal(label("I roll under its arm and stab Clay Golem 2 with my shortsword"), "⚔️ Attack Clay Golem 2 with Shortsword");
  assert.equal(label("I step back and thrust my blade into G4, then kick G1"), "⚔️ Attack Clay Golem 4 with Shortsword", "the first one named");
  assert.equal(label("longbow at golem 1"), "⚔️ Attack Clay Golem 1 with Longbow");
  assert.equal(label("I shoot the toymaker"), "⚔️ Attack The Toymaker with Longbow");
  assert.equal(label("I throw my hand axe at the second one"), "⚔️ Attack Clay Golem 2 with Handaxe");
  assert.equal(label("smash #4!"), "⚔️ Attack Clay Golem 4");
  assert.equal(label("I cast fireball at them"), "⚔️ Attack with Fireball");
  assert.equal(label("I press the fourth, teeth bared"), "⚔️ Attack Clay Golem 4");
});

test("what it can't tell is left to the player", () => {
  assert.deepEqual(read("I hit the golem"), { enemy: null, attack: null }, "three golems are standing");
  assert.equal(label("I hit them with a backflip"), "⚔️ Make it an attack");
  assert.equal(read("I stab golem 3")?.enemy, null, "it's already down");
  assert.equal(readMove("I swing", { enemies: [enemies[0]], attacks }).enemy, "Clay Golem 1", "only one left standing");
});

test("two it could be are never guessed between", () => {
  const mixed = [{ name: "Goblin 2", status: "ok" }, { name: "Ogre 1", status: "ok" }, { name: "Ogre 2", status: "ok" }];
  const go = (text, foes = mixed, kit = attacks) => readMove(text, { enemies: foes, attacks: kit });
  assert.equal(go("I stab the second ogre").enemy, "Ogre 2");
  assert.equal(go("I stab the 2nd goblin").enemy, "Goblin 2");
  assert.equal(go("I stab the second one").enemy, null);
  assert.equal(go("I stab O2").enemy, "Ogre 2");
  assert.equal(go("I stab the second ogre", mixed.slice(0, 2)).enemy, "Ogre 1", "the only ogre, never Goblin 2");
  assert.equal(go("I slip past ogre 1 and stab goblin 2").enemy, "Goblin 2", "the one after the blow");
  const blades = ["Longbow", "Longbow (Surprise Attack)", "Volley of Arrows", "Shortsword", "Dagger"].map(name => ({ name }));
  assert.equal(go("I stab ogre 2 with my blade", mixed, blades).attack, null, "a shortsword or a dagger: theirs to pick");
  assert.equal(go("I stab ogre 2 with my dagger", mixed, blades).attack, 4);
  assert.equal(go("I shoot an arrow at ogre 2", mixed, blades).attack, 0, "one longbow, whichever way it's fired");
  assert.equal(go("a volley of arrows at ogre 1", mixed, blades).attack, 2);
});

test("talk, other spells and questions offer nothing", () => {
  for (const text of ["I cast Bless", "I ask the Toymaker what he wants", "I put 4 gold in the cup", "Should I hit golem 1?", "I don't attack the golem", "I press on down the hall", "I hide", ""]) {
    assert.equal(read(text), null, text);
  }
  assert.equal(readMove("I stab it", { enemies: [{ name: "Rat", status: "down" }], attacks }), null, "nobody's standing");
  assert.equal(readMove("I stab (the [rat", { enemies: [{ name: "A.+*(rat", status: "ok" }], attacks }).enemy, "A.+*(rat", "a name is never a pattern");
});

test("it's an offer on the player's own turn, and costs no Claude call", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const part = app.slice(app.indexOf("let toldMove = null"), app.indexOf('$("action-form").onsubmit'));
  assert.match(part, /state\?\.combat\?\.turn !== "pc:" \+ me \|\| heldNow\(\) \|\| !attackSpare\(\)/);
  assert.doesNotMatch(part, /dmAsk|advise|rollAttack|tableRoll/);
});
