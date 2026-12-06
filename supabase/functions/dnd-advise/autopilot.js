// The AI DM's autopilot as the server runs it (dnd-advise, when no host
// screen is open): what to do next at a table, worked out from the room as
// the database has it. Pure functions only (no network, no storage), so the
// app's tests run them and supabase/functions/dnd-advise/autopilot.js is a
// copy (npm test checks).
import { parseRollAsk, rollAskLabel, rollAskText, aiDmReady, AI_DM_DIFFICULTIES, spotlightLine, journalLines,
  mergeJournal, addressScene, tidyModelText, coinAmount, setGold, readInventory, createEnemies, rollInitiative,
  publicEnemies, combatOrder, isSittingOut, parseAttackAsk, attackVerdictText, parseHitReport, hitHandledText,
  applyHp, enemySave, planTurn, isSaveSpell, swingCount, enemyAttackMode, storyConditions, attackOutcome, acRange,
  rageResists, saveDamage, damageAtZero, riderSaveAnswer, nextTurn, enemyTargetIndex, fightBeats, fightNarrationDue,
  zoneOf, ABILITY_FULL, readNumbers, sheetWithNumbers, fightTag, rechargeOf } from "./encounter.js";
import { roll, critExpression } from "./dice.js";
import { sheets as baseSheets } from "./campaign.js";
import { conditions as CONDITIONS } from "./rules.js";

