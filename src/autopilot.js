// The AI DM's autopilot as the server runs it (dnd-advise, when no host
// screen is open): what to do next at a table, worked out from the room as
// the database has it. Pure functions only (no network, no storage), so the
// app's tests run them and supabase/functions/dnd-advise/autopilot.js is a
// copy (npm test checks).
import { parseRollAsk, rollAskLabel, rollAskText, aiDmReady, AI_DM_DIFFICULTIES, spotlightLine, journalLines,
  mergeJournal, addressScene, tidyModelText, coinAmount, setGold, readInventory, createEnemies, rollInitiative,
  publicEnemies, combatOrder, isSittingOut } from "./encounter.js";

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
