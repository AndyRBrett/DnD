// The call to act: your turn, a roll you owe, a reaction (src/app.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const part = (from, to) => app.slice(app.indexOf(from), app.indexOf(to, app.indexOf(from)));

test("sound unlocks when a touch ends, on every tap, not on pointerdown", () => {
  assert.match(app, /for \(const tap of \["pointerup", "touchend", "click", "keydown"\]\)/);
  assert.doesNotMatch(app, /"pointerdown", \(\) => audioContext\(\)/);
});
test("the banner always shows; the bell only silences the sound and buzz", () => {
  const alert = part("function alertMe(", "function soundAlert(");
  assert.match(alert, /if \(boardMode\) return;\n  showCall\(kind, text, index\);\n  soundAlert\(kind\);/);
  assert.match(part("function soundAlert(", "const CALL_NUDGE"), /^function soundAlert\(kind\) \{\n  if \(!alertsOn\(\)\) return;/);
  assert.match(part("function soundAlert(", "const CALL_NUDGE"), /isHost \? null : navigator\.audioSession/, "the host's mic session is left alone");
});
test("a player's phone stays awake in a fight; the host's own wake lock is untouched", () => {
  const awake = part("function keepAwake(", "function stopMic(");
  assert.match(awake, /if \(boardMode \|\| isHost \|\| !state\) return;/);
  assert.match(awake, /else if \(!listening\) releaseScreen\(\);/);
});
test("the TV never shows a call, and a call keeps the character it's for", () => {
  assert.match(part("function showCall(", "function hideCall("), /^function showCall\(kind, text, index = myIndex\(\)\) \{\n  if \(boardMode\) return;/);
  assert.match(part("function settleCall(", "const AI_DM_FOLLOW"), /const \{ index \} = call;/);
  assert.match(part("function concentrationCheck(", "function drawConcentration("), /alertMe\("roll", "Concentration save, DC " \+ dc, index\);/);
});
test("the bar above the tabs stays up for everyone, owed rolls first, and never on the TV", () => {
  const bar = part("function drawTurnBar(", "$(\"turn-bar\").onclick");
  assert.doesNotMatch(bar, /!isHost|isHost \|\||setTimeout/, "the DM's phone shows it too, and nothing times it out");
  assert.match(bar, /const combat = ended \|\| boardMode \? null/);
  assert.match(bar, /const owed = boardMode \? \[\] : rollsOwed\(\)/);
  assert.ok(bar.indexOf("owed.length") < bar.indexOf("else if (current)"));
});
