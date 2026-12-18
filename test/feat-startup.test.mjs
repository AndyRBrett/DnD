import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { earnedFeats, featKeys, newFeats, featShow } from "../src/gamenight.js";

const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
const source = app.slice(app.indexOf("const featLogFeats ="), app.indexOf("function drawBoard("));
function tv() {
  const board = {};
  const shown = [];
  let resolve;
  const fill = new Promise(done => { resolve = done; });
  // Three in the party (Brute never posts), so two heroes hitting isn't Everyone In.
  const state = { party: [{ name: "Mira" }, { name: "Ash" }, { name: "Brute" }], actions: [] };
  const draw = new Function("board", "state", "backend", "room", "isPractice", "earnedFeats", "featKeys", "newFeats", "featShow", "boardShow",
    source + "\nreturn boardFeats;"
  )(board, state, { sessionLog: () => fill }, "test", () => false, earnedFeats, featKeys, newFeats, featShow, card => shown.push(card.medal));
  return {
    shown,
    read(actions, first = false) { state.actions = actions; draw(first); },
    async backfill(actions) { resolve({ actions }); await new Promise(done => setImmediate(done)); },
  };
}
const hit = (id, name, n) => ({ id, name, text: "🎯 hit Ogre for " + n + " damage" });
const ko = (id, applied = true) => ({ id, name: "Ash", text: "🎯 hit Ogre for 7 damage" + (applied ? " · ✓ DM applied 💀" : "") });

test("TV shows a feat earned during startup once, even when the backfill includes it", async () => {
  const board = tv();
  const old = hit(30, "Mira", 35), late = hit(31, "Ash", 40);
  board.read([old], true);
  board.read([old, late]);
  assert.deepEqual(board.shown, []);
  await board.backfill([old, late]);
  board.read([old, late]);
  board.read([old, late]);
  assert.deepEqual(board.shown, ["overkill"], "no replay of Mira's old feat; Ash's new feat plays once");
});

test("TV counts an applied edit during startup against restored history", async () => {
  const board = tv();
  board.read([ko(40, false)], true);
  board.read([ko(40)]);
  await board.backfill([ko(3), ko(4), ko(40, false)]);
  board.read([ko(40)]);
  board.read([ko(40)]);
  assert.deepEqual(board.shown, ["hattrick"]);
});

test("fresh TV with no initial actions can still show its first live achievement", async () => {
  const board = tv();
  const late = hit(5, "Ash", 40);
  board.read([], true);
  await board.backfill([late]);
  board.read([late]);
  board.read([late]);
  assert.deepEqual(board.shown, ["overkill"]);
});

test("older feats outside the first room window are not replayed", async () => {
  const board = tv();
  const latest = hit(40, "Ash", 5);
  board.read([latest], true);
  await board.backfill([hit(3, "Mira", 35), latest]);
  board.read([latest]);
  assert.deepEqual(board.shown, []);
});
