// ⏸️ The fight waits: "last time" on the TV and "where you left off" on each
// phone, read from the fight's own posts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fightPosts, fightMoves, lastTimeBeats, fightersIn, foesLeft, whenUp, whatsLeft, lastMove } from "../src/comeback.js";

const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const names = ["The Mage", "Archer", "Brute"];
let id = 100;
const post = (name, text) => ({ id: ++id, name, text });
const feat = round => " · [feat 90:foe-0:" + round + "] · ✓ DM applied";
const posts = [
  post("Brute", "🎯 hit Golem 2 for 12 damage — with Maul, 23 to hit · ✓ DM applied"),
  post("Brute", "🎯 hit Golem 2 for 14 damage — with Maul, 20 to hit · ✓ DM applied 🩸"),
  post("Archer", "🩸 takes 5 damage"),
  post("The Mage", "🎯 hit Golem 1 for 26 damage — with Fireball (3rd-level), Dex save, DC 16, half on a save" + feat(1)),
  post("The Mage", "🎯 hit Golem 3 for 26 damage — with Fireball (3rd-level), Dex save, DC 16, half on a save" + feat(1)),
  post("The Mage", "🎯 hit Golem 3 for 99 damage — with Typo, 9 to hit · ✓ DM dismissed"),
  post("Archer", "🩸 takes 17 damage"),
  post("Archer", "🎯 hit Golem 2 for 17 damage — with Longbow, 29 to hit" + feat(2)),
  post("Archer", "🎯 hit Golem 2 for 20 damage — with Longbow, 25 to hit" + feat(2) + " 💀")
];

test("a run of hits is one move, a dismissed hit never happened, and the opening round is round 1", () => {
  const moves = fightMoves(posts, names);
  assert.deepEqual(moves.map(move => [move.hero, move.round, move.hits, move.amount]), [["Brute", 1, 2, 26], ["The Mage", 1, 2, 52], ["Archer", 2, 2, 37]]);
  assert.equal(moves[2].fell, "Golem 2");
  assert.deepEqual(moves[1].weapons, ["Fireball"]);
});

test("the beats: the big moments in order, every hero before anyone twice, and the worst blow taken", () => {
  const beats = lastTimeBeats(posts, names);
  assert.deepEqual(beats.map(beat => beat.title), ["Brute lands 2 hits", "Mage hits 2 enemies at once", "Archer takes a heavy blow", "Archer brings down Golem 2"]);
  assert.equal(beats[1].line, "52 damage with Fireball");
  assert.equal(beats[3].line, "37 damage with Longbow");
  assert.equal(lastTimeBeats(posts, names, 3).length, 3);
  assert.deepEqual(lastTimeBeats([], names), []);
  assert.doesNotMatch(JSON.stringify(beats), /\[feat|✓ DM/);
});

test("only this fight's posts count", () => {
  assert.equal(fightPosts([post("Archer", "x")], {}, id - 1).length, 1);
  assert.equal(fightPosts([post("Archer", "x")], {}, id + 1).length, 0);
  const old = { id: 1, name: "Archer", text: "🎯 hit Rat for 3 damage — with Longbow, 12 to hit · [feat 0:rat-0:1]" };
  assert.deepEqual(fightPosts([old, ...posts], { enemies: [{ id: "foe-0" }] }, null).map(entry => entry.id), posts.map(entry => entry.id));
});

test("a phone's own lines: when you're up, your last move and what's left", () => {
  const order = [{ key: "pc:0", name: "The Mage" }, { key: "en:a", name: "Golem 2", status: "down" }, { key: "pc:1", name: "Archer" }];
  assert.equal(whenUp(order, "pc:0", "pc:0"), "You're up first");
  assert.equal(whenUp(order, "pc:0", "pc:1"), "You go after Mage", "a fallen enemy isn't waited for");
  assert.equal(whenUp(order, "pc:0", ""), "");
  assert.equal(lastMove(posts, "Archer"), "You brought down Golem 2: 37 damage with Longbow");
  assert.equal(lastMove(posts, "The Mage"), "You hit 2 enemies at once: 52 damage with Fireball");
  assert.equal(lastMove(posts, "Nobody"), "");
  assert.deepEqual(whatsLeft({ resources: [{ name: "Slots", slots: { 1: 4, 3: 2 } }, { name: "Rage (long rest)", max: 4 }] }, { used: { "slot:1": 4, "slot:3": 1, "Rage (long rest)": 1 } }), ["Spell slots: 3rd ×1", "Rage: 3 of 4"]);
});

test("who's in the fight, and how many foes still stand", () => {
  const party = names.map(name => ({ name }));
  assert.deepEqual(fightersIn(party, { party: { 0: 9, 2: 14 } }).map(entry => entry.index), [0, 2]);
  assert.equal(fightersIn(party, { party: {} }).length, 3);
  assert.deepEqual(fightersIn(party, null, index => index === 1).map(entry => entry.index), [0, 2]);
  assert.equal(foesLeft({ enemies: [{ status: "ok" }, { status: "down" }] }), "1 enemy still standing");
  assert.equal(foesLeft({ enemies: [{ status: "ok" }, { status: "bloodied" }] }), "2 enemies still standing");
});

test("nothing starts a waiting fight by accident", () => {
  const bar = app.slice(app.indexOf('$("turn-bar").onclick'), app.indexOf('setInterval(() => { if (!document.hidden && !$("turn-bar").hidden)'));
  assert.doesNotMatch(bar, /pickUpFight\(/, "the bar leads to the card; only the card's button starts the fight");
  assert.match(app, /if \(waits && attackFlow\.step === "ready"\) blocked = /);
  assert.match(app, /boardMode \|\| onHold\(\)\) \{ guide\.hidden/);
});

test("the TV's waiting screen: text only, public posts only, no Claude call, and it steps aside for the DM", () => {
  const hold = app.slice(app.indexOf("function drawBoardHold("), app.indexOf("function drawBoard()"));
  assert.ok(hold.length > 500);
  assert.doesNotMatch(hold, /innerHTML|advise|dmAsk|postScene|postAction/);
  assert.match(hold, /HOLD_ASIDE_MS/);
  assert.match(app, /drawBoardHold\(latest\);\n  drawRiddleBoard\(latest\);/, "latest is the newest update everyone may see");
});

test("app.js still parses as a module (a name imported twice breaks every phone)", async () => {
  const { execFileSync } = await import("node:child_process");
  execFileSync(process.execPath, ["--check", "--input-type=module"], { input: app });
});
