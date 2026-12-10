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
    unlockSpeech() {}, speaking: () => ctx.playing, sayAll: (...args) => { calls.push(args); ctx.playing = true; }, speechWaiting: reply };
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

test("the first Replay activation unlocks browser speech without reading the queued scene", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const unlockCode = app.slice(app.indexOf("function unlockSpeech()"), app.indexOf("function drawBoardVoice()"));
  const replayCode = app.slice(app.indexOf("function boardNpcReply()"), app.indexOf("// On a phone:"));
  const text = npcScene("Mira", "Roan", "Meet me at dawn.");
  for (const gesture of [
    { type: "pointerdown", button: 0 },
    { type: "keydown", key: "Enter" },
    { type: "keydown", key: " " },
    { type: "click" }, // assistive technology can activate the button directly
  ]) {
    const listeners = {}, automatic = [], played = [];
    const child = {}, button = { contains: node => node === child };
    const ctx = vm.createContext({
      boardMode: true, ended: false, state: { scenes: [{ text }] },
      window: { speechSynthesis: {} }, speechSynthesis: { cancel() {}, speak() {} },
      SpeechSynthesisUtterance: function () {},
      document: { addEventListener: (type, fn, opts) => { assert.equal(opts.capture, true); listeners[type] = fn; } },
      voiceAudio: null, drawBoardVoice() {}, boardVoiceOn: () => true,
      speechUnlocked: false, speechUnlockedAt: 0, speechWaiting: { text },
      readAloud: scene => automatic.push(scene), sayAll: (...args) => played.push(args),
      sceneAudience, parseNpcTalk, $: () => button, speaking: () => played.length > 0,
    });
    vm.runInContext(unlockCode + replayCode, ctx);
    listeners[gesture.type]?.({ target: child, ...gesture });
    button.onclick();
    button.onclick();
    assert.deepEqual(automatic, []);
    assert.deepEqual(played, [["Meet me at dawn.", "Mira"]]);
    assert.equal(ctx.speechUnlocked, true);
    assert.equal(ctx.speechWaiting, null);
    // A first gesture away from Replay still reads the queued update once.
    Object.assign(ctx, { speechUnlocked: false, speechWaiting: { text } });
    listeners.pointerdown({ type: "pointerdown", button: 0, target: {} });
    assert.deepEqual(automatic, [{ text }]);
  }
});
