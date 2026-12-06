// Enemy turn rules (tonight's table: Rainwrought Wisp 2 ran its turn three
// times in one round, the Drowner breathed twice, and a round's narration
// called on Arcturus while it was Dum Dum's turn).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { enemyTurnCheck, fightTurnNow, fixTurnCall, fightTurnLine, freshFight, combatOrder } from "../src/encounter.js";
import { turnPosts, tableText } from "../src/autopilot.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const party = [{ name: "Arcturus" }, { name: "Dum Dum" }, { name: "The White Wizard" }, { name: "Brother Oslo" }];
const wisp = { id: 2, name: "Rainwrought Wisp 2", hp: 20, maxHp: 30, initiative: 14 };
const combat = (turn, round = 1, extra = {}) => ({ round, turn, party: { 0: 18, 1: 15, 2: 9, 3: 12 }, enemies: [wisp], ...extra });

test("an enemy takes its turn once a round, on its own turn", () => {
  const order = combatOrder(combat("en:2"), party);
  assert.equal(enemyTurnCheck(wisp, combat("en:2"), order), "");
  // After it ran this round: a second Run turn is caught.
  assert.equal(enemyTurnCheck({ ...wisp, ran: 1 }, combat("en:2"), order), "Rainwrought Wisp 2 already took its turn this round.");
  // Next round it may go again.
  assert.equal(enemyTurnCheck({ ...wisp, ran: 1 }, combat("en:2", 2), order), "");
  // Someone else's turn.
  assert.equal(enemyTurnCheck(wisp, combat("pc:1"), order), "It's Dum Dum's turn, not Rainwrought Wisp 2's.");
  assert.equal(enemyTurnCheck(wisp, combat("pc:2"), order), "It's White Wizard's turn, not Rainwrought Wisp 2's.");
  // Down, and no turn order running (only the once-a-round rule applies).
  assert.equal(enemyTurnCheck({ ...wisp, hp: 0 }, combat("en:2"), order), "Rainwrought Wisp 2 is down.");
  assert.equal(enemyTurnCheck(wisp, combat(null), []), "");
  assert.equal(enemyTurnCheck({ ...wisp, ran: 1 }, combat(null), []), "Rainwrought Wisp 2 already took its turn this round.");
  assert.equal(enemyTurnCheck(wisp, null), "");
});

test("a new fight clears the last fight's turn stamps", () => {
  // A survivor that acted in round 1 of the last fight goes again in this one's round 1.
  const [survivor, other] = freshFight([{ ...wisp, ran: 1, spent: { breath: true } }, { id: 3, name: "Drowner", hp: 40 }]);
  assert.equal(survivor.ran, undefined);
  assert.deepEqual(survivor.spent, { breath: true });
  assert.equal(enemyTurnCheck(survivor, combat("en:2"), combatOrder(combat("en:2"), party)), "");
  assert.deepEqual(other, { id: 3, name: "Drowner", hp: 40 });
});

test("a fight narration only calls on whoever's turn it is", () => {
  const narration = "Round one ends in smoke and candle-glow. Dum Dum shrugs off the Third Toll's ring. The shard burns at your belt. Arcturus, your bow is up and the Keeper is a breath from breaking. What do you do?";
  // Tonight: it was Dum Dum's turn.
  const fixed = fixTurnCall(narration, party, { kind: "pc", name: "Dum Dum" });
  assert.equal(fixed.called, "Arcturus");
  assert.equal(fixed.narration, "Round one ends in smoke and candle-glow. Dum Dum shrugs off the Third Toll's ring. The shard burns at your belt. Dum Dum, it's your turn.");
  // Arcturus's own turn: left alone.
  assert.deepEqual(fixTurnCall(narration, party, { kind: "pc", name: "Arcturus" }), { narration, called: "" });
  // An enemy's turn: nobody is called on.
  assert.equal(fixTurnCall(narration, party, { kind: "enemy", name: "Faceless Bellbound 2" }).narration, "Round one ends in smoke and candle-glow. Dum Dum shrugs off the Third Toll's ring. The shard burns at your belt.");
  // A short name ("Oslo"), and "The White Wizard" without "The".
  assert.equal(fixTurnCall("The rain falls. Oslo, what do you do?", party, { kind: "pc", name: "Dum Dum" }).called, "Brother Oslo");
  assert.equal(fixTurnCall("The rain falls. White Wizard, what now?", party, { kind: "pc", name: "Arcturus" }).narration, "The rain falls. Arcturus, it's your turn.");
  // A name mid-story (not a closing call) stays; no fight: untouched.
  const early = "Oslo, the Keeper staggers. Then the rope hums. The candles gutter. The bell waits.";
  assert.equal(fixTurnCall(early, party, { kind: "pc", name: "Dum Dum" }).called, "");
  assert.equal(fixTurnCall(narration, party, null).called, "");
  // "Dum" alone is never taken for Dum Dum.
  assert.equal(fixTurnCall("The bell tolls. Dum, dum, dum. What do you do?", party, { kind: "pc", name: "Arcturus" }).called, "");
});

