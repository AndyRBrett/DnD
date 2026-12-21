// 🦹 The nemesis on the TV: an entrance card when the journal's nemesis walks
// into a fight, a getaway card with their grudges when they escape again.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { nemesisInFight, nemesisEntrance, nemesisGetaway, nemesisFallen } from "../src/gamenight.js";

const vex = { name: "Countess Vex", note: "a vampire with a grudge", grudges: ["burned her chapel", "took her signet ring"], escapes: 2, beaten: false };

test("the nemesis is found among the fight's enemies by name", () => {
  assert.equal(nemesisInFight(vex, [{ name: "Goblin" }, { name: "Countess Vex" }])?.name, "Countess Vex");
  assert.equal(nemesisInFight(vex, [{ name: "countess vex, Ascended" }])?.name, "countess vex, Ascended", "a longer name that starts with theirs");
  assert.equal(nemesisInFight({ ...vex, name: "The Ash Wyrm" }, [{ name: "Ash Wyrm" }])?.name, "Ash Wyrm", "a leading The doesn't matter");
  assert.equal(nemesisInFight(vex, [{ name: "Countess Vexilla" }]), null, "not a different name that starts the same");
  assert.equal(nemesisInFight(vex, [{ name: "Countess Vex", status: "down" }]), null, "a downed one doesn't walk in");
  assert.equal(nemesisInFight(vex, [{ name: "Countess Vex", fled: true }]), null);
  assert.equal(nemesisInFight({ ...vex, beaten: true }, [{ name: "Countess Vex" }]), null, "a beaten nemesis never returns");
  assert.equal(nemesisInFight(null, [{ name: "Countess Vex" }]), null);
});

test("the entrance card says how often they got away and the newest grudge", () => {
  const card = nemesisEntrance(vex);
  assert.equal(card.kicker, "The nemesis returns");
  assert.equal(card.title, "Escaped twice, and back for more");
  assert.deepEqual(card.lines, ["Remembers: took her signet ring"]);
  const fresh = nemesisEntrance({ name: "Grisk", note: "goblin warlord", grudges: [], escapes: 0 });
  assert.equal(fresh.kicker, "Your nemesis", "a first meeting isn't a return");
  assert.equal(fresh.title, "goblin warlord");
  assert.deepEqual(fresh.lines, []);
});

test("a getaway plays only when the same nemesis escapes again", () => {
  const away = nemesisGetaway({ ...vex, escapes: 1 }, vex);
  assert.equal(away.kicker, "Got away");
  assert.equal(away.title, "Escaped twice. They'll be back.");
  assert.deepEqual(away.lines, ["Remembers: took her signet ring", "Remembers: burned her chapel"], "newest grudge first");
  assert.equal(nemesisGetaway(vex, vex), null, "no new escape");
  assert.equal(nemesisGetaway({ ...vex, name: "Grisk", escapes: 0 }, vex), null, "a different nemesis");
  assert.equal(nemesisGetaway({ ...vex, escapes: 1 }, { ...vex, beaten: true }), null);
  assert.equal(nemesisGetaway(null, vex), null);
});

test("beaten for good flashes once", () => {
  assert.equal(nemesisFallen(vex, { ...vex, beaten: true })?.text, "☠️ Countess Vex is beaten for good");
  assert.equal(nemesisFallen({ ...vex, beaten: true }, { ...vex, beaten: true }), null);
});

test("the TV plays both cards: once per fight, never for a TV that opened mid-fight", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../src/style.css", import.meta.url), "utf8");
  assert.match(app, /drawTagTeams\(combat, first\);\n  drawNemesisEntrance\(combat, first\);/);
  assert.match(app, /if \(first \|\| board\.fightFrom == null \|\| ended\) return;/);
  assert.match(app, /drawBoardSky\(\); drawBoardNemesis\(\); \}/);
  assert.match(app, /nemesis: "board-nemesis" \}\[item\.type\]/);
  assert.match(html, /id="board-nemesis" class="board-nemesis" hidden/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.board-nemesis,/);
});
