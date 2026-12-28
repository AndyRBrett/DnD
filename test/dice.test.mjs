import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, roll, normalize, poolExpression, rollableFrom, keepD20, tableRoll, tablePrompt } from "../src/dice.js";
import { templates, createEnemies, applyHp, status, standing, rollInitiative, hitPoints, parseHitReport as readHit, hitHandledText, riderText, attackAskText, parseAttackAsk, attackVerdictText, parseTypedToHit, chronicleLine, attacksFromNotes, isSaveSpell } from "../src/encounter.js";

// A fixed random source: returns the given faces (1-based) for the next rolls.
const faces = (sides, ...values) => { const queue = [...values]; return () => (queue.shift() - 1) / sides + 1e-9; };

test("parses common dice expressions and rejects junk", () => {
  assert.deepEqual(parse("2d8+5"), { dice: [{ count: 2, sides: 8, sign: 1 }], modifier: 5 });
  assert.deepEqual(parse("d20-1"), { dice: [{ count: 1, sides: 20, sign: 1 }], modifier: -1 });
  assert.equal(normalize("+11"), "d20+11");
  assert.equal(normalize("−1"), "d20-1");
  for (const bad of ["", "hello", "2d", "d1", "500d6", "1d6++2"]) assert.equal(parse(bad), null, bad);
});

test("rolls totals with breakdowns, crits, and fumbles", () => {
  const hit = roll("+11", { random: faces(20, 7) });
  assert.equal(hit.total, 18);
  assert.equal(hit.natural, 7);
  assert.match(hit.breakdown, /d20: 7 \+ 11/);
  assert.ok(roll("d20+5", { random: faces(20, 20) }).critical);
  assert.ok(roll("d20+5", { random: faces(20, 1) }).fumble);
  const damage = roll("2d8+5", { random: faces(8, 3, 6) });
  assert.equal(damage.total, 14);
  assert.equal(damage.natural, null);
});

test("advantage keeps the higher d20, disadvantage the lower", () => {
  assert.equal(roll("d20+3", { mode: "advantage", random: faces(20, 4, 15) }).total, 18);
  const low = roll("d20+3", { mode: "disadvantage", random: faces(20, 4, 15) });
  assert.equal(low.total, 7);
  assert.equal(low.dropped, 15);
  assert.equal(roll("2d6", { mode: "advantage", random: faces(6, 2, 3) }).mode, "normal", "only a single d20 rolls twice");
});

test("pool expressions and rollable sheet values", () => {
  assert.equal(poolExpression({ 20: 1 }, 9), "d20+9");
  assert.equal(poolExpression({ 6: 2, 8: 1 }, -1), "d8+2d6-1");
  assert.equal(poolExpression({}, 3), "");
  assert.equal(rollableFrom("+11"), "d20+11");
  assert.equal(rollableFrom("+2 adv."), "d20+2");
  assert.equal(rollableFrom("2d8+5"), "2d8+5");
  assert.equal(rollableFrom("+9*"), "d20+9");
  assert.equal(rollableFrom("17"), null, "a DC isn't rolled");
  assert.equal(rollableFrom("16–17*"), null);
});

test("encounter: templates create numbered enemies with rolled or fixed HP", () => {
  const guard = templates.find(template => template.name === "Guard");
  const guards = createEnemies(guard, 3, faces(8, 4, 5, 1, 1, 8, 8));
  assert.deepEqual(guards.map(enemy => enemy.name), ["Guard 1", "Guard 2", "Guard 3"]);
  assert.deepEqual(guards.map(enemy => enemy.maxHp), [11, 4, 18]);
  assert.equal(createEnemies({ name: "Boss", hp: "45", ac: 15 }, 1)[0].name, "Boss");
  assert.equal(hitPoints("45"), 45);
  for (const template of templates) {
    assert.ok(parse(template.hp), template.name + " hp");
    for (const attack of template.attacks) assert.ok(isSaveSpell(attack) || parse(attack[2]), template.name + " " + attack[2]);
  }
});

test("encounter: damage, healing, status, count, initiative order", () => {
  let [enemy] = createEnemies({ name: "Thug", hp: "32", ac: 11, init: 0 }, 1);
  enemy = applyHp(enemy, -20);
  assert.equal(status(enemy), "bloodied");
  enemy = applyHp(enemy, -50);
  assert.equal(enemy.hp, 0);
  assert.equal(status(enemy), "down");
  enemy = applyHp(enemy, 100);
  assert.equal(enemy.hp, 32, "healing caps at max");
  const group = [...createEnemies({ name: "A", hp: "5", init: 0 }, 2), { ...enemy, hp: 0 }];
  assert.equal(standing(group), 2);
  const order = rollInitiative(createEnemies({ name: "B", hp: "5", init: 2 }, 3), faces(20, 3, 18, 10));
  assert.deepEqual(order.map(enemy => enemy.initiative), [20, 12, 5]);
});

test("combat order, turns, and what players may see", async () => {
  const { publicEnemies, combatOrder, nextTurn, upNext, createEnemies, applyHp } = await import("../src/encounter.js");
  const [guard] = createEnemies({ name: "Guard", ac: 16, hp: "12", attacks: [["Spear", 3, "1d6+1"]] }, 1);
  const more = createEnemies({ name: "Guard", hp: "12" }, 2, undefined, [guard]);
  assert.deepEqual(more.map(enemy => enemy.name), ["Guard 2", "Guard 3"]); // unique, for hit reports
  assert.equal(createEnemies({ name: "Guard", hp: "12" }, 1, undefined, [guard, ...more])[0].name, "Guard 4");
  const hurt = { ...applyHp(guard, -7), initiative: 15, conditions: ["Prone"] };
  const shown = publicEnemies([hurt])[0];
  assert.deepEqual(Object.keys(shown).sort(), ["conditions", "id", "initiative", "name", "status"]);
  assert.equal(shown.status, "bloodied");

  const party = [{ name: "Logan" }, { name: "Dum Dum" }, { name: "Arcturus" }];
  const combat = { round: 1, turn: null, party: { 0: 15, 2: 20 }, enemies: [shown, { id: "x", name: "Wolf", initiative: 8, status: "down", conditions: [] }] };
  const order = combatOrder(combat, party);
  assert.deepEqual(order.map(entry => entry.key), ["pc:2", "pc:0", "en:" + guard.id, "en:x", "pc:1"]);
  assert.deepEqual(nextTurn(order, null, 1), { turn: "pc:2", round: 1 });
  assert.deepEqual(nextTurn(order, "en:" + guard.id, 1), { turn: "pc:1", round: 1 }); // skips the downed wolf
  assert.deepEqual(nextTurn(order, "pc:1", 1), { turn: "pc:2", round: 2 });
  assert.deepEqual(nextTurn(order, "pc:2", 2, -1), { turn: "pc:1", round: 1 });
  assert.equal(upNext(order, "pc:0"), "en:" + guard.id);
  // The current enemy goes down on its own turn: step on from its place.
  assert.deepEqual(nextTurn(order, "en:x", 1), { turn: "pc:1", round: 1 });
  const lastDown = combatOrder({ ...combat, party: { 0: 15, 1: 1, 2: 20 }, enemies: [shown, { id: "x", name: "Wolf", initiative: 0, status: "down", conditions: [] }] }, party);
  assert.equal(lastDown.at(-1).key, "en:x");
  assert.deepEqual(nextTurn(lastDown, "en:x", 1), { turn: "pc:2", round: 2 }); // last in order: new round
  assert.equal(upNext(lastDown, "en:x"), "pc:2");
  // A character sat out of the fight has no place in the order and no turn.
  const { sittingOut, isSittingOut } = await import("../src/encounter.js");
  const away = { ...combat, party: { 0: "out", 2: 20 } };
  assert.deepEqual(combatOrder(away, party).map(entry => entry.key), ["pc:2", "en:" + guard.id, "en:x", "pc:1"]);
  assert.deepEqual(sittingOut(away, party), [0]);
  assert.equal(isSittingOut(away, 0), true);
  assert.equal(isSittingOut(away, 1), false);
  assert.deepEqual(nextTurn(combatOrder(away, party), "pc:2", 1), { turn: "en:" + guard.id, round: 1 });
});

test("3D dice are real polyhedra with every number once", async () => {
  const { describeSolid, percentileLabels } = await import("../src/dice3d.js");
  const shapes = { 4: 3, 6: 4, 8: 3, 10: 4, 12: 5, 20: 3 };
  for (const [kind, corners] of Object.entries(shapes)) {
    const solid = describeSolid(Number(kind));
    assert.equal(solid.faces, Number(kind), "d" + kind + " faces");
    assert.ok(solid.sides.every(count => count === corners), "d" + kind + " face shape");
    assert.deepEqual(solid.slots, Array.from({ length: Number(kind) }, (_, i) => i), "d" + kind + " numbers");
    assert.ok(solid.opposite, "d" + kind + " opposite faces");
  }
  assert.deepEqual(percentileLabels(84), { tens: "80", units: "4" });
  assert.deepEqual(percentileLabels(100), { tens: "00", units: "0" });
  assert.deepEqual(percentileLabels(7), { tens: "00", units: "7" });
});

test("party HP: sheet max, temp HP first, heal to max", async () => {
  const { maxHpFromSheet, changePartyHp, partyHpStatus } = await import("../src/encounter.js");
  const { sheets } = await import("../src/campaign.js");
  const hpLine = name => Object.fromEntries(sheets[name].combat)["HP"];
  assert.equal(maxHpFromSheet(hpLine("The White Wizard")), 75);
  assert.equal(maxHpFromSheet(hpLine("Dum Dum")), 94);
  assert.equal(maxHpFromSheet(hpLine("Logan Ninefingers")), 115);
  assert.equal(maxHpFromSheet("current unknown"), null);
  const wizard = { hp: 63, max: 75, temp: 5 };
  assert.deepEqual(changePartyHp(wizard, -12), { hp: 56, max: 75, temp: 0 });
  assert.deepEqual(changePartyHp(wizard, -3), { hp: 63, max: 75, temp: 2 });
  assert.deepEqual(changePartyHp(wizard, 50), { hp: 75, max: 75, temp: 5 });
  assert.deepEqual(changePartyHp(wizard, -500), { hp: 0, max: 75, temp: 0 });
  assert.equal(partyHpStatus({ hp: 30, max: 75 }), "bloodied");
  assert.equal(partyHpStatus({ hp: 0, max: 75 }), "down");
  assert.equal(partyHpStatus(undefined), "unknown");
});

test("combat stats come from the sheet, with a confirmed AC on top", async () => {
  const { combatStats, concentrationDc } = await import("../src/encounter.js");
  const { sheets } = await import("../src/campaign.js");
  const pick = (stats, label) => stats.find(stat => stat.label === label);
  const wizard = combatStats(sheets["The White Wizard"]);
  assert.equal(pick(wizard, "AC").value, "17");
  assert.equal(pick(wizard, "Speed").value, "30 ft");
  assert.equal(pick(wizard, "Passive Perc.").value, "18");
  assert.equal(pick(wizard, "Spell DC").value, "16");
  const dumDum = combatStats(sheets["Dum Dum"]);
  assert.equal(pick(dumDum, "AC").value, "18");
  assert.equal(pick(dumDum, "AC").unconfirmed, false);
  // An unsure sheet AC is still flagged until the DM sets it.
  assert.equal(pick(combatStats({ combat: [["AC", "20 plate, or 18 half plate"]] }), "AC").unconfirmed, true);
  assert.equal(pick(combatStats(sheets["Dum Dum"], { ac: 20 }), "AC").value, "20");
  assert.equal(pick(combatStats(sheets["Dum Dum"], { ac: 20 }), "AC").unconfirmed, false);
  assert.equal(pick(combatStats(sheets["Logan Ninefingers"]), "Initiative").value, "+2 adv.");
  assert.equal(concentrationDc(7), 10);
  assert.equal(concentrationDc(31), 15);
});

test("attacks against AC, hit reports, and death saves", async () => {
  const { attackOutcome, hitReportText, parseHitReport, deathSave } = await import("../src/encounter.js");
  assert.equal(attackOutcome({ total: 16, critical: false, fumble: false }, 16), "hit");
  assert.equal(attackOutcome({ total: 15, critical: false, fumble: false }, 16), "miss");
  assert.equal(attackOutcome({ total: 25, critical: false, fumble: true }, 16), "miss");
  assert.equal(attackOutcome({ total: 21, critical: true, fumble: false }, 30), "crit");
  assert.equal(attackOutcome({ total: 12, critical: false, fumble: false }, NaN), "unknown");

  const line = hitReportText("Bandit 2", 14);
  assert.equal(parseHitReport(line).enemy, "Bandit 2");
  assert.equal(parseHitReport(line).amount, 14);
  assert.equal(parseHitReport("hit Bandit 2 for 14 damage"), null);
  assert.equal(parseHitReport("🎯 hit the wall for lots damage"), null);

  let saves = deathSave(null, 12);
  assert.deepEqual(saves, { successes: 1, failures: 0, outcome: null });
  saves = deathSave(saves, 1);
  assert.deepEqual(saves, { successes: 1, failures: 2, outcome: null });
  assert.equal(deathSave(saves, 5).outcome, "dead");
  assert.equal(deathSave({ successes: 2, failures: 2 }, 10).outcome, "stable");
  assert.deepEqual(deathSave({ successes: 1, failures: 2 }, 20), { successes: 0, failures: 0, outcome: "revived" });
});

test("character attacks: options, crits, Brutal Critical, and the report line", async () => {
  const { critExpression } = await import("../src/dice.js");
  const { buildAttack, hitReportText, parseHitReport } = await import("../src/encounter.js");
  const { sheets } = await import("../src/campaign.js");
  assert.equal(critExpression("1d8+5"), "2d8+5");
  assert.equal(critExpression("1d12+4+3", 1), "3d12+4+3");
  assert.equal(critExpression("4d6+4d6"), "8d6+8d6");

  const logan = sheets["Logan Ninefingers"];
  const [rage, reckless] = logan.attackOptions;
  const greataxe = logan.attacks[0];
  assert.deepEqual(buildAttack(greataxe, [rage]), { save: null, toHit: "d20+8", hitBonus: 8, mode: "normal", damage: "1d12+4+3" });
  assert.equal(buildAttack(greataxe, [rage, reckless]).mode, "advantage");
  assert.ok(!logan.attackOptions.some(option => option.name === "Great Weapon Master"), "Savage Attacker build: no Great Weapon Master");
  // An option with a to-hit change still works (any sheet could add one).
  const powerful = { name: "Test", hit: -5, damage: "+10" };
  assert.equal(buildAttack(greataxe, [rage, powerful]).toHit, "d20+3");
  assert.equal(buildAttack(greataxe, [rage, powerful]).damage, "1d12+4+3+10");
  assert.equal(buildAttack(greataxe, [rage], { crit: true, extraCritDice: logan.critExtraDice }).damage, "3d12+4+3"); // matches the sheet's 3d12+7

  const fireball = sheets["The White Wizard"].attacks.find(attack => attack.name === "Fireball");
  const built = buildAttack(fireball, []);
  assert.equal(built.toHit, null);
  assert.equal(built.save, "Dex save, DC 16, half on a save");

  for (const sheet of Object.values(sheets)) {
    for (const attack of sheet.attacks) {
      assert.ok(attack.hit !== undefined || attack.auto || (attack.save && attack.dc), sheet.title + " " + attack.name);
      assert.ok(buildAttack(attack, sheet.attackOptions, { crit: true }).damage.match(/^\d+d\d+/), attack.name);
    }
  }

  const line = hitReportText("Bandit 2", 14, "with Greataxe, 19 to hit");
  assert.deepEqual(parseHitReport(line), { enemy: "Bandit 2", amount: 14, detail: "with Greataxe, 19 to hit", toHit: 19, crit: false, halfOnSave: false, save: null, handled: false });
  assert.equal(parseHitReport(hitReportText("Guard 1", 30, "with Fireball, Dex save, DC 17, half on a save")).halfOnSave, true);
  assert.deepEqual(parseHitReport(hitReportText("Bandit 2", 7)), { enemy: "Bandit 2", amount: 7, detail: "", toHit: null, crit: false, halfOnSave: false, save: null, handled: false });
});

