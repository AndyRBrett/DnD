// 🔮 Call the round: while the others take their turns, each player calls one
// thing about the round on their phone, before its first hit. The answer comes
// from the fight's own hits. Bragging rights only: no rule, no Claude call.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { roundCallPost, parseRoundCall, isRoundCall, roundCallNow, roundCalls, callTally, callAnswer, callShow, oracleAward, callFight, withFeatRound, parseAwards, AWARDS_HEAD, HIT_COUNTS } from "../src/gamenight.js";
import { dmMadePost, declaredPost } from "../src/autopilot.js";
import { sinceRecap } from "../src/advice.js";
import { hitHandledText, boardMoment } from "../src/encounter.js";

const names = ["Mira", "The Oslo", "Bram"];
const fight = (round = 1, extra = {}) => ({ fightEnd: 40, combat: { turn: "pc:0", round, enemies: [{ id: "foe-1", name: "Goblin", status: "ok" }, { id: "foe-2", name: "Ogre", status: "ok" }] }, ...extra });
const key = callFight(fight());
const post = (id, name, text) => ({ id, name, text });
const hit = (id, name, enemy, amount, round, how = "applied", mark = "") => {
  const text = withFeatRound("🎯 hit " + enemy + " for " + amount + " damage", fight(round));
  return post(id, name, how ? hitHandledText(text, how, mark) : text);
};
const call = (id, name, kind, pick, round) => post(id, name, roundCallPost(kind, pick, key, round));

test("a call reads back, and anything else doesn't", () => {
  assert.equal(key, "40:foe-1");
  assert.equal(roundCallPost("heavy", "The Oslo", key, 2), "🔮 calls The Oslo (biggest hit) · call 40:foe-1:2");
  assert.deepEqual(parseRoundCall(roundCallPost("hits", HIT_COUNTS[1], key, 3)), { pick: "3 to 5", kind: "hits", fight: key, round: 3 });
  assert.deepEqual(parseRoundCall(roundCallPost("falls", "Ghoul (old)\nx", key, 3)).pick, "Ghoul  old  x");
  for (const text of ["🔮 calls for help", "🔮 calls Mira (best hat) · call 40:foe-1:2", "calls Mira", null]) assert.equal(parseRoundCall(text), null);
  assert.equal(isRoundCall("🔮 calls Mira (biggest hit) · call 40:foe-1:2"), true);
});

test("the round is open until its first hit, then the next one is, and the three questions take turns", () => {
  assert.equal(roundCallNow(fight(2), [], names).round, 2);
  assert.equal(roundCallNow(fight(2), [post(1, "Mira", withFeatRound("❌ missed Goblin", fight(2)))], names).round, 2);
  assert.equal(roundCallNow(fight(2), [hit(1, "Mira", "Goblin", 5, 2, "")], names).round, 3);
  assert.equal(roundCallNow(fight(2), [hit(1, "Mira", "Goblin", 5, 1)], names).round, 2);
  const kinds = [1, 2, 3].map(round => roundCallNow(fight(round), [], names));
  assert.deepEqual(kinds.map(now => now.kind).sort(), ["falls", "heavy", "hits"]);
  assert.deepEqual(kinds.find(now => now.kind === "heavy").options, names);
  assert.deepEqual(kinds.find(now => now.kind === "falls").options, ["Goblin", "Ogre", "Nobody"]);
  assert.equal(roundCallNow({ combat: null, fightEnd: 40 }, [], names), null);
  assert.equal(roundCallNow({ combat: fight().combat }, [], names), null, "a table that can't name its fights");
  assert.equal(roundCallNow(fight(), [], ["Mira"]), null);
});

test("with too many enemies, or two of the same name, the first to fall isn't asked", () => {
  const crowd = list => [1, 2, 3].map(round => roundCallNow({ fightEnd: 40, combat: { turn: "pc:0", round, enemies: list } }, [], names).kind);
  assert.ok(!crowd(Array.from({ length: 7 }, (_, at) => ({ id: "foe-1" + at, name: "Rat " + at, status: "ok" }))).includes("falls"));
  assert.ok(!crowd([{ id: "foe-1", name: "Rat", status: "ok" }, { id: "b", name: "Rat", status: "ok" }]).includes("falls"));
  assert.ok(![1, 2, 3].map(round => roundCallNow(fight(round), [], names, false).kind).includes("falls"), "nor when some of them are hidden");
});

