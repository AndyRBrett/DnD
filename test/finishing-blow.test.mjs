// Finishing blow on the TV: a boss or the last enemy going down plays on the
// hero card (`newlyDown`, `finalBlow`, `finishingBlows` in src/gamenight.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newlyDown, finalBlow, finishingBlows, appliedHits, noteApplied, BLOW_WINDOW_MS, assaultOn, tagTeams, ASSAULT_HOLD_MS } from "../src/gamenight.js";
import { hitHandledText, hitMark, parseHitReport } from "../src/encounter.js";
import { hitPlans, handledText } from "../src/autopilot.js";

const foe = (id, name, status) => ({ id, name, status });
let nextId = 1;
// A hit the DM applied that knocked the enemy out carries 💀 (mark "" for one that didn't).
const hit = (name, text, how = "applied", mark = "💀") => ({ id: nextId++, name, text: text + (how ? " · ✓ DM " + how + (how === "applied" && mark ? " " + mark : "") : "") });

test("only enemies newly down", () => {
  const seen = new Set(["a"]);
  assert.deepEqual(newlyDown([foe("a", "Goblin 1", "down"), foe("b", "Goblin 2", "down"), foe("c", "Ogre", "ok")], seen).map(e => e.id), ["b"]);
  assert.deepEqual(newlyDown(null, seen), []);
});

test("the final blow is the newest hit on that enemy", () => {
  const actions = [hit("Mira", "🎯 hit Ogre for 9 damage — 17 to hit"), hit("Roan", "🎯 hit Goblin 1 for 4 damage"), hit("The White Wizard", "🎯 hit Ogre for 14 damage — critical hit")];
  assert.deepEqual(finalBlow("Ogre", actions), { who: "The White Wizard", amount: 14, crit: true });
  assert.deepEqual(finalBlow("the ogre", actions).amount, 14);
  assert.equal(finalBlow("Dragon", actions), null);
});

test("a boss going down mid-fight plays; an ordinary foe doesn't", () => {
  const actions = [hit("Mira", "🎯 hit Grax the Cruel for 11 damage")];
  const seen = new Set();
  const shows = finishingBlows([foe("g", "Grax the Cruel", "down"), foe("o", "Orc 1", "ok"), foe("p", "Orc 2", "ok")], seen, actions, ["Grax the Cruel"]);
  assert.equal(shows.length, 1);
  assert.equal(shows[0].kicker, "Boss down!");
  assert.equal(shows[0].variant, "down");
  assert.equal(shows[0].initials, "☠");
  assert.equal(shows[0].role, "Final blow: Mira · 11 damage");
  assert.deepEqual(shows[0].lines, ["2 enemies still standing"]);
  assert.equal(shows[0].say, "Grax the Cruel is down! Final blow, Mira.");
  assert.deepEqual(finishingBlows([foe("o", "Orc 1", "down"), foe("p", "Orc 2", "ok")], new Set(), actions, ["Grax the Cruel"]), []);
});

test("numbered copies of a boss count by their base name", () => {
  const shows = finishingBlows([foe("x", "Ogre Chief 2", "down"), foe("y", "Ogre Chief 1", "ok")], new Set(), [], ["Ogre Chief"]);
  assert.equal(shows.length, 1);
  assert.equal(shows[0].role, "Defeated");
  assert.deepEqual(shows[0].lines, ["1 enemy still standing"]);
});

test("the last enemy down is the victory, and a boss last is one card", () => {
  const actions = [hit("Roan", "🎯 hit Orc 2 for 6 damage")];
  const won = finishingBlows([foe("o", "Orc 1", "down"), foe("p", "Orc 2", "down")], new Set(["o"]), actions);
  assert.equal(won.length, 1);
  assert.equal(won[0].kicker, "Victory!");
  assert.deepEqual(won[0].lines, ["The last enemy falls"]);
  const boss = finishingBlows([foe("g", "Grax", "down")], new Set(), [], ["Grax"]);
  assert.equal(boss.length, 1);
  assert.equal(boss[0].kicker, "Victory!");
  assert.deepEqual(boss[0].lines, ["The last enemy falls, and it was the boss"]);
  assert.deepEqual(finishingBlows([], new Set(), []), []);
});

