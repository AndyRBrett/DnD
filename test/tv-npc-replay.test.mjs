import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { npcScene, parseNpcTalk } from "../src/gamenight.js";
import { addressScene, sceneAudience } from "../src/encounter.js";

test("the TV can replay the current public NPC line without a new request or an automatic read", async () => {
  const read = file => readFile(new URL("../" + file, import.meta.url), "utf8");
  const app = await read("src/app.js");
  const html = await read("src/index.html");
  assert.match(html, /<button id="board-npc-replay"[^>]+ hidden>/);
  const first = app.indexOf("function boardNpcReply()");
  const last = app.indexOf("// On a phone:", first);
  const replay = app.slice(first, last);
  assert.match(app, /if \(!first && latest && !ended\) readAloud\(latest\)/);
  assert.match(app, /drawBoardNpcReplay\(\);\n  drawRiddleBoard\(latest\)/);
  const calls = [], button = { hidden: true };
  const reply = npcScene("Mira", "Roan", "Meet me at dawn.");
  const ctx = { boardMode: true, ended: false, state: { scenes: [{ text: reply }] }, window: { speechSynthesis: {} },
    sceneAudience, parseNpcTalk, $: () => button, boardVoiceOn: () => ctx.sound, sound: true,
    speaking: () => ctx.playing, sayAll: (...args) => { calls.push(args); ctx.playing = true; }, speechWaiting: reply };
  vm.createContext(ctx);
  vm.runInContext(replay + "\ndrawBoardNpcReplay();", ctx);
  assert.equal(button.hidden, false);
  assert.deepEqual(calls, [], "cold rendering does not speak by itself");
  button.onclick();
  button.onclick();
  assert.deepEqual(calls, [["Meet me at dawn.", "Mira"]]);
  assert.equal(ctx.speechWaiting, null, "manual playback replaces the queued read");
  ctx.playing = false;
  const hiddenCases = [
    { sound: false }, { ended: true }, { boardMode: false }, { window: {} },
    { state: { scenes: [{ text: addressScene(reply, ["Roan"]) }] } },
    { state: { scenes: [{ text: reply }, { text: "The party leaves." }] } },
  ];
  for (const override of hiddenCases) {
    const before = Object.fromEntries(Object.keys(override).map(key => [key, ctx[key]]));
    Object.assign(ctx, override);
    vm.runInContext("drawBoardNpcReplay()", ctx);
    assert.equal(button.hidden, true);
    button.onclick();
    assert.equal(calls.length, 1, "even a stale click cannot play a hidden reply");
    Object.assign(ctx, before);
  }
});
