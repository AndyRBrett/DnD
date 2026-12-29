// The DM's own numbers for Dum Dum and Arcturus, and the path from "Edit
// character sheets" to what the app rolls.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { party, sheets } from "../src/campaign.js";
import { tidyMoves, tidyParty, sheetWithEdits, sheetWithNumbers, editedAc, sheetNames, buildAttack, attackBreakdown, liveAttack, meleeAttack, optionFits, optionReadyAt, optionRunning,
  splitDamage, hitReaction, reactionAskText, reactionAskFrom, reactionUsedText, reactionDeclinedText, reactionAnswer, resourceLeft, spendResource, rest, acRange, readInventory, parseHitReport, hitReportText } from "../src/encounter.js";
import { enemyTurn, reactionOutcome, usedSettle, sheetFor, hitPlans } from "../src/autopilot.js";
import { heroMoves } from "../src/gamenight.js";
import { organizeSheet } from "../src/rules.js";

// As the DM typed them on the table's sheet form (dashes, capitals and all).
const typed = {
  Arcturus: { name: "Arcturus", role: "Wood Elf Gloom Stalker ranger · Level 10 · AC 17 · spell DC 14, +6", moves: `Combat | Longbow — +7 to hit, 1d10+5 (Surprise Attack -- +10 to hit, 1d12+7)
Combat | Extra Attack — Attacks 1 extra target when targets are next to eachother, roll to hit for each.
Combat | Volley of Arrows -- +6 to hit, 5d6+4 evenly split between 3 or more targets. Only used on 3 or more targets.
Combat | Dread Ambusher — Charged shot that deals an extra 2d8. Used every other turn.
Combat | Hunter’s Kill Shot -- Used only on "BLOODIED" targets; attacks always hit, deals 3d8+7
Combat | Shortsword — +6 to hit, 2d6+8
Combat | Dagger — +6 to hit, 2d6+5, can be thrown.
Danger | Counter -- Ring of the Dragon Champion: Reaction when a melee attack hits, chance to negate attack. Roll 6 or higher on 1d12.
Aid | Cure Wounds — Touch, 1d8+6.
Any | 🎒 Ember Lantern — Action: light it to shed warm golden light.` },
  "Dum Dum": { name: "Dum Dum", role: "Female Variant Human Battle Master fighter (gladiator, she/her) · Level 10 · AC 18", moves: `Combat | Heavy Weapon -- +6 to hit, 1d12+8. Three attacks every 1st turn of combat with diminishing damage; 2nd hit does 1d10+6, 3rd hit does 1d8+4.
Combat | Fighting style: Dual Wielding --+5 to hit, 1d8+4 with each one-handed weapon.
Combat | Extra Attack — Only used when a 2nd target is within range. Counts as bonus action.
Explore | Percieve Weakness — No action, once per turn.
any | 💰 Gold — 120 gp` }
};
const shipped = name => party.find(member => member.name === name);
const attackOf = (sheet, name) => sheet.attacks.find(attack => attack.name === name);

test("the built-in sheets carry the DM's numbers exactly as typed", () => {
  for (const [name, member] of Object.entries(typed)) {
    assert.deepEqual(sheetWithEdits(sheets[name], shipped(name), member), sheets[name], name + ": the typed sheet changes nothing on the built-in one");
    assert.equal(member.role, shipped(name).role);
  }
  const numbers = sheet => sheet.attacks.map(attack => [attack.name, attack.auto ? "always" : attack.hit, attack.damage]);
  assert.deepEqual(numbers(sheets.Arcturus), [["Longbow", 7, "1d10+5"], ["Longbow (Surprise Attack)", 10, "1d12+7"], ["Volley of Arrows", 6, "5d6+4"],
    ["Hunter's Kill Shot", "always", "3d8+7"], ["Shortsword", 6, "2d6+8"], ["Dagger", 6, "2d6+5"]]);
  assert.deepEqual(numbers(sheets["Dum Dum"]), [["Heavy Weapon", 6, "1d12+8"], ["Dual Wielding", 5, "1d8+4"]]);
  assert.equal(sheets.Arcturus.heals[0].heal, "1d8+6");
  assert.equal(acRange(sheets["Dum Dum"], null).text, "18");
  assert.equal(acRange(sheets.Arcturus, null).text, "17");
});

