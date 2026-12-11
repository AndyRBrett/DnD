import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { heroCardLines, heroMoves } from "../src/gamenight.js";
import { party } from "../src/campaign.js";

const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../src/index.html", import.meta.url), "utf8");

test("hero moves come from combat first, names only, no duplicates", () => {
  assert.deepEqual(heroMoves(party[0].moves), ["Sacred Flame", "Toll the Dead", "Fireball"]);
  assert.deepEqual(heroMoves("aid | Healing Word — 1d4\ndanger | Shield — +5 AC\nsocial | Persuasion — +6"), ["Shield", "Healing Word"]);
  assert.deepEqual(heroMoves(""), []);
});

test("hero card lines: kicker, name, role, signature moves", () => {
  const lines = heroCardLines(party[0], { title: "The Onyx Jewel" });
  assert.deepEqual(lines.slice(0, 3), [
    { kind: "kicker", text: "HERO OF THE ONYX JEWEL" },
    { kind: "title", text: "The White Wizard" },
    { kind: "where", text: "Half-Elf Light Domain cleric · Level 10 · AC 17" }
  ]);
  assert.equal(lines[3].text, "⚔️ Signature: Sacred Flame · Toll the Dead · Fireball");
  assert.equal(lines.length, 4);
  assert.deepEqual(heroCardLines({ name: "  " }), []);
});

test("hero card adds Hall of Heroes numbers and badges, matching names loosely", () => {
  const hall = { heroes: { "White Wizard": { nights: 6, dealt: 1200, healed: 300, nat20: 11, mvp: 2, badges: ["veteran", "fortune", "nope"] } } };
  const lines = heroCardLines(party[0], { title: "Onyx", hall });
  assert.ok(lines.some(line => line.kind === "story" && line.text === "6 game nights · 11 nat 20s · 1200 damage dealt · 300 healed · 2× MVP"));
  assert.deepEqual(lines.filter(line => line.kind === "item").slice(1).map(line => line.text), ["🎖️ Veteran", "🍀 Fortune's Favorite"]);
});

test("hero card is drawn on the phone and shares like the recap picture", () => {
  assert.match(html, /id="hero-card-share"/);
  const block = app.slice(app.indexOf("async function sharePicture("), app.indexOf("// 📝 The player's own note"));
  assert.match(block, /recapPicture\(lines\)/);
  assert.match(block, /navigator\.canShare\?\.\(\{ files: \[file\] \}\)/);
  assert.doesNotMatch(block, /fetch\(|claude|storage\.|secret|whisper/i);
});