test("TABLE STATE names whose turn it is and who's next", () => {
  const room = { combat: combat("pc:1"), party };
  const order = combatOrder(room.combat, party);
  assert.equal(fightTurnNow(room, [wisp]).name, "Dum Dum");
  assert.match(fightTurnLine(room.combat, order), /^Fight: round 1, Dum Dum's turn; then /);
  assert.match(fightTurnLine(combat("en:2"), order), /Rainwrought Wisp 2's turn \(an enemy: the app runs it\); then Brother Oslo/);
  assert.match(tableText({ room, enemies: [wisp] }), /Fight: round 1, Dum Dum's turn; then/);
  assert.equal(fightTurnNow({ combat: combat(null), party }, [wisp]), null);
  // The server's posts go through the same fix.
  const posts = turnPosts({ narration: "The loft shakes. Arcturus, what do you do?", to: [], rolls: [] }, party, fightTurnNow(room, [wisp]));
  assert.equal(posts.scene, "The loft shakes. Dum Dum, it's your turn.");
});

test("the screen's Run turn and the server's enemy turn both check the rules", async () => {
  const app = await read("src/app.js");
  const run = app.slice(app.indexOf("run.onclick = () => {"), app.indexOf("const picker = attacks.querySelector"));
  assert.match(run, /enemyTurnCheck\(latest, state\.combat, combatOrder\(state\.combat, state\.party \?\? \[\]\)\)/);
  assert.match(run, /if \(blocked && !confirmTap\(run, "Tap again: run it anyway"\)\)/);
  assert.match(run, /setTurnTaken\(enemy\.id, plan\.spent, Number\(state\.combat\.round\) \|\| 1\)/);
  assert.ok(run.indexOf("enemyTurnCheck") < run.indexOf("planTurn(latest)"), "checked before any dice are rolled");
  const turn = app.slice(app.indexOf("async function aiDmTurn("), app.indexOf("await backend.postScene(room, turn.to.length"));
  assert.match(turn, /fixTurnCall\(turn\.narration, state\?\.party \?\? \[\], fightTurnNow\(state, enemies\)\)/);
  assert.match(app, /lines\.push\(fightTurnLine\(combat, liveOrder\(\)\)\);/);
  const start = app.slice(app.indexOf("async function toggleCombat("), app.indexOf("await publishCombat({ round: 1, turn: null, reset: true });"));
  assert.match(start, /enemies = freshFight\(enemies\)\.map/);
  const edge = await read("supabase/functions/dnd-advise/index.ts");
  assert.match(edge, /if \(enemyTurnCheck\(enemy, room\.combat\)\) continue;/);
  assert.match(edge, /if \(!legendary\) \{\n\s*enemies = enemies\.map\(foe => foe\.id === enemy\.id \? \{ \.\.\.foe, spent: run\.spent, ran: round \} : foe\);/);
  assert.match(edge, /turnPosts\(turn, room\.party \?\? \[\], fightTurnNow\(room, enemies\)\)/);
  assert.match(edge, /fightJoin\(enemies, turn\.combat, false\);\n\s*fight\.enemies = freshFight\(fight\.enemies\);/);
  const advice = await read("src/advice.js");
  assert.match(advice, /when it's a character's, end by calling on that character alone; when it's an enemy's, the app runs it, so call on no one/);
});