// Lines the AI DM's own turn posts under a character (a roll request, a find):
// not the players acting (the same test as the app's dmMadePost).
export const dmMadePost = action => /^(🎲 DM asks|🎒 found |🎬 )/u.test(String(action?.text ?? ""));
// Something a character tried, as opposed to the app's own lines.
export const declaredPost = action => /^[\p{L}"“'(]/u.test(String(action?.text ?? "")) && !/^is (no longer )?concentrating/i.test(String(action?.text ?? ""));

// Re-exported for dnd-advise, so it imports one module.
export { publicEnemies };

const ids = value => Number(value) || 0;
export const newestActionId = room => Math.max(0, ...(room?.actions ?? []).map(action => ids(action.id)));
export const newestSceneId = room => Math.max(0, ...(room?.scenes ?? []).map(scene => ids(scene.id)));

// Every roll request still open for a character (the app's pendingRollAsks,
// without the host's own dismissals, which stay on the host's phone): each
// answer closes the oldest open request with its label; an attack request
// stays open. Returns [{ action, ask }].
export function openRollAsks(actions, name) {
  const mine = (actions ?? []).filter(action => action.name === name);
  const asks = mine.map(action => ({ action, ask: parseRollAsk(action.text), answered: 0 })).filter(({ ask }) => ask);
  for (const answer of [...mine].sort((a, b) => ids(a.id) - ids(b.id))) {
    if (parseRollAsk(answer.text) || !String(answer.text).startsWith("🎲 ")) continue;
    const open = asks.find(entry => ids(entry.action.id) < ids(answer.id) && String(answer.text).startsWith("🎲 " + rollAskLabel(entry.ask))
      && (entry.ask.kind === "attack" || !entry.answered));
    if (open) open.answered += 1;
  }
  return asks.filter(({ ask, answered }) => ask.kind === "attack" || !answered).slice(-3).map(({ action, ask }) => ({ action, ask }));
}

// Who is at the table now: the characters whose phones checked in lately.
export const presentNames = room => [...new Set((room?.here ?? [])
  .map(entry => room?.party?.[entry.character]?.name).filter(Boolean))];

// Out of a fight: whether to take a DM turn now (the same rule as the host's
// screen, aiDmReady, with each post's age from when the server stored it).
// mark: the last DM turn ({ after, asked }). Returns aiDmReady's answer.
export function storyReady({ room, mark, pace = "quick", now = Date.now() }) {
  const after = ids(mark?.after);
  const age = item => Math.max(0, now - (Number(item.created) || now));
  const actions = room?.actions ?? [];
  const fresh = actions.filter(action => ids(action.id) > after && !dmMadePost(action))
    .map(action => ({ id: action.id, name: action.name, roll: String(action.text).startsWith("🎲 "), age: age(action) }));
  const owed = (room?.party ?? []).flatMap(member => openRollAsks(actions, member.name).filter(({ ask }) => ask.kind !== "attack")
    .map(({ ask, action }) => ({ id: action.id, who: member.name, label: rollAskLabel(ask), age: age(action) })));
  const asked = [...new Set([...(mark?.asked ?? []), ...actions
    .filter(action => ids(action.id) > after && String(action.text).startsWith("🎲 DM asks")).map(action => action.name)])];
  return aiDmReady({ fresh, owed, asked, present: presentNames(room), pace });
}

// Who's at 0 HP right now (characters and enemies).
export function downNow(room, enemies = []) {
  const party = (room?.party ?? []).filter(member => room?.hp?.[member.name] && room.hp[member.name].hp <= 0).map(member => member.name);
  return [...party, ...(room?.combat ? enemies.filter(enemy => enemy.hp <= 0).map(enemy => enemy.name) : [])];
}

// TABLE STATE for a DM turn, as the host's screen builds it: the difficulty,
// who has been quiet (out of a fight), the fight, everyone's HP, the journal.
export function tableText({ room, difficulty = "medium", journal = null, enemies = [] }) {
  const combat = room?.combat ?? null;
  const party = room?.party ?? [];
  const lines = [];
  if (combat) {
    const order = combatOrder({ ...combat, enemies: publicEnemies(enemies) }, party);
    const current = order.find(entry => entry.key === combat.turn);
    lines.push("Fight: round " + combat.round + (current ? ", " + current.name + "'s turn" : ", turn order not started"));
  } else lines.push("No fight right now.");
  for (const [index, member] of party.entries()) {
    const record = room?.hp?.[member.name];
    const away = isSittingOut(combat, index) ? " (not in this fight)" : "";
    const raging = room?.resources?.[member.name]?.raging ? ", raging" : "";
    lines.push(member.name + ": " + (record ? record.hp + "/" + record.max + " HP" : "HP not set") + raging + away);
  }
  for (const enemy of enemies) {
    lines.push(enemy.name + ": " + enemy.hp + "/" + enemy.maxHp + " HP, AC " + enemy.ac + (enemy.conditions?.length ? ", " + enemy.conditions.join(", ") : ""));
  }
  const state = lines.join("\n").slice(0, 3000);
  let spotlight = "";
  if (!combat) {
    const here = presentNames(room);
    const names = party.map(member => member.name);
    const posts = (room?.actions ?? []).filter(action => names.includes(action.name)).map(action => ({ name: action.name, declared: declaredPost(action) }));
    spotlight = spotlightLine(here.length >= 2 ? here : names, posts);
  }
  return [AI_DM_DIFFICULTIES[difficulty] ?? AI_DM_DIFFICULTIES.medium, spotlight, state, journal ? journalLines(journal, 1200) : ""]
    .filter(Boolean).join("\n").slice(0, 3000);
}

// What a DM turn posts: the update (addressed to some characters, or all),
// and a roll request under each character it asks (a name not at the table
// can't be asked: it's called out in the log instead).
export function turnPosts(turn, party = []) {
  const narration = tidyModelText(turn?.narration) || String(turn?.narration ?? "");
  const to = Array.isArray(turn?.to) ? turn.to : [];
  const asks = [];
  const callOut = [];
  for (const roll of turn?.rolls ?? []) {
    const index = party.findIndex(member => member.name === roll.character);
    const target = roll.dc ? { kind: roll.roll === "Attack roll" ? "AC" : "DC", value: roll.dc } : null;
    if (index >= 0) asks.push({ index, name: roll.character, text: rollAskText(roll.roll, target) });
    else callOut.push(String(roll.character).replace(/^The /, "") + ": " + roll.roll + (roll.dc ? " " + roll.dc : ""));
  }
  return { scene: to.length ? addressScene(narration, to) : narration, narration, asks, callOut };
}

// Loot onto the sheets (the host's aiDmLoot): coins to gold, anything else a
// 🎒 line. A sheet that would pass its size limit keeps what it has.
export const LOOT_SHEET_CHARS = 5000;
export function lootPlan(party, loot) {
  const next = (party ?? []).map(({ name, role, moves }) => ({ name, role, moves }));
  const added = [];
  const full = [];
  for (const entry of loot ?? []) {
    const member = next.find(character => character.name === entry.character);
    if (!member) continue;
    const coins = coinAmount(entry.item);
    const moves = coins ? setGold(member.moves, readInventory(member.moves).gold + coins)
      : [String(member.moves ?? "").trim(), "any | 🎒 " + entry.item + (entry.detail ? " — " + entry.detail : "")].filter(Boolean).join("\n");
    if (moves.length > LOOT_SHEET_CHARS) { full.push(entry); continue; }
    member.moves = moves;
    added.push(entry);
  }
  return { party: next, added, full };
}

// The journal after a DM turn's changes (null when nothing changed).
export function journalAfter(journal, changes) {
  if (!journal || !(changes?.quests?.length || changes?.npcs?.length)) return null;
  const merged = mergeJournal(journal, changes);
  return merged.changed ? merged : null;
}

// A fight a DM turn starts: its stat blocks join the encounter (a new fight
// clears enemies already down first), and every enemy without initiative
// rolls it, as the host's Start combat does.
export function fightJoin(existing, fight, inCombat = false, random) {
  let enemies = inCombat ? [...(existing ?? [])] : (existing ?? []).filter(enemy => enemy.hp > 0);
  const names = [];
  for (const template of fight?.enemies ?? []) {
    const { count, ...stats } = template;
    let added = createEnemies(stats, count, random, enemies);
    if (inCombat) added = rollInitiative(added, random);
    enemies = [...enemies, ...added];
    names.push(added.length + " × " + stats.name);
  }
  if (!inCombat) {
    enemies = enemies.map(enemy => enemy.initiative === null || enemy.initiative === undefined
      ? { ...enemy, initiative: rollInitiative([enemy], random)[0].initiative } : enemy);
  }
  return { enemies, names };
}

// One line in the host's autopilot log (newest first, a dozen kept).
export function logWith(log, text, at = Date.now()) {
  return [{ at, text: String(text).slice(0, 300) }, ...(Array.isArray(log) ? log : [])].slice(0, 12);
}

// ── Fights, as the server runs them (the host screen's aiDmFightStep, with
// the screen's taps worked out here instead) ──
export const END_TURN = "⏭️ ends their turn";
const short = name => String(name ?? "").replace(/^The /, "");
const CONDITION_NAMES = CONDITIONS.map(condition => condition.name);
const CONDITION_ICONS = Object.fromEntries(CONDITIONS.map(condition => [condition.name, condition.icon]));
const RIDER_CONDITIONS = ["Prone", "Poisoned", "Grappled", "Restrained", "Frightened", "Blinded", "Deafened", "Charmed", "Incapacitated", "Stunned", "Paralyzed", "Petrified", "Unconscious"];
export const riderCondition = effect => RIDER_CONDITIONS.find(name => new RegExp("\\b" + name + "\\b", "i").test(String(effect ?? ""))) ?? null;
export const riderSave = rider => ABILITY_FULL[String(rider?.save ?? "").toUpperCase()] && Number(rider?.dc) > 0
  ? { roll: ABILITY_FULL[String(rider.save).toUpperCase()] + " save", target: { kind: "DC", value: Number(rider.dc) } } : null;
export const conditionLine = (name, source) => "is " + name + (CONDITION_ICONS[name] ? " " + CONDITION_ICONS[name] : "") + (source ? " (" + source + ")" : "");

// A built-in character's sheet with the level-up numbers their saved sheet
// carries (the app's applySheetNumbers), and the AC an enemy's attack meets.
export function sheetFor(member) {
  const base = baseSheets[member?.name];
  return base ? sheetWithNumbers(base, readNumbers(member.moves)) : null;
}
export function acFor(room, index) {
  const member = room?.party?.[index];
  return member ? acRange(sheetFor(member), room?.hp?.[member.name]) : null;
}

// This fight, as the server first saw it: { tag, seen }. Hit reports and
// attack asks posted after `seen` are this fight's for sure; older ones count
// only when they name an enemy in it (a report left from an earlier fight
// isn't pointed at a new enemy).
export function fightMemory(memory, room) {
  const tag = fightTag(room?.combat);
  const kept = memory?.fight;
  return kept && kept.tag === tag ? kept : { tag, seen: newestActionId(room), at: Date.now() };
}
export const combatOrderOf = (room, enemies) => combatOrder({ ...room.combat, enemies: publicEnemies(enemies) }, room.party ?? []);

// To-hit rolls waiting on the DM's call, each with the call: a hit unless the
// roll is under the enemy's AC (the screen's highlighted button).
export function attackCalls(room, enemies, fight) {
  return (room?.actions ?? []).map(action => ({ action, ask: parseAttackAsk(action.text) }))
    .filter(({ action, ask }) => ask && !ask.verdict && (ids(action.id) > fight.seen || enemies.some(enemy => enemy.name === ask.enemy)))
    .map(({ action, ask }) => {
      const target = enemies.find(enemy => enemy.name === ask.enemy);
      const verdict = target && ask.toHit !== null && ask.toHit < target.ac ? "miss" : "hit";
      return { action, ask, verdict, text: attackVerdictText(action.text, verdict) };
    });
}

// Damage a player sent at an enemy: { action, report, target, amount, note }
// to apply, or { dismiss } when it missed the AC or no enemy is left to take it.
export function hitPlans(room, enemies, fight, random) {
  let now = enemies;
  const plans = [];
  for (const action of room?.actions ?? []) {
    const report = parseHitReport(action.text);
    if (!report || report.handled) continue;
    const fresh = ids(action.id) > fight.seen;
    const named = now.find(enemy => enemy.name === report.enemy);
    if (!fresh && !named) continue;
    const target = named && named.hp > 0 ? named : now.find(enemy => enemy.hp > 0);
    if (!target) { plans.push({ action, report, dismiss: "no enemy is standing" }); continue; }
    if (report.toHit !== null && !report.crit && report.toHit < target.ac) { plans.push({ action, report, dismiss: report.toHit + " misses AC " + target.ac }); continue; }
    let amount = report.amount;
    let note = "";
    if (report.save) {
      const outcome = enemySave(target, { ...report.save, amount: report.amount, half: report.save.rider ? false : report.halfOnSave }, random);
      const effect = report.save.effect || "the effect";
      if (report.save.rider) note = " (" + report.save.ability + " save " + outcome.total + " vs DC " + report.save.dc + ": " + (outcome.saved ? "saved, no " + effect : "failed, " + effect) + ")";
      else { amount = outcome.damage; note = " (" + report.save.ability + " save " + outcome.total + " vs DC " + report.save.dc + ": " + (outcome.saved ? "saved" : "failed") + ")"; }
    }
    plans.push({ action, report, target, amount, note });
    now = now.map(enemy => enemy.id === target.id ? applyHp(enemy, -amount) : enemy);
  }
  return { plans, enemies: now };
}
export const hitLine = plan => plan.dismiss
  ? "Dismissed " + short(plan.action.name) + "'s hit on " + plan.report.enemy + ": " + plan.dismiss + "."
  : "Applied: " + short(plan.action.name) + " hit " + plan.target.name + " for " + plan.amount + plan.note + ".";
export const handledText = plan => hitHandledText(plan.action.text, plan.dismiss ? "dismissed" : "applied");

// Everyone has rolled initiative, or a minute has passed since the fight
// began: the first turn.
export function initiativeStep(room, enemies, fight, now = Date.now()) {
  const order = combatOrderOf(room, enemies);
  const missing = order.filter(entry => entry.kind === "pc" && entry.initiative === null).map(entry => short(entry.name));
  if (missing.length && now - Number(fight.at ?? now) <= 60000) return { wait: "waiting for initiative: " + missing.join(", ") + "." };
  return { ...nextTurn(order, null, room.combat.round ?? 1, 1), missing };
}
export const nextStep = (room, enemies) => nextTurn(combatOrderOf(room, enemies), room.combat.turn, room.combat.round ?? 1, 1);

// A player posted "ends their turn" (the screen's handleTurnEnds): the newest
// one after `since`, and whether it ends the turn that's up now.
export function turnEnded(room, since) {
  const ends = (room?.actions ?? []).filter(action => action.text === END_TURN && ids(action.id) > ids(since));
  if (!ends.length) return null;
  return { newest: Math.max(...ends.map(action => ids(action.id))), now: ends.some(action => room.combat?.turn === "pc:" + action.character) };
}

// Who the enemy goes after: standing characters (not sitting out), picked by
// the table's difficulty as the screen does.
export function enemyTarget(room, difficulty = "medium", random = Math.random()) {
  const order = combatOrder(room.combat, room.party ?? []);
  const targets = order.filter(entry => entry.kind === "pc" && (room.hp?.[entry.name]?.hp ?? 1) > 0);
  const pick = targets[enemyTargetIndex(targets.map(entry => ({ hp: room.hp?.[entry.name]?.hp ?? 1, max: room.hp?.[entry.name]?.max ?? 1 })), difficulty, random)];
  return pick ? pick.character : null;
}

// The enemy's turn (the screen's Run turn on autopilot): its routine (or a
// recharge move that's ready) at one character. A hit lands as rolled
// (an unconfirmed AC is ruled a hit, as the autopilot does); raging halves
// weapon damage; damage riders without a save land with the hit; a saving
// throw (a spell, or a rider's) is asked of the target and settled when
// they roll it. Returns { spent, line, hits: [{ amount, crit, source }],
// saves: [{ save, source, failed, saved, condition, type }], damage }.
export function enemyTurn({ enemy, room, index, random }) {
  const rand = random ? { random } : {};
  const plan = planTurn(enemy, random ? () => 1 + Math.floor(random() * 6) : undefined);
  const member = room.party[index];
  const who = short(member.name);
  const record = room.hp?.[member.name];
  const raging = Boolean(room.resources?.[member.name]?.raging);
  const conditions = storyConditions(room.actions ?? [], member.name, CONDITION_NAMES);
  const ac = acFor(room, index);
  const rolls = [];
  const hits = [];
  const saves = [];
  let damage = 0;
  const askSave = (rider, source, critical) => {
    const save = riderSave(rider);
    if (!save) return false;
    const extra = rider.damage ? roll(critical ? critExpression(rider.damage) : rider.damage, rand) : null;
    const owed = extra ? saveDamage(extra.total, rider, member.moves) : { failed: 0, saved: 0 };
    saves.push({ save, source, failed: owed.failed, saved: owed.saved, type: rider.type ?? "", condition: riderCondition(rider.effect) });
    return true;
  };
  // A recharge move that's still used up isn't part of the routine this turn.
  const attacks = enemy.attacks ?? [];
  let picks = plan.used !== null ? plan.picks : plan.picks.filter(([entry]) => !(rechargeOf(entry) && plan.spent.includes(attacks.indexOf(entry))));
  if (!picks.length) {
    const fallback = attacks.find(attack => !rechargeOf(attack));
    picks = fallback ? [[fallback, swingCount(fallback[0])]] : [];
  }
  for (const [entry, times] of picks) {
    const [label, hit, harm, rider] = entry;
    const name = label.replace(/\s*\([×x]\d\)/i, "");
    for (let swing = 1; swing <= times; swing++) {
      const source = enemy.name + "'s " + name;
      if (isSaveSpell(entry)) {
        askSave(rider, source, false);
        rolls.push(rider.save + " save, DC " + rider.dc);
        continue;
      }
      const edge = enemyAttackMode({ attacker: enemy.conditions ?? [], target: conditions, melee: zoneOf(enemy) === "Melee", targetDown: (record?.hp ?? 1) <= 0 });
      const rolled = roll("d20" + (hit >= 0 ? "+" : "") + hit, { mode: edge.mode, ...rand });
      const autoCrit = edge.autoCrit && !rolled.critical && attackOutcome(rolled, ac) === "hit";
      const toHit = autoCrit ? { ...rolled, critical: true } : rolled;
      const outcome = attackOutcome(toHit, ac);
      rolls.push(toHit.total + (outcome === "crit" ? " (crit)" : outcome === "miss" ? " misses" : " hits"));
      if (outcome === "miss") continue;
      let amount = 0;
      if (harm && String(harm).trim() !== "0") {
        const dealt = roll(toHit.critical ? critExpression(harm) : harm, rand);
        amount = dealt ? dealt.total : 0;
        if (raging && rageResists(name)) amount = Math.floor(amount / 2);
      }
      if (rider && !rider.save && rider.damage) {
        const extra = roll(toHit.critical ? critExpression(rider.damage) : rider.damage, rand);
        amount += extra ? extra.total : 0;
      } else if (rider?.save) askSave(rider, source, toHit.critical);
      if (amount > 0) {
        hits.push({ amount, crit: outcome === "crit", source });
        damage += amount;
      }
    }
  }
  const names = picks.map(([[label]]) => label.replace(/\s*\([×x]\d\)/i, "")).join(" and ");
  const recharge = plan.rolls.map(entry => "🎲 " + entry.name + " recharge: " + entry.die + (entry.back ? ", it's back!" : ", not yet")).join("; ");
  const line = "⚔️ " + enemy.name + (plan.used !== null ? " unleashes " + names + " on " + who : " attacks " + who + " (" + names + ")") + ": " + rolls.join(", ")
    + (damage ? " · " + damage + " damage" : "") + (saves.length ? " · " + who + " rolls the save" : "") + (recharge ? " (" + recharge + ")" : "");
  return { spent: plan.spent, line, hits, saves, damage, raging };
}

// What one hit does to a character's HP record and death saves (the app's
// adjustHp): { record, res, lines } after it. res is their shared resources
// ({ used, raging }); null when the table doesn't share them.
const DEATH_OK = "Death successes";
const DEATH_FAIL = "Death failures";
export function landHit(record, res, amount, crit = false) {
  if (!record) return { record, res, lines: [] };
  const lines = [];
  const atZero = damageAtZero(record, amount, crit);
  const temp = Math.max(0, (record.temp ?? 0) - amount);
  const through = Math.max(0, amount - (record.temp ?? 0));
  const next = { ...record, temp, hp: Math.max(0, record.hp - through) };
  let nextRes = res;
  const used = { ...(res?.used ?? {}) };
  if (atZero.dead) {
    lines.push("💀 takes " + amount + " damage: massive damage, killed outright (the DM can rule otherwise)");
    if (res) nextRes = { ...res, used: { ...used, [DEATH_OK]: 0, [DEATH_FAIL]: 3 } };
  } else if (atZero.failures) {
    const failures = Math.min(3, (Number(used[DEATH_FAIL]) || 0) + atZero.failures);
    lines.push("💀 took " + amount + " damage while down" + (atZero.failures === 2 ? " from a critical hit: two death save failures" : ": a death save failure") + " (" + failures + " ✗)");
    if (res) nextRes = { ...res, used: { ...used, [DEATH_FAIL]: failures } };
  } else if (record.hp > 0) lines.push("🩸 takes " + amount + " damage");
  return { record: next, res: nextRes, lines };
}

// A save asked of a character, settled once they roll it: { result, id } or
// null while it waits.
export const saveAskText = ruling => rollAskText(ruling.save.roll, ruling.save.target, ruling.source);
export const saveAnswer = (room, ruling, used = []) => riderSaveAnswer(room?.actions ?? [], ruling.name, ruling.save, ruling.asked, used);

// Mid-round narration (the screen's): why the DM should speak now, or "".
export function narrationDue(room, enemies, mark, every = 3, now = Date.now()) {
  const said = mark ?? { after: 0, round: 0, at: 0, down: [] };
  if (!(room.combat.round <= (said.round ?? 0) && now - Number(said.at ?? 0) > 15000)) return "";
  const since = (room.actions ?? []).filter(action => ids(action.id) > ids(said.after));
  const wasDown = new Set(said.down ?? []);
  return fightNarrationDue({ beats: fightBeats(since), every, newlyDown: downNow(room, enemies).filter(name => !wasDown.has(name)) });
}
export const roundDue = (room, mark) => room.combat.round > (mark?.round ?? 0) && (room.actions ?? []).some(action => ids(action.id) > ids(mark?.after));

// The newest story line is this enemy's attack: a screen ran its turn just
// before handing over, so the server doesn't run it again.
export function alreadyRan(room, enemy) {
  const newest = [...(room?.actions ?? [])].sort((a, b) => ids(b.id) - ids(a.id))[0];
  return Boolean(newest) && String(newest.text).startsWith("⚔️ " + enemy.name + " ");
}
export { swingCount };
