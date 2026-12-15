// The end credits on the TV (`creditsPost`, `parseCredits`, `creditsRoll` in
// src/gamenight.js; the DM tool and `showCredits` in src/app.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { creditsPost, parseCredits, creditsRoll, CREDITS } from "../src/gamenight.js";

const A = (name, text) => ({ name, text });
const party = [{ name: "Roan", role: "Human Fighter" }, { name: "The White Wizard", role: "Elf Wizard" }, { name: "Theo", role: "Halfling Rogue" }];

test("the post, with and without an episode title", () => {
  assert.equal(creditsPost(), CREDITS);
  assert.equal(creditsPost("  The   Drowned Bell "), CREDITS + "\nThe Drowned Bell");
  assert.deepEqual(parseCredits(creditsPost("The Drowned Bell")), { title: "The Drowned Bell" });
  assert.deepEqual(parseCredits(CREDITS), { title: "" });
  assert.equal(parseCredits("🎞️ Roll credits for everyone"), null);
  assert.equal(parseCredits("The DM says roll credits"), null);
});

test("the roll: cast, top performers, guest stars, locations, finds and dice", () => {
  const credits = creditsRoll({
    title: "The Drowned Bell",
    party,
    actions: [
      A("Roan", "🎯 hit Ogre for 12 damage (Longsword)"),
      A("The White Wizard", "🎯 hit Ogre for 24 damage, critical (Fireball)"),
      A("Theo", "🎲 Stealth: 25 (d20: 20 + 5)"),
      A("Theo", "🎒 found Bag of Holding: Uncommon."),
      A("Stranger", "🎒 found Crown of Lies")
    ],
    scenes: [
      { text: "Mira the innkeeper waves you into Thornwick." },
      { text: "🔒 To: Theo\nThe Duke of Ash is watching you." },
      { text: CREDITS }
    ],
    journal: {
      npcs: [{ name: "Mira", note: "Innkeeper at the Bell. Knows everyone." }, { name: "Duke of Ash", note: "A secret" }, { name: "Old Tam", note: "Not tonight" }],
      places: [{ name: "Thornwick", shown: true }, { name: "The Sunken Vault", shown: false }]
    }
  });
  assert.equal(credits.title, "The Drowned Bell");
  assert.equal(credits.end, "To be continued…");
  const section = head => credits.sections.find(entry => entry.head === head)?.lines;
  assert.deepEqual(section("Starring"), [{ name: "Roan", note: "Human Fighter" }, { name: "The White Wizard", note: "Elf Wizard" }, { name: "Theo", note: "Halfling Rogue" }]);
  assert.deepEqual(section("Tonight's top performers"), [{ name: "White Wizard", note: "24 damage · 1 crit" }, { name: "Roan", note: "12 damage" }, { name: "Theo", note: "1 natural 20" }]);
  assert.deepEqual(section("Guest stars"), [{ name: "Mira", note: "Innkeeper at the Bell." }]);
  assert.deepEqual(section("Filmed on location"), [{ name: "Thornwick", note: "" }]);
  assert.deepEqual(section("Props department"), [{ name: "Bag of Holding", note: "carried by Theo" }]);
  assert.deepEqual(section("Dice"), [{ name: "1 d20 rolled", note: "1 natural 20" }]);
  assert.ok(credits.ms >= 9000 && credits.ms <= 60000);
});

test("a secret twist never reaches the credits", () => {
  const credits = creditsRoll({ party, actions: [A("Theo", "🌀 Twist: Mira secretly planted the evidence.")], scenes: [], journal: { npcs: [{ name: "Mira", note: "Innkeeper" }] } });
  assert.equal(credits.sections.find(section => section.head === "Guest stars"), undefined);
});

test("a quiet night: just the cast, a default title; no party, no credits", () => {
  const credits = creditsRoll({ party, actions: [], scenes: [] });
  assert.equal(credits.title, "Tonight's episode");
  assert.deepEqual(credits.sections.map(section => section.head), ["Starring"]);
  assert.equal(creditsRoll({ party: [] }), null);
  assert.equal(creditsRoll(), null);
});

test("the TV rolls them once per post, never on a fresh load, text only", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../src/index.html", import.meta.url), "utf8");
  assert.match(app, /if \(credits && !first && !board\.credits\.has\(latest\.id\)\) rollCredits\(latest\)\.catch\(\(\) => \{\}\);/);
  assert.match(app, /credits: "board-credits" \}\[item\.type\]/);
  assert.match(app, /parseChapter\(scene\.text\) \|\| parseCredits\(scene\.text\)\) return;/);
  const show = app.slice(app.indexOf("function showCredits("), app.indexOf("async function rollCredits("));
  assert.ok(show.length > 100 && !/innerHTML/.test(show));
  assert.match(show, /prefers-reduced-motion: reduce/);
  assert.match(show, /section\.lines\.slice\(at, at \+ 6\)/);
  const roll = app.slice(app.indexOf("async function rollCredits("), app.indexOf("async function rollCredits(") + 400);
  assert.match(roll, /const log = backend\.sessionLog \? await backend\.sessionLog\(room\)/);
  assert.match(html, /id="board-credits" class="board-credits" hidden/);
  assert.match(html, /id="credits-post" type="button" class="cta">🎞️ Roll the credits/);
});