test("attacks show their ability modifier, and the math adds up", async () => {
  const { abilityMods, attackBreakdown } = await import("../src/encounter.js");
  const { sheets } = await import("../src/campaign.js");
  const logan = sheets["Logan Ninefingers"];
  assert.deepEqual(abilityMods(logan).find(entry => entry.ability === "STR"), { ability: "STR", score: 18, mod: 4, save: 8, proficient: true });
  assert.equal(abilityMods(sheets["The White Wizard"]).find(entry => entry.ability === "STR").save, -1);
  const [rage] = logan.attackOptions;
  const greataxe = attackBreakdown(logan.attacks[0], logan, [rage]);
  assert.equal(greataxe.hit, "d20 + STR +4 + Prof +4 = +8");
  assert.equal(greataxe.damage, "1d12 + STR +4 + Raging +3");
  const arcturus = sheets.Arcturus;
  assert.equal(attackBreakdown(arcturus.attacks[0], arcturus).hit, "d20 +7 (set by the DM)");
  const wizard = sheets["The White Wizard"];
  assert.equal(attackBreakdown(wizard.attacks.find(attack => attack.name === "Fireball"), wizard).dc, "DC 16 = 8 + WIS +4 + Prof +4");
  const dumDum = sheets["Dum Dum"];
  assert.equal(attackBreakdown(dumDum.attacks[0], dumDum, dumDum.attackOptions).damage, "1d12+8 + Berserk +4");
  // Every attack's listed bonus matches ability + proficiency + bonuses, and
  // weapon damage includes the ability modifier (the DM's own numbers aside).
  for (const sheet of Object.values(sheets)) {
    const prof = Number.parseInt(Object.fromEntries(sheet.combat).Proficiency, 10);
    for (const attack of sheet.attacks) {
      const mod = abilityMods(sheet).find(entry => entry.ability === attack.ability)?.mod;
      assert.ok(Number.isFinite(mod), attack.name + " has an ability");
      if (attack.dmSet) continue;
      if (attack.save) assert.equal(attack.dc, 8 + mod + prof, attack.name + " DC");
      else assert.equal(attack.hit, mod + prof + (attack.bonus ?? []).reduce((sum, [, value]) => sum + value, 0), attack.name + " to hit");
      const flat = mod + (attack.damageBonus ?? []).reduce((sum, [, value]) => sum + value, 0);
      if (attack.addMod !== false) assert.ok(attack.damage.endsWith("+" + flat), attack.name + " damage includes " + attack.ability + " and its bonuses");
    }
  }
});

test("spell slots, rage, and rests", async () => {
  const { slotKey, resourceLeft, spendResource, rest, castableLevels, upcastAttack } = await import("../src/encounter.js");
  const { sheets } = await import("../src/campaign.js");
  const wizard = sheets["The White Wizard"];
  const fireball = wizard.attacks.find(attack => attack.name === "Fireball");
  let state = {};
  assert.equal(resourceLeft(wizard, state, slotKey(3)), 3);
  assert.deepEqual(castableLevels(fireball, wizard, state), [3, 4, 5]);
  state = spendResource(wizard, state, slotKey(3), 3);
  assert.equal(resourceLeft(wizard, state, slotKey(3)), 0);
  assert.deepEqual(castableLevels(fireball, wizard, state), [4, 5]);
  assert.equal(upcastAttack(fireball, 4).damage, "9d6");
  assert.equal(upcastAttack(fireball, 3).damage, "8d6");
  assert.equal(upcastAttack(wizard.attacks.find(attack => attack.name === "Guiding Bolt"), 3).damage, "6d6");
  assert.deepEqual(castableLevels(wizard.attacks.find(attack => attack.name === "Sacred Flame"), wizard, state), []); // cantrip

  state = spendResource(wizard, state, "Channel Divinity", 2);
  assert.equal(resourceLeft(wizard, state, "Channel Divinity"), 0);
  state = rest(wizard, state, "short");
  assert.equal(resourceLeft(wizard, state, "Channel Divinity"), 2); // short rest
  assert.equal(resourceLeft(wizard, state, slotKey(3)), 0);         // slots wait for a long rest
  state = rest(wizard, state, "long");
  assert.equal(resourceLeft(wizard, state, slotKey(3)), 3);

  const logan = sheets["Logan Ninefingers"];
  let rage = { ...spendResource(logan, {}, "Rage"), raging: true };
  assert.equal(resourceLeft(logan, rage, "Rage"), 3);
  assert.equal(rest(logan, rage, "short").raging, false); // a rage lasts a minute, never through a rest
  assert.equal(resourceLeft(logan, rest(logan, rage, "short"), "Rage"), 3); // rages are per long rest
  assert.deepEqual(rest(logan, rage, "long"), { used: {}, raging: false });
  assert.equal(resourceLeft(logan, spendResource(logan, rage, "Rage", 10), "Rage"), 0);
});

test("a spent ability is never suggested, by Moves or to Claude", async () => {
  const { spentAbilities, spendResource, slotKey } = await import("../src/encounter.js");
  const { withoutSpent, recommend } = await import("../src/scene-options.js");
  const { sheetText } = await import("../src/advice.js");
  const { party, sheets } = await import("../src/campaign.js");
  const wizard = party.find(member => member.name === "The White Wizard");
  const sheet = sheets["The White Wizard"];
  assert.deepEqual(spentAbilities(wizard, sheet, {}), []);

  // Every 3rd-, 4th-, and 5th-level slot used, and Channel Divinity spent.
  let state = {};
  for (const level of [3, 4, 5]) state = spendResource(sheet, state, slotKey(level), 9);
  state = spendResource(sheet, state, "Channel Divinity", 2);
  const spent = spentAbilities(wizard, sheet, state);
  const names = spent.map(line => line.split(":")[0]);
  for (const name of ["Fireball", "Flame Strike", "Wall of Fire", "Spirit Guardians", "Radiance of the Dawn", "Turn Undead"]) assert.ok(names.includes(name), name + " is spent");
  for (const name of ["Sacred Flame", "Bless", "Healing Word"]) assert.ok(!names.includes(name), name + " still has slots or is a cantrip");
  assert.match(spent.find(line => line.startsWith("Fireball")), /no 3rd-level or higher spell slot left/);

  const usable = withoutSpent(wizard, spent);
  // A line listing several keeps the ones still usable.
  assert.ok(usable.moves.includes("combat | Bless, Command, Guiding Bolt, Spiritual Weapon — "), "grouped line trimmed");
  assert.ok(!usable.moves.includes("Spirit Guardians"));
  for (let id = 1; id <= 40; id++) {
    const scenes = [{ id, text: "Roll initiative! Guards open fire on the party." }];
    const { options } = recommend(usable, scenes);
    for (const option of options) {
      for (const name of ["Fireball", "Flame Strike", "Radiance of the Dawn", "Spirit Guardians"]) assert.ok(!option.includes(name), "suggested spent " + name + ": " + option);
    }
  }
  const text = sheetText({ ...wizard, spent });
  const [ready, rest] = text.split("SPENT right now");
  assert.ok(!/- Fireball/.test(ready), "Fireball is not READY");
  assert.match(rest, /- Fireball: no 3rd-level/);
  assert.match(ready, /- Sacred Flame/);

  const logan = party.find(member => member.name === "Logan Ninefingers");
  const noRage = spentAbilities(logan, sheets["Logan Ninefingers"], spendResource(sheets["Logan Ninefingers"], {}, "Rage", 4));
  assert.deepEqual(noRage, ["Rage: no Rage left until a long rest"]);
  assert.ok(!withoutSpent(logan, noRage).moves.includes("combat | Rage —"));
});

test("the DM's encounter: an unsaved change on this device is never replaced by the table's copy", async () => {
  const { pickEncounter } = await import("../src/encounter.js");
  const ogre = [{ id: 1, name: "Ogre", hp: 59 }];
  const hurt = [{ id: 1, name: "Ogre", hp: 40 }];
  // A save is still waiting to go: leave everything alone.
  assert.equal(pickEncounter({ cloud: { enemies: ogre, updated: 9e12 }, local: hurt, dirty: true, pending: true, savedHere: true }), "keep");
  // Reloaded before the save went out (or it failed): put this copy on the table,
  // however new the table's timestamp looks.
  assert.equal(pickEncounter({ cloud: { enemies: ogre, updated: 9e12 }, local: hurt, dirty: true, pending: false, savedHere: true }), "push");
  // Nothing unsaved here: the table's copy is the newest (the DM's other device).
  assert.equal(pickEncounter({ cloud: { enemies: hurt, updated: 1 }, local: ogre, dirty: false, pending: false, savedHere: true }), "cloud");
  assert.equal(pickEncounter({ cloud: { enemies: ogre, updated: 1 }, local: ogre, dirty: false, pending: false, savedHere: true }), "keep");
  // Nothing on the table yet.
  assert.equal(pickEncounter({ cloud: null, local: ogre, dirty: false, pending: false, savedHere: true }), "push");
  assert.equal(pickEncounter({ cloud: null, local: [], dirty: false, pending: false, savedHere: false }), "keep");
});

test("a sheet's \"adv.\" (Feral Instinct) rolls with advantage; nothing else does", async () => {
  const { rollModeFrom } = await import("../src/dice.js");
  assert.equal(rollModeFrom("+2 adv."), "advantage");
  assert.equal(rollModeFrom("+2 with advantage"), "advantage");
  assert.equal(rollModeFrom("+7"), "normal");
  assert.equal(rollModeFrom("Advanced"), "normal");
});

test("a skill like \"+1 (disadvantage in scale mail)\" rolls with disadvantage, from its own dice", async () => {
  const { rollModeFrom, rollableFrom } = await import("../src/dice.js");
  assert.equal(rollModeFrom("+1 (disadvantage in scale mail)"), "disadvantage");
  assert.equal(rollableFrom("+1 (disadvantage in scale mail)"), "d20+1");
  // Skill values on the sheets: "+2", "−1" (a real minus sign), "+0".
  assert.equal(rollableFrom("+2"), "d20+2");
  assert.equal(rollableFrom("−1"), "d20-1");
  assert.equal(rollableFrom("+0"), "d20+0");
});

test("an unconfirmed AC is a range: rolls inside it are the DM's call", async () => {
  const { acRange, attackOutcome } = await import("../src/encounter.js");
  const { sheets } = await import("../src/campaign.js");
  // A sheet whose armor isn't settled (Dum Dum's was, before the defaults).
  const unsure = { combat: [["AC", "20 plate + shield, or 18 half plate + shield (unconfirmed)"]], rolls: [["AC", "18–20*"]] };
  const range = acRange(unsure, null);
  assert.deepEqual([range.low, range.high, range.unconfirmed, range.text], [18, 20, true, "18–20?"]);
  assert.equal(attackOutcome({ total: 19 }, range), "unsure");
  assert.equal(attackOutcome({ total: 20 }, range), "hit");
  assert.equal(attackOutcome({ total: 17 }, range), "miss");
  // The DM's number on the Party HP card settles it.
  assert.equal(attackOutcome({ total: 19 }, acRange(unsure, { hp: 1, max: 9, ac: 18 })), "hit");
  assert.deepEqual(acRange(sheets["Dum Dum"], null).text, "18");
  assert.deepEqual(acRange(sheets.Arcturus, null).text, "17");
  const logan = acRange(sheets["Logan Ninefingers"], null);
  assert.deepEqual([logan.low, logan.high, logan.unconfirmed, logan.text], [16, 16, false, "16"]);
  assert.equal(attackOutcome({ total: 15 }, 16), "miss");
  assert.equal(attackOutcome({ total: 16 }, 16), "hit");
  assert.equal(attackOutcome({ total: 16 }, null), "unknown");
});

test("enemy saves: stat blocks carry them, the form parses them, and a save halves the damage", async () => {
  const { templates, createEnemies, parseSaves, formatSaves, enemySave, saveBonus, parseHitReport, hitReportText } = await import("../src/encounter.js");
  for (const template of templates) assert.equal(template.saves?.length, 6, template.name + " has six save bonuses");
  assert.ok(templates.filter(template => /Gladiator|Troll|Giant|Assassin|Dragon|Oni|Wraith/.test(template.name)).length >= 6, "tougher foes for level 10");
  assert.deepEqual(parseSaves("Str +4, dex 2, CON −1"), [4, 2, -1, 0, 0, 0]);
  assert.equal(formatSaves([4, 2, -1, 0, 0, 0]), "Str +4, Dex +2, Con -1, Int +0, Wis +0, Cha +0");
  const [ogre] = createEnemies(templates.find(template => template.name === "Ogre"), 1, () => 0.5);
  assert.equal(saveBonus(ogre, "Dex"), -1);
  const [custom] = createEnemies({ name: "Vault Guardian", ac: 17, hp: "120" });
  assert.equal(saveBonus(custom, "Con"), 0);
  // d20 rolls 1 + (-1) = 0: fails, takes it all; d20 rolls 20 + (-1) = 19: saves, half.
  assert.deepEqual([enemySave(ogre, { ability: "Dex", dc: 17, amount: 31, half: true }, () => 0).saved, enemySave(ogre, { ability: "Dex", dc: 17, amount: 31, half: true }, () => 0).damage], [false, 31]);
  assert.equal(enemySave(ogre, { ability: "Dex", dc: 17, amount: 31, half: true }, () => 0.999).damage, 15);
  assert.equal(enemySave(ogre, { ability: "Dex", dc: 17, amount: 18, half: false }, () => 0.999).damage, 0);
  const report = parseHitReport(hitReportText("Vault Ogre 1", 31, "with Fireball (4th-level), Dex save, DC 17, half on a save"));
  assert.deepEqual(report.save, { ability: "Dex", dc: 17 });
  assert.equal(report.halfOnSave, true);
});

test("Hit Dice: from the sheet, spent one at a time, half back on a long rest", async () => {
  const { hitDice, HIT_DICE, resourceLeft, spendResource, rest } = await import("../src/encounter.js");
  const { sheets } = await import("../src/campaign.js");
  const dumDum = sheets["Dum Dum"];
  assert.deepEqual(hitDice(dumDum), { max: 10, die: 10, con: 3, roll: "1d10+3" });
  let state = {};
  for (let n = 0; n < 7; n++) state = spendResource(dumDum, state, HIT_DICE);
  assert.equal(resourceLeft(dumDum, state, HIT_DICE), 3);
  assert.equal(resourceLeft(dumDum, rest(dumDum, state, "short"), HIT_DICE), 3); // a short rest gives none back
  assert.equal(resourceLeft(dumDum, rest(dumDum, state, "long"), HIT_DICE), 8);  // half of 10 back
  assert.deepEqual(hitDice(sheets["Roan the Last Shadow"]), { max: 10, die: 8, con: 4, roll: "1d8+4" });
  assert.equal(hitDice({ combat: [] }), null);
  assert.equal(sheets["The White Wizard"].heals[0].name, "Healing Word");
});

