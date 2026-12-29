// The AI DM's autopilot as the server runs it (dnd-advise, when no host
// screen is open): what to do next at a table, worked out from the room as
// the database has it. Pure functions only (no network, no storage), so the
// app's tests run them and supabase/functions/dnd-advise/autopilot.js is a
// copy (npm test checks).
import { mapLines, zoneFromMap, withZone, enemyStep, canStrike, meleeAttack, lineOfSight, mapFeet, coverBonus, coverWord, enemyOut, moraleDue, moraleCheck, fleeStep, isFleeing, onMapEdge, FLEEING, FLED, MORALE_DC, enemyRanged, readMapChanges, mapChangePlan, mapChangesEmpty, cleanMap, squareName, twistLines, favorLines, FAVOR_MARK, strongholdUseLines, STRONGHOLD_MARK, campLines, parseRollAsk, answersRollAsk, rollAskLabel, rollAskText, aiDmReady, AI_DM_DIFFICULTIES, spotlightLine, journalLines, nemesisTauntReady, nemesisTauntScene,
  mergeJournal, addressScene, tidyModelText, coinAmount, setGold, readInventory, createEnemies, rollInitiative,
  publicEnemies, combatOrder, isSittingOut, parseAttackAsk, attackVerdictText, parseHitReport, hitHandledText, hitMark,
  applyHp, enemySave, planTurn, isSaveSpell, swingCount, enemyAttackMode, storyConditions, attackOutcome, acRange,
  rageResists, saveDamage, damageAtZero, riderSaveAnswer, nextTurn, enemyTargetIndex, fightBeats, fightNarrationDue,
  zoneOf, ABILITY_FULL, readNumbers, sheetWithNumbers, sheetWithEdits, fightTag, rechargeOf, enemyTurnTaken, turnEndCursor, hitReaction, sheetNames, reactionAskText, reactionAnswer, enemyRoutine,
  legendaryLeft, legendaryStamp, lairAction, phaseDue, phaseLine, shieldUp, fixTurnCall, fightTurnLine,
  cleanLayout, layoutEmpty, layoutTerrain, layoutMoves, cleanTerrain,
  mapSight, cleanLights, darkvisionOf, torchFolk, enemyEyes, sightFn, unseenEdge } from "./encounter.js";
import { roll, critExpression } from "./dice.js";
import { sheets as baseSheets, party as shippedParty, heroes as shippedHeroes } from "./campaign.js";
import { conditions as CONDITIONS } from "./rules.js";

