// Game-night moments: crit and fumble cinematics, loot reveals, the awards
// ceremony, and Claude's one-line flourish (stubbed: never calls the API).
import { test } from "node:test";
import assert from "node:assert/strict";
import { MOODS, moodSummary, moodWord, newWhispers, whisperPrompt, whisperFromAnswer, naturalRoll, cinematicLine, cinematicTitle, flourishPrompt, isFlourish, flourishText, FLOURISH, lootFound, lootRarity, lootDetail, parseAwards, awardsFor } from "../src/gamenight.js";
import { sessionStats } from "../src/encounter.js";
import { flourishRequest, readFlourish, FLOURISH_MODE, DM_TOOL_MODES } from "../src/advice.js";

test("natural 20s, critical hits and natural 1s become cinematics", () => {
  assert.deepEqual(naturalRoll("Roan", "🎲 Stealth: 30 (d20: 20 + 10)"), { face: 20, who: "Roan", label: "Stealth", kind: "check", verdict: null });
  assert.deepEqual(naturalRoll("The White Wizard", "🎲 Con save (DC 14): 6 (d20: 1 + 5) · ✗ under DC 14"), { face: 1, who: "White Wizard", label: "Con save", kind: "save", verdict: "fail" });
  assert.equal(naturalRoll("Dum Dum", "💀 death save 20: revived").kind, "death");
  assert.equal(naturalRoll("Dum Dum", "💀 death save 12: ✓"), null);
  const crit = naturalRoll("Dum Dum", "🎯 hit Guard for 24 damage — with Longsword, 26 to hit, critical");
  assert.deepEqual([crit.face, crit.kind, crit.label], [20, "attack", "Longsword · 24 damage to Guard"]);
  assert.equal(naturalRoll("Roan", "🎯 missed Bandit with Longbow (natural 1)").face, 1);
  assert.equal(naturalRoll("Roan", "🎯 hit Bandit for 9 damage — with Longbow, 17 to hit"), null, "an ordinary hit");
  assert.equal(naturalRoll("Roan", "🎲 Insight: 12 (d20: 2 + 10)"), null);
  assert.equal(naturalRoll("Roan", "🎲 Longsword damage: 20 (1d20: 20)"), null, "only a d20's own face");
  assert.equal(naturalRoll("Roan", "🎲 Wild damage: 20 (d20: 20)"), null, "a damage roll is never a natural 20");
  assert.equal(naturalRoll("Roan", "🎲 Stealth: 30 (d20: 20 (other 4) + 10)").face, 20, "advantage");
  assert.equal(cinematicTitle(crit), "CRITICAL!");
  assert.equal(cinematicTitle(naturalRoll("Roan", "🎲 Stealth: 30 (d20: 20 + 10)")), "NATURAL 20!");
});

test("every screen picks the same built-in line for the same roll", () => {
  const roll = naturalRoll("Roan", "🎲 Stealth: 30 (d20: 20 + 10)");
  assert.equal(cinematicLine(roll, "a41"), cinematicLine(roll, "a41"));
  assert.match(cinematicLine(roll, "a41"), /\S/);
  assert.doesNotMatch(cinematicLine(roll, "a41"), /\{who\}/);
  const lines = new Set(Array.from({ length: 30 }, (_, index) => cinematicLine(roll, "a" + index)));
  assert.ok(lines.size > 1, "the lines vary from roll to roll");
});

