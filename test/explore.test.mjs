// 🧭 Between fights: skill rolls that fit the scene, one tap each.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exploreRolls, rolledSince, VERBS } from "../src/explore.js";
import { SKILLS, aiDmReady } from "../src/encounter.js";

const read = name => readFileSync(new URL("../src/" + name, import.meta.url), "utf8");
const app = read("app.js"), html = read("index.html");
const sheet = (trained = {}) => SKILLS.map(([name, ability]) => [name, ability, trained[name] ?? "+1", trained[name] ? "proficient" : ""]);
const names = picks => picks.map(pick => pick.name);

test("every skill has words a new player knows", () => {
  assert.deepEqual(Object.keys(VERBS).sort(), SKILLS.map(([name]) => name).sort());
});

test("the picks fit the DM's update first, then what the character is good at", () => {
  const talk = exploreRolls(sheet(), "The innkeeper wipes a glass. \"Room four,\" she says.");
  assert.ok(names(talk).includes("Insight") && names(talk).includes("Persuasion"));
  const climb = exploreRolls(sheet({ Athletics: "+7" }), "The cliff falls away. A rope sways from the far wall.");
  assert.equal(climb[0].name, "Athletics");
  const quiet = exploreRolls(sheet({ Survival: "+9" }), "Nothing stirs.");
  assert.equal(quiet[0].name, "Survival");
  assert.ok(names(quiet).includes("Perception"), "looking around is always there");
  assert.equal(quiet.length, 6);
  assert.deepEqual(exploreRolls([], "x"), []);
  assert.deepEqual(exploreRolls(undefined, "x"), []);
  assert.ok(!("score" in quiet[0]));
});

test("one go each until the DM's next update; what the DM asked for, attacks and damage don't count", () => {
  const post = (text, created, name = "Archer") => ({ name, text, created });
  assert.equal(rolledSince([post("🎲 Perception: 19 (d20: 13 + 6)", 20)], "Archer", 10), "Perception 19");
  assert.equal(rolledSince([post("🎲 Perception: 19 (d20: 13 + 6)", 5)], "Archer", 10), "", "before the update");
  assert.equal(rolledSince([post("🎲 Perception: 19 (d20: 13 + 6)", 20, "Mage")], "Archer", 10), "");
  for (const text of ["🎲 DM asks: Perception, DC 12", "🎲 Longbow damage: 9 (d8: 4 + 5)", "🎲 Perception (DC 12): 19 (d20: 13 + 6) · ✓ meets DC 12", "I look around."])
    assert.equal(rolledSince([post(text, 20)], "Archer", 10), "", text);
});

test("the typed words go out with the roll, words first, and nothing asks Claude", () => {
  const land = app.slice(app.indexOf("async function landRoll("), app.indexOf("let combatTimer;"));
  assert.ok(land.indexOf(".value), said)") > 0 && land.indexOf(".value), said)") < land.indexOf(".value), text)"));
  assert.match(land, /const said = quick \? /, "only for a roll from the story box");
  assert.match(land, /if \(quick\) \{[^}]*disabled = true;\s*dice\.locked = true;/, "one go: a second tap on Roll can't add another");
  const roll = app.slice(app.indexOf("function exploreRoll("), app.indexOf('$("action-text").addEventListener("input", drawExplore)'));
  assert.doesNotMatch(roll, /advise|askClaude|postAction/);
  assert.match(app, /ended \|\| state\?\.combat \|\| !scene \|\| partyHpStatus/, "out of fights only");
});

test("saying it and rolling for it is one move: it doesn't bring the AI DM in sooner", () => {
  const present = ["Archer", "Mage", "Rogue"], post = (name, roll) => ({ name, roll, age: 5000 });
  const said = [post("Archer", false), post("Archer", true), post("Mage", false)];
  assert.equal(aiDmReady({ present, fresh: said }).go, false);
  assert.equal(aiDmReady({ present, fresh: [...said, post("Mage", false)] }).go, true, "three real posts still do");
});

test("the box to act sits right under the scene, and the Sheet tab has every skill and its shortcuts", () => {
  const order = ['id="since-actions"', 'id="action-form"', 'id="explore"', 'id="mood-bar"', 'id="conditions"', 'id="journal"'].map(id => html.indexOf(id));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  for (const [, id] of html.slice(html.indexOf('id="sheet-jump"'), html.indexOf('id="hp-sheet"')).matchAll(/data-jump="([^"]+)"/g)) assert.match(html, new RegExp('id="' + id + '"'));
  assert.match(html, /id="skills-grid"/);
});

test("the DM's screen: the party in a row each, and add forms wait behind a button", () => {
  assert.match(app, /"party-row"/);
  for (const [, id] of html.matchAll(/id="journal-(\w+)-form"/g)) assert.match(app, new RegExp('\\["' + id + '", "'), id);
});
