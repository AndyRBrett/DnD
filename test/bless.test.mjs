// 🙏 Bless (src/gamenight.js, the Bless card and dice tray in src/app.js) and
// the Combat tab as the fight's one screen.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blessMax, blessPost, parseBless, blessWaiting, keepBless, blessedBy, blessRoll, withBless, blessedDeathSave, fightLogText, naturalRoll } from "../src/gamenight.js";
import { activeEffects, effectLine, boardMoment, parseRollAsk, rollAskLabel, rollAskText } from "../src/encounter.js";
import { tableRoll } from "../src/dice.js";

const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../src/index.html", import.meta.url), "utf8");
const fight = { round: 3, enemies: [{ id: "k3x9" }] };
const cast = { id: 1, name: "The White Wizard", text: blessPost(["Dum Dum", "Arcturus"]), created: 1000 };
const timer = { id: 2, name: "The White Wizard", text: effectLine("Bless", 10, 3, "k3x9", true), created: 1001 };
const blessed = (who, lines, extra = {}) => blessedBy(who, { effects: activeEffects(lines, fight), lines, actions: lines, now: 2000, ...extra });

test("three creatures, one more per slot level above 1st", () => {
  assert.deepEqual([1, 2, 5].map(blessMax), [3, 4, 7]);
  assert.deepEqual(parseBless(cast.text), ["Dum Dum", "Arcturus"]);
  assert.equal(parseBless("I cast Bless on everyone"), null);
});

test("only the picked characters are blessed, until concentration ends", () => {
  const lines = [cast, timer];
  assert.equal(blessed("Dum Dum", lines), "The White Wizard");
  assert.equal(blessed("Roan", lines), null);
  assert.equal(blessed("Dum Dum", [...lines, { id: 3, name: "The White Wizard", text: "🧠 loses concentration (Con save 4 vs DC 10)", created: 1002 }]), null);
  // Cast again on others: the newest list counts.
  assert.equal(blessed("Dum Dum", [...lines, { ...cast, id: 4, text: blessPost(["Roan"]) }, { ...timer, id: 5 }]), null);
  // A timer from an app that never named anyone blesses nobody.
  assert.equal(blessed("Dum Dum", [timer]), null);
});

test("a cast outside a fight stays up ten minutes", () => {
  assert.equal(blessedBy("Dum Dum", { actions: [cast], now: 1000 + 9 * 60000 }), "The White Wizard");
  assert.equal(blessedBy("Dum Dum", { actions: [cast], now: 1000 + 10 * 60000 }), null);
  assert.deepEqual(blessWaiting([cast, timer], 2000), [], "the fight's timer takes over");
});

test("a cast outlasts the room read's 40 posts, and so does losing it", () => {
  const chatter = Array.from({ length: 40 }, (_, at) => ({ id: 10 + at, name: "Roan", text: "talks", created: 2000 }));
  const kept = keepBless(keepBless([], [cast], 1500), chatter, 3000);
  assert.equal(blessedBy("Dum Dum", { actions: kept, now: 3000 }), "The White Wizard");
  const lost = keepBless(kept, [{ id: 60, name: "The White Wizard", text: "🧠 loses concentration (Con save 4 vs DC 10)", created: 3100 }], 3200);
  assert.equal(blessedBy("Dum Dum", { actions: keepBless(lost, chatter, 3300), now: 3300 }), null);
  assert.deepEqual(keepBless(kept, [], 1000 + 10 * 60000), []);
  assert.match(app, /blessWaiting\(effectMemory\(\)\.bless\)/);
});

test("attack rolls and saves only", () => {
  for (const label of ["Longsword to hit", "Longsword to hit (advantage)", "Wisdom save (DC 14)", "Concentration save", "Death save", "DEX save", "Attack roll"]) assert.ok(blessRoll(label), label);
  for (const label of ["Longsword damage", "Stealth", "Initiative", "Athletics check", "", "Save the cat damage"]) assert.ok(!blessRoll(label), label);
  assert.ok(blessRoll(rollAskLabel(parseRollAsk(rollAskText("Dexterity save", 15)))));
});

test("the d4 goes on after the d20: totals rise, natural 20s and 1s stay", () => {
  const hit = withBless(tableRoll("d20+9", 20), 3);
  assert.equal(hit.total, 32);
  assert.equal(hit.critical, true);
  assert.equal(withBless(tableRoll("d20+1", 1), 4).fumble, true);
  const damage = tableRoll("1d12+4", 9);
  assert.equal(withBless(damage, 4), damage);
  const shown = withBless({ total: 21, natural: 20, breakdown: "d20: 20 + 1" }, 2);
  const line = "🎲 Wisdom save (DC 14): " + shown.total + " (" + shown.breakdown + ") · ✓ meets DC 14";
  assert.equal(naturalRoll("Dum Dum", line)?.face, 20);
  assert.equal(boardMoment("Dum Dum", line).total, 23);
  assert.deepEqual([[12, 9], [22, 19], [24, 20], [5, 1], [3, 2]].map(([total, natural]) => blessedDeathSave(total, natural)), [12, 19, 20, 1, 3]);
});

test("the Combat tab holds the whole fight: the turn, the story, the attack with the map right under its steps, the checks", () => {
  const panel = html.slice(html.indexOf('data-panel="combat"'), html.indexOf('id="combat-rolls-card"'));
  const order = ['data-seat="combat:roll-asks"', 'id="combat-head"', 'id="fight-log"', 'data-seat="combat:action-form"', 'id="attack-card"', 'id="attack-steps"', 'id="map-card"', 'id="attack-more"', 'id="combat-skills-card"'].map(part => panel.indexOf(part));
  assert.ok(order.every(at => at > 0), String(order));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  for (const id of ["roll-asks", "action-form", "bless-card"]) {
    assert.equal(html.split('id="' + id + '"').length, 2, id + " exists once and moves");
    for (const tab of ["scene", "combat"]) assert.ok(html.includes('data-seat="' + tab + ":" + id + '"'), tab + " seats " + id);
  }
  const log = app.slice(app.indexOf("function drawFightLog()"), app.indexOf('$("fight-log-more").onclick'));
  assert.match(log, /isHost \|\| sceneIsFor\(scene, me\)/, "another character's private update stays private");
  assert.match(log, /!isTwistPost\(action\.text\)/);
  assert.equal(fightLogText("🎯 hit Ogre · fight k3x9"), "🎯 hit Ogre");
});
