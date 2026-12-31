// Pausing a fight and picking it back up (src/encounter.js fightHeld).
import test from "node:test";
import assert from "node:assert/strict";
import { pauseScene, pausedFight, pauseShown, fightLeftOff, fightHeld, resumeScene, FIGHT_QUIET, FIGHT_RESUMED } from "../src/encounter.js";
import { untagged } from "../src/advice.js";
import { rightNow } from "../src/gamenight.js";
import { readFileSync } from "node:fs";

const HOUR = 3600000, NOW = 1_800_000_000_000;
const combat = { round: 3, turn: "pc:1", enemies: [
  { id: "foe-aaaaaa", name: "Mirror Double 1", status: "ok", conditions: ["📍 Near", "Prone"] },
  { id: "foe-bbbbbb", name: "Mirror Double 2", status: "down", conditions: ["Poisoned"] }
], party: {} };
const scene = (id, text, created = NOW) => ({ id, text, created });

test("a pause holds this very turn until it's picked back up", () => {
  const paused = pauseScene(combat, "The White Wizard");
  assert.match(paused, /^⏸️ The fight is paused in round 3\. White Wizard is up when you're back\. · pause /u);
  assert.equal(pauseShown(paused), "⏸️ The fight is paused in round 3. White Wizard is up when you're back.");
  assert.equal(untagged(paused), pauseShown(paused), "Claude never reads the tag either");
  const room = { combat, scenes: [scene(1, "The hall shakes."), scene(2, paused), scene(3, "🔒 To: Roan\nYou hear a whisper.")], actions: [] };
  assert.equal(pausedFight(room), true, "a later note doesn't unpause it");
  assert.equal(fightHeld(room, NOW), "paused");
  assert.equal(pausedFight({ ...room, scenes: [...room.scenes, scene(4, FIGHT_RESUMED + " Round 3.")] }), false);
  assert.equal(pausedFight({ ...room, combat: { ...combat, turn: "pc:2" } }), false, "the DM moved the turn on");
  assert.equal(pausedFight({ ...room, combat: { ...combat, enemies: [{ id: "other" }] } }), false, "an old marker never holds a new fight");
  assert.equal(pausedFight({ ...room, combat: null }), false);
  assert.equal(pausedFight({ combat: { ...combat, turn: null }, scenes: [scene(1, pauseScene({ ...combat, turn: null }))] }), true, "before the first turn too");
});

test("a fight left mid-round waits for the table to come back", () => {
  const blow = { id: 50, name: "Roan", text: "🎯 hit Mirror Double 1 for 9 damage", created: NOW - 100 * HOUR };
  const room = { combat, scenes: [scene(1, "The hall shakes.", NOW - 100 * HOUR)], actions: [blow] };
  assert.equal(fightLeftOff(room, NOW), true);
  assert.equal(fightHeld(room, NOW), "left");
  assert.equal(fightLeftOff(room, NOW - 100 * HOUR + FIGHT_QUIET - 1), false, "a dinner break isn't the end of the night");
  const chat = { id: 51, name: "Roan", text: "I'm here!", created: NOW - 60000 };
  assert.equal(fightLeftOff({ ...room, actions: [blow, chat] }, NOW), true, "saying hello doesn't set the enemies off");
  for (const text of ["⚔️ Mirror Double 1 attacks Roan", "🎯 missed Mirror Double 1", "⏭️ ends their turn"]) {
    assert.equal(fightLeftOff({ ...room, actions: [blow, chat, { ...chat, id: 52, text, created: NOW - 1000 }] }, NOW), false, "playing on starts it again: " + text);
  }
  assert.equal(fightLeftOff({ ...room, scenes: [...room.scenes, scene(9, FIGHT_RESUMED + " Round 3.", NOW)] }, NOW), false);
  // Forty hellos push the last blow out of the room's posts: the enemies still wait.
  const hellos = Array.from({ length: 40 }, (_, index) => ({ ...chat, id: 60 + index, created: NOW - 60000 + index }));
  assert.equal(fightLeftOff({ ...room, actions: hellos }, NOW), true);
  assert.equal(fightLeftOff({ ...room, actions: [...hellos.slice(1), { ...chat, id: 120, text: "🎯 attacks Mirror Double 1 — with Bow, 12 to hit", created: NOW - 10 }] }, NOW), false, "a blow tonight starts it");
  assert.equal(fightLeftOff({ ...room, actions: hellos, scenes: [...room.scenes, scene(9, FIGHT_RESUMED + " Round 3.", NOW - 120000)] }, NOW), false, "and so does the DM");
  assert.equal(fightLeftOff({ ...room, combat: { ...combat, round: 1 }, actions: hellos }, NOW), false, "a new fight after a long chat isn't an old one");
  // A new fight after a quiet week: last week's blows are the old fight's.
  assert.equal(fightLeftOff({ ...room, fightEnd: 50, actions: [blow, chat] }, NOW), false);
  assert.equal(fightLeftOff({ ...room, combat: { ...combat, turn: null } }, NOW), false, "nobody's turn yet");
  assert.equal(fightHeld({ combat, scenes: [], actions: [] }, NOW), "");
});

test("picking it up says where everyone stands, with no enemy number", () => {
  const text = resumeScene({ combat, up: "The White Wizard", party: [{ name: "Roan" }, { name: "The White Wizard" }, { name: "Dum Dum" }],
    hp: { Roan: { hp: 0, max: 40 }, "The White Wizard": { hp: 22, max: 38 } }, story: "The mirrors crack." });
  assert.match(text, /^▶️ Back to the fight! Round 3, and White Wizard is up\./u);
  assert.match(text, /Where we were: The mirrors crack\./);
  assert.match(text, /• Mirror Double 1: still fresh, Prone\n• Mirror Double 2: down(?:\n|$)/);
  assert.doesNotMatch(text, /📍|Poisoned/u);
  assert.match(text, /• Roan: down\n• White Wizard: 22 of 38 HP$/);
  assert.ok(resumeScene({ combat, story: "x".repeat(5000) }).length <= 1400);
});

test("a phone coming back to a paused fight says so", () => {
  assert.equal(rightNow({ fight: true, round: 3, turn: { name: "Roan", kind: "pc" }, me: "Roan", held: "paused" }), "The fight is paused in round 3. You're up when it picks back up.");
});

test("no driver runs a held fight, and the app's words cost no Claude call", () => {
  const server = readFileSync(new URL("../supabase/functions/dnd-advise/index.ts", import.meta.url), "utf8");
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const held = server.indexOf("if (fightHeld(room)) return");
  assert.ok(held > server.indexOf("reactionsDue(room, used)") && held < server.indexOf("lairDueUsed(room, enemies, used)"), "settles what was rolled, then waits");
  const step = app.slice(app.indexOf("function aiDmFightStep("));
  assert.ok(step.indexOf("if (heldNow())") > 0 && step.indexOf("if (heldNow())") < step.indexOf("const lairBoss"));
  const hold = app.slice(app.indexOf("async function holdFight("), app.indexOf("function drawPause("));
  assert.doesNotMatch(hold, /dmAsk|aiDmTurn|advise/);
});

test("ending a turn starts a left fight again, and can't start a paused one", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const end = app.slice(app.indexOf('$("combat-end-turn").onclick'), app.indexOf('$("delay-turn").onclick'));
  assert.match(end, /const left = heldNow\(\) === "left";[\s\S]*combatPassTurn\(room, me\);[\s\S]*if \(left\) await backend\.postAction\(room, me, END_TURN\)/);
  // On hold (paused, or left and not unlocked on this phone) there's no End turn at all.
  assert.match(app, /\$\("combat-end-turn"\)\.hidden = !myTurn \|\| onHold\(\)/);
  assert.match(app, /return Boolean\(held\) && !\(held === "left" && playingOn === turnHeld\(\)\);/, "only a left fight can be unlocked from a phone");
});

test("the natural voice never reads the tag, and the TV doesn't spend it on the markers", async () => {
  const { stripTypeScriptTypes } = await import("node:module");
  const voice = readFileSync(new URL("../supabase/functions/dnd-voice/index.ts", import.meta.url), "utf8");
  const at = voice.indexOf("export function speechText");
  const speechText = new Function("MAX_CHARS", stripTypeScriptTypes(voice.slice(at, voice.indexOf("\n}\n", at) + 3)).replace("export ", "") + "return speechText;")(3000);
  assert.equal(speechText(pauseScene(combat, "Roan")), "The fight is paused in round 3. Roan is up when you're back.");
  assert.equal(speechText("The hall · shakes."), "The hall · shakes.");
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  assert.match(app, /\[FIGHT_PAUSED, FIGHT_RESUMED\]\.some\(mark => String\(scene\.text\)\.startsWith\(mark\)\)\) return;/);
});