test("a round is settled from its own hits, once the fight has moved on and the last one is applied", () => {
  const posts = [call(1, "Mira", "heavy", "The Oslo", 1), call(2, "Bram", "heavy", "Mira", 1), call(3, "Bram", "heavy", "The Oslo", 1),
    hit(4, "Mira", "Goblin", 9, 1, "applied", "💀"), call(5, "The Oslo", "heavy", "The Oslo", 1), hit(6, "The Oslo", "Ogre", 21, 1, ""), hit(8, "Bram", "Ogre", 40, 2)];
  assert.equal(roundCalls(fight(1), posts, names)[0].over, false);
  assert.equal(roundCalls(fight(2), posts, names)[0].over, false, "Oslo's hit still waits on the DM");
  posts[5] = hit(6, "The Oslo", "Ogre", 21, 1);
  const [round] = roundCalls(fight(2), posts, names);
  assert.equal(round.over, true);
  assert.deepEqual(round.right, ["Mira", "Bram"], "the newest call counts; one sent after the first hit doesn't");
  assert.equal(callAnswer(round, "heavy"), "Oslo landed the biggest hit of round 1: 21");
  assert.equal(callAnswer(round, "falls"), "Goblin fell first in round 1");
  assert.equal(callAnswer(round, "hits"), "The party landed 2 hits in round 1");
  // The fight's end settles its last round too.
  assert.equal(roundCalls({ fightEnd: 9, combat: null }, posts, names)[0].over, true);
  // A hit the DM never handled can't hold a round open forever.
  posts[5] = hit(6, "The Oslo", "Ogre", 21, 1, "");
  assert.deepEqual(roundCalls(fight(3), posts, names)[0].right, []);
});

test("nothing falls, few hits, and a round the fight never reached", () => {
  const posts = [call(1, "Mira", "falls", "Nobody", 1), call(2, "Bram", "hits", "0 to 2", 1), hit(3, "Mira", "Goblin", 9, 1), hit(4, "Mira", "Goblin", 9, 1, "skipped"), call(5, "Bram", "heavy", "Bram", 2)];
  const [one, two] = roundCalls({ fightEnd: 5, combat: null }, posts, names);
  assert.deepEqual(one.right, ["Mira", "Bram"]);
  assert.equal(two.played, false);
  assert.deepEqual(two.right, []);
  assert.deepEqual(callTally([one, two]), [{ name: "Mira", right: 1, called: 1 }, { name: "Bram", right: 1, called: 1 }]);
  // The next fight starts its own count of rounds.
  assert.equal(roundCalls({ fightEnd: 5, combat: { turn: "pc:0", round: 1, enemies: [{ id: "foe-9", name: "Bat", status: "ok" }] } }, posts, names)[0].over, true);
});

test("the TV names who called it, and the best eye gets an award the ceremony can read", () => {
  const posts = [1, 2].flatMap(round => [call(round * 10, "Mira", "heavy", "Bram", round), hit(round * 10 + 1, "Bram", "Ogre", 12, round)]);
  const rounds = roundCalls(fight(3), posts, names), tally = callTally(rounds);
  const show = callShow(rounds[1], tally);
  assert.equal(show.name, "Mira");
  assert.deepEqual(show.lines, ["Bram landed the biggest hit of round 2: 12", "Mira leads the night with 2 right"]);
  assert.equal(callShow({ ...rounds[1], right: [] }, tally), null);
  assert.equal(oracleAward(tally.map(row => ({ ...row, right: 1 }))), null);
  assert.deepEqual(parseAwards(AWARDS_HEAD + "\n" + oracleAward(tally).text), [{ icon: "🔮", title: "The Oracle", name: "Mira", why: "called 2 of 2 rounds" }]);
});

test("a call isn't acting, isn't the story, and Claude never reads it", () => {
  const made = call(1, "Mira", "heavy", "Bram", 1);
  assert.equal(dmMadePost(made), true);
  assert.equal(declaredPost(made), false);
  assert.deepEqual(sinceRecap([], [made, post(2, "Mira", "I open the door")], null).actions.map(action => action.id), [2]);
});

test("the phone hides calls from every feed, and asks only while you wait in a fight that's on", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  assert.equal(app.match(/!isTwistPost\(action\.text\) && !isRoundCall\(action\.text\)/g).length, 3);
  assert.match(app, /const open = ready && state\.combat\?\.turn !== "pc:" \+ index \? roundToCall\(\) : null;/);
  assert.match(app, /const roundToCall = \(\) => state\?\.combat\?\.turn && !heldNow\(\) \?/);
  // Enemies hidden by fog, night or weather are never named as answers.
  assert.match(app, /const foesInTheOpen = .*journalLoaded && mapReadFor === callFight\(state\) && !mapTerrain\.fog && !mapTerrain\.sight/);
  // A hit applied and then gone from the latest posts keeps its mark.
  assert.match(app, /for \(const action of state\?\.actions \?\? \[\]\) callLog\.posts\.set\(String\(action\.id\), action\);/);
  assert.match(app, /const dmMadePost = .*🔮 calls /);
  const html = await readFile(new URL("../src/index.html", import.meta.url), "utf8");
  assert.match(html, /id="round-call"[^>]* hidden/);
  assert.match(html, /id="board-call"[^>]* hidden/);
});