test("the TV plays it from the fight's own state, text only, never on a fresh load", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
  assert.match(app, /if \(!board\.down \|\| first \|\| !board\.combat\) \{\n\s+board\.down = new Set\(newlyDown\(foes, new Set\(\)\)\.map\(enemy => enemy\.id\)\);/);
  assert.match(app, /for \(const show of ended \? \[\] : finishingBlows\(foes, board\.down, state\.actions \?\? \[\], bosses, board\.appliedAt, now, combos\)\) \{ foldAssault\(show\); boardShow\(\{ type: "hero", \.\.\.show \}\); \}/);
  assert.match(app, /const combos = tagTeams\(currentFightPosts\(\), \(state\.party \?\? \[\]\)\.map\(member => member\.name\)\)\.filter\(combo => combo\.id === board\.assaultHold\?\.id\);/, "an assault already flashed isn't called again on the card");
  assert.match(app, /board\.appliedAt = noteApplied\(board\.appliedAt \?\? new Map\(\), state\.actions \?\? \[\], board\.appliedAt \? now : 0\);/);
  assert.match(app, /filter\(scene => !sceneAudience\(scene\.text\)\)\.map\(scene => parseBoss\(sceneText\(scene\)\)\?\.name\)/);
  const show = app.slice(app.indexOf("function showHero("), app.indexOf("function showCredits("));
  assert.ok(!/innerHTML/.test(show));
  assert.match(show, /classList\.toggle\("is-down", item\.variant === "down"\)/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^{}]*\.board-hero\.is-down \.hero-emblem[,{][^}]*animation:none\}/);
});

test("only a hit the DM applied counts, never a pending or dismissed report", () => {
  const actions = [hit("Mira", "🎯 hit Ogre for 9 damage"), hit("Roan", "🎯 hit Ogre for 20 damage", "dismissed"), hit("Kael", "🎯 hit Ogre for 5 damage", null)];
  assert.deepEqual(finalBlow("Ogre", actions), { who: "Mira", amount: 9, crit: false });
  assert.equal(finalBlow("Ogre", [hit("Kael", "🎯 hit Ogre for 5 damage", null)]), null);
  assert.deepEqual([...appliedHits(actions)], [String(actions[0].id)]);
});

test("the most recently applied hit gets the credit, and only a fresh one", () => {
  const older = hit("Mira", "🎯 hit Ogre for 9 damage");
  const newer = hit("Roan", "🎯 hit Ogre for 6 damage");
  const actions = [older, newer];
  const t = 100000;
  // The DM applied Roan's newer report first, then Mira's killing hit.
  const seen = new Map([[String(newer.id), t - 3000], [String(older.id), t - 500]]);
  assert.equal(finalBlow("Ogre", actions, seen, t).who, "Mira");
  const shows = finishingBlows([foe("o", "Ogre", "down")], new Set(), actions, [], seen, t);
  assert.equal(shows[0].role, "Final blow: Mira · 9 damage");
  // A manual HP drop long after the last hit: nobody gets the credit.
  const stale = new Map([[String(newer.id), 0], [String(older.id), t - BLOW_WINDOW_MS - 1]]);
  assert.equal(finalBlow("Ogre", actions, stale, t), null);
  assert.equal(finishingBlows([foe("o", "Ogre", "down")], new Set(), actions, [], stale, t)[0].role, "Defeated");
});

test("the TV notes when it first saw each hit applied", () => {
  const a = hit("Mira", "🎯 hit Ogre for 9 damage");
  const seen = noteApplied(new Map(), [a, hit("Roan", "🎯 hit Ogre for 4 damage", null)], 0);
  assert.deepEqual([...seen], [[String(a.id), 0]]);
  const b = hit("Roan", "🎯 hit Ogre for 4 damage");
  noteApplied(seen, [a, b], 5000);
  assert.equal(seen.get(String(a.id)), 0);
  assert.equal(seen.get(String(b.id)), 5000);
  assert.equal(appliedHits([b]).size, 1);
});