test("a natural 20 that still missed its DC, or one nobody has ruled on, never claims success", () => {
  const missed = naturalRoll("Roan", "🎲 Strength check (DC 25): 20 (d20: 20 + 0) · ✗ under DC 25");
  assert.equal(missed.verdict, "fail");
  const made = naturalRoll("Roan", "🎲 Strength check (DC 10): 20 (d20: 20 + 0) · ✓ meets DC 10");
  const open = naturalRoll("Roan", "🎲 Stealth: 30 (d20: 20 + 10)");
  const lines = roll => new Set(Array.from({ length: 40 }, (_, index) => cinematicLine(roll, "s" + index)));
  for (const line of lines(missed)) assert.doesNotMatch(line, /nails it|effortless|pulls it off/, line);
  assert.deepEqual([...lines(open)].sort(), [...lines(missed)].sort(), "unruled gets the same open lines");
  assert.ok([...lines(made)].some(line => /nails it|effortless|pulls it off|exaggerate/.test(line)));
  const savedOnOne = naturalRoll("Roan", "🎲 Dex save (DC 5): 6 (d20: 1 + 5) · ✓ meets DC 5");
  for (const line of lines(savedOnOne)) assert.doesNotMatch(line, /full on|braces wrong/, line);
  assert.match(flourishPrompt(missed), /It still failed\.$/);
  assert.match(flourishPrompt(open), /don't say whether it worked/);
  const crit = naturalRoll("Dum Dum", "🎯 hit Guard for 24 damage — with Longsword, 26 to hit, critical");
  assert.doesNotMatch(flourishPrompt(crit), /hasn't said/);
});

test("Claude's flourish: a short prompt, the cheap model, one clean line", async () => {
  assert.equal(FLOURISH_MODE, "flourish");
  assert.ok(!DM_TOOL_MODES.includes(FLOURISH_MODE), "never sent through dmRequest (no session)");
  const prompt = flourishPrompt(naturalRoll("Roan", "🎲 Stealth: 30 (d20: 20 + 10)"), "🔒 To: Roan\n" + "The vault hums. ".repeat(60));
  assert.match(prompt, /^THE MOMENT: Roan rolled a natural 20 on Stealth\./);
  assert.doesNotMatch(prompt, /🔒/);
  assert.ok(prompt.length <= 600);
  const request = JSON.parse(flourishRequest("key", prompt).body);
  assert.equal(request.model, "claude-haiku-5-5");
  assert.ok(request.max_tokens <= 200);
  assert.equal(request.messages[0].content, prompt);
  const reply = body => new Response(JSON.stringify(body), { status: 200 });
  const usage = [];
  const read = await readFlourish(reply({ stop_reason: "end_turn", model: "m", usage: { input_tokens: 90, output_tokens: 20 }, content: [{ type: "text", text: "\"Roan melts into the shadows\nlike smoke.\"" }] }), entry => usage.push(entry));
  assert.equal(read.line, "Roan melts into the shadows like smoke.");
  assert.equal(usage[0].input_tokens, 90);
  await assert.rejects(readFlourish(reply({ stop_reason: "refusal", content: [] })));
  assert.equal(isFlourish(FLOURISH + "A line."), true);
  assert.equal(flourishText(FLOURISH + "A line."), "A line.");
});

test("loot: the find, how rare it looks, and the detail the Give loot tool saves", () => {
  assert.deepEqual(lootFound("🎒 found Flame Tongue: Rare. Bonus action: the blade ignites"), { item: "Flame Tongue", detail: "Rare. Bonus action: the blade ignites" });
  assert.deepEqual(lootFound("🎒 found 38 gold pieces"), { item: "38 gold pieces", detail: "" });
  assert.equal(lootFound("🎒 uses Potion of Healing"), null);
  const key = (item, detail) => lootRarity(item, detail).key;
  assert.equal(key("Flame Tongue", "Rare. Bonus action: ignite"), "rare");
  assert.equal(key("38 gold pieces"), "coins");
  assert.equal(key("Potion of Healing", "Action: drink to regain 2d4+2 HP"), "common");
  assert.equal(key("Longsword +1"), "uncommon");
  assert.equal(key("Cloak of Elvenkind"), "uncommon");
  assert.equal(key("Mace +2"), "rare");
  assert.equal(key("Crown", "Legendary. It hums."), "legendary");
  assert.equal(key("Gem", "Very rare. A star sapphire."), "veryrare");
  assert.equal(lootDetail("rare", "Bonus action: ignite"), "Rare. Bonus action: ignite");
  assert.equal(lootDetail("", "Bonus action: ignite"), "Bonus action: ignite");
  assert.equal(lootDetail("coins", ""), "");
});

test("the awards post reads back for the TV ceremony and the winners' phones", () => {
  const { awards } = sessionStats([
    { name: "Roan", text: "🎯 hit Bandit 2 for 22 damage — critical hit, with Longbow" },
    { name: "The White Wizard", text: "🩸 takes 12 damage" }
  ], ["Roan", "The White Wizard"]);
  const post = "🏆 Tonight's awards\n" + awards.map(award => award.text).join("\n");
  const read = parseAwards(post);
  assert.deepEqual(read.map(award => award.title), awards.map(award => award.title.replace(/^\S+\s+/, "")));
  assert.deepEqual(read[0], { icon: "🌟", title: "MVP", name: "Roan", why: "22 dealt" });
  assert.deepEqual(awardsFor(read, "The White Wizard").map(award => award.title), ["Iron Wall"]);
  assert.equal(parseAwards("The party rests."), null);
});

test("the mood meter: counts, a score from groans to cheers, and words for the TV", () => {
  assert.deepEqual(MOODS.map(mood => mood.kind), ["cheer", "laugh", "gasp", "groan"]);
  const taps = [{ id: 1, kind: "cheer", seconds: 2 }, { id: 2, kind: "cheer", seconds: 3 }, { id: 3, kind: "groan", seconds: 5 }, { id: 4, kind: "cheer", seconds: 40 }, { id: 5, kind: "boo", seconds: 1 }];
  const summary = moodSummary(taps);
  assert.deepEqual(summary.counts, { cheer: 2, laugh: 0, gasp: 0, groan: 1 });
  assert.equal(summary.total, 3);
  assert.equal(summary.score, 0.33);
  assert.equal(summary.top.kind, "cheer");
  assert.equal(moodWord(summary), "The table loves it");
  assert.equal(moodWord(moodSummary([])), "");
  assert.equal(moodWord(moodSummary(Array.from({ length: 5 }, (_, id) => ({ id, kind: "groan", seconds: 1 })))), "Collective agony");
  assert.equal(moodWord(moodSummary(Array.from({ length: 6 }, (_, id) => ({ id, kind: "cheer", seconds: 1 })))), "The table is ROARING");
});

test("whispers: only this character's unopened ones, and Claude's draft cleaned to send", () => {
  const whispers = [{ id: 3, character: 1, name: "Roan", text: "c" }, { id: 1, character: 1, name: "Roan", text: "a" }, { id: 2, character: 0, name: "Dum Dum", text: "b" }];
  assert.deepEqual(newWhispers(whispers, "Roan", 0).map(whisper => whisper.id), [1, 3]);
  assert.deepEqual(newWhispers(whispers, "Roan", 1).map(whisper => whisper.id), [3]);
  assert.deepEqual(newWhispers(whispers, null, 0), []);
  assert.deepEqual(newWhispers([{ id: 4, character: 1, text: "no name" }], "Roan", 0), [], "never by index alone");
  const prompt = whisperPrompt("The White Wizard", "the  amulet glows");
  assert.match(prompt, /^Write a secret whisper for White Wizard only/);
  assert.match(prompt, /The DM's idea: the amulet glows$/);
  assert.ok(prompt.length <= 600);
  assert.equal(whisperFromAnswer("**Whisper:** \"The amulet grows warm\nagainst your chest.\""), "The amulet grows warm against your chest.");
});

test("a boss entrance round-trips as an update, and bosses are spotted in the fight", async () => {
  const { BOSS, bossScene, parseBoss, bossCandidates, bossTitle } = await import("../src/gamenight.js");
  const text = bossScene({ name: "  Vexra ", title: "the Hollow Queen", line: "The torches gutter.\nShe smiles." });
  assert.equal(text, BOSS + "Vexra — the Hollow Queen\nThe torches gutter.\nShe smiles.");
  assert.deepEqual(parseBoss(text), { name: "Vexra", title: "the Hollow Queen", line: "The torches gutter.\nShe smiles." });
  assert.deepEqual(parseBoss(bossScene({ name: "Grak" })), { name: "Grak", title: "", line: "" });
  assert.equal(bossScene({ name: " " }), "", "no name, no entrance");
  assert.equal(parseBoss("👑 Vexra takes a legendary action: Tail at Roan"), null, "a legendary action line isn't an entrance");
  assert.equal(parseBoss("The dragon lands."), null);
  const found = bossCandidates([
    { id: "a", name: "Goblin 1" },
    { id: "b", name: "Ogre Chief 1", legendary: 2 },
    { id: "c", name: "Ogre Chief 2", legendary: 2 },
    { id: "d", name: "Lich", lair: [["Lair", 0, "0", {}]] },
    { id: "e", name: "Knight", phase: "Draws a second blade" }
  ]);
  assert.deepEqual(found, [{ id: "b", name: "Ogre Chief" }, { id: "d", name: "Lich" }, { id: "e", name: "Knight" }]);
  assert.equal(bossTitle("Vexra"), bossTitle("VEXRA"), "the same title on every screen");
  assert.notEqual(bossTitle("Vexra", 0), bossTitle("Vexra", 1), "the 🎲 button picks another");
});

test("death saves read back from the story, and the dying are found", async () => {
  const { parseDeathSave, deathBefore, dyingNow, heartRate } = await import("../src/gamenight.js");
  const ok = parseDeathSave("💀 death save 14: success (2 ✓ / 1 ✗)");
  assert.deepEqual(ok, { roll: 14, outcome: "success", successes: 2, failures: 1 });
  assert.deepEqual(deathBefore(ok), { successes: 1, failures: 1 });
  const one = parseDeathSave("💀 death save 1: natural 1, two failures (0 ✓ / 2 ✗)");
  assert.equal(one.outcome, "failure");
  assert.deepEqual(deathBefore(one), { successes: 0, failures: 0 });
  assert.deepEqual(parseDeathSave("💀 death save 20: natural 20 — back up with 1 HP!"), { roll: 20, outcome: "revived", successes: 0, failures: 0 });
  assert.equal(parseDeathSave("💀 death save 4: fails — dead").outcome, "dead");
  assert.equal(parseDeathSave("💀 death save 15: succeeds — stable").outcome, "stable");
  assert.equal(deathBefore(parseDeathSave("💀 death save 15: succeeds — stable")), null);
  assert.equal(parseDeathSave("💀 took 6 damage while down: a death save failure (1 ✗)"), null, "damage while down isn't a roll");
  const party = [{ name: "Roan" }, { name: "Mira" }, { name: "Dum Dum" }, { name: "Ash" }];
  const hp = { Roan: { hp: 0, max: 30 }, Mira: { hp: 12, max: 20 }, "Dum Dum": { hp: 0, max: 40 }, Ash: { hp: 0, max: 18 } };
  assert.deepEqual(dyingNow(party, hp, { Roan: { successes: 1, failures: 2 }, "Dum Dum": { successes: 3, failures: 0 } }),
    [{ name: "Roan", successes: 1, failures: 2 }, { name: "Ash", successes: 0, failures: 0 }], "stable Dum Dum is out of danger");
  assert.deepEqual(dyingNow(party, {}, {}), [], "untracked HP is never dying");
  assert.ok(heartRate(2) > heartRate(0), "the heart races with failures");
});

// ── The haggling merchant, riddle doors and the bard's ballad ──
import { MERCHANT_MOODS, merchantMood, newDeal, haggle, gp, merchantLine, merchantPrompt, merchantScene, dealScene, parseMerchant, haggleRoll, riddleScene, hintScene, solvedScene, riddleNow, RIDDLES, builtInRiddle, riddlePrompt, balladScene, parseBallad, balladPrompt, builtInBallad } from "../src/gamenight.js";
import { MERCHANT_MODE, merchantRequest, readMerchant, readRiddle, readBallad } from "../src/advice.js";
import { speechChunks } from "../src/encounter.js";

test("haggling: the roll against the merchant moves the price, inside 60% to 125% of list", () => {
  const dc = merchantMood("gruff").dc;
  assert.equal(dc, 15);
  assert.equal(merchantMood("nope").key, MERCHANT_MOODS[0].key);
  const deal = newDeal(100);
  assert.deepEqual(deal, { list: 100, price: 100, patience: 3 });
  assert.deepEqual(haggle(deal, 22, 14, dc), { deal: { list: 100, price: 85, patience: 3 }, step: "big" });
  assert.deepEqual(haggle(deal, 16, 10, dc), { deal: { list: 100, price: 92, patience: 3 }, step: "small" });
  assert.deepEqual(haggle(deal, 12, 9, dc), { deal: { list: 100, price: 100, patience: 3 }, step: "hold" });
  assert.deepEqual(haggle(deal, 6, 4, dc), { deal: { list: 100, price: 105, patience: 2 }, step: "up" });
  assert.deepEqual(haggle(deal, 25, 20, dc).deal.price, 75);
  assert.deepEqual(haggle(deal, 3, 1, dc), { deal: { list: 100, price: 110, patience: 2 }, step: "up" });
  // The floor and the ceiling.
  let low = deal;
  for (let n = 0; n < 6; n++) low = haggle(low, 30, 20, dc).deal;
  assert.equal(low.price, 60);
  let high = { list: 100, price: 120, patience: 3 };
  high = haggle(high, 1, 1, dc).deal;
  assert.equal(high.price, 125);
  // Three bad pitches and the price is final.
  let sour = deal;
  const steps = [];
  for (let n = 0; n < 4; n++) { const next = haggle(sour, 2, 2, dc); sour = next.deal; steps.push(next.step); }
  assert.deepEqual(steps, ["up", "up", "final", "final"]);
  assert.equal(sour.patience, 0);
  assert.equal(gp(1200), "1,200 gp");
});

test("the merchant's update: their words in quotes, the price tag, read back the same", () => {
  const line = merchantLine("big", "Flame Tongue", 850, "x");
  assert.match(line, /850 gp/);
  const scene = merchantScene("Grimble Featherwick", "“Fine! 850 gp, and not a copper less.”", "Flame (Tongue)", 850);
  assert.equal(scene, "🛒 Grimble Featherwick: \"Fine! 850 gp, and not a copper less.\" (Flame Tongue: 850 gp)");
  assert.deepEqual(parseMerchant(scene), { kind: "offer", name: "Grimble Featherwick", line: "Fine! 850 gp, and not a copper less.", item: "Flame Tongue", price: 850 });
  assert.deepEqual(parseMerchant(dealScene("The Roan", "Flame Tongue", "Grimble", 1200)), { kind: "deal", who: "Roan", item: "Flame Tongue", name: "Grimble", price: 1200 });
  assert.equal(parseMerchant("The market bustles."), null);
  // The NPC voice speaks the merchant's words.
  assert.equal(speechChunks(scene).find(part => part.quoted)?.speaker, "Grimble Featherwick");
  const prompt = merchantPrompt({ name: "Grimble", mood: "sly", item: "Flame Tongue", before: 1000, after: 850, step: "big", who: "The Roan", said: "We saved your village!" });
  assert.match(prompt, /THE OLD PRICE: 1,000 gp\nTHE NEW PRICE: 850 gp/);
  assert.match(prompt, /Roan, who says: We saved your village!/);
  assert.ok(prompt.length <= 600);
  assert.doesNotMatch(merchantPrompt({ name: "G", item: "x", after: 5, step: "open" }), /OLD PRICE/);
});

test("the haggler's roll comes from their newest Charisma roll", () => {
  const now = 1_000_000;
  const actions = [
    { name: "Roan", created: now - 5000, text: "🎲 Persuasion: 18 (d20: 13 + 5)" },
    { name: "Mira", created: now - 4000, text: "🎲 Deception: 9 (d20: 7 + 2)" },
    { name: "Roan", created: now - 3000, text: "🎲 Stealth: 22 (d20: 19 + 3)" },
    { name: "Roan", created: now - 900000, text: "🎲 Intimidation: 25 (d20: 20 + 5)" }
  ];
  assert.deepEqual(haggleRoll(actions, "Roan", now), { total: 18, natural: 13 });
  assert.deepEqual(haggleRoll(actions, "Mira", now), { total: 9, natural: 7 });
  assert.equal(haggleRoll(actions, "Dum Dum", now), null);
});

test("riddle doors: the riddle, its hints on a timer and the end, read from the updates", () => {
  const text = riddleScene("I have a mouth\nbut never eat.", 2);
  assert.equal(text, "🚪 Riddle: I have a mouth\nbut never eat.\n(A hint every 2 minutes)");
  assert.equal(riddleScene("", 2), "");
  assert.match(riddleScene("What?", 0), /\(Hints from the DM\)$/);
  const scenes = [
    { id: 1, created: 100, text: "The vault door has no handle." },
    { id: 2, created: 200, text },
    { id: 3, created: 320, text: hintScene(1, "You'd cross me with a bridge.") }
  ];
  assert.deepEqual(riddleNow(scenes), { id: 2, riddle: "I have a mouth\nbut never eat.", every: 2, created: 200, hints: ["You'd cross me with a bridge."], lastAt: 320, solved: null, answer: "" });
  const solved = riddleNow([...scenes, { id: 4, created: 400, text: solvedScene("A river") }]);
  assert.equal(solved.solved, true);
  assert.equal(solved.answer, "A river");
  assert.equal(riddleNow([...scenes, { id: 4, created: 400, text: solvedScene("A river", false) }]).solved, false);
  assert.equal(riddleNow(scenes.slice(0, 1)), null);
  // An old riddle, a dozen updates back, doesn't come back.
  assert.equal(riddleNow([...scenes, ...Array.from({ length: 12 }, (_, n) => ({ id: 10 + n, created: 500 + n, text: "Later." }))]), null);
  for (const riddle of RIDDLES) { assert.ok(riddle.riddle && riddle.answer); assert.equal(riddle.hints.length, 3); }
  assert.equal(builtInRiddle(RIDDLES.length + 1), RIDDLES[1]);
  assert.match(riddlePrompt("a dwarven vault"), /The DM adds: a dwarven vault$/);
});

test("the bard's ballad: posted as a title and lines, built from the awards when Claude is off", () => {
  const song = builtInBallad("", ["The Roan", "Mira"], [{ text: "⚔️ Heavy Hitter: Roan (31 damage dealt)" }]);
  assert.equal(song.title, "The Ballad of Tonight");
  assert.match(song.lines.join("\n"), /Of Roan and Mira/);
  assert.match(song.lines.join("\n"), /Sing of Roan, crowned Heavy Hitter for 31 damage dealt/);
  const text = balladScene(song.title, song.lines);
  assert.deepEqual(parseBallad(text), song);
  assert.equal(balladScene("x", []), "");
  assert.equal(parseBallad("🎶 Just a title"), null);
  assert.match(balladPrompt([{ text: "🎯 Sharpshooter: Mira (3 crits)" }], "the bridge"), /awards from the app: 🎯 Sharpshooter: Mira \(3 crits\)\. The DM adds: the bridge$/);
});

test("Claude for the merchant, riddles and ballads (stubbed: never calls the API)", async () => {
  assert.ok(DM_TOOL_MODES.includes("riddle") && DM_TOOL_MODES.includes("ballad"), "full-session DM tools, counted like the others");
  assert.ok(!DM_TOOL_MODES.includes(MERCHANT_MODE), "the merchant never gets the session");
  const request = JSON.parse(merchantRequest("key", "x".repeat(900)).body);
  assert.equal(request.model, "claude-haiku-5-5");
  assert.ok(request.max_tokens <= 300);
  assert.equal(request.messages[0].content.length, 600);
  const reply = body => new Response(JSON.stringify(body), { status: 200 });
  const text = value => reply({ stop_reason: "end_turn", model: "m", usage: { input_tokens: 50, output_tokens: 20 }, content: [{ type: "text", text: value }] });
  assert.equal((await readMerchant(text("\"Fine!\n850 gp, thief.\""))).line, "Fine! 850 gp, thief.");
  const riddle = await readRiddle(text(JSON.stringify({ riddle: "What  has keys?", answer: " A  piano ", hints: ["one", "two", "three", "four"] })));
  assert.deepEqual(riddle, { riddle: "What has keys?", answer: "A piano", hints: ["one", "two", "three"] });
  await assert.rejects(readRiddle(text(JSON.stringify({ riddle: "What?", answer: "" }))));
  const ballad = await readBallad(text(JSON.stringify({ title: "", lines: [" Sing  of Roan ", "", "and Mira"] })));
  assert.deepEqual(ballad, { title: "The Ballad of Tonight", lines: ["Sing of Roan", "and Mira"] });
  await assert.rejects(readBallad(text(JSON.stringify({ title: "x", lines: [] }))));
});