test("Roan's Shadow Energy gates his shadow moves, Death Mark at 2", async () => {
  const { spentAbilities } = await import("../src/encounter.js");
  const { party, sheets } = await import("../src/campaign.js");
  const roan = party.find(member => member.name === "Roan the Last Shadow");
  const sheet = sheets["Roan the Last Shadow"];
  const names = used => spentAbilities(roan, sheet, { used }).map(line => line.split(":")[0]);
  assert.deepEqual(names({}), []);
  assert.deepEqual(names({ "Shadow Energy": 5 }), ["Death Mark"], "one point left: not enough for Death Mark");
  assert.match(spentAbilities(roan, sheet, { used: { "Shadow Energy": 5 } })[0], /needs 2 Shadow Energy, 1 left/);
  assert.deepEqual(names({ "Shadow Energy": 6 }).sort(), ["Death Mark", "Living Shadow", "Shadow Slash"]);
  assert.ok(names({ "Death Mark": 1 }).includes("Death Mark"), "used this rest");
});

test("Primal Awareness waits for a spell slot like a spell does", async () => {
  const { spentAbilities, spendResource, slotKey } = await import("../src/encounter.js");
  const { party, sheets } = await import("../src/campaign.js");
  const arcturus = party.find(member => member.name === "Arcturus");
  const sheet = sheets.Arcturus;
  let state = {};
  for (const level of [1, 2, 3]) state = spendResource(sheet, state, slotKey(level), 9);
  const names = spentAbilities(arcturus, sheet, state).map(line => line.split(":")[0]);
  assert.ok(names.includes("Primal Awareness"), "no slots: no Primal Awareness");
  assert.ok(!spentAbilities(arcturus, sheet, {}).some(line => line.startsWith("Primal Awareness")));
});

test("a second d20 for advantage or disadvantage keeps the right roll", () => {
  const first = roll("d20+9", { random: faces(20, 6) });
  const crit = roll("d20+9", { random: faces(20, 20) });
  const low = roll("d20+9", { random: faces(20, 2) });
  // Roan's case: a 6 first, then a natural 20 with advantage is a crit.
  const kept = keepD20(first, crit, "advantage");
  assert.equal(kept.total, 29);
  assert.equal(kept.critical, true);
  assert.equal(kept.mode, "advantage");
  assert.equal(keepD20(crit, first, "advantage").critical, true);
  assert.equal(keepD20(first, low, "advantage").natural, 6);
  assert.equal(keepD20(first, low, "disadvantage").natural, 2);
  assert.equal(keepD20(crit, first, "disadvantage").critical, false);
});

test("a hit the DM applied is marked on the story line, once", () => {
  const line = "🎯 hit Goblin 1 for 9 damage — with Longbow, 18 to hit";
  assert.equal(readHit(line).handled, false);
  const applied = hitHandledText(line);
  assert.equal(applied, line + " · ✓ DM applied");
  assert.equal(readHit(applied).handled, true);
  assert.equal(readHit(applied).amount, 9);
  assert.equal(readHit(applied).toHit, 18);
  // Marking again replaces the mark instead of stacking it.
  assert.equal(hitHandledText(applied, "dismissed"), line + " · ✓ DM dismissed");
});

test("a maneuver's save is read as a rider: damage lands, the save decides the effect", () => {
  const trip = readHit("🎯 hit Vault Sentry 1 for 17 damage — with Longsword + Trip Attack (DC 16 Strength save or knocked prone (Large or smaller)), 22 to hit");
  assert.deepEqual(trip.save, { ability: "Str", dc: 16, rider: true, effect: "knocked prone" });
  assert.equal(trip.halfOnSave, false);
  // A spell's save is still the plain kind.
  const fireball = readHit("🎯 hit Ogre for 35 damage — with Fireball (4th-level), Dex save, DC 16, half on a save");
  assert.deepEqual(fireball.save, { ability: "Dex", dc: 16 });
});

test("the Assassin's poison rides on its attacks and survives building the enemy", () => {
  const assassin = templates.find(template => template.name === "Assassin");
  const [shortsword] = assassin.attacks;
  assert.deepEqual(shortsword[3], { damage: "7d6", type: "poison", save: "Con", dc: 15, half: true });
  assert.equal(riderText(shortsword[3]), "+7d6 poison (DC 15 Con save for half)");
  const [enemy] = createEnemies(assassin, 1);
  assert.deepEqual(enemy.attacks[0][3], shortsword[3]);
  assert.equal(enemy.attacks[0].length, 4);
  // Attacks without a rider stay three long.
  const [guard] = createEnemies(templates.find(template => template.name === "Guard"), 1);
  assert.equal(guard.attacks[0].length, 3);
  assert.equal(riderText({ save: "Str", dc: 11, effect: "knocked prone" }), "DC 11 Str save or knocked prone");
});

test("real dice at the table: the d20's face plus the modifier, crits included", () => {
  const hit = tableRoll("d20+9", 14);
  assert.equal(hit.total, 23);
  assert.equal(hit.natural, 14);
  assert.equal(hit.critical, false);
  assert.equal(hit.table, true);
  assert.equal(hit.breakdown, "table dice: 14 + 9");
  assert.equal(tableRoll("d20+9", 20).critical, true);
  assert.equal(tableRoll("d20+9", 1).fumble, true);
  assert.equal(tableRoll("d20+9", 20, "advantage").mode, "advantage");
  // A death save is a plain d20: the total is the face.
  assert.equal(tableRoll("d20", 12).total, 12);
  // Damage: the dice total, then the modifier.
  const damage = tableRoll("1d12+4", 9);
  assert.equal(damage.total, 13);
  assert.equal(damage.natural, null);
  assert.equal(tableRoll("1d6+5+5d6", 20).total, 25);
  // Numbers the dice can't show are refused.
  assert.equal(tableRoll("d20+9", 0), null);
  assert.equal(tableRoll("d20+9", 21), null);
  assert.equal(tableRoll("1d12+4", 13), null);
  assert.equal(tableRoll("2d6", 1), null);
  assert.equal(tableRoll("d20", ""), null);
  assert.equal(tableRoll("5", 3), null);
});

test("the real-dice prompt asks for the right number", () => {
  assert.equal(tablePrompt("d20+9"), "What does your d20 show? (the app adds +9)");
  assert.equal(tablePrompt("d20+9", "advantage"), "Roll two d20s, enter the higher (the app adds +9)");
  assert.equal(tablePrompt("1d12+4"), "Add up your dice (1d12) (the app adds +4)");
  assert.equal(tablePrompt("d20"), "What does your d20 show?");
  assert.equal(tablePrompt("1d6+5+5d6"), "Add up your dice (1d6 + 5d6) (the app adds +5)");
});

test("a to-hit roll waits for the DM's call, which the card then reads", () => {
  const ask = attackAskText("Vault Warden", "with Longsword, 23 to hit");
  assert.equal(ask, "🎯 attacks Vault Warden — with Longsword, 23 to hit");
  assert.deepEqual(parseAttackAsk(ask), { enemy: "Vault Warden", detail: "with Longsword, 23 to hit", toHit: 23, verdict: null });
  const hit = attackVerdictText(ask, "hit");
  assert.equal(hit, ask + " · ✓ DM: hit");
  assert.equal(parseAttackAsk(hit).verdict, "hit");
  assert.equal(parseAttackAsk(hit).toHit, 23);
  // Changing the call replaces it instead of stacking.
  assert.equal(attackVerdictText(hit, "miss"), ask + " · ✗ DM: miss");
  assert.equal(parseAttackAsk(attackVerdictText(hit, "miss")).verdict, "miss");
  // It is not a hit report, and a hit report is not an ask.
  assert.equal(readHit(ask), null);
  assert.equal(parseAttackAsk("🎯 hit Goblin 1 for 9 damage — with Longbow, 18 to hit"), null);
});

test("a to-hit roll typed into the story box is recognised", () => {
  assert.equal(parseTypedToHit("Rolled a 26 to hit"), 26);
  assert.equal(parseTypedToHit("23 to hit, does it hit?"), 23);
  assert.equal(parseTypedToHit("i got an 18 to hit"), 18);
  assert.equal(parseTypedToHit("rolled 15 on my attack"), 15);
  assert.equal(parseTypedToHit("I swing my axe at the warden"), null);
  assert.equal(parseTypedToHit("rolled 12 damage"), null);
  assert.equal(parseTypedToHit("Logan charges and rolled 20 to hit then shouts a long battle cry at everyone in the room"), null);
});

test("the TV board reads attack lines as plain sentences", () => {
  assert.deepEqual(chronicleLine("Logan Ninefingers", "🎯 hit Puppet Guard 1 for 16 damage — with Greataxe, 20 to hit · ✓ DM applied"),
    { kind: "hit", who: "Logan Ninefingers", enemy: "Puppet Guard 1", text: "Logan Ninefingers hits Puppet Guard 1 with Greataxe for 16 damage" });
  assert.equal(chronicleLine("The White Wizard", "🎯 hit Puppet Guard 2 for 28 damage — with Flame Strike (5th-level), Dex save, DC 16, half on a save").text,
    "White Wizard casts Flame Strike (5th-level) on Puppet Guard 2: 28 damage rolled, Dex save for half");
  assert.equal(chronicleLine("The White Wizard", "🎯 hit Puppet Guard 1 for 12 damage — with Sacred Flame, Dex save, DC 16, nothing on a save").text,
    "White Wizard casts Sacred Flame on Puppet Guard 1: 12 damage rolled, Dex save to avoid it");
  assert.equal(chronicleLine("Roan", "🎯 hit Spider for 12 damage — with Razor Shuriken (Q), 29 to hit, critical").text, "Roan lands a critical hit on Spider with Razor Shuriken (Q) for 12 damage");
  assert.equal(chronicleLine("Roan", "🎯 hit Spider for 12 damage — with Razor Shuriken (Q), 29 to hit · ✓ DM dismissed"), null);
  assert.equal(chronicleLine("Dum Dum", "🎯 attacks Spider — with Longsword, 10 to hit · ✗ DM: miss").text, "Dum Dum attacks Spider with Longsword and misses");
  assert.equal(chronicleLine("Dum Dum", "🎯 attacks Spider — with Longsword, 23 to hit · ✓ DM: hit").kind, "call");
  assert.equal(chronicleLine("Dum Dum", "🎯 attacks Spider — with Longsword, 23 to hit").text, "Dum Dum attacks Spider with Longsword…");
  assert.equal(chronicleLine("Dum Dum", "🎯 missed Spider with Longsword (natural 1)").text, "Dum Dum misses Spider with Longsword (rolled a 1)");
  assert.equal(chronicleLine("Logan", "⏭️ ends their turn").kind, "turn");
  assert.deepEqual(chronicleLine("Arcturus", "Keeping it G gobble gobble"), { kind: "action", who: "Arcturus", text: "Keeping it G gobble gobble" });
});

test("enemy attacks written in the notes become tappable attacks", () => {
  assert.deepEqual(attacksFromNotes("Musket +6 (2d8+2 piercing, range 80). Puppeted by the vault: no fear, no pain."), [["Musket", 6, "2d8+2"]]);
  assert.deepEqual(attacksFromNotes("Multiattack: two pincers +8 (2d8+4 slashing). Arcane Shock (recharge 5-6): DC 15 Dex save, 4d10 lightning."),
    [["Two pincers", 8, "2d8+4"]]);
  assert.deepEqual(attacksFromNotes("Claw +7 to hit (2d6 + 4) and bite +7 (1d6+4), then a tail +5 (1d8)"), [["Claw", 7, "2d6+4"], ["Bite", 7, "1d6+4"]]);
  assert.deepEqual(attacksFromNotes("Resistant to fire. Flees at half HP."), []);
});

test("roll requests: the DM's ask, the bonus from the sheet, and the answer line", async () => {
  const { rollAskText, parseRollAsk, rollAskLabel, rollAskVerdict, rollAskBonus } = await import("../src/encounter.js");
  const { sheets } = await import("../src/campaign.js");
  const dex = parseRollAsk(rollAskText("Dexterity check", { kind: "DC", value: 12 }, "slip through"));
  assert.deepEqual([dex.kind, dex.ability, dex.target.value, dex.note], ["check", "DEX", 12, "slip through"]);
  assert.equal(rollAskLabel(dex), "Dexterity check (DC 12)");
  assert.equal(rollAskBonus(dex, sheets["Roan the Last Shadow"]), 5);
  assert.equal(rollAskBonus(parseRollAsk(rollAskText("Charisma save", { kind: "DC", value: 15 })), sheets["Dum Dum"]), -1);
  assert.equal(rollAskBonus(parseRollAsk(rollAskText("Sleight of Hand")), sheets["Roan the Last Shadow"]), 9);
  assert.equal(rollAskVerdict(dex, 12), " · ✓ meets DC 12");
  assert.equal(rollAskVerdict(dex, 11), " · ✗ under DC 12");
  const attack = parseRollAsk(rollAskText("Attack roll", { kind: "AC", value: 12 }));
  assert.equal(attack.kind, "attack");
  assert.equal(rollAskLabel(attack), "Attack roll (AC 12)");
  assert.equal(parseRollAsk("🎲 Stealth (d20+9): 17"), null); // an answer is not an ask
  assert.equal(parseRollAsk(rollAskText("Perception")).target, null);
  // Asks typed by hand still get the sheet's bonus (round 6: these rolled bare d20s).
  const typed = text => parseRollAsk("🎲 DM asks: " + text);
  const str = typed("Strength saving throw, DC 14 — resist the rake's pull (fail: dragged 10 ft)");
  assert.deepEqual([str.kind, str.ability, str.target.value], ["save", "STR", 14]);
  assert.equal(rollAskLabel(str), "Strength saving throw (DC 14)"); // the answer line keeps the DM's words
  assert.equal(rollAskBonus(str, sheets["Logan Ninefingers"]), rollAskBonus(parseRollAsk(rollAskText("Strength save")), sheets["Logan Ninefingers"]));
  assert.equal(typed("Str save, DC 12").ability, "STR");
  const insight = typed("Wisdom (Insight) check, DC 14 — read the wheel's tell (add Guidance d4)");
  assert.deepEqual([insight.kind, insight.skill, insight.ability], ["skill", "Insight", "WIS"]);
  assert.equal(rollAskBonus(insight, sheets["The White Wizard"]), 8);
  assert.equal(typed("Insight check").skill, "Insight");
  assert.equal(typed("Sleight of Hand check").skill, "Sleight of Hand");
  assert.equal(typed("Dexterity").kind, "check");
  assert.equal(rollAskBonus(typed("Juggling"), sheets["Roan the Last Shadow"]), null); // unknown: a plain d20
});