test("a won fight holds its last frame before combat ends, and a hit that didn't kill never plays Victory", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const end = app.slice(app.indexOf("async function toggleCombat("), app.indexOf("await backend.combatEnd(room);"));
  assert.match(end, /if \(enemies\.length && enemies\.every\(enemyOut\)\) \{/);
  assert.match(end, /await publishCombat\(\)\.catch\(\(\) => \{\}\);\s+await new Promise\(resolve => setTimeout\(resolve, FINAL_FRAME_MS\)\);/);
  assert.ok(!/terminalFoes/.test(app));
  // The server autopilot (host screen away) holds the same last frame.
  const server = readFileSync(new URL("../supabase/functions/dnd-advise/index.ts", import.meta.url), "utf8");
  const won = server.slice(server.indexOf("if (enemies.length && enemies.every(enemyOut)) {"));
  assert.match(won, /^if \(enemies\.length && enemies\.every\(enemyOut\)\) \{[^]*?await asHost\(code, "combat_enemies", \{ enemies: publicEnemies\(enemies\) \}\)\.catch\(\(\) => null\);\s+await new Promise\(resolve => setTimeout\(resolve, FINAL_FRAME_MS\)\);\s+await asHost\(code, "combat_end"\);/);
});

test("only the hit that itself knocked the enemy out gets the credit, never one before a manual HP edit", () => {
  const t = 200000;
  // Mira's 3-damage hit was applied 2 seconds ago, then the DM dropped the
  // Ogre to 0 by hand: her hit didn't knock it out, so nobody gets the credit.
  const small = hit("Mira", "🎯 hit Ogre for 3 damage", "applied", "");
  const seen = new Map([[String(small.id), t - 2000]]);
  assert.equal(finalBlow("Ogre", [small], seen, t), null);
  assert.equal(finishingBlows([foe("o", "Ogre", "down")], new Set(), [small], [], seen, t)[0].role, "Defeated");
  // A hit marked as the one that bloodied it doesn't count as the kill either.
  const blood = hit("Roan", "🎯 hit Ogre for 9 damage", "applied", "🩸");
  assert.equal(finalBlow("Ogre", [blood], new Map([[String(blood.id), t - 1000]]), t), null);
  // The killing hit, marked 💀, does.
  const kill = hit("Kael", "🎯 hit Ogre for 7 damage", "applied", "💀");
  assert.equal(finalBlow("Ogre", [small, kill], new Map([[String(small.id), t - 2000], [String(kill.id), t - 500]]), t).who, "Kael");
});

test("the DM's screen and the server mark what each applied hit did", () => {
  const ogre = { id: "o", name: "Ogre", hp: 30, maxHp: 30, ac: 10 };
  assert.equal(hitMark(ogre, { ...ogre, hp: 20 }), "");
  assert.equal(hitMark(ogre, { ...ogre, hp: 15 }), "🩸");
  assert.equal(hitMark({ ...ogre, hp: 10 }, { ...ogre, hp: 0 }), "💀");
  assert.equal(hitMark(ogre, { ...ogre, hp: 0 }), "💀");
  assert.equal(hitMark({ ...ogre, hp: 12 }, { ...ogre, hp: 5 }), "");
  const line = "🎯 hit Ogre for 15 damage — with Maul, 18 to hit";
  assert.equal(hitHandledText(line, "applied", "🩸"), line + " · ✓ DM applied 🩸");
  assert.equal(hitHandledText(line, "dismissed", "💀"), line + " · ✓ DM dismissed");
  assert.equal(hitHandledText(hitHandledText(line, "applied", "💀"), "applied"), line + " · ✓ DM applied");
  const parsed = parseHitReport(line + " · ✓ DM applied 💀");
  assert.equal(parsed.handled, true);
  assert.equal(parsed.amount, 15);
  assert.equal(parsed.detail, "with Maul, 18 to hit");
  assert.equal(appliedHits([{ id: 1, name: "Mira", text: line + " · ✓ DM applied 🩸" }]).size, 1);
  // The server autopilot marks the hit it applies.
  const room = { actions: [{ id: 5, name: "Mira", text: "🎯 hit Ogre for 30 damage" }], party: [] };
  const { plans } = hitPlans(room, [ogre], { seen: 0 });
  assert.equal(plans[0].mark, "💀");
  assert.equal(handledText(plans[0]), "🎯 hit Ogre for 30 damage · ✓ DM applied 💀");
  // The host screen marks it from the HP before and after.
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  assert.match(app, /const after = enemies\.find\(enemy => enemy\.id === target\.id\);[^]*?markHit\(action, "applied", hitMark\(before, after\)\);/);
});

test("⚡ a full assault on the foe rides on its finishing-blow card", () => {
  const party = ["Mira", "Roan", "Ash", "The Brute"];
  const posts = [
    { id: 1, name: "Mira", text: "🎯 hit Grax for 5 damage" },
    { id: 2, name: "Roan", text: "🎯 hit Grax for 6 damage" },
    { id: 3, name: "Ash", text: "🎯 hit Grax for 4 damage" },
    { id: 4, name: "The Brute", text: "🎯 hit Grax for 12 damage · ✓ DM applied 💀" }
  ];
  const combos = tagTeams(posts, party);
  assert.equal(assaultOn(combos, "the grax")?.id, 4);
  assert.equal(assaultOn(combos, "Orc"), null);
  assert.equal(assaultOn(combos.filter(c => c.size < 4), "Grax"), null, "a pile-on isn't a full assault");
  const [card] = finishingBlows([foe("g", "Grax", "down")], new Set(), posts, ["Grax"], null, Date.now(), combos);
  assert.deepEqual(card.lines, ["The last enemy falls, and it was the boss", "⚡ Full assault: 4 heroes on it"]);
  assert.equal(card.assault, 4);
  assert.equal(card.say, "Grax is down! Final blow, Brute. Full assault!");
  const foeDown = [foe("g", "Grax", "down")];
  const manual = posts.map(p => ({ ...p, text: p.text.replace(" · ✓ DM applied 💀", "") }));
  assert.equal(finishingBlows(foeDown, new Set(), manual, ["Grax"], null, Date.now(), combos)[0].assault, undefined, "manual HP has no finishing hit");
  const later = [...manual, { ...posts[3], id: 5 }];
  assert.equal(finishingBlows(foeDown, new Set(), later, ["Grax"], null, Date.now(), combos)[0].assault, undefined, "a later KO is not the hit that completed the combo");
  const [plain] = finishingBlows([foe("g", "Grax", "down")], new Set(), posts, ["Grax"]);
  assert.equal(plain.assault, undefined, "no combos passed: the card is as before");
  assert.ok(ASSAULT_HOLD_MS > 0 && ASSAULT_HOLD_MS < BLOW_WINDOW_MS);
});

test("the TV holds a full assault flash so the card can carry it, and plays it otherwise", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const draw = app.slice(app.indexOf("function drawTagTeams("), app.indexOf("function keepFightPosts("));
  assert.match(draw, /if \(best\.size < 4\) \{ boardFlash\(flash\.text, flash\.kind\); return; \}/);
  assert.match(draw, /const play = \(\) => \{ board\.assaultHold = null; \(board\.assaultPlayed \?\?= new Set\(\)\)\.add\(best\.id\); boardFlash\(flash\.text, flash\.kind\); \};/);
  assert.match(draw, /board\.assaultHold = \{ id: best\.id, play, timer: setTimeout\(play, ASSAULT_HOLD_MS\) \};/);
  assert.match(draw, /if \(board\.assaultHold\) \{ clearTimeout\(board\.assaultHold\.timer\); board\.assaultHold\.play\(\); \}/, "a second assault never drops the first");
  assert.match(draw, /if \(!combat\) \{ board\.tagSeen = null; board\.assaultPlayed = null; return; \}/);
  assert.match(draw, /function foldAssault\(show\) \{\n  if \(show\.assault == null \|\| board\.assaultHold\?\.id !== show\.assault\) return;\n  clearTimeout\(board\.assaultHold\.timer\);/);
});