test("a sheet typed with -- and capitals reads like any other", () => {
  const [arcturus, dumDum] = tidyParty(Object.values(typed));
  assert.match(arcturus.moves, /^combat \| Volley of Arrows — \+6 to hit/m);
  assert.match(arcturus.moves, /^combat \| Longbow — \+7 to hit, 1d10\+5 \(Surprise Attack -- \+10/m, "only the first dash separates the name");
  assert.match(dumDum.moves, /^combat \| Fighting style: Dual Wielding — \+5 to hit/m);
  assert.ok(sheetNames(arcturus.moves).has("counter"));
  assert.ok(!sheetNames(typed.Arcturus.moves).has("counter"));
  assert.deepEqual(readInventory(arcturus.moves).items.map(item => item.name ?? item.item ?? item), readInventory(tidyMoves("any | 🎒 Ember Lantern — x")).items.map(item => item.name ?? item.item ?? item), "loot is found under a capital Any");
  assert.deepEqual(heroMoves(dumDum.moves), ["Heavy Weapon", "Fighting style: Dual Wielding", "Extra Attack"]);
  assert.equal(tidyMoves(arcturus.moves), arcturus.moves, "tidying twice changes nothing");
  for (const member of party) assert.equal(tidyMoves(member.moves), member.moves, member.name);
  assert.equal(tidyMoves("just a note -- with a dash"), "just a note — with a dash");
  for (const member of [arcturus, dumDum]) {
    for (const entry of organizeSheet(member).sections.flatMap(section => section.entries)) {
      assert.ok(entry.rule || /Choker|🎒|💰/u.test(entry.name), member.name + ": no rule for " + entry.name);
    }
  }
});

test("a number the DM edits on the sheet is what the app rolls", () => {
  const edit = (name, change, role = shipped(name).role) => sheetWithEdits(sheets[name], shipped(name), { name, role, moves: change(shipped(name).moves) });
  const bow = edit("Arcturus", moves => moves.replace("+7 to hit, 1d10+5", "+9 to hit, 1d10+6").replace("+10 to hit, 1d12+7", "+12 to hit, 1d12+9").replace("1d8+6", "2d8+6"));
  assert.equal(attackOf(bow, "Longbow").hit, 9);
  assert.equal(attackOf(bow, "Longbow").damage, "1d10+6");
  assert.deepEqual([attackOf(bow, "Longbow (Surprise Attack)").hit, attackOf(bow, "Longbow (Surprise Attack)").damage], [12, "1d12+9"]);
  assert.equal(bow.heals[0].heal, "2d8+6");
  assert.deepEqual(bow.rolls.slice(0, 2), [["Longbow", "+9"], ["Damage", "1d10+6"]]);
  assert.equal(attackOf(bow, "Dagger").hit, 6, "the others stay");
  const heavy = edit("Dum Dum", moves => moves.replace("1d10+6", "1d10+7"), shipped("Dum Dum").role.replace("AC 18", "AC 19"));
  assert.deepEqual(attackOf(heavy, "Heavy Weapon").steps, ["1d12+8", "1d10+7", "1d8+4"]);
  assert.equal(acRange(heavy, null).text, "19");
  assert.equal(heavy.rolls.find(([label]) => label === "AC")[1], "19");
  // The number saved with their HP follows a new AC, and only a new one.
  assert.equal(editedAc({ role: "Fighter · AC 20" }, { role: "Fighter · AC 18" }), 18);
  assert.equal(editedAc({ role: "Fighter · AC 18" }, { role: "Fighter · AC 18 · Level 11" }), null);
  // Any character's, and a sheet nobody edited is untouched.
  const logan = sheetWithEdits(sheets["Logan Ninefingers"], shipped("Logan Ninefingers"), { ...shipped("Logan Ninefingers"), moves: shipped("Logan Ninefingers").moves.replace("+8 to hit; 1d12+4", "+10 to hit; 1d12+6") });
  assert.deepEqual([logan.attacks[0].hit, logan.attacks[0].damage], [10, "1d12+6"]);
  for (const member of party) if (sheets[member.name]) assert.deepEqual(sheetWithEdits(sheets[member.name], member, member), sheets[member.name], member.name);
  // A level-up raises the rest and leaves the DM's own numbers alone.
  assert.equal(sheetWithNumbers(sheets.Arcturus, { proficiency: 5 }).attacks[0].hit, 7);
  assert.equal(sheetWithNumbers(sheets["Logan Ninefingers"], { proficiency: 5 }).attacks[0].hit, 9);
  // The server reads the same sheet.
  assert.equal(sheetFor({ ...shipped("Dum Dum"), role: "Fighter · AC 21" }).combat.find(([label]) => label === "AC")[1], "21");
});

test("Heavy Weapon: three attacks on the first turn, each hit for less, then one a turn", () => {
  const heavy = attackOf(sheets["Dum Dum"], "Heavy Weapon");
  const first = landed => liveAttack(heavy, { round: 1, landed });
  assert.equal(first(0).perAction, 3);
  assert.deepEqual([0, 1, 2].map(landed => first(landed).damage), ["1d12+8", "1d10+6", "1d8+4"]);
  assert.deepEqual([liveAttack(heavy, { round: 2, landed: 1 }).perAction, liveAttack(heavy, { round: 2, landed: 1 }).damage], [1, "1d12+8"]);
  const dual = attackOf(sheets["Dum Dum"], "Dual Wielding");
  assert.equal(liveAttack(dual, { round: 1 }), dual);
  assert.equal(dual.perAction + dual.extraSwings, 4, "4 total attacks with Extra Attack");
});

test("Action Surge twice per short rest; Berserk and Kill Shot always hit", () => {
  const sheet = sheets["Dum Dum"];
  let state = spendResource(sheet, spendResource(sheet, {}, "Action Surge"), "Action Surge");
  assert.equal(resourceLeft(sheet, state, "Action Surge"), 0);
  assert.equal(resourceLeft(sheet, rest(sheet, state, "short"), "Action Surge"), 2);
  const [berserk] = sheet.attackOptions;
  const built = buildAttack(sheet.attacks[0], [berserk]);
  assert.deepEqual([built.auto, built.toHit, built.damage], [true, null, "1d12+8+4"]);
  assert.equal(buildAttack(sheet.attacks[0], []).toHit, "d20+6");
  const shot = buildAttack(attackOf(sheets.Arcturus, "Hunter's Kill Shot"), []);
  assert.deepEqual([shot.auto, shot.toHit, shot.damage], [true, null, "3d8+7"]);
  assert.equal(attackBreakdown(attackOf(sheets.Arcturus, "Hunter's Kill Shot"), sheets.Arcturus).hit, "always hits, no d20");
  // Two of her turns, in this fight only.
  const combat = round => ({ round, enemies: [{ id: "abc" }] });
  const started = { fight: "abc", round: 2 };
  assert.deepEqual([2, 3, 4].map(round => optionRunning(berserk, started, combat(round))), [true, true, false]);
  assert.equal(optionRunning(berserk, { fight: "old", round: 2 }, combat(2)), false);
  // The DM's side applies a hit with no to-hit roll.
  const report = { id: 5, name: "Arcturus", text: hitReportText("Ogre", 20, "with Hunter's Kill Shot, always hits") };
  assert.equal(parseHitReport(report.text).toHit, null);
  assert.equal(hitPlans({ party, actions: [report] }, [{ id: "1", name: "Ogre", ac: 30, hp: 50, maxHp: 50, conditions: [] }], { seen: 1 }).plans[0].amount, 20);
});

test("the charged shot goes with the bow, every other turn; a volley is shared out", () => {
  const [charged] = sheets.Arcturus.attackOptions;
  assert.equal(buildAttack(sheets.Arcturus.attacks[0], [charged]).damage, "1d10+5+2d8");
  assert.ok(optionFits(charged, sheets.Arcturus.attacks[0]));
  assert.ok(!optionFits(charged, attackOf(sheets.Arcturus, "Dagger")));
  const combat = round => ({ round, enemies: [{ id: "abc" }] });
  assert.deepEqual([3, 4, 5].map(round => optionReadyAt(charged, { fight: "abc", round: 3 }, combat(round))), [5, 5, 0]);
  assert.equal(optionReadyAt(charged, { fight: "old", round: 3 }, combat(3)), 0);
  assert.equal(attackOf(sheets.Arcturus, "Volley of Arrows").split, 3);
  assert.equal(splitDamage(23, 4), 5);
});

test("Counter: asked on a melee hit, a 6 or higher on 1d12 negates it", () => {
  const [arcturus] = tidyParty([typed.Arcturus]);
  assert.deepEqual(hitReaction(arcturus.moves, { total: 20, ac: 17, melee: true }), { name: "Counter", effect: "chance" });
  assert.equal(hitReaction(arcturus.moves, { total: 20, ac: 17, melee: false }), null, "not against a ranged attack");
  const line = reactionAskText("Ogre's Club", 20, "17", { name: "Counter", effect: "chance" }, "abc123");
  assert.match(line, /negates it on a 6 or higher on 1d12/);
  assert.equal(reactionAskFrom(line).name, "Counter");
  assert.deepEqual(reactionAnswer(reactionUsedText("Counter", "abc123")), { used: true, name: "Counter", id: "abc123" });
  assert.deepEqual(reactionAnswer(reactionDeclinedText("abc123", "Counter rolled 4")), { used: false, id: "abc123" });
  const pending = { id: "abc123", name: "Counter", index: 0, hits: [{ amount: 12 }], saves: [{ x: 1 }], round: 2, turn: "en:1" };
  assert.deepEqual(reactionOutcome(pending, true), { hits: [], saves: [] });
  assert.equal(reactionOutcome(pending, false).hits.length, 1);
  const used = usedSettle({ fight: "abc", reactions: [pending] }, pending, true);
  assert.ok(used.reacted[0] && !used.shields?.[0], "the reaction is spent, with no Shield after it");
  // The server's enemy turn holds the hit for the answer.
  const ogre = { id: "1", name: "Ogre", ac: 11, hp: 59, maxHp: 59, conditions: ["📍 Melee"], attacks: [["Club", 30, "2d8+4"]] };
  const room = { party: [arcturus], hp: { Arcturus: { hp: 84, max: 84, ac: 17 } }, actions: [], combat: { round: 1, turn: "en:1" } };
  const run = enemyTurn({ enemy: ogre, room, index: 0, random: () => 0.5 });
  assert.equal(run.reaction.name, "Counter");
  assert.deepEqual([run.hits.length, run.held.length], [0, 1]);
  assert.equal(enemyTurn({ enemy: { ...ogre, conditions: ["📍 Far"] }, room, index: 0, random: () => 0.5 }).reaction, null);
  // A bow shot from right beside him is still a ranged attack.
  assert.equal(enemyTurn({ enemy: { ...ogre, name: "Archer", attacks: [["Longbow", 30, "1d8+4"]] }, room, index: 0, random: () => 0.5 }).reaction, null);
  assert.deepEqual(["Longbow", "Fire Bolt", "Rock", "Javelin", "Greatclub", "Claws (×2)"].map(meleeAttack), [false, false, false, true, true, true]);
});

test("wired in: every screen and the server read tidied sheets with the DM's edits", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const server = await readFile(new URL("../supabase/functions/dnd-advise/index.ts", import.meta.url), "utf8");
  assert.match(app, /party: tidyParty\(room\.party\)/);
  assert.match(app, /sheetWithEdits\(sheetWithNumbers\(baseSheets\[member\.name\]/);
  // The cooldown holds after the to-hit roll too, not only before it.
  assert.match(app, /const readyAt = optionReadyAt\(option/);
  assert.match(app, /editedAc\(state\.party\[index\], entry\)/);
  assert.equal((server.match(/room\.party = tidyParty\(room\.party\)/g) ?? []).length, 3);
  assert.match(server, /fn === "room".*tidyParty/);
});