test("TV board: the scene in screen-sized passages, and story lines as moments", async () => {
  const { scenePassages, boardMoment } = await import("../src/encounter.js");
  assert.deepEqual(scenePassages("One.\n\nTwo."), ["One.", "Two."]);
  // A closing quote stays with its sentence, curly or straight.
  const quoted = "A guard " + "bellows over the roar of the crowded hall and ".repeat(6) + "shouts, 'Stop them!' " + "The dealers scatter behind their tables. ".repeat(6);
  for (const passage of scenePassages(quoted)) assert.doesNotMatch(passage, /^['’"”]/);
  const long = "The wheel spins. ".repeat(40).trim();
  const passages = scenePassages(long);
  assert.ok(passages.length > 1 && passages.every(passage => passage.length <= 320), "long paragraphs split");
  assert.ok(scenePassages("word ".repeat(200)).every(passage => passage.length <= 320), "a run-on breaks between words");
  assert.deepEqual(scenePassages(""), [""]);
  const roll = boardMoment("Dum Dum", "🎲 Dexterity check (DC 12): 17 (d20: 16 + 1) · ✓ meets DC 12");
  assert.deepEqual([roll.kind, roll.text, roll.total, roll.verdict], ["roll", "Dexterity check", 17, "success"]);
  assert.equal(boardMoment("Roan the Last Shadow", "🎲 Attack roll (AC 12) · Razor Shuriken (Q): 29 (d20: 20 + 9) · ✓ meets AC 12").natural, 20);
  assert.equal(boardMoment("Roan", "🎲 DM asks: Attack roll, AC 12 — cut the straps").kind, "ask");
  assert.equal(boardMoment("The White Wizard", "💚 heals Dum Dum for 8 HP (Cure Wounds)").text, "heals Dum Dum for 8 HP");
  assert.equal(boardMoment("Logan Ninefingers", "has Exhaustion level 1 🥵").text, "has Exhaustion level 1");
  assert.equal(boardMoment("Logan Ninefingers", "🎯 attacks Bandit — with Greataxe, 14 to hit · ✗ DM: miss").kind, "miss");
});

test("stock enemies: every one has a CR, rollable stats, and a tier for the party", async () => {
  const { templates, createEnemies, enemyTier, crValue, enemyRoutine, swingCount, TIERS, isSaveSpell } = await import("../src/encounter.js");
  const { parse } = await import("../src/dice.js");
  assert.ok(templates.length >= 40);
  assert.equal(new Set(templates.map(template => template.name)).size, templates.length, "no duplicate names");
  for (const template of templates) {
    assert.ok(crValue(template.cr) !== null, template.name + " has a CR");
    assert.ok(TIERS.includes(enemyTier(template, 10)), template.name + " sorts into a tier");
    assert.ok(parse(template.hp), template.name + " HP rolls");
    assert.equal(template.saves.length, 6, template.name + " has six saves");
    for (const attack of template.attacks) assert.ok(isSaveSpell(attack) ? parse(attack[3].damage ?? "1") : parse(attack[2]), template.name + ": " + attack[0] + " damage rolls");
    for (const index of template.routine ?? []) assert.ok(template.attacks[index], template.name + " routine points at an attack");
  }
  assert.equal(crValue("1/4"), 0.25);
  assert.equal(enemyTier({ cr: "1/2" }, 10), "Minions");
  assert.equal(enemyTier({ cr: "3" }, 10), "Soldiers");
  assert.equal(enemyTier({ cr: "6" }, 10), "Elites");
  assert.equal(enemyTier({ cr: "10" }, 10), "Bosses");
  assert.equal(enemyTier({ cr: "3" }, 3), "Bosses", "tiers follow the party's level");
  // A turn: the routine's attacks, each as many times as its (×N) says.
  const [dragon] = createEnemies(templates.find(template => template.name === "Young Red Dragon"), 1);
  assert.deepEqual(enemyRoutine(dragon).map(([[name], times]) => [name, times]), [["Claw (×2)", 2], ["Bite", 1]]);
  assert.deepEqual(enemyRoutine({ attacks: [["Brass Rake (x2)", 7, "1d10+4"], ["Thrown chip", 7, "2d6+3"]] }).map(([[name], times]) => [name, times]), [["Brass Rake (x2)", 2]]);
  assert.equal(swingCount("Bite"), 1);
  assert.deepEqual(enemyRoutine({ attacks: [] }), []);
});

test("group roll requests: each character's answer, with pass or fail", async () => {
  const { rollAskText, rollAskResults } = await import("../src/encounter.js");
  const ask = rollAskText("Strength save", { kind: "DC", value: 14 }, "the rakes");
  const actions = [
    { id: 1, character: 3, text: "🎲 Strength save (DC 14): 9 (d20+3: 6+3) · ✗ under DC 14" }, // before the ask: not counted
    { id: 2, character: 3, text: ask }, { id: 3, character: 4, text: ask }, { id: 4, character: 2, text: ask },
    { id: 5, character: 4, text: "🎲 Strength save (DC 14): 17 (d20+1: 16+1) · ✓ meets DC 14" },
    { id: 6, character: 3, text: "Dum Dum braces." },
    { id: 7, character: 3, text: "🎲 Strength save (DC 14): 11 (d20+3: 8+3) · ✗ under DC 14" },
    { id: 8, character: 3, text: "🎲 Strength save (DC 14): 20 (d20+3: 17+3) · ✓ meets DC 14" } // a reroll: the first answer counts
  ];
  assert.deepEqual(rollAskResults(actions, ask), [
    { character: 3, answered: true, total: 11, pass: false },
    { character: 4, answered: true, total: 17, pass: true },
    { character: 2, answered: false }
  ]);
  assert.deepEqual(rollAskResults(actions, "not an ask"), []);
  // The same request again, to Roan only: the earlier one's answers stay out.
  const again = [...actions, { id: 9, character: 4, text: ask }, { id: 10, character: 4, text: "🎲 Strength save (DC 14): 8 (d20+1: 7+1) · ✗ under DC 14" }];
  assert.deepEqual(rollAskResults(again, ask, { after: 8, who: [4] }), [{ character: 4, answered: true, total: 8, pass: false }]);
  // An attack roll's answer names the weapon.
  const attack = rollAskText("Attack roll", { kind: "AC", value: 15 });
  assert.deepEqual(rollAskResults([{ id: 1, character: 2, text: attack }, { id: 2, character: 2, text: "🎲 Attack roll (AC 15) · Greataxe: 18 (d20+9: 9+9) · ✓ meets AC 15" }], attack),
    [{ character: 2, answered: true, total: 18, pass: true }]);
});

test("split-party scenes: an update for some characters, and each phone's current scene", async () => {
  const { sceneAudience, addressScene, sceneFor, sceneIsFor } = await import("../src/encounter.js");
  const vault = addressScene("The wheel spins.", ["The White Wizard"]);
  assert.equal(vault, "🔒 To: The White Wizard\nThe wheel spins.");
  assert.deepEqual(sceneAudience(vault), { names: ["The White Wizard"], body: "The wheel spins." });
  assert.equal(sceneAudience("Everyone hears it."), null);
  assert.equal(addressScene(vault, ["Roan the Last Shadow", "Dum Dum"]), "🔒 To: Roan the Last Shadow, Dum Dum\nThe wheel spins.", "re-addressing replaces the line");
  assert.equal(addressScene(vault, []), "The wheel spins.", "to everyone: the line goes");
  const scenes = [{ id: 1, text: "The door booms shut." }, { id: 2, text: vault }, { id: 3, text: addressScene("Rakes come down.", ["Roan the Last Shadow", "Dum Dum", "Logan Ninefingers", "Arcturus"]) }];
  assert.equal(sceneFor(scenes, "The White Wizard").id, 2);
  assert.equal(sceneFor(scenes, "White Wizard").id, 2, "\"The\" is optional");
  assert.equal(sceneFor(scenes, "Logan Ninefingers").id, 3);
  assert.equal(sceneFor([{ id: 1, text: vault }], "Logan Ninefingers"), null);
  assert.equal(sceneIsFor(scenes[0], "anyone"), true);
});

test("speech fixes: misheard names are corrected as whole words, longest phrase first", async () => {
  const { correctTranscript, parseCorrections, formatCorrections, DEFAULT_CORRECTIONS } = await import("../src/encounter.js");
  // Lines from the Nov 27 transcript.
  assert.equal(correctTranscript("the maze floats down and reveals himself"), "the mage floats down and reveals himself");
  assert.equal(correctTranscript("as the white maze thinks this"), "as the White Wizard thinks this");
  assert.equal(correctTranscript("my name charges forward, dumb dumb is caught by the Maze"), "my name charges forward, Dum Dum is caught by the mage");
  assert.equal(correctTranscript("or Terrace unleashes an arrow"), "or Arcturus unleashes an arrow");
  assert.equal(correctTranscript("Jay peso rolls a failed check"), "JPeso rolls a failed check");
  assert.equal(correctTranscript("the maze's orb glows"), "the mage's orb glows");
  // Never inside other words.
  assert.equal(correctTranscript("amazed by the mazes on the terraces"), "amazed by the mazes on the terraces");
  // The DM's own list, in the editor's format.
  const mine = parseCorrections("valerian → Vaelarian\nbad line\nour tourist -> Arcturus\n = nothing");
  assert.deepEqual(mine, [["valerian", "Vaelarian"], ["our tourist", "Arcturus"]]);
  assert.equal(correctTranscript("our  tourist sees valerian", mine), "Arcturus sees Vaelarian");
  assert.deepEqual(parseCorrections(formatCorrections(DEFAULT_CORRECTIONS)), DEFAULT_CORRECTIONS);
  assert.equal(correctTranscript("the maze", []), "the maze");
});

test("Claude's text is tidied: missing spaces put back, a runaway tail of tiny sentences cut", async () => {
  const { tidyModelText } = await import("../src/encounter.js");
  // The host note from the first AI DM practice table (Nov 28).
  const note = "Investigation DC 14 finds the warm mirror door.Practice table, nothing saved.Don't forget the amulet backlash rule.Mirror gallery next.Keep pace brisk.Tone eerie.Counting dark.Secrets intact.Hold.Light next.Go.Enjoy.End.Done.Fine.Okay.Yes.Sure.Right.Good.Ok.Alright.Thanks.Bye.Stop.";
  assert.equal(tidyModelText(note), "Investigation DC 14 finds the warm mirror door. Practice table, nothing saved. Don't forget the amulet backlash rule. Mirror gallery next. Keep pace brisk.");
  for (const fine of ["The door groans. \"Who goes there?\" A guard steps out. Run!", "Roll Perception, DC 13.", ""]) assert.equal(tidyModelText(fine), fine);
  assert.equal(tidyModelText("Mr. Vey waits at 3.5 paces."), "Mr. Vey waits at 3.5 paces.");
});

test("the AI DM autopilot answers requested rolls at once and doesn't wait on a quiet player", async () => {
  const { aiDmReady } = await import("../src/encounter.js");
  const present = ["Roan", "The White Wizard", "Arcturus"];
  // Nothing new: says what it's waiting for.
  assert.match(aiDmReady({ present }).wait, /players to act/);
  assert.match(aiDmReady({ present, owed: [{ who: "Roan", label: "Perception (DC 12)", age: 5000 }] }).wait, /Roan's Perception \(DC 12\)/);
  // A roll still owed holds the turn, even with posts in.
  const posted = [{ name: "Arcturus", roll: false, age: 20000 }];
  assert.equal(aiDmReady({ present, fresh: posted, owed: [{ who: "Roan", label: "Perception", age: 10000 }] }).go, false);
  // ...until it's been owed too long (Quick: 2 minutes).
  assert.equal(aiDmReady({ present, fresh: [{ name: "Arcturus", roll: false, age: 20000 }], owed: [{ who: "Roan", label: "Perception", age: 130000 }] }).go, false); // others not in yet
  // The rolls it asked for are in: goes after a 1.5-second beat, without the others.
  const rolls = [{ name: "Roan", roll: true, age: 4000 }];
  assert.deepEqual(aiDmReady({ present, fresh: rolls, asked: ["Roan"] }), { go: true, why: "The rolls are in: took a DM turn." });
  assert.match(aiDmReady({ present, fresh: [{ name: "Roan", roll: true, age: 1000 }], asked: ["Roan"] }).wait, /answering in a moment/);
  assert.equal(aiDmReady({ present, fresh: rolls, asked: ["Roan"], pace: "patient" }).go, false); // Patient waits for everyone
  // Two asked, one in: keeps waiting for the quiet ones.
  assert.match(aiDmReady({ present, fresh: rolls, asked: ["Roan", "Arcturus"] }).wait, /White Wizard, Arcturus to act/);
  // A few posts (3 on Quick) are enough, even if someone hasn't posted.
  const three = [{ name: "Roan", age: 5000 }, { name: "Roan", age: 4000 }, { name: "Arcturus", age: 4000 }];
  assert.equal(aiDmReady({ present, fresh: three }).go, true);
  assert.equal(aiDmReady({ present, fresh: three, pace: "patient" }).go, false);
  // Everyone has posted, or the wait for the others ran out.
  assert.equal(aiDmReady({ present: ["Roan"], fresh: [{ name: "Roan", age: 4000 }] }).go, true);
  assert.equal(aiDmReady({ present, fresh: [{ name: "Roan", age: 31000 }] }).go, true);
  assert.equal(aiDmReady({ present, fresh: [{ name: "Roan", age: 31000 }], pace: "patient" }).go, false);
  // A player who rolled since the request isn't held for it, even when the
  // roll's label doesn't match the request's (no 2-minute wait).
  const offLabel = [{ name: "Roan", roll: true, age: 4000 }];
  assert.deepEqual(aiDmReady({ present, fresh: offLabel, asked: ["Roan"], owed: [{ who: "Roan", label: "Perception (DC 13)", age: 4000 }] }), { go: true, why: "The rolls are in: took a DM turn." });
  // A roll posted before the request (while Claude wrote it) doesn't answer it.
  assert.equal(aiDmReady({ present, fresh: [{ id: 10, name: "Roan", roll: true, age: 10000 }], asked: ["Roan"], owed: [{ id: 12, who: "Roan", label: "Dexterity save", age: 1000 }] }).go, false);
  assert.equal(aiDmReady({ present, fresh: [{ id: 13, name: "Roan", roll: true, age: 4000 }], asked: ["Roan"], owed: [{ id: 12, who: "Roan", label: "Dexterity save", age: 5000 }] }).go, true);
  // Someone else's roll still holds it.
  assert.equal(aiDmReady({ present, fresh: offLabel, asked: ["Roan"], owed: [{ who: "Arcturus", label: "Perception (DC 13)", age: 4000 }] }).go, false);
});

test("the autopilot reads the roll requests from the table and keeps its screen awake", async () => {
  const { readFile } = await import("node:fs/promises");
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const step = app.slice(app.indexOf("function aiDmStoryStep"), app.indexOf("function aiDmStoryStep") + 1600);
  assert.match(step, /Number\(action\.id\) > mark\.after && String\(action\.text\)\.startsWith\("🎲 DM asks"\)/);
  const tick = app.slice(app.indexOf("function aiDmTick"), app.indexOf("function aiDmTick") + 300);
  assert.match(tick, /holdScreen\(\)/);
  assert.match(app, /if \(!on\) \{\n    storage\.set\(AI_DM_AUTO\(\), "0"\);\n    if \(!listening\) releaseScreen\(\);/);
});

test("AI DM difficulty: a self-explaining TABLE STATE line, and who the autopilot's enemies attack", async () => {
  const { AI_DM_DIFFICULTIES, enemyTargetIndex } = await import("../src/encounter.js");
  assert.deepEqual(Object.keys(AI_DM_DIFFICULTIES), ["easy", "medium", "hard"]);
  for (const [name, line] of Object.entries(AI_DM_DIFFICULTIES)) {
    assert.match(line, new RegExp("^DIFFICULTY: " + name, "i"));
    assert.match(line, /DCs \d+ to \d+/);
  }
  const party = [{ hp: 40, max: 40 }, { hp: 6, max: 30 }, { hp: 20, max: 24 }];
  assert.equal(enemyTargetIndex(party, "hard", 0.99), 1); // the most wounded
  for (const r of [0, 0.4, 0.99]) assert.notEqual(enemyTargetIndex(party, "easy", r), 1); // leaves the bloodied one alone
  assert.equal(enemyTargetIndex([{ hp: 3, max: 30 }], "easy", 0.5), 0); // unless nobody else is standing
  assert.deepEqual([0, 0.5, 0.99].map(r => enemyTargetIndex(party, "medium", r)), [0, 1, 2]);
  assert.equal(enemyTargetIndex([], "hard"), -1);
  // The AI DM prompt tells Claude to follow it.
  const { aiDmSystem } = await import("../src/advice.js");
  assert.match(aiDmSystem, /DIFFICULTY line set by the host/);
});

test("AI DM fight narration: after a few attacks, or at once for a big moment", async () => {
  const { fightBeats, fightNarrationDue } = await import("../src/encounter.js");
  const posts = [
    { name: "Roan", text: "🎯 hit Bandit 1 for 9 damage — with Longbow, 17 to hit · ✓ DM applied" },
    { name: "Arcturus", text: "🎯 missed Bandit 2 with Shortsword" },
    { name: "The White Wizard", text: "🩸 takes 6 damage" },
    { name: "The White Wizard", text: "🩸 takes 3 more damage from the same hit" },
    { name: "Roan", text: "I duck behind the cart" }
  ];
  assert.deepEqual(fightBeats(posts), { attacks: 3, crits: 0, deathSaves: 0 });
  assert.equal(fightNarrationDue({ beats: fightBeats(posts), every: 3 }), "3 attacks since the last update");
  assert.equal(fightNarrationDue({ beats: fightBeats(posts.slice(0, 2)), every: 3 }), "");
  assert.equal(fightNarrationDue({ beats: fightBeats(posts), every: 0 }), ""); // rounds only
  const crit = fightBeats([{ name: "Roan", text: "🎯 hit Bandit 1 for 22 damage — critical hit, with Longbow" }]);
  assert.equal(crit.crits, 1);
  assert.equal(fightNarrationDue({ beats: crit, every: 5 }), "a critical hit");
  // An enemy's Run turn: each roll counts once (its damage line isn't counted again), and its crit is a big moment.
  const ogre = fightBeats([
    { name: "Roan", text: "⚔️ Ogre attacks Roan (Club and Club): 24 (crit), 9 misses · 17 damage" },
    { name: "Roan", text: "🩸 takes 17 damage" }
  ]);
  assert.deepEqual(ogre, { attacks: 2, crits: 1, deathSaves: 0 });
  assert.equal(fightNarrationDue({ beats: ogre, every: 0 }), "a critical hit");
  assert.equal(fightBeats([{ name: "Roan", text: "⚔️ Ogre attacks Roan (Club): 8 misses" }]).attacks, 1);
  assert.equal(fightNarrationDue({ beats: fightBeats([{ name: "Roan", text: "💀 death save 4: 1 ✗" }]), every: 5 }), "a death save");
  assert.equal(fightNarrationDue({ beats: fightBeats([]), every: 3, newlyDown: ["Bandit 2"] }), "Bandit 2 is down");
  assert.equal(fightNarrationDue({ beats: fightBeats([]), every: 3, newlyDown: ["The White Wizard", "Bandit 1"] }), "White Wizard and Bandit 1 are down");
});

test("read aloud: quoted speech gets its own voice; spotlight names who has been quiet", async () => {
  const { splitSpeech, spotlightLine } = await import("../src/encounter.js");
  assert.deepEqual(splitSpeech("The croupier smiles. \"Place your bets,\" she purrs, and the guard's whistle shrills. 'Do be quick.'"), [
    { text: "The croupier smiles.", quoted: false },
    { text: "Place your bets,", quoted: true },
    { text: "she purrs, and the guard's whistle shrills.", quoted: false },
    { text: "Do be quick.", quoted: true }
  ]);
  assert.deepEqual(splitSpeech("No one speaks."), [{ text: "No one speaks.", quoted: false }]);
  const { speechChunks } = await import("../src/encounter.js");
  const long = "The hall is cold. ".repeat(20) + "\"Leave now,\" the guard growls.";
  const chunks = speechChunks(long, 60);
  assert.ok(chunks.every(chunk => chunk.text.length <= 60), "every piece fits");
  assert.equal(chunks.filter(chunk => !chunk.quoted).map(chunk => chunk.text).join(" "), ("The hall is cold. ".repeat(20) + "the guard growls.").trim());
  assert.deepEqual(chunks.filter(chunk => chunk.quoted), [{ text: "Leave now,", quoted: true, speaker: "the guard" }]);
  assert.ok(speechChunks("word ".repeat(100), 50).every(chunk => chunk.text.length <= 50), "a sentence with no stop is cut at spaces");
  assert.deepEqual(speechChunks("Short."), [{ text: "Short.", quoted: false }]);
  assert.deepEqual(splitSpeech("“Halt!” cries the guard."), [{ text: "Halt!", quoted: true }, { text: "cries the guard.", quoted: false }]);
  const party = ["Roan", "Arcturus", "Logan", "JPeso"];
  const posts = ["Roan", "Arcturus", "Roan", "Logan", "Arcturus", "Roan", "Logan"].map(name => ({ name, declared: true }));
  assert.match(spotlightLine(party, posts), /^SPOTLIGHT: JPeso has done little lately/);
  assert.equal(spotlightLine(party, posts.slice(0, 4)), ""); // not enough to go on
  assert.equal(spotlightLine(party, posts.map(post => ({ ...post, declared: false }))), ""); // rolls and damage lines don't count
  const everyone = [...posts, { name: "JPeso", declared: true }, { name: "JPeso", declared: true }];
  assert.equal(spotlightLine(party, everyone), "");
  assert.match(spotlightLine(party, [...posts.slice(0, 6), { name: "JPeso", declared: true }]), /Logan and JPeso have/);
});

test("the TV board's mood follows the scene's words, and a fight is always combat", async () => {
  const { sceneMood } = await import("../src/encounter.js");
  assert.equal(sceneMood("You step into the hall of mirrors; frost rimes the glass."), "cold");
  assert.equal(sceneMood("The tavern hearth crackles."), "warm");
  assert.equal(sceneMood("A torch gutters at the cave mouth."), "warm", "the first kind of place listed wins");
  assert.equal(sceneMood("Rain lashes the ship's deck."), "sea");
  assert.equal(sceneMood("Vines choke the old grove."), "wild");
  assert.equal(sceneMood("You descend into the crypt."), "dark");
  assert.equal(sceneMood("The forge roars."), "fire");
  assert.equal(sceneMood("You wait."), "calm");
  assert.equal(sceneMood("The tavern hearth crackles.", true), "combat");
  assert.equal(sceneMood("Mirrored halls", false), "cold", "words with endings count");
});

test("tonight's stats: damage, crits, d20s and awards from the story lines", async () => {
  const { sessionStats } = await import("../src/encounter.js");
  const names = ["Roan", "The White Wizard", "Dum Dum"];
  const { rows, awards } = sessionStats([
    { name: "Roan", text: "🎯 hit Bandit 1 for 9 damage — with Longbow, 17 to hit · ✓ DM applied" },
    { name: "Roan", text: "🎯 hit Bandit 2 for 22 damage — critical hit, with Longbow" },
    { name: "Roan", text: "🎲 Perception (DC 13): 25 (d20: 15 + 10) · ✓ meets DC 13" },
    { name: "Roan", text: "🎲 Stealth: 30 (d20: 20 + 10)" },
    { name: "Roan", text: "🎲 Insight: 12 (d20: 2 + 10)" },
    { name: "The White Wizard", text: "🎯 hit Bandit 1 for 28 damage — with Fireball (3rd-level), Dex save, DC 16" },
    { name: "The White Wizard", text: "🩸 takes 12 damage" },
    { name: "Dum Dum", text: "🩸 takes 17 damage" },
    { name: "Dum Dum", text: "🩸 takes 3 more damage from the same hit" },
    { name: "Dum Dum", text: "💀 death save 1: 2 ✗" },
    { name: "Nobody", text: "🎯 hit X for 99 damage" },
    { name: "Roan", text: "I hide behind the cart" }
  ], names);
  // The attack card's own crit marker, and rolls made on real dice (only d20 rolls count as d20s).
  const real = sessionStats([
    { name: "Dum Dum", text: "🎯 hit Guard for 24 damage — with Longsword, 26 to hit, critical" },
    { name: "Dum Dum", text: "🎲 Athletics: 25 (table dice: 20 + 5)" },
    { name: "Dum Dum", text: "🎲 Con save (DC 14): 6 (table dice: 1 + 5)" },
    { name: "Dum Dum", text: "🎲 Longsword damage: 12 (table dice: 9 + 3)" },
    { name: "Dum Dum", text: "🎲 Initiative: 30 (table dice: 22 + 8)" }
  ], names).rows[2];
  assert.deepEqual([real.crits, real.rolls, real.nat20, real.nat1], [1, 2, 1, 1], "damage dice and impossible faces aren't d20s");
  const roan = rows.find(row => row.name === "Roan");
  assert.deepEqual([roan.dealt, roan.hits, roan.crits, roan.rolls, roan.average, roan.nat20, roan.nat1], [31, 2, 1, 3, 12.3, 1, 0]);
  assert.deepEqual([rows[2].taken, rows[2].nat1], [20, 1]);
  assert.deepEqual(awards.map(award => award.text), [
    "🌟 MVP: Roan (31 dealt, 1 nat 20)",
    "⚔️ Heavy Hitter: Roan (31 damage dealt)",
    "💥 Biggest Hit: White Wizard (28 damage in one blow)",
    "🍀 Lucky Dice: Roan (1 natural 20)",
    "🎯 Crit Machine: Roan (1 critical hit)",
    "🛡️ Iron Wall: Dum Dum (20 damage taken)",
    "🔥 Hot Hand: Roan (averaged 12.3 on the d20)",
    "💀 Cursed Dice: Dum Dum (1 natural 1)"
  ]);
  assert.deepEqual(sessionStats([], names).awards, [], "no awards from an empty night");
  // Healing someone else makes a medic; a cold night of dice earns Worst Luck.
  const medic = sessionStats([
    { name: "The White Wizard", text: "💚 heals Roan for 9 HP (Cure Wounds)" },
    { name: "The White Wizard", text: "💚 regains 5 HP (Potion of Healing)" },
    { name: "Dum Dum", text: "🎲 Athletics: 7 (d20: 2 + 5)" },
    { name: "Dum Dum", text: "🎲 Perception: 4 (d20: 3 + 1)" },
    { name: "Dum Dum", text: "🎲 Stealth: 9 (d20: 8 + 1)" }
  ], names).awards.map(award => award.text);
  assert.ok(medic.includes("🩹 Field Medic: White Wizard (9 HP healed)"), medic.join(" | "));
  assert.ok(medic.includes("😬 Worst Luck: Dum Dum (averaged 4.3 on the d20)"), medic.join(" | "));
  assert.equal(medic[0], "🌟 MVP: White Wizard (9 healed)");
});

test("inventory and gold live on the sheet, and players' requests apply to it", async () => {
  const { readInventory, setGold, addItem, takeItem, coinAmount, inventoryRequest, applyInventory } = await import("../src/encounter.js");
  let moves = "combat | Longbow — +11 to hit\nany | 🎒 Potion of Healing — Action: drink to regain 2d4+2 HP.";
  moves = setGold(moves, 38);
  assert.deepEqual(readInventory(moves), { gold: 38, items: [{ name: "Potion of Healing", detail: "Action: drink to regain 2d4+2 HP." }], upto: 0 });
  assert.equal(setGold(moves, 0).includes("💰"), false, "no coins, no gold line");
  assert.match(addItem(moves, "Rope | 50 — ft"), /any \| 🎒 Rope 50 - ft$/, "a name can't break the sheet line");
  assert.equal(takeItem(moves, "potion of healing").moves.includes("Potion"), false);
  assert.equal(takeItem(moves, "Wand"), null);
  assert.deepEqual(["38 gold pieces", "1,200 gp", "Gold coins", "Golden idol", "12 gold"].map(coinAmount), [38, 1200, 0, 0, 12]);
  assert.deepEqual(inventoryRequest("💰 buys Rope (50 ft) for 1 gp"), { kind: "buy", item: "Rope (50 ft)", gold: 1 });
  assert.deepEqual(inventoryRequest("🎒 gives Potion of Healing to Arcturus"), { kind: "give", item: "Potion of Healing", to: "Arcturus" });
  assert.equal(inventoryRequest("🎒 found Potion of Healing: drink"), null, "the DM's finds are already on the sheet");
  const party = [{ name: "Roan", role: "", moves }, { name: "Arcturus", role: "", moves: "" }];
  const given = applyInventory(party, "Roan", inventoryRequest("🎒 gives Potion of Healing to arcturus"));
  assert.deepEqual([readInventory(given.party[0].moves).items.length, readInventory(given.party[1].moves).items[0].detail], [0, "Action: drink to regain 2d4+2 HP."]);
  const bought = applyInventory(party, "Roan", { kind: "buy", item: "Rope", gold: 30 });
  assert.deepEqual(readInventory(bought.party[0].moves), { gold: 8, items: [{ name: "Potion of Healing", detail: "Action: drink to regain 2d4+2 HP." }, { name: "Rope", detail: "" }], upto: 0 });
  assert.equal(applyInventory(party, "Roan", { kind: "buy", item: "Castle", gold: 900 }).party, null);
  assert.match(applyInventory(party, "Roan", { kind: "use", item: "Wand" }).note, /has no Wand/);
  assert.equal(readInventory(applyInventory(party, "Roan", { kind: "sell", item: "Potion of Healing", gold: 25 }).party[0].moves).gold, 63);
  assert.equal(party[0].moves, moves, "the party passed in is left alone");
  // Exactly once: the request's id is saved on the requester's gold line, with the change.
  const once = applyInventory(party, "Roan", { kind: "get", gold: 5 }, 900);
  assert.deepEqual([readInventory(once.party[0].moves).gold, readInventory(once.party[0].moves).upto], [43, 900]);
  assert.equal(applyInventory(once.party, "Roan", { kind: "get", gold: 5 }, 900).skipped, true, "a second device or a reload skips it");
  const refused = applyInventory(once.party, "Roan", { kind: "buy", item: "Castle", gold: 900 }, 901);
  assert.equal(refused.refused, true);
  assert.deepEqual([readInventory(refused.party[0].moves).gold, readInventory(refused.party[0].moves).upto], [43, 901], "refused, and recorded so it isn't tried again");
  // A sheet that would pass the storage limit refuses the change, leaving gold and items as they were.
  const full = [{ name: "Roan", role: "", moves: setGold("x".repeat(4985), 50) }];
  const tooBig = applyInventory(full, "Roan", { kind: "buy", item: "Rope", gold: 1 });
  assert.equal(tooBig.party, null);
  assert.match(tooBig.note, /sheet is full/);
});

test("positions, opportunity attacks and picture handouts read from plain lines", async () => {
  const { zoneOf, withZone, OPPORTUNITY, opportunityFrom, handout } = await import("../src/encounter.js");
  assert.equal(zoneOf({ conditions: ["Prone"] }), "Melee");
  assert.deepEqual(withZone(["Prone", "📍 Near"], "Far"), ["Prone", "📍 Far"]);
  assert.deepEqual(withZone(["📍 Far"], "Melee"), [], "melee is no tag");
  assert.equal(zoneOf({ conditions: withZone([], "Near") }), "Near");
  assert.equal(opportunityFrom(OPPORTUNITY("Crimson House Guard 2")), "Crimson House Guard 2");
  assert.equal(opportunityFrom("The guard pulls back."), null);
  assert.deepEqual(handout("🖼️ The map of the vault\nhttps://example.com/map.png"), { caption: "The map of the vault", url: "https://example.com/map.png" });
  assert.deepEqual(handout("🖼️ \nhttps://example.com/a.jpg"), { caption: "", url: "https://example.com/a.jpg" });
  assert.equal(handout("🖼️ x\nhttp://example.com/a.jpg"), null, "https only");
  assert.equal(handout("🖼️ x\njavascript:alert(1)"), null);
});

test("fight pop-ups: Healthy, Bloodied and Down changes for enemies and the party", async () => {
  const { statusChanges } = await import("../src/encounter.js");
  const combat = statuses => ({ round: 1, enemies: statuses.map(([id, status]) => ({ id, name: "Goblin " + id, status })) });
  const hp = (roan, wiz) => ({ Roan: { hp: roan, max: 40 }, "The White Wizard": { hp: wiz, max: 30 } });
  const party = ["Roan", "The White Wizard"];
  const changes = statusChanges(
    { combat: combat([[1, "ok"], [2, "bloodied"]]), hp: hp(40, 10) },
    { combat: combat([[1, "bloodied"], [2, "down"]]), hp: hp(15, 0) }, party);
  assert.deepEqual(changes.map(change => [change.key, change.to, change.tone]), [
    ["en:1", "bloodied", "bloodied"], ["en:2", "down", "down"], ["pc:Roan", "bloodied", "bloodied"], ["pc:The White Wizard", "down", "down"]]);
  assert.equal(changes[1].text, "💀 Goblin 2 falls!");
  assert.match(changes[3].text, /The White Wizard is down/);
  const last = statusChanges({ combat: combat([[1, "bloodied"], [2, "down"]]) }, { combat: combat([[1, "down"], [2, "down"]]) }, []);
  assert.equal(last[0].text, "💀 Goblin 1 falls: that's the last of them!");
  const healed = statusChanges({ combat: combat([]), hp: hp(0, 10) }, { combat: combat([]), hp: hp(5, 30) }, party);
  assert.deepEqual(healed.map(change => [change.text, change.tone]), [["💚 Roan is back up, Bloodied", "up"], ["💚 The White Wizard is Healthy again", "up"]]);
  // No fight, a fight just starting, a newcomer, or nothing changed: nothing pops.
  assert.deepEqual(statusChanges({ hp: hp(40, 30) }, { hp: hp(0, 30) }, party), []);
  assert.deepEqual(statusChanges({ hp: hp(40, 30) }, { combat: combat([[1, "ok"]]), hp: hp(10, 30) }, party), []);
  assert.deepEqual(statusChanges({ combat: combat([]), hp: {} }, { combat: combat([[3, "down"]]), hp: hp(0, 0) }, party), []);
  assert.deepEqual(statusChanges({ combat: combat([[1, "ok"]]), hp: hp(40, 30) }, { combat: combat([[1, "ok"]]), hp: hp(39, 29) }, party), []);
});

test("action pop-ups: potions, healing, items, powers, conditions, crits", async () => {
  const { actionPop } = await import("../src/encounter.js");
  const pop = (name, text) => actionPop(name, text)?.text ?? null;
  assert.equal(pop("Roan", "💚 regains 9 HP (Potion of Healing)"), "🧪 Roan drinks Potion of Healing: +9 HP");
  assert.equal(pop("Roan", "💚 regains 6 HP (Second Wind)"), "💚 Roan regains 6 HP (Second Wind)");
  assert.equal(pop("Arcturus", "💚 heals The White Wizard for 11 HP (Cure Wounds)"), "💚 Arcturus heals The White Wizard for 11 HP (Cure Wounds)");
  assert.equal(pop("Roan", "🎒 uses Potion of Healing"), "🧪 Roan uses Potion of Healing");
  assert.equal(pop("Roan", "🎒 gives Rope to Arcturus"), "🤝 Roan gives Rope to Arcturus");
  assert.equal(pop("Roan", "🎒 found Silver key: opens the vault"), "🎁 Roan found Silver key");
  assert.equal(pop("Roan", "😤 starts raging (2 of 3 rages left)"), "😤 Roan flies into a rage!");
  assert.equal(pop("Roan", "✨ uses Precision Attack (Superiority Dice: 3 left)"), "✨ Roan uses Precision Attack");
  assert.equal(pop("Wiz", "🧠 loses concentration (Con save 8 vs DC 10)"), "🧠 Wiz loses concentration: the spell ends");
  assert.equal(pop("Roan", "is Prone ⤵️"), "⚠️ Roan is Prone");
  assert.equal(pop("Roan", "is no longer Prone"), "✅ Roan is no longer Prone");
  assert.equal(actionPop("Roan", "💀 death save 4: 1 success, 2 failures").tone, "down");
  assert.equal(pop("The White Wizard", "🎯 hit Goblin 1 for 18 damage — with Longsword, critical hit"), "💥 The White Wizard lands a critical hit on Goblin 1 with Longsword for 18 damage!");
  assert.equal(pop("Roan", "🎲 Stealth: 22 (d20: 20 + 2)"), "🌟 Natural 20! Roan · Stealth");
  assert.equal(pop("Roan", "🎯 hit Goblin 1 for 7 damage — with Longsword"), null);
  // Ordinary lines stay quiet.
  assert.equal(pop("Roan", "⏭️ ends the turn"), null);
  assert.equal(pop("Roan", "I sneak toward the door."), null);
  assert.equal(pop("Roan", "has a plan"), null);
});

test("read-aloud voices: natural and premium voices first, novelty and other languages out", async () => {
  const { rankVoices } = await import("../src/encounter.js");
  const voices = [
    { name: "Microsoft David - English (United States)", lang: "en-US", localService: true, default: true },
    { name: "Google UK English Female", lang: "en-GB", localService: false },
    { name: "Microsoft Ava Online (Natural) - English (United States)", lang: "en-US", localService: false },
    { name: "Samantha (Enhanced)", lang: "en-US", localService: true },
    { name: "Zarvox", lang: "en-US", localService: true },
    { name: "Thomas", lang: "fr-FR", localService: true }
  ];
  assert.deepEqual(rankVoices(voices).map(voice => voice.name.split(" ")[0] + " " + voice.name.split(" ")[1]), [
    "Microsoft Ava", "Samantha (Enhanced)", "Google UK", "Microsoft David"]);
  assert.deepEqual(rankVoices([]), []);
  // An iPhone's list: the sound-effect and Eloquence voices sink below Samantha even when she isn't the default.
  const iphone = ["Bahh", "Albert", "Eddy (English (US))", "Grandma (English (US))", "Samantha", "Wobble", "Rocko (English (US))"].map(name => ({ name, lang: "en-US", localService: true }));
  assert.equal(rankVoices(iphone)[0].name, "Samantha");
});

test("the journal: shaped and capped, the AI DM's quests and NPCs merged by name, and a short version for Claude", async () => {
  const { cleanJournal, mergeJournal, journalLines, JOURNAL_QUESTS } = await import("../src/encounter.js");
  assert.deepEqual(cleanJournal(null), { quests: [], npcs: [] });
  const many = cleanJournal({ quests: Array.from({ length: 40 }, (_, index) => ({ title: "Quest " + index })) });
  assert.equal(many.quests.length, JOURNAL_QUESTS);
  assert.equal(many.quests.at(-1).title, "Quest 39", "the newest are kept");
  let { journal, changes } = mergeJournal({}, { quests: [{ title: "Find the vault key", note: "Valerian has it?" }], npcs: [{ name: "Madame Vey", note: "Casino owner", where: "The Gilded Die" }] });
  assert.deepEqual(changes, ["New quest: Find the vault key", "New NPC: Madame Vey"]);
  ({ journal, changes } = mergeJournal(journal, { quests: [{ title: "find the vault key", done: true }], npcs: [{ name: "madame vey", note: "Holding the girl as collateral" }] }));
  assert.deepEqual(changes, ["Quest done: Find the vault key", "Updated: Madame Vey"]);
  assert.equal(journal.quests.length, 1);
  assert.equal(journal.quests[0].done, true);
  assert.deepEqual([journal.npcs[0].note, journal.npcs[0].where], ["Holding the girl as collateral", "The Gilded Die"]);
  assert.equal(mergeJournal(journal, { quests: [{ title: "" }], npcs: [{}] }).changes.length, 0);
  assert.equal(mergeJournal(journal, { npcs: [{ name: "Madame Vey" }] }).changed, false, "nothing new: nothing to save");
  // Only a note or place changing still counts as a change to save.
  const moved = mergeJournal(journal, { npcs: [{ name: "Madame Vey", where: "The vault" }] });
  assert.equal(moved.changed, true);
  assert.equal(moved.journal.npcs[0].where, "The vault");
  ({ journal } = mergeJournal(journal, { quests: [{ title: "Rescue the girl" }] }));
  assert.equal(journalLines(journal), "QUESTS OPEN:\n- Rescue the girl\nQUESTS DONE: Find the vault key\nNPCS MET:\n- Madame Vey: Holding the girl as collateral (The Gilded Die)");
  assert.ok(journalLines({ npcs: Array.from({ length: 40 }, (_, index) => ({ name: "NPC " + index, note: "x".repeat(150) })) }).length <= 1400);
});

test("effect timers: durations from the rules, counted down by round, scoped to this fight, ended early by losing concentration", async () => {
  const { effectRounds, effectLine, parseEffect, activeEffects } = await import("../src/encounter.js");
  assert.equal(effectRounds("1st-level · Action · Concentration, up to 1 minute"), 10);
  assert.equal(effectRounds("Concentration, up to 10 minutes"), 100);
  assert.equal(effectRounds("Lasts 6 rounds"), 6);
  assert.equal(effectRounds("Concentration, up to 1 hour"), 999);
  assert.equal(effectRounds("no duration here"), 10);
  const line = effectLine("Bless", 10, 3, "k3x9", true);
  assert.equal(line, "⏳ Bless (concentration): 10 rounds from round 3 · fight k3x9");
  assert.deepEqual(parseEffect(line), { name: "Bless", concentration: true, rounds: 10, from: 3, fight: "k3x9" });
  const fight = round => ({ round, enemies: [{ id: "k3x9" }] });
  const actions = [
    { name: "The White Wizard", text: effectLine("Bless", 10, 3, "k3x9", true) },
    { name: "Roan", text: effectLine("Rage", 10, 4, "k3x9") },
    { name: "Arcturus", text: effectLine("Hunter's Mark", 10, 1, "oldfight", true) }
  ];
  assert.deepEqual(activeEffects(actions, fight(5)).map(effect => [effect.who, effect.name, effect.left]), [["The White Wizard", "Bless", 8], ["Roan", "Rage", 9]]);
  assert.deepEqual(activeEffects(actions, fight(12)).map(effect => [effect.name, effect.left]), [["Bless", 1], ["Rage", 2]], "last round of Bless");
  assert.deepEqual(activeEffects(actions, fight(13)).map(effect => effect.name), ["Rage"], "Bless is over");
  const later = [...actions, { name: "The White Wizard", text: "🧠 loses concentration (Con save 8 vs DC 10)" }, { name: "Roan", text: "😤 ends the rage" }];
  assert.deepEqual(activeEffects(later, fight(6)), []);
  const swapped = [...actions, { name: "The White Wizard", text: effectLine("Spirit Guardians", 100, 6, "k3x9", true) }];
  assert.deepEqual(activeEffects(swapped, fight(6)).map(effect => effect.name), ["Rage", "Spirit Guardians"], "a new concentration spell replaces the old one");
  assert.deepEqual(activeEffects(actions, null), []);
  // The first enemy removed or initiative rerolled: the fight goes on and so do its timers.
  const reordered = { round: 5, enemies: [{ id: "zz99" }, { id: "k3x9" }] };
  assert.deepEqual(activeEffects(actions, reordered).map(effect => effect.name), ["Bless", "Rage"]);
  const removed = { round: 5, enemies: [{ id: "zz99" }] };
  assert.deepEqual(activeEffects(actions, removed), [], "unknown to this phone");
  assert.deepEqual(activeEffects(actions, removed, ["k3x9", "zz99"]).map(effect => effect.name), ["Bless", "Rage"], "remembered from this fight");
});

test("cost card: Claude tokens and voice clips priced, grouped by what they were for, biggest first", async () => {
  const { costEstimate, dollars } = await import("../src/encounter.js");
  const estimate = costEstimate({
    claude: [
      { mode: "run", model: "claude-sonnet-5-5", calls: 100, input: 30000, output: 40000, cacheRead: 2000000, cacheWrite: 400000 },
      { mode: "recap", model: "claude-haiku-5-5", calls: 8, input: 46000, output: 23000, cacheRead: 0, cacheWrite: 0 },
      { mode: "advice", model: "claude-sonnet-5-5", calls: 5, input: 7000, output: 4000, cacheRead: 46000, cacheWrite: 32000 }
    ],
    voice: { clips: 11, chars: 5490 }
  });
  assert.deepEqual(estimate.rows.map(row => [row.label, row.calls, dollars(row.dollars)]), [
    ["AI DM turns", 100, "$2.26"], ["Ask Claude", 5, "$0.19"], ["Natural voice", 11, "$0.08"], ["Running recap", 8, "$0.02"]]);
  assert.equal(dollars(estimate.total), "$2.55");
  assert.deepEqual(costEstimate({}), { rows: [], total: 0 });
  assert.equal(dollars(0.004), "<$0.01");
});

test("bosses: legendary actions per round, and spells with a saving throw instead of an attack roll", async () => {
  const { createEnemies, isSaveSpell, legendaryLeft } = await import("../src/encounter.js");
  const fireball = ["Fireball", 0, "0", { save: "Dex", dc: 15, damage: "8d6", type: "fire", half: true }];
  assert.equal(isSaveSpell(fireball), true);
  assert.equal(isSaveSpell(["Claw", 7, "2d6+4"]), false);
  assert.equal(isSaveSpell(["Shove", 5, "0"]), false, "no save: not a spell");
  const [boss] = createEnemies({ name: "Madame Vey", ac: 16, hp: "60", attacks: [["Rapier", 8, "1d8+4"], fireball], legendary: 2 }, 1);
  const [mook] = createEnemies({ name: "Guard", ac: 12, hp: "11", attacks: [["Spear", 4, "1d6+2"]] }, 1);
  assert.equal(boss.legendary, 2);
  assert.equal(mook.legendary, undefined);
  assert.deepEqual(boss.attacks[1], fireball, "the spell's rider is kept");
  assert.equal(legendaryLeft(boss, undefined, 3), 2);
  assert.equal(legendaryLeft(boss, { round: 3, count: 1 }, 3), 1);
  assert.equal(legendaryLeft(boss, { round: 3, count: 2 }, 3), 0);
  assert.equal(legendaryLeft(boss, { round: 3, count: 2 }, 4), 2, "a new round brings them back");
  assert.equal(legendaryLeft({ ...boss, hp: 0 }, undefined, 3), 0, "down: no more");
  assert.equal(legendaryLeft(mook, undefined, 3), 0);
  assert.equal(createEnemies({ name: "Lich", hp: "10", attacks: [], legendary: 9 }, 1)[0].legendary, 3, "at most three");
});

test("recharge moves: used when ready, rolled back on a d6, kept on the enemy", async () => {
  const { templates, createEnemies, planTurn, rechargeOf } = await import("../src/encounter.js");
  const [dragon] = createEnemies(templates.find(template => template.name === "Young Red Dragon"), 1);
  const breath = dragon.attacks.findIndex(attack => rechargeOf(attack) === 5);
  assert.ok(breath >= 0, "the stock red dragon breathes fire, recharge 5–6");
  let plan = planTurn(dragon, () => 1);
  assert.deepEqual([plan.picks.map(([attack]) => attack[0]), plan.spent, plan.used], [["Fire Breath"], [breath], breath], "first turn: breathe");
  plan = planTurn({ ...dragon, spent: plan.spent }, () => 4);
  assert.deepEqual(plan.picks.map(([attack]) => attack[0]), ["Claw (×2)", "Bite"], "4 doesn't bring it back: claws and bite");
  assert.deepEqual(plan.rolls, [{ name: "Fire Breath", die: 4, back: false }]);
  plan = planTurn({ ...dragon, spent: plan.spent }, () => 5);
  assert.equal(plan.used, breath, "5 brings it back, and it breathes again");
  assert.equal(rechargeOf(["Bite", 7, "2d6", { recharge: 5 }]), 0, "only a save move recharges");
  assert.deepEqual(planTurn(createEnemies(templates.find(template => template.name === "Guard"), 1)[0]).picks.map(([attack]) => attack[0]), ["Spear"], "no recharge: the usual routine");
  const vampire = templates.find(template => template.name === "Vampire");
  assert.equal(createEnemies(vampire, 1)[0].legendary, 3, "the stock vampire has legendary actions");
});

test("reactions to a hit: Shield turns a close hit into a miss, Uncanny Dodge halves, asked and answered by story lines", async () => {
  const { hitReaction, sheetNames, reactionAskText, reactionAskFrom, reactionUsedText, reactionDeclinedText, reactionAnswer } = await import("../src/encounter.js");
  const wizard = "combat | Fire Bolt — +7, 2d10\ncombat | Shield, Magic Missile — reaction: +5 AC\ncheck | Uncanny Dodge — not sure";
  assert.ok(sheetNames(wizard).has("shield") && !sheetNames(wizard).has("uncanny dodge"), "unconfirmed abilities don't count");
  assert.deepEqual(hitReaction(wizard, { total: 17, critical: false, ac: 13 }), { name: "Shield", effect: "miss" });
  assert.equal(hitReaction(wizard, { total: 18, critical: false, ac: 13 }), null, "beat the AC by 5: Shield can't stop it");
  assert.equal(hitReaction(wizard, { total: 25, critical: true, ac: 13 }), null, "a natural 20 always hits");
  assert.equal(hitReaction("combat | Shield of Faith — +2 AC", { total: 14, ac: 13 }), null, "not the Shield spell");
  assert.deepEqual(hitReaction("any | Uncanny Dodge — reaction: halve", { total: 30, critical: true, ac: 15 }), { name: "Uncanny Dodge", effect: "half" });
  const ask = reactionAskText("Goblin 2's Scimitar", 17, "13", { name: "Shield", effect: "miss" }, "k3f9q");
  assert.equal(ask, "⚡ Reaction? Goblin 2's Scimitar hits (17 vs AC 13): Shield (+5 AC) would make it miss. · ask k3f9q");
  assert.deepEqual(reactionAskFrom(ask), { source: "Goblin 2's Scimitar", total: 17, ac: "13", name: "Shield", id: "k3f9q" });
  assert.deepEqual(reactionAnswer(reactionUsedText("Shield", "k3f9q")), { used: true, name: "Shield", id: "k3f9q" }, "the answer names its ask");
  assert.deepEqual(reactionAnswer(reactionDeclinedText("k3f9q", "reaction already used")), { used: false, id: "k3f9q" });
  assert.equal(reactionAnswer("⚡ takes the hit (no reaction)"), null, "no ask named: nothing to settle");
  assert.equal(reactionAnswer("⚡ Reaction: ready"), null);
});

test("level up: the role's level, and a new sheet never loses an item or gold, and fits the store", async () => {
  const { roleLevel, levelupSheet, levelupPrompt } = await import("../src/encounter.js");
  assert.equal(roleLevel("Halfling Thief rogue · Level 10 · AC 15"), 10);
  assert.equal(roleLevel("Wizard"), null);
  const before = "combat | Rapier — +9\nany | 🎒 Potion of Healing — drink\nany | 💰 Gold — 38 gp";
  assert.equal(levelupSheet(before, "combat | Rapier — +10\ncombat | Evasion — no damage on a save\nany | 💰 Gold — 38 gp"),
    "combat | Rapier — +10\ncombat | Evasion — no damage on a save\nany | 💰 Gold — 38 gp\nany | 🎒 Potion of Healing — drink", "the potion Claude left out comes back");
  const long = Array.from({ length: 30 }, (_, i) => "combat | Ability " + i + " — " + "x".repeat(200)).join("\n");
  const sheet = levelupSheet(before, long, 5000);
  assert.ok(sheet.length <= 5000 && sheet.includes("🎒 Potion of Healing") && sheet.includes("💰 Gold"), "abilities give way, belongings stay");
  assert.equal(levelupPrompt("Roan", 11, "  take Alert "), "Level up Roan to level 11. take Alert");
});

test("a boss's lair takes turns, one effect a round, and its phase starts once at half HP", async () => {
  const { createEnemies, lairAction, phaseDue, phaseLine, isSaveSpell } = await import("../src/encounter.js");
  const quake = ["Quake", 0, "0", { save: "Dex", dc: 15, damage: "2d6", type: "bludgeoning", half: true }];
  const fog = ["Choking Fog", 0, "0", { save: "Con", dc: 15, effect: "poisoned until the end of its next turn" }];
  const [boss] = createEnemies({ name: "Madame Vey", hp: "60", attacks: [["Rapier", 8, "1d8+4"]], lair: [quake, ["Claw", 7, "2d6"], fog], phase: "The mirrors shatter; she fights in a frenzy." }, 1);
  assert.deepEqual(boss.lair, [quake, fog], "only effects with a save");
  assert.ok(boss.lair.every(isSaveSpell));
  assert.deepEqual([1, 2, 3].map(round => lairAction(boss, round)[0]), ["Quake", "Choking Fog", "Quake"]);
  assert.equal(lairAction(createEnemies({ name: "Rat", hp: "1", attacks: [] }, 1)[0], 1), null);
  assert.equal(phaseDue({ ...boss, hp: 31 }), false);
  assert.equal(phaseDue({ ...boss, hp: 30 }), true, "half HP");
  assert.equal(phaseDue({ ...boss, hp: 30, phased: true }), false, "only once");
  assert.equal(phaseDue({ ...boss, hp: 0 }), false, "down: no phase");
  assert.equal(phaseLine(boss), "🔥 Madame Vey is bloodied, and the fight changes: The mirrors shatter; she fights in a frenzy.");
});

test("battle map: distances in 5-ft squares, enemy zones from where they stand, and everyone placed in free squares", async () => {
  const { mapFeet, cleanMap, tokenAt, zoneFromMap, freeSquare, mapSetup, MAP_COLS, MAP_ROWS } = await import("../src/encounter.js");
  assert.equal(mapFeet([1, 1], [4, 3]), 15, "diagonals count 5 ft");
  assert.deepEqual(cleanMap({ "pc:A": [1, 2], "en:x": [12, 0], "en:y": [1, "2"], "bad": [0, 0], "pc:B": "no" }), { "pc:A": [1, 2], "en:y": [1, 2] });
  assert.equal(tokenAt({ "pc:A": [1, 2] }, 1, 2), "pc:A");
  const party = [[1, 3], [1, 4]];
  assert.equal(zoneFromMap([2, 4], party), "Melee");
  assert.equal(zoneFromMap([7, 3], party), "Near", "30 ft");
  assert.equal(zoneFromMap([8, 3], party), "Far");
  assert.equal(zoneFromMap([8, 3], []), null, "no one to measure from");
  const full = Object.fromEntries(Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => ["en:" + i, [i % MAP_COLS, Math.floor(i / MAP_COLS)]]));
  assert.equal(freeSquare(full, 0, 0), null);
  const moves = mapSetup({ "pc:A": [5, 5] }, ["pc:A", "pc:B", "pc:C"], [["en:1", "Melee"], ["en:2", "Near"], ["en:3", "Far"]]);
  assert.ok(!moves.some(([key]) => key === "pc:A"), "a token already on the map stays put");
  const placed = Object.fromEntries([["pc:A", [5, 5]], ...moves.map(([key, x, y]) => [key, [x, y]])]);
  assert.equal(new Set(Object.values(placed).map(String)).size, Object.keys(placed).length, "no two on one square");
  assert.equal(zoneFromMap(placed["en:1"], [placed["pc:B"], placed["pc:C"]]), "Melee");
  assert.equal(zoneFromMap(placed["en:3"], [placed["pc:B"], placed["pc:C"]]), "Far");
});

test("rules audit: enemy attacks feel conditions, damage at 0 HP, Evasion, and legendary actions back at the boss's own turn", async () => {
  const { enemyAttackMode, storyConditions, damageAtZero, saveDamage, legendaryStamp, legendaryLeft } = await import("../src/encounter.js");
  const names = ["Prone", "Poisoned", "Paralyzed", "Invisible", "Restrained", "Blinded", "Unconscious"];
  const told = storyConditions([{ id: 1, name: "Roan", text: "is Prone ⤵️ (Wolf's Bite)" }, { id: 2, name: "Roan", text: "is Poisoned 🤢" },
    { id: 3, name: "Roan", text: "is no longer Poisoned" }, { id: 4, name: "Logan", text: "is Restrained" }], "Roan", names);
  assert.deepEqual([...told], ["Prone"]);
  assert.equal(enemyAttackMode({ target: told, melee: true }).mode, "advantage", "prone up close: advantage");
  assert.equal(enemyAttackMode({ target: told, melee: false }).mode, "disadvantage", "prone from afar: disadvantage");
  assert.equal(enemyAttackMode({ attacker: ["Poisoned"], target: ["Restrained"] }).mode, "normal", "both cancel out");
  assert.equal(enemyAttackMode({ target: ["Invisible"] }).mode, "disadvantage");
  const helpless = enemyAttackMode({ target: [], targetDown: true, melee: true });
  assert.deepEqual([helpless.mode, helpless.autoCrit], ["advantage", true], "a character at 0 HP is unconscious: advantage, and a hit up close is a crit");
  assert.equal(enemyAttackMode({ target: ["Paralyzed"], melee: false }).autoCrit, false, "only within 5 ft");
  assert.deepEqual(damageAtZero({ hp: 0, max: 40, temp: 0 }, 6, true), { dead: false, failures: 2 }, "a crit while down: two failures");
  assert.deepEqual(damageAtZero({ hp: 0, max: 40, temp: 0 }, 6), { dead: false, failures: 1 });
  assert.deepEqual(damageAtZero({ hp: 0, max: 40, temp: 0 }, 40), { dead: true, failures: 1 }, "damage at 0 HP of at least the max: dead");
  assert.equal(damageAtZero({ hp: 10, max: 30, temp: 5 }, 45).dead, true, "45 - 5 temp - 10 HP = 30 left over, at least the max");
  assert.equal(damageAtZero({ hp: 10, max: 30, temp: 5 }, 44).dead, false);
  const breath = { save: "Dex", dc: 17, damage: "16d6", half: true };
  assert.deepEqual(saveDamage(60, breath, "danger | Evasion — no damage on a successful Dex save"), { failed: 30, saved: 0, evasion: true });
  assert.deepEqual(saveDamage(60, breath, "combat | Rapier — +9"), { failed: 60, saved: 30, evasion: false });
  assert.deepEqual(saveDamage(60, { ...breath, save: "Con" }, "danger | Evasion — x"), { failed: 60, saved: 30, evasion: false }, "only Dex saves");
  const order = [{ key: "pc:0" }, { key: "en:boss" }, { key: "pc:1" }];
  assert.equal(legendaryStamp(order, "pc:0", 3, "en:boss"), 2, "before the boss's turn: still last round's pool");
  assert.equal(legendaryStamp(order, "pc:1", 3, "en:boss"), 3, "after its turn began: this round's pool");
  const boss = { legendary: 2, hp: 50 };
  assert.equal(legendaryLeft(boss, { round: 2, count: 2 }, legendaryStamp(order, "pc:0", 3, "en:boss")), 0, "spent after its last turn: none until its turn comes again");
  assert.equal(legendaryLeft(boss, { round: 2, count: 2 }, legendaryStamp(order, "en:boss", 3, "en:boss")), 2, "its turn: back");
});

test("damage at 0 HP: temporary HP soak it first", async () => {
  const { damageAtZero } = await import("../src/encounter.js");
  assert.deepEqual(damageAtZero({ hp: 0, max: 30, temp: 5 }, 30), { dead: false, failures: 1 }, "only 25 gets through");
  assert.deepEqual(damageAtZero({ hp: 0, max: 30, temp: 5 }, 35), { dead: true, failures: 1 });
  assert.deepEqual(damageAtZero({ hp: 0, max: 30, temp: 5 }, 4), { dead: false, failures: 0 }, "all soaked: no failure");
  // A hit's weapon damage and rider together: 20 then 30 against 10 HP of 30.
  assert.equal(damageAtZero({ hp: 10, max: 30, temp: 0 }, 20 + 30).dead, true);
});

test("encounter difficulty: 5e XP by CR, the group multiplier, and the party's thresholds", async () => {
  const { encounterDifficulty, xpMultiplier, createEnemies, templates } = await import("../src/encounter.js");
  // The Dungeon Master's Guide example: four goblins against four level-3 characters.
  const goblins = Array.from({ length: 4 }, () => ({ cr: "1/4", hp: 7 }));
  assert.deepEqual(encounterDifficulty(goblins, [3, 3, 3, 3]), { rating: "Easy", xp: 200, adjusted: 400, thresholds: [300, 600, 900, 1600], unrated: 0 });
  assert.equal(xpMultiplier(1, 4), 1);
  assert.equal(xpMultiplier(3, 4), 2);
  assert.equal(xpMultiplier(1, 6), 0.5, "a big party: one step down");
  assert.equal(xpMultiplier(15, 2), 5, "a small party: one step up");
  assert.equal(encounterDifficulty([{ cr: "8", hp: 0 }, { cr: "1", hp: 9 }], [5]).xp, 200, "the fallen don't count");
  assert.equal(encounterDifficulty([{ cr: "", hp: 9 }, { cr: "2", hp: 9 }], [5]).unrated, 1);
  assert.equal(encounterDifficulty([], [5]), null);
  const [dragon] = createEnemies(templates.find(template => template.name === "Young Red Dragon"), 1);
  assert.equal(dragon.cr, "10", "enemies keep their CR");
  assert.equal(encounterDifficulty([dragon], [10, 10, 10, 10]).rating, "Medium");
});

test("map terrain: clean layouts, movement around walls and through difficult terrain, and areas of effect", async () => {
  const { cleanTerrain, reachable, areaSquares, AREAS, cleanMap } = await import("../src/encounter.js");
  assert.deepEqual(cleanTerrain({ image: "http://x.png", walls: [[1, 1], [1, 1], [40, 0], "x"], difficult: [[2, 2]] }), { image: "", walls: [[1, 1]], difficult: [[2, 2]], hazards: [], fog: false, ai: false });
  assert.equal(cleanTerrain({ fog: true }).fog, true);
  assert.equal(cleanTerrain({ fog: "true" }).fog, false);
  assert.equal(cleanTerrain({ image: "https://example.com/a.png" }).image, "https://example.com/a.png");
  assert.deepEqual(cleanMap({ "pc:A": [1, 1], _terrain: { walls: [] } }), { "pc:A": [1, 1] }, "the terrain isn't a token");
  const walls = [[2, 0], [2, 1], [2, 2]];
  const open = reachable([1, 1], 30, { walls });
  assert.equal(open.get("3,1"), 20, "around the wall");
  assert.equal(open.has("2,1"), false, "never into a wall");
  assert.equal(reachable([0, 0], 10, { difficult: [[1, 0]] }).get("1,0"), 10, "difficult terrain costs double");
  assert.equal(reachable([0, 0], 5, { difficult: [[1, 0]] }).has("1,0"), false);
  assert.equal(reachable([0, 0], 10, { blocked: [[1, 0], [1, 1], [0, 1]] }).size, 0, "boxed in by enemies");
  assert.equal(reachable([0, 0], 10, { occupied: [[1, 0]] }).has("2,0"), true, "past a friend, but not stopping on them");
  const byId = id => AREAS.find(area => area.id === id);
  const fireball = areaSquares(byId("r20"), null, [5, 4]);
  assert.ok(fireball.some(([x, y]) => x === 9 && y === 4) && !fireball.some(([x, y]) => x === 9 && y === 8), "20 ft out in a line, not to the corners");
  const cone = areaSquares(byId("c15"), [1, 4], [5, 4]);
  assert.ok(cone.some(([x, y]) => x === 2 && y === 4) && !cone.some(([x]) => x === 1) && !cone.some(([x]) => x > 4), "from the caster, 15 ft out");
  assert.equal(areaSquares(byId("l60"), [0, 0], [11, 0]).length, 11, "a line along the row, to the map's edge");
});

test("Shield lasts until the start of the caster's next turn", async () => {
  const { shieldUp } = await import("../src/encounter.js");
  const order = [{ key: "pc:0" }, { key: "en:a" }, { key: "pc:1" }, { key: "en:b" }];
  // Cast by pc:1 on en:a's turn in round 2: up through en:a, en:b this round... and pc:0, en:a next round, until pc:1's turn.
  const mark = { round: 2, turn: "en:a" };
  assert.equal(shieldUp(mark, order, "en:a", 2, "pc:1"), true);
  assert.equal(shieldUp(mark, order, "pc:1", 2, "pc:1"), false, "their own turn comes later this round: it ends then");
  const late = { round: 2, turn: "en:b" };
  assert.equal(shieldUp(late, order, "pc:0", 3, "pc:1"), true, "cast after their turn: up into next round");
  assert.equal(shieldUp(late, order, "en:a", 3, "pc:1"), true);
  assert.equal(shieldUp(late, order, "pc:1", 3, "pc:1"), false, "gone at the start of their turn");
  assert.equal(shieldUp(late, order, "pc:0", 4, "pc:1"), false);
  assert.equal(shieldUp(null, order, "pc:0", 3, "pc:1"), false);
});

test("level-up numbers: a ⚙️ line on the saved sheet moves the built-in sheet's bonuses, DCs and slots", async () => {
  const { readNumbers, withNumbersLine, sheetWithNumbers, numbersLine } = await import("../src/encounter.js");
  const { sheets } = await import("../src/campaign.js");
  const moves = withNumbersLine("combat | Mace — +5\nany | ⚙️ Level numbers — Proficiency +4", { proficiency: 5, slots: [4, 3, 3, 3, 2, 1, 0, 0, 0] });
  assert.equal(moves, "combat | Mace — +5\nany | ⚙️ Level numbers — Proficiency +5; Slots 4/3/3/3/2/1", "one line, replaced");
  assert.deepEqual(readNumbers(moves), { proficiency: 5, slots: [4, 3, 3, 3, 2, 1] });
  assert.equal(readNumbers("combat | Mace — +5"), null);
  assert.equal(numbersLine({ proficiency: 4, slots: [0, 0, 0] }), "any | ⚙️ Level numbers — Proficiency +4", "no slots: none listed");
  const wizard = sheets["The White Wizard"];
  const next = sheetWithNumbers(wizard, readNumbers(moves));
  const bolt = name => next.attacks.find(attack => attack.name === name);
  assert.equal(bolt("Guiding Bolt").hit, wizard.attacks.find(attack => attack.name === "Guiding Bolt").hit + 1, "proficiency +4 → +5: attacks +1");
  assert.equal(bolt("Sacred Flame").dc, wizard.attacks.find(attack => attack.name === "Sacred Flame").dc + 1, "and save DCs");
  assert.equal(Object.fromEntries(next.rolls)["Spell save DC"], "17");
  assert.equal(Object.fromEntries(next.rolls)["Spell attack"], "+9");
  assert.deepEqual(next.resources.find(resource => resource.slots).slots, { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2, 6: 1 }, "a 6th-level slot");
  assert.equal(sheetWithNumbers(wizard, null), wizard, "no numbers: the sheet as shipped");
});

test("fog of war: walls block sight, corners can't be peeked through, and anyone in the party can be the eyes", async () => {
  const { lineOfSight, visibleSquares, MAP_COLS, MAP_ROWS } = await import("../src/encounter.js");
  const wall = [[3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 7]];
  assert.equal(lineOfSight([0, 0], [11, 7], []), true, "an open room");
  assert.equal(lineOfSight([1, 3], [6, 3], wall), false, "a wall hides what's behind it");
  assert.equal(lineOfSight([1, 3], [3, 3], wall), true, "the wall itself can be seen");
  assert.equal(lineOfSight([2, 2], [2, 2], wall), true, "your own square");
  // Two walls touching at a corner: no squeezing a look between them.
  assert.equal(lineOfSight([0, 0], [1, 1], [[1, 0]]), true, "one wall at the corner leaves the diagonal open");
  assert.equal(lineOfSight([0, 0], [1, 1], [[1, 0], [0, 1]]), false, "between two corner walls is blocked");
  const seen = visibleSquares([[1, 3]], wall);
  assert.ok(seen.has("0,0") && seen.has("3,4") && !seen.has("4,4") && !seen.has("11,7"));
  const both = visibleSquares([[1, 3], [8, 3]], wall);
  assert.ok(both.has("4,4") && both.has("11,7") && both.has("0,0"), "a character past the wall sees that side");
  assert.equal(visibleSquares([[5, 5]], []).size, MAP_COLS * MAP_ROWS);
  // A doorway in the wall lets sight through, in a cone.
  const door = wall.filter(([, y]) => y !== 3);
  const peek = visibleSquares([[1, 3]], door);
  assert.ok(peek.has("6,3") && peek.has("11,3"), "straight through the door");
  assert.ok(!peek.has("4,0") && !peek.has("4,7"), "not round the corner behind the wall");
});

test("the autopilot settles an enemy's rider from the target's own save roll", async () => {
  const { riderSaveAnswer } = await import("../src/encounter.js");
  const ask = { roll: "Constitution save", target: { kind: "DC", value: 13 } };
  const actions = [
    { id: 10, name: "Arcturus", text: "🎲 Constitution save (DC 13): 18 (d20 [16] +2) · ✓ meets DC 13" }, // before the ask
    { id: 21, name: "Arcturus", text: "🎲 DM asks: Constitution save, DC 13 — Hunter's Bite" },
    { id: 22, name: "Dum Dum", text: "🎲 Constitution save (DC 13): 4 (d20 [2] +2) · ✗ under DC 13" } // someone else
  ];
  assert.equal(riderSaveAnswer(actions, "Arcturus", ask, 20), null, "no answer yet: an old roll and another character's don't count");
  assert.equal(riderSaveAnswer([...actions, { id: 23, name: "Arcturus", text: "🎲 Constitution save (DC 13): 9 (d20 [7] +2) · ✗ under DC 13" }], "Arcturus", ask, 20)?.result, "failed");
  assert.equal(riderSaveAnswer([...actions, { id: 23, name: "Arcturus", text: "🎲 Constitution save (DC 13): 13 (d20 [11] +2) · ✓ meets DC 13" }], "Arcturus", ask, 20)?.result, "saved");
  // Two poisoned hits, two asks: each rider takes its own roll.
  const two = [...actions, { id: 23, name: "Arcturus", text: "🎲 Constitution save (DC 13): 15 (d20 [13] +2) · ✓ meets DC 13" }, { id: 24, name: "Arcturus", text: "🎲 Constitution save (DC 13): 5 (d20 [3] +2) · ✗ under DC 13" }];
  const first = riderSaveAnswer(two, "Arcturus", ask, 20);
  assert.deepEqual(first, { result: "saved", id: 23 });
  assert.deepEqual(riderSaveAnswer(two, "Arcturus", ask, 20, [first.id]), { result: "failed", id: 24 });
  assert.equal(riderSaveAnswer(two, "Arcturus", ask, 20, [23, 24]), null, "every roll used");
  assert.equal(riderSaveAnswer([...actions, { id: 23, name: "Arcturus", text: "🎲 Dexterity save (DC 13): 19 (d20 [17] +2)" }], "Arcturus", ask, 20), null, "a different save");
});

test("Run turn lands a hit's extra damage with it, and the autopilot asks for a rider's save", async () => {
  const { readFile } = await import("node:fs/promises");
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  // Extra damage with no save ("+2d6 necrotic") is applied with the weapon
  // damage, so a hit doesn't leave the autopilot waiting on a tap.
  assert.match(app, /box\.applyNow = \(\) => give\(extra\.total, "", full\)/);
  assert.match(app, /apply\(shown\.total, full\);\s*auto\.damage \+= shown\.total;\s*if \(riderBox\?\.applyNow\) auto\.damage \+= riderBox\.applyNow\(\);/);
  assert.match(app, /if \(auto && rider && openRulings\(\)\.some\(entry => entry\.hit === landed\.id\)\) auto\.open = true;/);
  // A rider with a save: the target is asked to roll it and their roll settles it.
  const step = app.slice(app.indexOf("function aiDmFightStep"), app.indexOf("const call = document.querySelector(\"#hit-list"));
  assert.match(step, /tellTable\(ruling\.index, rollAskText\(ruling\.save\.roll, ruling\.save\.target, ruling\.source\)\)/);
  assert.match(app, /riderSaveAnswer\(state\.actions, name, ruling\.save, ruling\.asked, used\)/);
  assert.match(app, /resolveRuling\(ruling\.id, answer\.result === "failed" \? 0 : 1\)/);
  assert.match(step, /if \(settleRiderSave\(ruling\)\) return true;/);
  assert.equal((app.match(/save: riderSave\(rider\)|ruling\.save = riderSave\(rider\)/g) ?? []).length, 2, "both kinds of save rider carry the save");
});

test("a fight like Dec 5's runs a full round in tracker order: ties, a downed enemy, players and enemies mixed", async () => {
  const { combatOrder, nextTurn } = await import("../src/encounter.js");
  const party = [{ name: "The White Wizard" }, { name: "Arcturus" }, { name: "Dum Dum" }, { name: "Brother Oslo" }];
  const combat = {
    party: { 0: 19, 1: 25, 2: 11, 3: 12 },
    enemies: [
      { id: "w2", name: "Rainwrought Wisp 2", status: "down", initiative: 16 },
      { id: "h1", name: "Rooftop Hunter 1", status: "bloodied", initiative: 19 },
      { id: "h2", name: "Rooftop Hunter 2", status: "bloodied", initiative: 8 },
      { id: "h3", name: "Rooftop Hunter 3", status: "ok", initiative: 16 },
      { id: "d1", name: "Well-Wrought Drowned 1", status: "down", initiative: 13 },
      { id: "d2", name: "Well-Wrought Drowned 2", status: "bloodied", initiative: 8 }
    ]
  };
  const order = combatOrder(combat, party);
  let turn = order[0].key;
  let round = 2;
  const seen = [turn];
  for (let step = 0; step < 8; step++) {
    ({ turn, round } = nextTurn(order, turn, round));
    seen.push(turn);
  }
  assert.deepEqual(seen, ["pc:1", "pc:0", "en:h1", "en:h3", "pc:3", "pc:2", "en:h2", "en:d2", "pc:1"], "the downed Wisp and Drowned 1 are skipped; the tie at 8 goes in listed order");
  assert.equal(round, 3, "back to the top is a new round");
});

test("on autopilot the AI DM settles every ruling itself; only a player's reaction or save waits, and not for long", async () => {
  const { readFile } = await import("node:fs/promises");
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  assert.match(app, /saveRulings\(\[\.\.\.openRulings\(\)\.filter\(other => other\.id !== ruling\.id\), \{ \.\.\.ruling, turn: rulingTurn\(\), made: Date\.now\(\) \}\]\)/);
  const step = app.slice(app.indexOf("function aiDmFightStep"), app.indexOf("const call = document.querySelector(\"#hit-list"));
  // Rage halves the hit; anything else (an unconfirmed AC, a leftover from an earlier turn) lands as rolled.
  assert.match(step, /const option = ruling\.raging && ruling\.options\?\.\[1\] \? 1 : 0;\s*resolveRuling\(ruling\.id, option\);/);
  // A hit whose reaction is being chosen waits (a minute at most), with what it carried.
  assert.match(step, /other\.reaction && other\.hit === ruling\.hit && now - Number\(other\.made \?\? 0\) < REACTION_WAIT\)\) continue;/);
  // The fight waits only on this turn's reaction or a just-asked save (two minutes at most).
  assert.match(step, /entry\.turn === turnNow_\s*&& \(entry\.save \? now - Number\(entry\.askedAt \?\? now\) < SAVE_WAIT : entry\.reaction\)/);
  assert.match(app, /const REACTION_WAIT = 60000;/);
  assert.match(app, /const SAVE_WAIT = 120000;/);
  assert.ok(!/Waiting for your ruling/.test(step), "never waits on the host's tap");
});

test("rage halves an enemy's weapon hit on autopilot, not a spell or energy attack; a late save still settles after the fight", async () => {
  const { rageResists } = await import("../src/encounter.js");
  for (const name of ["Heavy Crossbow", "Scimitar", "Claw", "Bite", "Sodden Slam", "Brass Rake"]) assert.equal(rageResists(name), true, name);
  for (const name of ["Fire Bolt", "Life Drain", "Frost Breath", "Cold Lash", "Eldritch Blast", "Ray of Sickness", "Shocking Grasp", "Necrotic Touch"]) assert.equal(rageResists(name), false, name);
  const { readFile } = await import("node:fs/promises");
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  assert.match(app, /readRes\(index\)\.raging && rageResists\(name\) \? \{ raging: true \} : \{\}/);
  const tick = app.slice(app.indexOf("function aiDmTick"), app.indexOf("function aiDmWaitingFor"));
  assert.match(tick, /if \(!state\.combat && openRulings\(\)\.some\(ruling => ruling\.save && settleRiderSave\(ruling\)\)\) return;/);
});
