import test from "node:test";
import assert from "node:assert/strict";
import { trayRoll, trayTotal, TRAY_SIDES, TRAY_QUEUE } from "../src/gamenight.js";

test("an ordinary check tumbles its d20 with the total and the DM's call", () => {
  const roll = trayRoll("The Rogue", "🎲 Dexterity check: 17 (d20: 12 + 5) · ✓ meets DC 15");
  assert.deepEqual(roll, { sides: 20, value: 12, who: "Rogue", label: "Dexterity check", total: 17, verdict: "success" });
  assert.equal(trayTotal(roll), "17 ✓");
});

test("a missed DC reads ✗, and the die that counts is the kept one", () => {
  const roll = trayRoll("Mira", "🎲 Stealth: 9 (d20: 7 (other 15) + 2, disadvantage) · ✗ under DC 12");
  assert.equal(roll.value, 7);
  assert.equal(trayTotal(roll), "9 ✗");
});

test("damage dice show their first die and the whole total", () => {
  const roll = trayRoll("Roan", "🎲 Fireball: 24 (d6: 3 + 4 + 5 + 6 + 2 + 4)");
  assert.equal(roll.sides, 6);
  assert.equal(roll.value, 3);
  assert.equal(trayTotal(roll), "24");
});

test("natural 20s and 1s are left to their cinematic, death saves to the cliffhanger", () => {
  assert.equal(trayRoll("Roan", "🎲 Insight: 20 (d20: 20 + 0)"), null);
  assert.equal(trayRoll("Roan", "🎲 Insight: 3 (d20: 1 + 2)"), null);
  assert.equal(trayRoll("Roan", "💀 death save 14"), null);
});

test("only dice the tray can draw, and only a face the die has", () => {
  assert.deepEqual(TRAY_SIDES, [4, 6, 8, 10, 12, 20]);
  assert.equal(trayRoll("Roan", "🎲 Percent: 42 (d100: 42)"), null);
  assert.equal(trayRoll("Roan", "🎲 Odd: 9 (d8: 9)"), null);
  assert.equal(trayRoll("Roan", "The rogue slips past the guard."), null);
  assert.equal(trayRoll("Roan", "🎲 DM asks: Dexterity check, DC 15"), null);
});

test("a couple of rolls wait at most", () => {
  assert.equal(TRAY_QUEUE, 2);
});