// Lines the AI DM's own turn posts under a character (a roll request, a find):
// not the players acting (the same test as the app's dmMadePost). Inspiration
// ballots and uses ("⭐ ") aren't the story either, and neither is a side
// quest a player finished between game nights ("📜 "), nor a secret plot
// twist a player slipped the AI DM ("🌀 Twist: ", read in TABLE STATE), nor a
// tavern game ("🍺 ", played between scenes), nor an evening at camp between
// game nights ("🏕️ At camp: "), nor a call on how the round will go
// ("🔮 calls ", src/gamenight.js roundCallPost).
export const dmMadePost = action => /^(🎲 DM asks|🎒 found |🎬 |⭐ |📜 |🌀 Twist: |🍺 |🏕️ At camp: |🔮 calls )/u.test(String(action?.text ?? ""));
// Something a character tried, as opposed to the app's own lines.
// Calling in a faction's favor ("🤝 Calls in a favor from …") is acting too.
// So is calling on the stronghold ("🏰 Calls on the stronghold: …").
export const declaredPost = action => (/^[\p{L}"“'(]/u.test(String(action?.text ?? "")) || String(action?.text ?? "").startsWith(FAVOR_MARK) || String(action?.text ?? "").startsWith(STRONGHOLD_MARK))
  && !/^is (no longer )?concentrating/i.test(String(action?.text ?? ""));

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
    const open = asks.find(entry => ids(entry.action.id) < ids(answer.id) && answersRollAsk(answer.text, entry.ask)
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
export function tableText({ room, difficulty = "medium", journal = null, enemies = [], map = null, mark = null }) {
  const combat = room?.combat ?? null;
  const party = room?.party ?? [];
  const lines = [];
  if (combat) {
    const order = combatOrder({ ...combat, enemies: publicEnemies(enemies) }, party);
    lines.push(fightTurnLine(combat, order));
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
  const twists = twistLines(room?.actions ?? [], room?.scenes ?? [], party.map(member => member.name));
  const favors = favorLines(room?.actions ?? [], room?.scenes ?? [], journal, party.map(member => member.name), mark?.after);
  const holds = strongholdUseLines(room?.actions ?? [], room?.scenes ?? [], journal, party.map(member => member.name), mark?.after);
  const camp = combat ? "" : campLines(room?.scenes ?? [], room?.actions ?? [], party.map(member => member.name));
  // In a fight the battle map comes right after the fight (the journal gets less room).
  const grid = combat && map ? mapLines({ tokens: cleanMap(map.tokens ?? map), terrain: map.terrain ?? {}, pieces: mapPiecesOf(room, enemies) }) : "";
  return [AI_DM_DIFFICULTIES[difficulty] ?? AI_DM_DIFFICULTIES.medium, spotlight, state, grid, camp, twists, favors, holds, journal ? journalLines(journal, grid ? 800 : 1500, nemesisTauntReady(journal, room?.scenes, combat)) : ""]
    .filter(Boolean).join("\n").slice(0, 3000);
}

// ── The living battle map (src/encounter.js mapLines / enemyStep /
// mapChangePlan), the same on the host's screen and the server ──
// Who can stand on the map: the party (not those sitting out) and the
// enemies in the fight, with who is down.
export function mapPiecesOf(room, enemies = []) {
  const combat = room?.combat ?? null;
  if (!combat) return [];
  const party = (room?.party ?? []).map((member, index) => ({ member, index })).filter(({ index }) => !isSittingOut(combat, index))
    .map(({ member }) => ({ key: "pc:" + member.name, name: member.name, down: (room?.hp?.[member.name]?.hp ?? 1) <= 0 }));
  const foes = (enemies ?? []).map(enemy => ({ key: "en:" + enemy.id, name: enemy.name, down: (enemy.hp ?? 1) <= 0 }));
  return [...party, ...foes];
}
// The terrain with what everyone sees on it (terrain.sight, src/encounter.js
// mapSight), worked out from the journal's sky, the fight's place and who
// carries a light; the terrain as it is when the table hasn't switched that
// on. The host's screen, every phone, the TV and the server all use this.
// Never saved: cleanTerrain leaves sight out.
export function withSight(terrain, room, enemies = [], sky = null, lights = {}) {
  const { sight: _old, ...ground } = terrain ?? {};
  if (!sky?.sight || !room?.combat) return ground;
  const eyes = {};
  const lit = cleanLights(lights);
  for (const member of room.party ?? []) eyes["pc:" + member.name] = darkvisionOf([member.moves, ...(baseSheets[member.name]?.identity ?? []).map(entry => entry.join(": "))].join("\n"), member.role);
  for (const enemy of enemies ?? []) {
    const folk = torchFolk(enemy);
    eyes["en:" + enemy.id] = enemyEyes(enemy);
    // By name alone, so a phone (which never gets the stat block) sees the same torch.
    if (folk && enemy.status !== "down" && (enemy.hp ?? 1) > 0) lit["en:" + enemy.id] = "torch";
  }
  const sight = mapSight({ sky, place: ground.place, lights: lit, eyes });
  return sight ? { ...ground, sight } : ground;
}
// Whether attacker and target see each other on the map, for the attack roll
// (enemyAttackMode's unseen and blind). A character with the Alert feat gives
// nothing away to an attacker they can't see.
export function sightEdge({ tokens = {}, terrain = {} } = {}, attacker, target, targetMoves = "") {
  const edge = unseenEdge({ tokens: cleanMap(tokens), terrain }, attacker, target);
  return edge.unseen && sheetNames(targetMoves).has("alert") ? { ...edge, unseen: false } : edge;
}
// After enemies moved on the map: each enemy's Melee / Near / Far from where
// it stands now, as the host screen's zonesFromMap does. moved: ids of the
// enemies that just moved; one of them leaving melee (still standing) calls
// for opportunity attacks. { enemies, left: [names], changed }.
export function mapZones(tokens = {}, room, enemies = [], moved = []) {
  const party = mapPiecesOf(room, enemies).filter(piece => piece.key.startsWith("pc:") && !piece.down && tokens[piece.key]).map(piece => tokens[piece.key]);
  const movedIds = new Set(moved.map(String));
  const left = [];
  let changed = false;
  const next = (enemies ?? []).map(enemy => {
    const zone = zoneFromMap(tokens["en:" + enemy.id], party);
    if (!zone || zone === zoneOf(enemy)) return enemy;
    if (movedIds.has(String(enemy.id)) && zoneOf(enemy) === "Melee" && (enemy.hp ?? 1) > 0) left.push(enemy.name);
    changed = true;
    return { ...enemy, conditions: withZone(enemy.conditions, zone) };
  });
  return { enemies: next, left, changed };
}
// The targets (combat order entries for characters, { name }) an enemy can
// reach or shoot this turn on the map; all of them when it can reach none
// (it walks toward one) or isn't on the map.
export function inReach({ tokens = {}, terrain = {}, enemies = [], enemy } = {}, room, targets = []) {
  if (!enemy || !targets.length) return targets;
  const map = cleanMap(tokens);
  const key = "en:" + enemy.id;
  if (!map[key]) return targets;
  const standing = mapPiecesOf(room, enemies).filter(piece => !piece.down || piece.key === key).map(piece => piece.key);
  const shown = Object.fromEntries(Object.entries(map).filter(([other]) => standing.includes(other)));
  const ranged = enemyRanged(enemy);
  const speed = Number(enemy.speed) || 30;
  const near = targets.filter(entry => canStrike({ tokens: shown, terrain, key, target: "pc:" + entry.name, speed, ranged }));
  return near.length ? near : targets;
}
// What the DM is asked once the fight is over: every enemy down, or the last
// of them fled (the host screen and the server send the same).
export const FIGHT_OVER = "The fight just ended: every enemy is down or has fled. Narrate the aftermath in two to four sentences, give any loot the fallen enemies carried (none from those who fled), and move the story on.";
// Morale on an enemy's own turn, before it attacks: null (it fights on as
// before), or { kind, enemy (updated), line, step, note }:
//   hold   it passed its morale save: it fights on (note for its attack line);
//   flee   it broke (or was already running): it Disengages and runs, step
//          the square it runs to (or none), and doesn't attack;
//   escape it was running and started its turn on the map's edge (or there's
//          no map): it leaves the fight (fled).
export function enemyFlee({ tokens = {}, terrain = {} } = {}, room, enemies = [], enemy, random) {
  if (!enemy || (enemy.hp ?? 0) <= 0 || enemy.fled) return null;
  const map = cleanMap(tokens);
  const key = "en:" + enemy.id;
  const spot = map[key];
  const run = () => {
    const standing = mapPiecesOf(room, enemies).filter(piece => !piece.down || piece.key === key).map(piece => piece.key);
    const shown = Object.fromEntries(Object.entries(map).filter(([other]) => standing.includes(other)));
    return spot ? fleeStep({ tokens: shown, terrain, key, speed: Number(enemy.speed) || 30 }) : null;
  };
  const conditions = (enemy.conditions ?? []).filter(tag => tag !== FLEEING && tag !== FLED);
  if (isFleeing(enemy)) {
    if (!spot || onMapEdge(spot)) {
      return { kind: "escape", enemy: { ...enemy, fled: true, conditions: [...conditions, FLED] }, step: null,
        line: "🏃 " + enemy.name + " escapes off the battlefield." };
    }
    const step = run();
    return { kind: "flee", enemy, step, line: "🏃 " + enemy.name + " keeps running (Disengage)" + (step ? " · 🗺️ ran " + step.feet + " ft to " + squareName(step.to) : "") + "." };
  }
  if (!moraleDue(enemy, enemies)) return null;
  const check = moraleCheck(enemy, random);
  if (!check.broke) return { kind: "hold", enemy: { ...enemy, morale: "held" }, step: null, line: "", note: "💪 holds its nerve (Wis save " + check.total + " vs DC " + MORALE_DC + ")" };
  const step = run();
  return { kind: "flee", enemy: { ...enemy, morale: "broke", conditions: [...conditions, FLEEING] }, step,
    line: "🏃 " + enemy.name + " loses its nerve (Wis save " + check.total + " vs DC " + MORALE_DC + ") and flees (Disengage)" + (step ? " · 🗺️ ran " + step.feet + " ft to " + squareName(step.to) : "") + "." };
}
// Where an enemy steps on its own turn before it strikes the character at
// index: { key, to, feet, note } or null (no map, already there, no path).
// Only standing tokens count: a character who is down doesn't block a square.
export function enemyMove({ tokens = {}, terrain = {} } = {}, room, enemies, enemy, index) {
  const target = room?.party?.[index];
  if (!enemy || !target) return null;
  const standing = mapPiecesOf(room, enemies).filter(piece => !piece.down || piece.key === "en:" + enemy.id).map(piece => piece.key);
  const shown = Object.fromEntries(Object.entries(cleanMap(tokens)).filter(([key]) => standing.includes(key) || key === "pc:" + target.name));
  const step = enemyStep({ tokens: shown, terrain, key: "en:" + enemy.id, target: "pc:" + target.name, speed: Number(enemy.speed) || 30, ranged: enemyRanged(enemy) });
  if (!step) return null;
  return { key: "en:" + enemy.id, to: step.to, feet: step.feet,
    note: "🗺️ " + enemy.name + " moved " + step.feet + " ft to " + squareName(step.to) };
}
// After its step, can the enemy at spot strike the target at goal this turn?
// A melee one has to stand beside them, a ranged one needs a line of sight
// past the walls. Off the map (either square unknown) the map has no say.
// Dot, Dec 14: an archer that couldn't walk to a clear shot still scored the
// hit through a solid wall.
// sees: whether it can make the target out at all in the dark or the weather.
export function strikeFrom(spot, goal, walls = [], ranged = false, sees = true) {
  if (!spot || !goal) return true;
  if (mapFeet(spot, goal) <= 5) return true;
  return Boolean(ranged) && sees && lineOfSight(spot, goal, new Set((walls ?? []).map(([x, y]) => x + "," + y)));
}
// Does this turn reach from afar? A ranged routine, or a recharge move that's
// ready before any roll (a dragon's breath), which planTurn picks first.
export const strikesFromAfar = enemy => enemyRanged(enemy)
  || (enemy?.attacks ?? []).some((attack, index) => rechargeOf(attack) > 0 && !(enemy.spent ?? []).includes(index));
// What its turn says instead of an attack when it can't strike from there.
export const noStrikeLine = (enemy, who, ranged, sees = true) => (ranged && !sees ? "🌑 " : "🧱 ") + enemy.name + (!ranged ? " can't reach " : sees ? " has no clear shot at " : " can't see ") + who + " this turn";
// Does the attacker, standing at spot, make the target out (light and weather)?
export function seesFrom({ tokens = {}, terrain = {} } = {}, key, spot, target) {
  const map = cleanMap(tokens);
  return !spot || !map[target] || sightFn({ tokens: map, terrain })(key, spot, map[target]) > 0;
}
// The AI DM's battlemap line on this map: { moves: [[key, x, y]], terrain }
// or null when it changes nothing.
export function turnMapPlan({ tokens = {}, terrain = {} } = {}, enemies = [], battlemap = "") {
  const changes = readMapChanges(battlemap);
  if (mapChangesEmpty(changes)) return null;
  const plan = mapChangePlan({ tokens: cleanMap(tokens), terrain, enemies: (enemies ?? []).filter(enemy => (enemy.hp ?? 1) > 0) }, changes);
  return plan.moves.length || plan.terrain ? plan : null;
}

// What a DM turn posts: the update (addressed to some characters, or all),
// and a roll request under each character it asks (a name not at the table
// can't be asked: it's called out in the log instead).
export function turnPosts(turn, party = [], current = null) {
  const narration = fixTurnCall(tidyModelText(turn?.narration) || String(turn?.narration ?? ""), party, current).narration;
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

// The nemesis's whisper a DM turn asked for, as a scene for one character:
// only when the table state offered a taunt (a nemesis at large, no fight, no
// whisper of theirs among the latest updates), else "". Never from the turn
// that captures or ends them: a beaten nemesis whispers nothing.
export function tauntPost(journal, turn, scenes = [], combat = null) {
  if (!turn?.taunt || turn.journal?.nemesis?.beaten === true || !nemesisTauntReady(journal, scenes, combat)) return "";
  return nemesisTauntScene(journal.nemesis, turn.taunt.to, turn.taunt.text);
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
  if (!journal || !(changes?.quests?.length || changes?.npcs?.length || changes?.nemesis || changes?.clocks?.length || changes?.factions?.length || changes?.places?.length)) return null;
  const merged = mergeJournal(journal, changes);
  return merged.changed ? merged : null;
}

// A DM turn that starts the fight already on: in its first round, enemies by a
// name already fighting are the same ones sent twice, not reinforcements.
export function newFoes(existing, fight, round) {
  if (!(Number(round) <= 1)) return fight;
  const base = name => String(name ?? "").replace(/\s+\d+$/, "").trim().toLowerCase();
  const here = new Set((existing ?? []).map(enemy => base(enemy.name)));
  return { ...fight, enemies: (fight?.enemies ?? []).filter(enemy => !here.has(base(enemy.name))) };
}

// A fight a DM turn starts: its stat blocks join the encounter (a new fight
// clears enemies already down first), and every enemy without initiative
// rolls it, as the host's Start combat does.
export function fightJoin(existing, fight, inCombat = false, random) {
  let enemies = inCombat ? [...(existing ?? [])] : (existing ?? []).filter(enemy => !enemyOut(enemy));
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

// A new fight's battle map from the DM's layout: the terrain to save (null
// keeps a layout the host painted) and where everyone starts, over the
// terrain that ends up in use. Null when the DM drew nothing.
export function fightLayout(party, enemies, rawLayout, currentTerrain) {
  const layout = cleanLayout(rawLayout);
  if (layoutEmpty(layout) && layout.place === undefined) return null;
  const terrain = layoutTerrain(currentTerrain, layout);
  const walls = (terrain ?? cleanTerrain(currentTerrain)).walls;
  const foes = (enemies ?? []).filter(enemy => enemy.hp > 0).map(enemy => ({ key: "en:" + enemy.id, name: enemy.name, zone: zoneOf(enemy) }));
  const moves = layoutMoves(walls, layout, (party ?? []).map(member => "pc:" + member.name), foes);
  return { terrain, tokens: Object.fromEntries(moves.map(([key, x, y]) => [key, [x, y]])) };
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
  if (!base) return null;
  return sheetWithEdits(sheetWithNumbers(base, readNumbers(member.moves)), [...shippedParty, ...shippedHeroes].find(entry => entry.name === member.name), member);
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
export function attackCalls(room, enemies, fight, map = null) {
  return (room?.actions ?? []).map(action => ({ action, ask: parseAttackAsk(action.text) }))
    .filter(({ action, ask }) => ask && !ask.verdict && (ids(action.id) > fight.seen || enemies.some(enemy => enemy.name === ask.enemy)))
    .map(({ action, ask }) => {
      const target = enemies.find(enemy => enemy.name === ask.enemy);
      const ac = target ? target.ac + (map ? coverOn(map, "pc:" + action.name, "en:" + target.id) : 0) : 0;
      const verdict = target && ask.toHit !== null && ask.toHit < ac ? "miss" : "hit";
      return { action, ask, verdict, text: attackVerdictText(action.text, verdict) };
    });
}

// Damage a player sent at an enemy: { action, report, target, amount, note }
// to apply, or { dismiss } when it missed the AC or no enemy is left to take it.
export function hitPlans(room, enemies, fight, random, map = null) {
  let now = enemies;
  const plans = [];
  for (const action of room?.actions ?? []) {
    const report = parseHitReport(action.text);
    if (!report || report.handled) continue;
    const fresh = ids(action.id) > fight.seen;
    const named = now.find(enemy => enemy.name === report.enemy);
    if (!fresh && !named) continue;
    // Never an enemy that's down or has fled the fight.
    const target = named && !enemyOut(named) ? named : now.find(enemy => !enemyOut(enemy));
    if (!target) { plans.push({ action, report, dismiss: "no enemy is standing" }); continue; }
    const cover = map ? coverOn(map, "pc:" + action.name, "en:" + target.id) : 0;
    if (report.toHit !== null && !report.crit && report.toHit < target.ac + cover) { plans.push({ action, report, dismiss: report.toHit + " misses AC " + (target.ac + cover) + (cover ? " (" + coverWord(cover) + ")" : "") }); continue; }
    let amount = report.amount;
    let note = "";
    // The enemy resists the hit's damage type (its notes name it, and the
    // attacker's sheet gives the type): half, after any save.
    const resisted = resistedType(target, room.party?.find(member => member.name === action.name), report.detail);
    if (report.save) {
      const outcome = enemySave(target, { ...report.save, amount: report.amount, half: report.save.rider ? false : report.halfOnSave }, random);
      const effect = report.save.effect || "the effect";
      if (report.save.rider) note = " (" + report.save.ability + " save " + outcome.total + " vs DC " + report.save.dc + ": " + (outcome.saved ? "saved, no " + effect : "failed, " + effect) + ")";
      else { amount = outcome.damage; note = " (" + report.save.ability + " save " + outcome.total + " vs DC " + report.save.dc + ": " + (outcome.saved ? "saved" : "failed") + ")"; }
    }
    if (resisted) {
      amount = Math.floor(amount / 2);
      note += " (resists " + resisted + ")";
    }
    const hurt = applyHp(target, -amount);
    plans.push({ action, report, target, amount, note, mark: hitMark(target, hurt) });
    now = now.map(enemy => enemy.id === target.id ? hurt : enemy);
  }
  return { plans, enemies: now };
}
// The damage type an enemy resists in this hit, or "": the enemy's notes
// name a resistance and the attacker's sheet gives the attack's type (the
// screen's certain "Resists" call). detail is the report's "with …" part.
export function resistedType(enemy, member, detail) {
  const resists = String(enemy?.abilities ?? "").match(/[^.;]*\bresist[^.;]*/i)?.[0].trim() ?? "";
  if (!resists || !member) return "";
  const how = String(detail ?? "").match(/^with ([^,]+)/)?.[1] ?? "";
  if (!how) return "";
  const type = (sheetFor(member)?.attacks ?? []).find(attack => how.startsWith(attack.name))?.type ?? "";
  return type && new RegExp("\\b" + type + "\\b", "i").test(resists) ? type : "";
}
export const hitLine = plan => plan.dismiss
  ? "Dismissed " + short(plan.action.name) + "'s hit on " + plan.report.enemy + ": " + plan.dismiss + "."
  : "Applied: " + short(plan.action.name) + " hit " + plan.target.name + " for " + plan.amount + plan.note + ".";
export const handledText = plan => plan.dismiss ? hitHandledText(plan.action.text, "dismissed") : hitHandledText(plan.action.text, "applied", plan.mark ?? "");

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
// On the battle map (near: { tokens, terrain, enemies, enemy }) it picks
// among the characters it can reach or shoot this turn, if any.
export function enemyTarget(room, difficulty = "medium", random = Math.random(), near = null) {
  const order = combatOrder(room.combat, room.party ?? []);
  const standing = order.filter(entry => entry.kind === "pc" && (room.hp?.[entry.name]?.hp ?? 1) > 0);
  const targets = near ? inReach(near, room, standing) : standing;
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
export function enemyTurn({ enemy, room, index, random, shielded = false, legendary = false, canReact = true, cover = 0, unseen = false, blind = false }) {
  const rand = random ? { random } : {};
  // A legendary action: one swing of its first attack, outside its own turn
  // (no recharge rolls, nothing spent).
  const first = enemyRoutine(enemy)[0];
  const plan = legendary ? { picks: first ? [[first[0], 1]] : [], spent: enemy.spent ?? [], rolls: [], used: null }
    : planTurn(enemy, random ? () => 1 + Math.floor(random() * 6) : undefined);
  const member = room.party[index];
  const who = short(member.name);
  const record = room.hp?.[member.name];
  const raging = Boolean(room.resources?.[member.name]?.raging);
  const conditions = storyConditions(room.actions ?? [], member.name, CONDITION_NAMES);
  const ac = withCover(shieldedAc(acFor(room, index), shielded), cover);
  const rolls = [];
  const hits = [];
  const saves = [];
  // A hit a reaction on the target's sheet could change (Shield, Uncanny
  // Dodge): it waits, with what it carried, on the target's answer.
  const held = [];
  const heldSaves = [];
  let reaction = null;
  let damage = 0;
  const askSave = (rider, source, critical, into = saves) => {
    const save = riderSave(rider);
    if (!save) return false;
    const extra = rider.damage ? roll(critical ? critExpression(rider.damage) : rider.damage, rand) : null;
    const owed = extra ? saveDamage(extra.total, rider, member.moves) : { failed: 0, saved: 0 };
    into.push({ save, source, failed: owed.failed, saved: owed.saved, type: rider.type ?? "", condition: riderCondition(rider.effect) });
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
      const edge = enemyAttackMode({ attacker: enemy.conditions ?? [], target: conditions, melee: zoneOf(enemy) === "Melee", targetDown: (record?.hp ?? 1) <= 0, unseen, blind });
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
      // One reaction a round: the first hit it could change is asked about;
      // later swings join that ask only if it's Shield and Shield would stop
      // them too. Shield already up leaves only Uncanny Dodge.
      const hitNow = { total: toHit.total, critical: toHit.critical, ac: ac?.low, melee: zoneOf(enemy) === "Melee" && meleeAttack(name) };
      // No ask for someone already down or whose reaction is spent this round.
      const offer = !canReact || (record?.hp ?? 1) <= 0 ? null
        : reaction ? (reaction.name === "Shield" && hitReaction(member.moves, hitNow)?.name === "Shield" ? reaction : null)
        : shielded ? (sheetNames(member.moves).has("uncanny dodge") ? { name: "Uncanny Dodge", effect: "half" } : null)
        : hitReaction(member.moves, hitNow);
      if (offer && !reaction) {
        const id = (random ?? Math.random)().toString(36).slice(2, 8) || "r0";
        reaction = { ...offer, id, line: reactionAskText(source, toHit.total, ac?.text ?? "?", offer, id) };
      }
      if (rider && !rider.save && rider.damage) {
        const extra = roll(toHit.critical ? critExpression(rider.damage) : rider.damage, rand);
        amount += extra ? extra.total : 0;
      } else if (rider?.save) askSave(rider, source, toHit.critical, offer ? heldSaves : saves);
      if (amount > 0) {
        (offer ? held : hits).push({ amount, crit: outcome === "crit", source });
        damage += amount;
      }
    }
  }
  const names = picks.map(([[label]]) => label.replace(/\s*\([×x]\d\)/i, "")).join(" and ");
  const recharge = plan.rolls.map(entry => "🎲 " + entry.name + " recharge: " + entry.die + (entry.back ? ", it's back!" : ", not yet")).join("; ");
  const after = (cover && coverWord(cover) ? " · " + who + " has " + coverWord(cover) : "") + (unseen !== blind ? unseen ? " · unseen by " + who + " (advantage)" : " · can't see " + who + " (disadvantage)" : "") + (damage ? " · " + damage + " damage" : "") + (saves.length ? " · " + who + " rolls the save" : "")
    + (reaction ? " · " + who + " may use " + reaction.name : "");
  const line = legendary
    ? "👑 " + enemy.name + " takes a legendary action: " + names + " at " + who + ": " + rolls.join(", ") + after
    : "⚔️ " + enemy.name + (plan.used !== null ? " unleashes " + names + " on " + who : " attacks " + who + " (" + names + ")") + ": " + rolls.join(", ")
      + after + (recharge ? " (" + recharge + ")" : "");
  return { spent: plan.spent, line, hits, saves, damage, raging, reaction, held, heldSaves };
}

// The AC an enemy's attack meets: Shield's +5 while it's up (the app's attackAc).
// Cover from walls on the battle map raises the AC an attack must meet.
export function withCover(ac, cover = 0) {
  if (!ac || !(cover > 0)) return ac;
  const text = (ac.low === ac.high ? String(ac.low + cover) : (ac.low + cover) + "–" + (ac.high + cover));
  return { ...ac, low: ac.low + cover, high: ac.high + cover, text: text + (ac.unconfirmed ? "?" : "") + " with " + coverWord(cover) };
}
// The cover the target has from the attacker on the map: 0, 2 or 5.
export function coverOn({ tokens = {}, terrain = {} } = {}, fromKey, toKey) {
  const map = cleanMap(tokens);
  return coverBonus(map[fromKey], map[toKey], terrain.walls ?? []);
}
export function shieldedAc(ac, shielded) {
  if (!ac || !shielded) return ac;
  return { ...ac, low: ac.low + 5, high: ac.high + 5, text: (ac.low === ac.high ? String(ac.low + 5) : (ac.low + 5) + "–" + (ac.high + 5)) + " with Shield" + (ac.unconfirmed ? "?" : "") };
}
// Is Shield (cast in this fight) still up on a character?
export function shieldOn(room, enemies, mark, index) {
  if (!mark || !room?.combat || mark.fight !== fightTag(room.combat)) return false;
  return shieldUp(mark, combatOrderOf(room, enemies), room.combat.turn, room.combat.round, "pc:" + index);
}
// The target's answer to a reaction the server asked about: { used, name }
// once it's posted, or null while it waits.
export function reactionReply(room, pending) {
  const answer = (room?.actions ?? []).map(action => reactionAnswer(action.text)).find(entry => entry && entry.id === pending.id);
  return answer ? { used: answer.used && answer.name === pending.name, name: answer.name } : null;
}
// What a settled reaction leaves of the hits it waited on: Shield makes them
// miss (nothing they carried lands), so does a Counter, Uncanny Dodge halves them, no answer
// (or "take the hit") lands them as rolled. { hits, saves }.
export function reactionOutcome(pending, used) {
  // A Counter that rolled high enough negates the whole hit, as Shield does.
  if (used && (pending.name === "Shield" || pending.name === "Counter")) return { hits: [], saves: [] };
  if (used && pending.name === "Uncanny Dodge") return { hits: pending.hits.map(hit => ({ ...hit, amount: Math.floor(hit.amount / 2) })), saves: pending.saves };
  return { hits: pending.hits, saves: pending.saves };
}

// ── What a fight has used up, shared by every driver ──
// Shield, a reaction, a boss's legendary actions and its lair come back at
// set points (the caster's next turn, the boss's own turn, the next round).
// The server and a host screen each run the fight at times (the server when
// no screen drives, a screen as a fallback), so what's been used, and a
// reaction still being chosen, live in one place both read and write:
// dnd_autopilot.memory.used. A hand-over in either direction then neither
// repeats a use nor drops a pending reaction.
//   { fight, seen: the last turn a driver saw ("pc:1@3"),
//     reactions: [asks waiting on an answer], settled: [ask ids done],
//     shields / reacted: { index: { round, turn, fight } },
//     lair: { id: round }, legendary: { id: { round, count } },
//     legendaryAfter: the ended turn a legendary action already answered }
export const REACTION_WAIT_MS = 60000;
const USED_EMPTY = () => ({ seen: null, reactions: [], settled: [], shields: {}, reacted: {}, lair: {}, legendary: {}, legendaryAfter: null });
export function fightUsed(memory, room) {
  const tag = fightTag(room?.combat);
  const kept = memory?.used;
  return kept && typeof kept === "object" && kept.fight === tag ? { ...USED_EMPTY(), ...kept } : { ...USED_EMPTY(), fight: tag };
}
// Shield is up, and a used reaction is spent, from the turn it was used
// until the start of that character's next turn.
const markUp = (room, enemies, mark, index) => Boolean(mark) && typeof mark === "object" && shieldOn(room, enemies, mark, index);
export const shieldFromUsed = (room, enemies, used, index) => markUp(room, enemies, used?.shields?.[index], index);
export const reactionSpent = (room, enemies, used, index) => markUp(room, enemies, used?.reacted?.[index], index);
// A reaction just offered to the target, as the driver that asked keeps it:
// the hits (and saves) it holds, and when it was asked.
export function usedAsk(used, ask) {
  const entry = { id: String(ask.id), name: ask.name, index: Number(ask.index), hits: ask.hits ?? [], saves: ask.saves ?? [],
    at: Number(ask.at) || Date.now(), round: Number(ask.round) || 1, turn: ask.turn ?? null, fight: used.fight, by: ask.by ?? "server" };
  return { ...used, reactions: [...(used.reactions ?? []).filter(other => other.id !== entry.id), entry] };
}
// The reactions to settle now (answered on the target's phone, or a minute
// gone without an answer) and those still waiting. Whichever driver runs the
// fight settles them, once: a settled id is never settled again.
export function reactionsDue(room, used, now = Date.now()) {
  const settle = [];
  const waiting = [];
  for (const ask of Array.isArray(used?.reactions) ? used.reactions : []) {
    if (ask.fight !== used.fight || (used.settled ?? []).includes(ask.id)) continue;
    const reply = reactionReply(room, ask);
    if (!reply && now - Number(ask.at ?? 0) < REACTION_WAIT_MS) {
      waiting.push(ask);
      continue;
    }
    const usedIt = Boolean(reply?.used);
    settle.push({ ask, used: usedIt, answered: Boolean(reply), outcome: reactionOutcome(ask, usedIt) });
  }
  return { settle, waiting };
}
// The record once a reaction is settled: off the waiting list, its id kept,
// and when it was used, the reaction spent (and Shield up) until their turn.
export function usedSettle(used, ask, usedIt) {
  const mark = { round: Number(ask.round) || 1, turn: ask.turn ?? null, fight: used.fight };
  const next = { ...used, reactions: (used.reactions ?? []).filter(other => other.id !== ask.id),
    settled: [...new Set([...(used.settled ?? []), String(ask.id)])].slice(-40) };
  if (!usedIt) return next;
  return { ...next, reacted: { ...used.reacted, [ask.index]: mark }, ...(ask.name === "Shield" ? { shields: { ...used.shields, [ask.index]: mark } } : {}) };
}
// What the fight waits on, for the host's card and the server's log: whose
// reaction, who can act on it, and when the hit lands without an answer.
export function reactionWaitText(room, used, now = Date.now()) {
  return reactionsDue(room, used, now).waiting.map(ask => {
    const left = Math.max(1, Math.ceil((REACTION_WAIT_MS - (now - Number(ask.at ?? now))) / 1000));
    return "Waiting on " + short(room?.party?.[ask.index]?.name ?? "a player") + " to answer " + ask.name + " on their phone (or the DM rules it on the card): the hit lands as rolled in " + left + "s.";
  }).join(" ");
}
// The lair and legendary actions by the shared record. A legendary action
// answers one ended player turn once, whichever driver took it.
export const lairDueUsed = (room, enemies, used) => lairDue(room, enemies, used?.lair ?? {});
export function legendaryDueUsed(room, enemies, before, used) {
  if (!before || before === used?.legendaryAfter) return null;
  const legend = legendaryDue(room, enemies, before, used?.legendary ?? {});
  return legend ? { boss: legend.boss, used: { ...used, legendary: legend.used, legendaryAfter: before } } : null;
}
// Two records of the same thing (a screen's own and the shared one): the
// later wins, so neither undoes a use the other saw.
export function laterLegendary(a, b) {
  if (!a?.round && a?.round !== 0) return b ?? undefined;
  if (!b?.round && b?.round !== 0) return a;
  if (Number(a.round) !== Number(b.round)) return Number(a.round) > Number(b.round) ? a : b;
  return Number(a.count) >= Number(b.count) ? a : b;
}
export const laterRound = (a, b) => (Number(a) || 0) >= (Number(b) || 0) ? (a ?? b) : b;

// A boss's lair, once a round (initiative 20): its effect this round at one
// character, a save they roll. { line, saves }, or null with no lair.
export function lairTurn({ enemy, room, index, round }) {
  const effect = lairAction(enemy, round);
  const rider = effect?.[3];
  const member = room.party?.[index];
  if (!rider?.save || !member) return null;
  const label = effect[0];
  const who = short(member.name);
  const source = enemy.name + "'s lair (" + label + ")";
  const save = riderSave(rider);
  const saves = save ? [{ save, source, failed: 0, saved: 0, type: rider.type ?? "", condition: riderCondition(rider.effect), damage: rider.damage ?? "" }] : [];
  const line = "🏰 " + enemy.name + "'s lair acts (initiative 20): " + label + " at " + who + ": " + rider.save + " save, DC " + rider.dc
    + (rider.damage ? " · " + rider.damage + (rider.type ? " " + rider.type : "") : "") + (rider.effect ? " · " + rider.effect : "");
  return { line, saves, rider };
}
// The lair's damage, rolled when it's asked (half on a save, as its rider says).
export function lairDamage(lair, member, random) {
  const rider = lair.rider;
  if (!rider?.damage) return lair.saves;
  const dealt = roll(rider.damage, random ? { random } : {});
  const owed = dealt ? saveDamage(dealt.total, rider, member?.moves) : { failed: 0, saved: 0 };
  return lair.saves.map(entry => ({ ...entry, failed: owed.failed, saved: owed.saved }));
}
// The boss due a lair action this round, if any: standing, with a lair, not
// yet acted this round (by the server's count in `used`, { id: round }).
export const lairDue = (room, enemies, used = {}) => enemies.find(enemy => enemy.hp > 0 && enemy.lair?.length && used[enemy.id] !== room.combat.round) ?? null;
// A boss with a legendary action left, right after a player's turn ended
// (`before` is the turn that ended: "pc:1@3"). used is { id: { round, count } }.
export function legendaryDue(room, enemies, before, used = {}) {
  const now = String(room.combat.turn ?? "") + "@" + String(room.combat.round ?? "");
  if (!before || before === now || !String(before).startsWith("pc:")) return null;
  const order = combatOrderOf(room, enemies);
  const boss = enemies.find(enemy => enemy.hp > 0 && enemy.attacks?.length && "en:" + enemy.id !== room.combat.turn
    && legendaryLeft(enemy, used[enemy.id], legendaryStamp(order, room.combat.turn, room.combat.round, "en:" + enemy.id)) > 0);
  if (!boss) return null;
  const stamp = legendaryStamp(order, room.combat.turn, room.combat.round, "en:" + boss.id);
  const was = used[boss.id];
  return { boss, used: { ...used, [boss.id]: { round: stamp, count: (was?.round === stamp ? Number(was.count) || 0 : 0) + 1 } } };
}
// A boss at half HP for the first time: its next phase (told to the table)
// and its recharge moves back. { enemies, lines }.
export function phaseStep(enemies) {
  const due = enemies.filter(phaseDue);
  return { enemies: enemies.map(enemy => phaseDue(enemy) ? { ...enemy, phased: true, spent: [] } : enemy), lines: due.map(phaseLine) };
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
export const alreadyRan = (room, enemy) => enemyTurnTaken(room?.actions, enemy.name);
export { swingCount, turnEndCursor };
