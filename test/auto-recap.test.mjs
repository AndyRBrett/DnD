// 🎬 "Previously on…" built for the DM: the history's last chapter plus what
// the table kept from last time (last night's awards in the Hall of Heroes,
// the nemesis and the open quests in the journal).
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { lastTimeRecap, autoRecap, RECAP_MAX } from "../src/gamenight.js";
import { PREVIOUSLY, previouslyParts } from "../src/encounter.js";

const stats = (over = {}) => ({ nights: 1, dealt: 0, healed: 0, taken: 0, nat20: 0, nat1: 0, crits: 0, mvp: 0, fan: 0, ...over });
const hall = {
  night: "abc:2026-12-14",
  last: { "The Brute": stats({ dealt: 142, nat20: 2, mvp: 1 }), Mira: stats({ dealt: 20, healed: 44, nat20: 1 }) },
  heroes: { "The Brute": { ...stats({ dealt: 142, nat20: 2, mvp: 1 }), badges: [] }, Mira: { ...stats({ dealt: 20, healed: 44, nat20: 1 }), badges: [] } }
};
const journal = {
  quests: [{ title: "Pay the toll", done: true }, { title: "Ring the lost bell", done: false }, { title: "Find the map.", done: false }],
  nemesis: { name: "Countess Vex", grudges: ["burned her chapel", "took her signet ring"], escapes: 2 },
  hall
};
const history = "## Dec 14 — The Burned Chapel\n\nThe party chased the Countess through the chapel. She escaped by the bell tower.\n\nOpen threads: the bell";

test("last time: the MVP, the healer, the natural 20s, the nemesis and open quests", () => {
  assert.deepEqual(lastTimeRecap(journal, { night: "abc:2026-12-21" }), [
    "Last time, Brute was the MVP, with 142 damage dealt.",
    "Mira kept the party standing with 44 healing.",
    "The dice gave Brute and Mira 3 natural 20s.",
    "Countess Vex got away (twice now) and hasn't forgotten: took her signet ring.",
    "Still unfinished: Find the map; Ring the lost bell."
  ]);
});

test("awards posted tonight aren't last time, and a beaten nemesis is left out", () => {
  const lines = lastTimeRecap({ ...journal, nemesis: { ...journal.nemesis, beaten: true } }, { night: "abc:2026-12-14" });
  assert.deepEqual(lines, ["Still unfinished: Find the map; Ring the lost bell."]);
  assert.deepEqual(lastTimeRecap({ nemesis: { name: "Grisk", escapes: 0 } }), ["Grisk is still out there."]);
  assert.deepEqual(lastTimeRecap({ hall: { ...hall, last: { Mira: stats({ dealt: 30 }) } } }), ["Last time, Mira dealt the most damage, 30."], "no MVP: the top damage");
  assert.deepEqual(lastTimeRecap(null), []);
});

test("the recap joins the chapter and last time into one post the TV reads as a recap", () => {
  const recap = autoRecap(history, journal, { night: "abc:2026-12-21" });
  const parts = previouslyParts(recap);
  assert.equal(parts.title, "The Burned Chapel");
  assert.match(parts.body, /^The party chased the Countess through the chapel\. She escaped by the bell tower\.\n\nLast time, Brute was the MVP/);
  assert.doesNotMatch(parts.body, /Open threads/);
  assert.equal(autoRecap("", { quests: [] }), "");
  assert.equal(autoRecap("", journal, { night: "x" }).startsWith(PREVIOUSLY + "\n\nLast time,"), true, "no history: last time alone");
  assert.ok(autoRecap("## Dec 14 — Long\n\n" + "A long night. ".repeat(400), journal).length <= RECAP_MAX);
});

test("the DM tab's button builds it with the journal read fresh", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  assert.match(app, /journalAt = 0;\n    await loadJournal\(\);\n    const recap = autoRecap\(history, journal, \{ night: hallNight\(\) \}\);/);
  assert.match(html, /<button id="recap-write" class="ghost" type="button">Write it from last time<\/button>/);
});
