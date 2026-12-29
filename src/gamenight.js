// Game-night moments for the TV board and the phones: crit and fumble
// cinematics, loot reveals and the awards ceremony. Pure helpers (no DOM), so
// tests can check them; app.js draws them.
import { boardMoment, parseHitReport, sceneAudience, cleanHall, HALL_BADGES, sessionStats, isTwistPost, cleanNemesis, PREVIOUSLY, previouslyOn, previouslyParts, campShown, areaSquares, lineOfSight, squareName, mapFeet, MAP_COLS, MAP_ROWS } from "./encounter.js";

const short = name => String(name ?? "").replace(/^The /, "").trim();
// A small stable hash, so every screen picks the same line for the same roll.
function hash(value) {
  let h = 2166136261;
  for (const char of String(value)) h = Math.imul(h ^ char.codePointAt(0), 16777619);
  return h >>> 0;
}

// ── Crit and fumble cinematics ──────────────────────────────────────────
// A natural 20 or natural 1 on a d20 from the app's dice (or a death save).
// Returns { face, who, label, kind } or null. kind: attack, save, death,
// initiative or check.
export function naturalRoll(name, text) {
  const raw = String(text ?? "");
  const death = raw.match(/^💀 death save (\d+)\b/u);
  if (death && (death[1] === "20" || death[1] === "1")) return { face: Number(death[1]), who: short(name), label: "Death save", kind: "death" };
  // The attack card's own lines: a critical hit's damage, or a miss on a 1.
  const hit = parseHitReport(raw);
  if (hit?.crit) {
    const weapon = hit.detail.match(/^with ([^,]+)/)?.[1] ?? "";
    return { face: 20, who: short(name), label: (weapon ? weapon + " · " : "") + hit.amount + " damage to " + hit.enemy, kind: "attack" };
  }
  const missed = raw.match(/^🎯 missed (.+?) with (.+?) \(natural 1\)$/u);
  if (missed) return { face: 1, who: short(name), label: missed[2] + " vs " + missed[1], kind: "attack" };
  const moment = boardMoment(name, raw);
  if (moment?.kind !== "roll" || (moment.natural !== 20 && moment.natural !== 1)) return null;
  // Only a single d20's own face counts, not "1d20: 20" on a damage roll.
  if (!new RegExp("\\((?:[^)]*, )?d20: " + moment.natural + "\\b").test(raw)) return null;
  const label = String(moment.text ?? "").trim() || "Roll";
  if (/\bdamage\b/i.test(label)) return null;
  const kind = /\b(attack|to hit)\b/i.test(raw) || /^🎲 Attack roll/u.test(raw) ? "attack"
    : /\bsave\b/i.test(label) ? "save" : /initiative/i.test(label) ? "initiative" : "check";
  // The DM's call on a check or save, when the roll had a DC: "success", "fail" or null.
  return { face: moment.natural, who: short(name), label, kind, verdict: moment.verdict ?? null };
}
// ── The dice tray ───────────────────────────────────────────────────────
// Every other roll from the app's dice tumbles on the TV: the first die's
// face (the breakdown names the rest), the total and the DM's call. A natural 20
// or 1 is left to its cinematic, a death save to its cliffhanger. Returns
// { sides, value, who, label, total, verdict } or null.
export const TRAY_SIDES = [4, 6, 8, 10, 12, 20];
export const TRAY_QUEUE = 2;
export function trayRoll(name, text) {
  const raw = String(text ?? "");
  if (/^💀 /u.test(raw) || naturalRoll(name, raw)) return null;
  const moment = boardMoment(name, raw);
  if (moment?.kind !== "roll") return null;
  // The breakdown right after the total: "(d20: 12 + 5)", "(d8: 3 + 6 + 2)".
  const found = raw.match(/: \d+ \(((?:− )?d(\d+): [^)]*)\)/u);
  if (!found) return null;
  const sides = Number(found[2]);
  if (!TRAY_SIDES.includes(sides)) return null;
  const value = Number(found[1].match(/d\d+: (\d+)/u)[1]);
  if (!(value >= 1 && value <= sides)) return null;
  return { sides, value, who: short(name), label: String(moment.text ?? "").trim() || "Roll",
    total: moment.total, verdict: moment.verdict ?? null };
}
// What the tray reads when the die lands: "17 ✓" for a made DC.
export const trayTotal = roll => String(roll.total) + (roll.verdict === "success" ? " ✓" : roll.verdict === "fail" ? " ✗" : "");

// A natural 20 that still missed its DC, a natural 1 that still made it, or a
// check or save nobody has ruled on yet gets a line that doesn't call it.
const settled = roll => roll.face === 20 ? roll.verdict === "success" : roll.verdict === "fail";
const lineKind = roll => (roll?.kind === "check" || roll?.kind === "save") && !settled(roll) ? "open" : roll?.kind;

// Our own lines, one picked per roll. {who} is the character's short name.
const LINES = {
  20: {
    attack: [
      "{who} finds the gap in the armor as if it had been waiting all night.",
      "Time slows. {who} strikes, and the whole table hears it land.",
      "{who} moves like a legend told twice: one perfect blow.",
      "Steel sings. {who} hits exactly where it hurts most.",
      "{who} doesn't aim. {who} just knows."
    ],
    save: [
      "{who} shrugs it off like it was never there.",
      "Whatever tried to take hold of {who} finds nothing to grip.",
      "{who} stands firm. Not today.",
      "The magic breaks against {who} like a wave on rock."
    ],
    death: [
      "{who} gasps awake, back on their feet against all odds!",
      "The darkness lets go. {who} rises with 1 HP and a grudge.",
      "Death blinks first. {who} is back!"
    ],
    initiative: [
      "{who} is moving before anyone else has drawn breath.",
      "{who} saw this coming a mile away.",
      "Before the first shout, {who} is already in motion."
    ],
    check: [
      "{who} makes it look effortless.",
      "Everything clicks. {who} nails it.",
      "Bards will exaggerate this one, and they won't need to.",
      "{who} pulls it off so cleanly the room goes quiet."
    ],
    open: [
      "The die lands on 20. Every eye turns to {who}.",
      "A natural 20 for {who}. Whatever happens next, it was a beautiful roll.",
      "{who} rolls the best the die has to give. Now the world answers."
    ]
  },
  1: {
    attack: [
      "{who} swings with total conviction, and hits mostly air.",
      "{who}'s weapon has other plans tonight.",
      "A heroic lunge. A less heroic stumble. {who} recovers, barely.",
      "{who} misses so badly the enemy almost feels sorry for them.",
      "Somewhere, a bard starts writing a very unflattering song about {who}."
    ],
    save: [
      "{who} braces for it, and braces wrong.",
      "It hits {who} full on. That's going to sting.",
      "{who} had one job. The magic had a better one.",
      "{who} doesn't so much resist it as welcome it in."
    ],
    death: [
      "The cold creeps closer. {who} slips further away.",
      "{who}'s breathing falters. Someone, help!",
      "A bad moment for {who}. The table holds its breath."
    ],
    initiative: [
      "{who} is still tying a bootlace when the fight starts.",
      "Everyone moves. {who} is still finding their weapon.",
      "{who} blinks, and the fight has already begun."
    ],
    check: [
      "{who} tries. The dice laugh.",
      "That did not go the way {who} pictured it.",
      "{who} commits fully to the wrong idea.",
      "Well. {who} will be hearing about this one."
    ],
    open: [
      "The die shows a 1. {who} winces.",
      "A natural 1 for {who}. The table holds its breath for what comes next.",
      "The worst face of the die stares up at {who}."
    ]
  }
};
// seed: something every screen shares (the roll's story line id).
export function cinematicLine(roll, seed = "") {
  const kind = lineKind(roll);
  const bank = LINES[roll?.face]?.[kind] ?? LINES[roll?.face]?.open;
  if (!bank) return "";
  return bank[hash(seed + ":" + roll.face + ":" + kind) % bank.length].replaceAll("{who}", roll.who || "Someone");
}
export const cinematicTitle = roll => roll?.face === 20 ? (roll.kind === "attack" ? "CRITICAL!" : "NATURAL 20!") : roll?.face === 1 ? "NATURAL 1" : "";

// The DM's one-line narration of the moment, from Claude when the host lets
// it write them (counted with the DM's tools, under the table's limits). The
// host's phone posts it as a story line under that character: "🎬 …".
export const FLOURISH = "🎬 ";
export const isFlourish = text => String(text ?? "").startsWith(FLOURISH);
export const flourishText = text => isFlourish(text) ? String(text).slice(FLOURISH.length).trim() : "";
// What Claude is told: the moment, and the scene it happens in.
export function flourishPrompt(roll, scene = "") {
  const what = roll.face === 20 ? "a natural 20" : "a natural 1";
  const plain = String(scene ?? "").replace(/^🔒 To: [^\n]*\n/u, "").replace(/\s+/g, " ").trim();
  const call = roll.verdict === "success" ? " It still succeeded." : roll.verdict === "fail" ? " It still failed." : "";
  const open = lineKind(roll) === "open" && !call ? " The DM hasn't said how it turns out: don't say whether it worked." : "";
  return ("THE MOMENT: " + roll.who + " rolled " + what + " on " + roll.label + "." + call + open
    + (plain ? "\nTHE SCENE RIGHT NOW: " + (plain.length > 420 ? plain.slice(0, 420).replace(/\s+\S*$/, "") + "…" : plain) : "")).slice(0, 600);
}
// At most this many Claude lines a table, and one every 30 seconds, so a hot
// night of dice can't run up the allowance; the built-in lines fill the rest.
export const FLOURISH_TABLE_LIMIT = 12;
export const FLOURISH_GAP = 30000;

// ── Loot reveals ────────────────────────────────────────────────────────
// A find ("🎒 found Flame Tongue: Rare. Bonus action: …"), posted under the
// character who got it by the AI DM or the DM's Give loot tool.
export function lootFound(text) {
  const match = String(text ?? "").match(/^🎒 found (.+?)(?:: (.*))?$/su);
  return match ? { item: match[1].trim(), detail: (match[2] ?? "").trim() } : null;
}
export const RARITIES = [
  { key: "coins", label: "Coins" },
  { key: "common", label: "Common" },
  { key: "uncommon", label: "Uncommon" },
  { key: "rare", label: "Rare" },
  { key: "veryrare", label: "Very rare" },
  { key: "legendary", label: "Legendary" }
];
const rarity = key => RARITIES.find(entry => entry.key === key);
// How rare a find looks: a rarity the DM wrote first ("Rare."), else a
// guess from the item (coins, a +2 weapon, a potion).
export function lootRarity(item, detail = "") {
  const said = String(detail ?? "").match(/^(legendary|very rare|rare|uncommon|common)\b/i)?.[1].toLowerCase();
  if (said) return rarity(said.replace(" ", ""));
  const text = String(item ?? "") + " " + String(detail ?? "");
  if (/^\s*[\d,]+\s*(?:gp|sp|cp|pp|gold|silver|copper|platinum)\b/i.test(String(item ?? "")) || /^(gold|silver|copper) (coins|pieces)$/i.test(String(item ?? "").trim())) return rarity("coins");
  if (/\blegendary\b|\bvorpal\b|\bholy avenger\b|(?:^|\s)\+3\b/i.test(text)) return rarity("legendary");
  if (/\bvery rare\b/i.test(text)) return rarity("veryrare");
  if (/\brare\b|(?:^|\s)\+2\b|\bflame tongue\b|\bfrost brand\b|\bbelt of .* strength\b/i.test(text)) return rarity("rare");
  if (/\buncommon\b|(?:^|\s)\+1\b|\bmagic(al)?\b|\benchanted\b|\bwand\b|\bring of\b|\bcloak of\b|\bboots of\b|\bbag of holding\b|\bamulet\b/i.test(text)) return rarity("uncommon");
  return rarity("common");
}
// The detail the Give loot tool saves: the rarity said first, so the TV and
// the sheet both show it.
export function lootDetail(key, detail = "") {
  const plain = String(detail ?? "").replace(/\s+/g, " ").trim();
  const chosen = rarity(key);
  if (!chosen || chosen.key === "coins") return plain;
  return (chosen.label + "." + (plain ? " " + plain : "")).slice(0, 200);
}

// ── The awards ceremony ─────────────────────────────────────────────────
// The awards post ("🏆 Tonight's awards" and one line each, as sessionStats
// writes them: "⚔️ Heavy Hitter: Roan (31 damage dealt)").
export const AWARDS_HEAD = "🏆 Tonight's awards";
export function parseAwards(text) {
  const lines = String(text ?? "").split("\n");
  if (lines[0]?.trim() !== AWARDS_HEAD) return null;
  return lines.slice(1).map(line => line.trim().match(/^(\S+)\s+(.+?): (.+?)(?: \((.+)\))?$/u)).filter(Boolean)
    .map(([, icon, title, name, why]) => ({ icon, title, name, why: why ?? "" }));
}
// Which awards this character won (short names match: "Roan" or "The Roan").
export const awardsFor = (awards, name) => (awards ?? []).filter(award => short(award.name).toLowerCase() === short(name).toLowerCase());

// ── The party mood meter ────────────────────────────────────────────────
// Phones tap a cheer, laugh, gasp or groan; the room read returns the last
// minute's taps ({ id, kind, seconds }) and the TV shows the reaction live.
export const MOODS = [
  { kind: "cheer", icon: "🎉", label: "Cheer" },
  { kind: "laugh", icon: "😂", label: "Laugh" },
  { kind: "gasp", icon: "😱", label: "Gasp" },
  { kind: "groan", icon: "😩", label: "Groan" }
];
export const moodIcon = kind => MOODS.find(mood => mood.kind === kind)?.icon ?? "";
// The room's reaction in the last `window` seconds: counts by kind, how many,
// a score from -1 (all groans) to 1 (all cheers), and the loudest reaction.
export function moodSummary(taps, window = 20) {
  const counts = Object.fromEntries(MOODS.map(mood => [mood.kind, 0]));
  for (const tap of Array.isArray(taps) ? taps : []) {
    if (Object.hasOwn(counts, tap?.kind) && Number(tap.seconds) <= window) counts[tap.kind] += 1;
  }
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const score = total ? (counts.cheer + counts.laugh / 2 - counts.gasp / 2 - counts.groan) / total : 0;
  const top = total ? MOODS.reduce((best, mood) => counts[mood.kind] > counts[best.kind] ? mood : best) : null;
  return { counts, total, score: Math.round(score * 100) / 100, top };
}
// What the meter reads, in words.
export function moodWord(summary) {
  if (!summary?.total) return "";
  if (summary.total >= 6 && summary.score >= 0.6) return "The table is ROARING";
  if (summary.score >= 0.25) return "The table loves it";
  if (summary.score <= -0.6 && summary.total >= 4) return "Collective agony";
  if (summary.score <= -0.25) return "The table groans";
  return summary.top ? summary.top.label + "s all round" : "";
}

// ── Spectator seats ─────────────────────────────────────────────────────
// Friends who aren't playing watch from the stands: the TV board on their
// own phone (?room=…&board=1&stands=1), a name, and four chants for a hero.
// The room read returns how many are in the stands (seen in the last two
// minutes) and the last minute's chants ({ id, character, hero, kind, by,
// seconds }), and the TV shows both. A chant never touches the game: no
// roll, no HP, no story line, and the AI DM never reads it.
export const CHANTS = [
  { kind: "go", icon: "📣", label: "Go!", line: hero => "Go, " + hero + "!" },
  { kind: "bravo", icon: "👏", label: "Bravo!", line: hero => "Bravo, " + hero + "!" },
  { kind: "lookout", icon: "😱", label: "Look out!", line: hero => "Look out, " + hero + "!" },
  { kind: "legend", icon: "🏆", label: "Legend!", line: hero => hero + " is a legend!" }
];
export const STANDS_NAME_MAX = 24;
export const cleanStandsName = name => String(name ?? "").replace(/\s+/g, " ").trim().slice(0, STANDS_NAME_MAX);
// What a chant says on the TV: "📣 Sam: Go, Roan!", or "" for one it can't read.
export function chantText(chant) {
  const kind = CHANTS.find(entry => entry.kind === chant?.kind);
  const hero = String(chant?.hero ?? "").replace(/^The /, "").trim();
  if (!kind || !hero) return "";
  const by = cleanStandsName(chant.by);
  return kind.icon + " " + (by ? by + ": " : "") + kind.line(hero);
}
export function standsLine(count) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  return n ? "👀 " + n + (n === 1 ? " fan" : " fans") + " in the stands" : "";
}
// The chants newer than `seen` and at most ten seconds old, oldest first,
// the last `max` of them (a TV that was off doesn't replay the minute).
export function newChants(chants, seen, max = 4) {
  if (seen === null || seen === undefined) return [];
  return (Array.isArray(chants) ? chants : [])
    .filter(chant => Number(chant?.id) > seen && Number(chant.seconds) <= 10 && chantText(chant))
    .sort((a, b) => Number(a.id) - Number(b.id))
    .slice(-max);
}

// ── Secret whispers ─────────────────────────────────────────────────────
// The DM's private notes ({ id, character, name, text, created }), matched
// by the character's name (an index shifts when the roster changes).
export const whisperFor = (whisper, name) => Boolean(name) && (whisper?.name ?? null) === name;
// The ones for this character newer than the last one it opened, oldest first.
export function newWhispers(whispers, name, seen = 0) {
  if (!name) return [];
  return (Array.isArray(whispers) ? whispers : [])
    .filter(whisper => whisperFor(whisper, name) && Number(whisper.id) > (Number(seen) || 0))
    .sort((a, b) => a.id - b.id);
}
// What the DM assistant is asked when the DM wants Claude to draft one.
export function whisperPrompt(name, idea = "") {
  const plain = String(idea ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
  return ("Write a secret whisper for " + String(name ?? "").replace(/^The /, "") + " only, to show on their phone and nobody else's: "
    + "two or three vivid sentences in the second person, a private vision, sensation or clue that fits the current scene. "
    + "No dice, numbers or rules, no heading, just the whisper itself." + (plain ? " The DM's idea: " + plain : "")).slice(0, 600);
}
// The assistant's answer, cleaned to send as a whisper.
export function whisperFromAnswer(answer) {
  return String(answer ?? "").replace(/\*\*?|__/g, "").replace(/\s+/g, " ").trim()
    .replace(/^(?:whisper|secret|vision)\s*:\s*/i, "").replace(/^["“]\s*|\s*["”]$/g, "").trim().slice(0, 600);
}

// ── Boss entrances ──────────────────────────────────────────────────────
// The DM's walkout for a big bad: a DM update that opens "👑 BOSS: Name —
// Title", with an optional entrance line after it. The TV plays it as a title
// card with a music sting (and reads it aloud like any update); the phones
// show it as an ordinary story update.
// ── Session planner: the DM's prep between game nights, kept on the DM's
// phone (never posted, never in the journal players read): NPCs to bring on,
// fights saved as a stock or saved enemy and a count, ready to load into the
// encounter in one tap, and free notes. No Claude call. ──
export const PLAN_NPCS = 12;
export const PLAN_FIGHTS = 8;
export const PLAN_NOTES = 3000;
// The Picked Fight monthly calendar, translated into optional adventure
// seeds. This is private DM prep, not an instruction to start or rewrite a game.
const SEASONAL_STORIES = [
  ["New Year", "The Thirteenth Chime", "At midnight, the city clock repeats its final hour and only the party remembers.",
    "Compare three promises made in the repeated hour to find the one the clock cannot keep.",
    "The clockkeeper is buying time for someone who won't survive the first sunrise.",
    "Hold off the clockwork bailiffs long enough to choose which promise to break."],
  ["Love Hurts", "Letters from the Other House", "Two feuding houses receive identical love letters, each signed by a person officially dead.",
    "Match wax seals, handwriting and delivery routes to reconstruct the letters’ real order.",
    "The dead courier staged the feud to keep both houses from honoring a dangerous wedding oath.",
    "Protect both rivals as they sign a new pact while the old oath's guardians try to separate them."],
  ["The Luck", "The Borrowed Clover", "A tavern patron wins every throw after buying a four-leaf charm. The rest of the village starts losing things.",
    "Spot the shared pattern in three unlikely accidents and bargain with the charm-maker.",
    "The charm borrows luck from tomorrow, and tomorrow is market day on a crowded bridge.",
    "Guard the bridge's support ropes while returning the borrowed luck to its owners."],
  ["April Showers", "Rain on the Wrong Roof", "Rain falls upward over one lane and leaves coded puddles on the rooftops.",
    "Use the puddle map to route water through the old floodgates.",
    "The rain is carrying a warning from a drown-prone district, not causing its danger.",
    "Hold the gate controls while flood elementals surge in, or guide them to a safe channel."],
  ["Cinco", "The Festival of Five Bells", "Five neighborhoods bring their bells to the spring festival, but the smallest bell refuses to ring.",
    "Learn a different verse from each bellkeeper and fit the verses together.",
    "The fifth bell is silent because its absent keeper is protecting a secret refuge.",
    "Keep time with four bells while escorting the fifth keeper through the festival crowd."],
  ["High Summer", "The City at Low Tide", "The year's lowest tide exposes a submerged promenade for a single afternoon.",
    "Read the route from barnacle lines and tide clocks before the causeway floods.",
    "The treasure shown on the old map is a set of evacuation records the current rulers suppressed.",
    "Load records and stranded explorers onto a ferry while reef creatures close in."],
  ["July 4th", "Sparks of the Free City", "The city marks its founding with lantern fireworks; someone has replaced the finale with a silent signal.",
    "Reconstruct a safe signal from the launch sequence in three guild ledgers.",
    "The forbidden signal is an appeal from a district left out of the city's founding pact.",
    "Hold the launch tower long enough to send the party's chosen message without endangering the crowd."],
  ["Dog Days", "The Last Cold Well", "During a relentless heat wave, the town's last cold well starts demanding riddles for water.",
    "Follow shade marks and old irrigation plans to find who can answer the well honestly.",
    "The well's guardian is conserving water for people trapped in tunnels under the market.",
    "Move sealed water casks through the tunnels while defending the route, rather than attacking the guardian."],
  ["Kickoff", "The Griffon Cup", "At the opening match of the autumn tournament, the enchanted game ball vanishes out of the arena.",
    "Rebuild the match from referee marks and witness accounts to locate a hidden passage.",
    "The apparent theft is a protest by a team that discovered the pitch is built over its hatchery.",
    "Protect the hatchery without letting the crowd spill onto the field; win by evacuating the stands."],
  ["Halloween", "The House That Answers Back", "During the lantern walk, a shuttered manor answers every knock in the voice of the person who knocked.",
    "Match masks to the shadows they cast to find a doorway that is not a reflection.",
    "The ghost blamed for the haunt is keeping a mirror creature from impersonating the town.",
    "Hold the true doorway while someone turns the mirrors to let the trapped guests out."],
  ["Thanksgiving", "An Empty Place at the Feast", "At the harvest feast, one place setting keeps moving to a different chair.",
    "Compare family recipes and the seating chart to recover a name erased from the guest list.",
    "The missing guest was banished for taking the blame for the host's mistake.",
    "Keep the banquet safe while the party gets the host and the returning guest to the same table."],
  ["Christmas", "The Bell Before Dawn", "On the eve of the winter gift feast, the town bell vanishes and wrapped gifts start walking out into the snow.",
    "Match three gift tags to the people who gave them to uncover the old bell's hidden melody.",
    "The supposedly greedy bell thief hid it because the carol would wake a frost giant. The town needs a different tune, not a culprit.",
    "Keep the lanterns lit and shield the bell-ringer from animated toy soldiers until the new carol is finished."]
].map(([theme, title, hook, puzzle, twist, combat]) => Object.freeze({ theme, title, hook, puzzle, twist, combat }));

export function seasonalStory(date = new Date()) {
  return SEASONAL_STORIES[date.getMonth()] ?? null;
}

// Add only on request. Never truncate the host's existing prep to fit a seed.
export function withSeasonalStory(notes, seed) {
  const current = String(notes ?? "");
  if (!seed) return current;
  const title = "Seasonal seed · " + seed.theme + ": " + seed.title;
  if (current.split("\n").includes(title)) return current;
  const block = [title, "Hook: " + seed.hook, "Puzzle: " + seed.puzzle, "Twist: " + seed.twist,
    "Combat objective: " + seed.combat, "Adapt to the established world and the players’ choices. Reveal the twist only through play."].join("\n");
  const next = current.trim() ? current.trimEnd() + "\n\n" + block : block;
  return next.length <= PLAN_NOTES ? next : null;
}
const planText = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max).trim();
export function cleanPlan(data) {
  const npcs = [...new Set((Array.isArray(data?.npcs) ? data.npcs : []).map(name => planText(name, 60)).filter(Boolean))].slice(-PLAN_NPCS);
  const fights = (Array.isArray(data?.fights) ? data.fights : []).map(fight => ({
    title: planText(fight?.title, 60),
    enemy: planText(fight?.enemy, 60),
    custom: fight?.custom === true,
    count: Math.max(1, Math.min(30, Math.round(Number(fight?.count) || 1)))
  })).filter(fight => fight.enemy).slice(-PLAN_FIGHTS);
  const notes = String(data?.notes ?? "").slice(0, PLAN_NOTES);
  return { npcs, fights, notes };
}
export const planEmpty = plan => !plan || (!plan.npcs?.length && !plan.fights?.length && !String(plan.notes ?? "").trim());
export const fightLabel = fight => (fight.title ? fight.title + ": " : "") + fight.count + " × " + fight.enemy;
// The plan as a block for the AI DM's adventure notes, between markers so a
// newer plan replaces the older one and the DM's own notes stay as they are.
// `known` is the journal's NPCs ({ name, where, note }), for a line each.
export const PLAN_START = "── NEXT SESSION PLAN ──";
export const PLAN_END = "── END OF PLAN ──";
export function planBlock(plan, known = []) {
  if (planEmpty(plan)) return "";
  const byName = new Map((Array.isArray(known) ? known : []).map(npc => [String(npc?.name ?? "").toLowerCase(), npc]));
  const npc = name => {
    const entry = byName.get(name.toLowerCase());
    const more = [entry?.where, entry?.note].filter(Boolean).join(": ");
    return name + (more ? " (" + more + ")" : "");
  };
  return [PLAN_START,
    plan.npcs.length ? "NPCs to feature: " + plan.npcs.map(npc).join("; ") : "",
    plan.fights.length ? "Fights ready: " + plan.fights.map(fightLabel).join("; ") : "",
    String(plan.notes ?? "").trim() ? "Notes: " + String(plan.notes).trim() : "",
    PLAN_END].filter(Boolean).join("\n");
}
// The DM's own notes are never cut to make room: the plan's block is cut
// instead (its end marker kept), and null means there's no room left at all.
export function withPlan(notes, block, max = 3000) {
  const text = String(notes ?? "");
  const start = text.indexOf(PLAN_START);
  const end = start < 0 ? -1 : text.indexOf(PLAN_END, start);
  const rest = (start < 0 ? text : text.slice(0, start) + (end < 0 ? "" : text.slice(end + PLAN_END.length))).replace(/\n{3,}/g, "\n\n").trim();
  if (!block) return rest;
  const room = max - (rest ? rest.length + 2 : 0);
  if (room < PLAN_START.length + PLAN_END.length + 40) return null;
  const fitted = block.length <= room ? block
    : block.slice(0, room - PLAN_END.length - 2).replace(/\s+\S*$/, "") + "…\n" + PLAN_END;
  return fitted + (rest ? "\n\n" + rest : "");
}

export const BOSS = "👑 BOSS: ";
const oneLine = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
export function bossScene({ name, title = "", line = "" } = {}) {
  const who = oneLine(name, 60);
  if (!who) return "";
  const called = oneLine(title, 80);
  const said = String(line ?? "").replace(/[ \t]+/g, " ").trim().slice(0, 600);
  return BOSS + who + (called ? " — " + called : "") + (said ? "\n" + said : "");
}
export function parseBoss(text) {
  const raw = String(text ?? "");
  if (!raw.startsWith(BOSS)) return null;
  const [first, ...rest] = raw.split("\n");
  const [name, ...title] = first.slice(BOSS.length).split(" — ");
  if (!name.trim()) return null;
  return { name: name.trim(), title: title.join(" — ").trim(), line: rest.join("\n").trim() };
}
// Enemies in the fight that look like a boss: legendary actions, a lair or a
// second phase. Numbered copies ("Ogre 2") count once, by their base name.
export function bossCandidates(enemies) {
  const seen = new Set();
  return (Array.isArray(enemies) ? enemies : [])
    .filter(enemy => Number(enemy?.legendary) > 0 || (Array.isArray(enemy?.lair) && enemy.lair.length) || String(enemy?.phase ?? "").trim())
    .map(enemy => ({ id: enemy.id, name: String(enemy.name ?? "").replace(/ \d+$/, "").trim() }))
    .filter(enemy => enemy.name && !seen.has(enemy.name) && seen.add(enemy.name));
}
// Our own titles for a boss with no title given, one picked by the name so
// every screen and every replay says the same.
const BOSS_TITLES = [
  "Terror of the Deep Roads", "The One Who Was Promised Nothing", "Breaker of Oaths", "The Hunger Below",
  "Last Light's End", "Keeper of the Black Gate", "The Unbroken", "Scourge of Three Kingdoms",
  "The Smiling Dark", "Herald of the Long Night", "Whose Name Is Whispered", "The Crown Without a King"
];
export const bossTitle = (name, salt = 0) => BOSS_TITLES[(hash(String(name ?? "").toLowerCase()) + salt) % BOSS_TITLES.length];

// ── Death save drama ────────────────────────────────────────────────────
// A death save as the player's phone posts it ("💀 death save 14: success
// (2 ✓ / 1 ✗)", "… 20: natural 20 — back up with 1 HP!", "… fails — dead",
// "… succeeds — stable"). outcome: success, failure, revived, stable or dead.
// successes and failures are the counts after the roll (null when the post
// doesn't say).
export function parseDeathSave(text) {
  const match = String(text ?? "").match(/^💀 death save (\d+): (.+)$/u);
  if (!match) return null;
  const roll = Number(match[1]);
  const summary = match[2];
  const counts = summary.match(/\((\d) ✓ \/ (\d) ✗\)/u);
  if (/back up with 1 HP/i.test(summary)) return { roll, outcome: "revived", successes: 0, failures: 0 };
  if (/— dead$/u.test(summary)) return { roll, outcome: "dead", successes: null, failures: 3 };
  if (/— stable$/u.test(summary)) return { roll, outcome: "stable", successes: 3, failures: null };
  const outcome = roll >= 10 ? "success" : "failure";
  return { roll, outcome, successes: counts ? Number(counts[1]) : null, failures: counts ? Number(counts[2]) : null };
}
// What the TV calls each outcome.
export const DEATH_WORDS = { success: "SUCCESS", failure: "FAILURE", revived: "BACK ON THEIR FEET!", stable: "STABLE", dead: "FALLEN" };
// The party members dying right now: at 0 HP or below, neither stable (three
// successes) nor dead (three failures). counts: { name: { successes, failures } }.
export function dyingNow(party, hp, counts = {}) {
  return (Array.isArray(party) ? party : []).flatMap(member => {
    const record = hp?.[member?.name];
    if (!record || !Number.isFinite(Number(record.hp)) || Number(record.hp) > 0 || !(Number(record.max) > 0)) return [];
    const { successes = 0, failures = 0 } = counts[member.name] ?? {};
    return successes >= 3 || failures >= 3 ? [] : [{ name: member.name, successes, failures }];
  });
}
// The heartbeat's pace: faster with each failure (beats a minute).
export const heartRate = failures => [64, 84, 112][Math.max(0, Math.min(2, Number(failures) || 0))];
// The saves before this roll, worked back from the counts it posted (null
// when the post doesn't say, as for a natural 20 or a final roll).
export function deathBefore(save) {
  if (!save || save.successes == null || save.failures == null || !["success", "failure"].includes(save.outcome)) return null;
  return save.outcome === "success"
    ? { successes: Math.max(0, save.successes - 1), failures: save.failures }
    : { successes: save.successes, failures: Math.max(0, save.failures - (save.roll === 1 ? 2 : 1)) };
}

// ── The haggling merchant ───────────────────────────────────────────────
// The DM opens a stall; a player makes their pitch and rolls Charisma
// (Persuasion, Deception, Intimidation); the app moves the price by the roll
// against the merchant's stubbornness, and the merchant answers in their own
// voice (Claude when the host lets it, else a built-in line). Each line is a
// DM update ("🛒 Name: "…" (Item: 95 gp)") so the TV shows the price tag
// and reads it aloud, the NPC voice picked from the merchant's name.
export const MERCHANT = "🛒 ";
export const MERCHANT_MOODS = [
  { key: "gruff", label: "Gruff and stubborn", dc: 15 },
  { key: "sly", label: "Sly and silver-tongued", dc: 14 },
  { key: "grand", label: "Grand and haughty", dc: 16 },
  { key: "jolly", label: "Jolly and chatty", dc: 12 },
  { key: "nervous", label: "Nervous and eager to sell", dc: 10 }
];
export const merchantMood = key => MERCHANT_MOODS.find(mood => mood.key === key) ?? MERCHANT_MOODS[0];
const MERCHANT_NAMES = ["Grimble Featherwick", "Old Mother Hesk", "Tobias Quill", "Zara of the Nine Bazaars", "Brundle Ironpurse", "Madame Ossory", "Pip Copperkettle", "Vasko the Fair"];
export const merchantName = (salt = 0) => MERCHANT_NAMES[((Number(salt) || 0) % MERCHANT_NAMES.length + MERCHANT_NAMES.length) % MERCHANT_NAMES.length];
// A deal: { list, price, patience }. A merchant puts up with three bad
// pitches; after that the price is final.
export const PATIENCE = 3;
export const newDeal = list => ({ list: Math.max(1, Math.round(Number(list) || 1)), price: Math.max(1, Math.round(Number(list) || 1)), patience: PATIENCE });
// One round of haggling. total: the Charisma roll's total; natural: its d20.
// Returns the new deal and step: big, small, hold, up or final. The price
// never goes under 60% of the list price or over 125% of it.
export function haggle(deal, total, natural, dc) {
  const list = Math.max(1, Number(deal?.list) || 1);
  const price = Math.max(1, Number(deal?.price) || list);
  const patience = Number.isFinite(Number(deal?.patience)) ? Number(deal.patience) : PATIENCE;
  if (patience <= 0) return { deal: { list, price, patience: 0 }, step: "final" };
  const floor = Math.ceil(list * 0.6);
  const ceiling = Math.ceil(list * 1.25);
  const roll = Number(total) || 0;
  const target = Number(dc) || 15;
  let change = 0;
  let lost = 0;
  if (natural === 20) change = -0.25;
  else if (natural === 1) { change = 0.1; lost = 1; }
  else if (roll >= target + 5) change = -0.15;
  else if (roll >= target) change = -0.08;
  else if (roll >= target - 4) change = 0;
  else { change = 0.05; lost = 1; }
  const moved = Math.max(floor, Math.min(ceiling, Math.round(price + change * list)));
  const left = patience - lost;
  const step = left <= 0 ? "final" : moved < price ? (price - moved >= list * 0.12 ? "big" : "small") : moved > price ? "up" : "hold";
  return { deal: { list, price: moved, patience: Math.max(0, left) }, step };
}
export const gp = amount => Math.round(Number(amount) || 0).toLocaleString("en-US") + " gp";
// Our own lines, one picked per round. {price} and {item}.
const MERCHANT_LINES = {
  open: ["Ah, a discerning eye! The {item}, yours for {price}.", "You won't find another {item} this side of the mountains. {price}, and I'm robbing myself.", "Looking at the {item}? {price}. A bargain, truly."],
  big: ["You drive a hard bargain, friend. Fine! {price}, and not a copper less.", "Gods above, you'll ruin me. {price} for the {item}.", "I like you, so I'll pretend I didn't hear that. {price}."],
  small: ["Hmm. For you, {price}. But only because I'm in a good mood.", "Very well, very well. {price}.", "A little off, then. {price}."],
  hold: ["Nice try. Still {price}.", "I've heard better pitches from a goat. {price}.", "The price is the price: {price}."],
  up: ["Insulting! Now it's {price}.", "Was that meant to charm me? {price}, and mind your manners.", "For that, the price goes up. {price}."],
  final: ["Enough haggling. {price}, take it or leave it.", "My final word: {price}.", "No more of this. {price}, or be on your way."]
};
export function merchantLine(step, item, price, seed = "") {
  const bank = MERCHANT_LINES[step] ?? MERCHANT_LINES.hold;
  return bank[hash(seed + ":" + step) % bank.length].replaceAll("{price}", gp(price)).replaceAll("{item}", String(item ?? "wares"));
}
// What Claude is told for the merchant's line.
export function merchantPrompt({ name, mood, item, before, after, step, who = "", said = "" }) {
  const how = { open: "The stall has just opened: greet the customer and name the price.", big: "The haggle went very well for the player.", small: "The haggle went a little well for the player.", hold: "The haggle didn't move the merchant.", up: "The player's pitch offended the merchant.", final: "The merchant has had enough: this is the final price." }[step] ?? "";
  const plain = String(said ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  return ("THE MERCHANT: " + String(name ?? "").slice(0, 60) + ", " + merchantMood(mood).label.toLowerCase() + ".\nTHE ITEM: " + String(item ?? "").slice(0, 60)
    + (step === "open" ? "" : "\nTHE OLD PRICE: " + gp(before)) + "\nTHE NEW PRICE: " + gp(after)
    + (who ? "\nTHE CUSTOMER: " + String(who).replace(/^The /, "").slice(0, 40) + (plain ? ", who says: " + plain : "") : "") + "\n" + how).slice(0, 600);
}
// The update: the merchant's words and the price tag.
export function merchantScene(name, line, item, price) {
  const said = String(line ?? "").replace(/["“”]/g, "").replace(/\s+/g, " ").trim().slice(0, 300);
  return MERCHANT + String(name ?? "").replace(/\s+/g, " ").trim().slice(0, 60) + ": \"" + said + "\" (" + String(item ?? "").replace(/[():]/g, "").trim().slice(0, 60) + ": " + gp(price) + ")";
}
export const dealScene = (who, item, name, price) => MERCHANT + "Deal! " + String(who ?? "").replace(/^The /, "") + " buys the " + String(item ?? "").replace(/[():]/g, "").trim().slice(0, 60) + " from " + String(name ?? "").trim().slice(0, 60) + " for " + gp(price) + ".";
// A merchant's update read back: { kind: "offer", name, line, item, price }
// or { kind: "deal", who, item, name, price }.
export function parseMerchant(text) {
  const raw = String(text ?? "");
  if (!raw.startsWith(MERCHANT)) return null;
  const amount = value => Number(String(value).replace(/,/g, ""));
  const deal = raw.match(/^🛒 Deal! (.+?) buys the (.+?) from (.+?) for ([\d,]+) gp\.$/u);
  if (deal) return { kind: "deal", who: deal[1], item: deal[2], name: deal[3], price: amount(deal[4]) };
  const offer = raw.match(/^🛒 (.+?): "(.*)" \((.+): ([\d,]+) gp\)$/su);
  return offer ? { kind: "offer", name: offer[1], line: offer[2], item: offer[3], price: amount(offer[4]) } : null;
}
// The haggler's Charisma roll from the story: the newest Persuasion,
// Deception, Intimidation or Charisma roll by that character within `window`.
// Returns { total, natural } or null.
export function haggleRoll(actions, name, now = Date.now(), window = 180000) {
  const rolls = (Array.isArray(actions) ? actions : [])
    .filter(action => action?.name === name && now - Number(action.created) <= window)
    .map(action => String(action.text).match(/^🎲 (?:[^:]*\b(?:Persuasion|Deception|Intimidation|Charisma|Cha)\b[^:]*): (-?\d+) \(d20: (\d+)/iu))
    .filter(Boolean);
  const last = rolls.at(-1);
  return last ? { total: Number(last[1]), natural: Number(last[2]) } : null;
}
// At most this many Claude lines a table; the built-in lines cover the rest.
export const MERCHANT_TABLE_LIMIT = 30;

// ── Talk to an NPC ──────────────────────────────────────────────────────
// A player talks to an NPC out loud (the host's phone hears it, or the DM
// types it); the NPC's answer is posted as an update ("🗣️ Mira answers Roan:
// "…""), so the TV reads it in Mira's own voice and the story keeps it. The
// talk so far stays on the host's phone, a few exchanges per NPC.
export const NPC_TALK = "🗣️ ";
export const NPC_TABLE_LIMIT = 40;
export const NPC_KEEP = 6; // exchanges remembered per NPC
const npcClean = (value, max) => String(value ?? "").replace(/["“”]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
const npcWho = name => npcClean(name, 40).replace(/^The /, "");
// What Claude is told: who the NPC is, what the journal knows of them, the
// scene, the last lines of this talk (the oldest dropped first to fit) and
// what the player just said. At most 1500 characters.
export function npcPrompt({ name, who = "", known = "", scene = "", talk = [], speaker = "", said = "" }) {
  const head = "THE NPC: " + npcClean(name, 60) + (npcClean(who, 160) ? ", " + npcClean(who, 160) : "")
    + (npcClean(known, 240) ? "\nWHAT THE PARTY KNOWS OF THEM: " + npcClean(known, 240) : "")
    + (npcClean(scene, 400) ? "\nTHE SCENE: " + npcClean(scene, 400) : "");
  const now = "\nNOW " + (npcWho(speaker) || "A PLAYER").toUpperCase() + " SAYS: " + npcClean(said, 300);
  const lines = (Array.isArray(talk) ? talk : []).slice(-NPC_KEEP * 2).map(entry => npcWho(entry?.who) + ": " + npcClean(entry?.said, 160)).filter(line => !/^: /.test(line));
  while (lines.length && (head + "\nEARLIER IN THIS TALK:\n" + lines.join("\n") + now).length > 1500) lines.shift();
  return (head + (lines.length ? "\nEARLIER IN THIS TALK:\n" + lines.join("\n") : "") + now).slice(0, 1500);
}
// The update: the NPC's words in quotes, after who they're answering.
export function npcScene(name, speaker, line) {
  const npc = npcClean(name, 60).replace(/[:]/g, "");
  const to = npcWho(speaker).replace(/[:]/g, "");
  return NPC_TALK + npc + (to ? " answers " + to : "") + ": \"" + npcClean(line, 320) + "\"";
}
// An NPC's update read back: { name, speaker, line } or null.
export function parseNpcTalk(text) {
  const found = String(text ?? "").match(/^🗣️ (.+?)(?: answers (.+?))?: "(.*)"$/su);
  return found ? { name: found[1], speaker: found[2] ?? "", line: found[3] } : null;
}
// The talk with one more exchange, keeping the newest NPC_KEEP.
export function npcTalkAdd(talk, speaker, said, name, line) {
  const next = [...(Array.isArray(talk) ? talk : []), { who: npcWho(speaker) || "A player", said: npcClean(said, 300) }, { who: npcClean(name, 60), said: npcClean(line, 320) }];
  return next.slice(-NPC_KEEP * 2);
}

// ── Riddle doors ────────────────────────────────────────────────────────
// The DM posts a riddle ("🚪 Riddle: …", with how often a hint comes); the
// host's phone posts each hint when it's due ("🚪 Hint 2: …"), and the end
// ("🚪 Solved: answer" or "🚪 The answer was: answer"). The TV shows the
// riddle, the hints so far and a countdown, and opens the door when it's solved.
export const RIDDLE = "🚪 Riddle: ";
export const HINT_GAPS = [0, 1, 2, 3]; // minutes between hints (0: the DM gives them)
export function riddleScene(riddle, every = 2) {
  const text = String(riddle ?? "").replace(/[ \t]+/g, " ").trim().slice(0, 500);
  const minutes = HINT_GAPS.includes(Number(every)) ? Number(every) : 2;
  return text ? RIDDLE + text + "\n(" + (minutes ? "A hint every " + minutes + " minute" + (minutes > 1 ? "s" : "") : "Hints from the DM") + ")" : "";
}
export const hintScene = (number, hint) => "🚪 Hint " + number + ": " + String(hint ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
export const solvedScene = (answer, solved = true) => (solved ? "🚪 Solved: " : "🚪 The answer was: ") + String(answer ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
// The riddle in play from the scenes (oldest first): { id, riddle, every,
// created, hints: [..], lastAt, solved: true|false|null, answer }. null when
// the newest riddle-door update isn't among the latest few, so an old riddle
// doesn't come back.
export function riddleNow(scenes, text = scene => scene.text) {
  const list = Array.isArray(scenes) ? scenes : [];
  let start = -1;
  for (let index = list.length - 1; index >= 0 && index >= list.length - 12; index--) {
    if (String(text(list[index])).startsWith(RIDDLE)) { start = index; break; }
  }
  if (start < 0) return null;
  const first = String(text(list[start]));
  const body = first.slice(RIDDLE.length);
  const every = Number(body.match(/\n\(A hint every (\d) minutes?\)$/)?.[1] ?? 0);
  const riddle = { id: list[start].id, riddle: body.replace(/\n\((?:A hint every \d minutes?|Hints from the DM)\)$/, "").trim(), every, created: Number(list[start].created) || 0, hints: [], lastAt: Number(list[start].created) || 0, solved: null, answer: "" };
  for (const scene of list.slice(start + 1)) {
    const line = String(text(scene));
    const hint = line.match(/^🚪 Hint \d+: (.+)$/su);
    const end = line.match(/^🚪 (Solved|The answer was): (.+)$/u);
    if (hint) { riddle.hints.push(hint[1].trim()); riddle.lastAt = Number(scene.created) || riddle.lastAt; }
    else if (end) { riddle.solved = end[1] === "Solved"; riddle.answer = end[2].trim(); }
  }
  return riddle;
}
// Our own riddles for when Claude is off, each with three hints.
export const RIDDLES = [
  { riddle: "I have a mouth but never eat,\nI have a bed but never sleep,\nI run for leagues but have no feet.\nWhat am I?", answer: "A river", hints: ["You'd cross me with a bridge or a boat.", "I start in the mountains and end in the sea.", "Fish call me home."] },
  { riddle: "The more of me you take,\nthe more you leave behind.\nWhat am I?", answer: "Footsteps", hints: ["You're making them right now, walking to this door.", "Trackers follow them.", "Mud and snow show them best."] },
  { riddle: "I am always ahead of you,\nbut you will never catch me.\nWhat am I?", answer: "Tomorrow", hints: ["Wait a little and I'll still be waiting.", "Every night you think you'll reach me.", "Yesterday was once me."] },
  { riddle: "Feed me and I live,\ngive me drink and I die.\nWhat am I?", answer: "Fire", hints: ["Wizards are fond of throwing me.", "I am hungriest for dry wood.", "A bucket of water is my end."] },
  { riddle: "I have keys but open no locks,\nI have space but hold no room,\nyou can enter, but never go inside.\nWhat am I?", answer: "A keyboard", hints: ["The gnomes of the artificers' guild tap at me all day.", "Letters live on my back.", "Press me and words appear."] },
  { riddle: "I speak without a mouth\nand hear without ears.\nI have no body, but I come alive in caves.\nWhat am I?", answer: "An echo", hints: ["Shout into this hall and you'll meet me.", "I only ever repeat you.", "Mountains give me back to you."] },
  { riddle: "I can be cracked, made, told and played.\nWhat am I?", answer: "A joke", hints: ["Bards and jesters keep me ready.", "When I'm good, you laugh.", "A pun is my smallest cousin."] },
  { riddle: "I fall but never break,\nI break but never fall.\nWe are two. Name us both.", answer: "Night and day", hints: ["Look to the sky.", "One of us falls each evening.", "The other breaks each morning, at dawn."] },
  { riddle: "The one who makes me sells me.\nThe one who buys me never uses me.\nThe one who uses me never knows.\nWhat am I?", answer: "A coffin", hints: ["A gloomy trade, but someone must do it.", "Gravediggers know me well.", "The undead climb out of me."] },
  { riddle: "What has roots no one sees,\nis taller than trees,\nup, up it goes,\nand yet never grows?", answer: "A mountain", hints: ["Dwarves carve their halls inside me.", "Snow sits on my head all year.", "You'd climb me, not chop me."] }
];
export const builtInRiddle = (salt = 0) => RIDDLES[((Number(salt) || 0) % RIDDLES.length + RIDDLES.length) % RIDDLES.length];
// What Claude is told when the DM asks for a riddle.
export const riddlePrompt = (idea = "") => ("A riddle the party must answer now, fitting the current scene." + (String(idea ?? "").trim() ? " The DM adds: " + String(idea).replace(/\s+/g, " ").trim().slice(0, 400) : "")).slice(0, 600);

// ── The bard's ballad ───────────────────────────────────────────────────
// A short song about the night, posted as "🎶 Title" and its lines; the TV
// shows it line by line while it's read aloud in the narrator's voice.
export const BALLAD = "🎶 ";
export function balladScene(title, lines) {
  const verse = (Array.isArray(lines) ? lines : String(lines ?? "").split("\n")).map(line => String(line).replace(/[ \t]+/g, " ").trim()).filter(Boolean).slice(0, 20);
  if (!verse.length) return "";
  return (BALLAD + (String(title ?? "").replace(/\s+/g, " ").trim().slice(0, 80) || "The Ballad of Tonight") + "\n" + verse.join("\n")).slice(0, 1500);
}
export function parseBallad(text) {
  const raw = String(text ?? "");
  if (!raw.startsWith(BALLAD)) return null;
  const [first, ...rest] = raw.split("\n");
  const lines = rest.map(line => line.trim()).filter(Boolean);
  return lines.length ? { title: first.slice(BALLAD.length).trim(), lines } : null;
}
// What Claude is told: the awards the app counted, as a nudge.
export function balladPrompt(awards = [], idea = "") {
  const list = (Array.isArray(awards) ? awards : []).map(award => String(award?.text ?? award ?? "").replace(/\s+/g, " ").trim()).filter(Boolean).join("; ");
  return ("Write tonight's ballad." + (list ? " Tonight's awards from the app: " + list + "." : "") + (String(idea ?? "").trim() ? " The DM adds: " + String(idea).trim() : "")).slice(0, 600);
}
// A ballad from the night's awards, for when Claude is off. awards: the
// stats' awards ({ text } lines like "⚔️ Heavy Hitter: Roan (31 damage dealt)").
export function builtInBallad(title, names, awards = []) {
  const heroes = (Array.isArray(names) ? names : []).map(name => String(name).replace(/^The /, "")).filter(Boolean);
  const parsed = parseAwards(AWARDS_HEAD + "\n" + (Array.isArray(awards) ? awards : []).map(award => award?.text ?? award).join("\n")) ?? [];
  const lines = ["Gather round and hear the tale the dice told us tonight,", "Of " + (heroes.length > 1 ? heroes.slice(0, -1).join(", ") + " and " + heroes.at(-1) : heroes[0] ?? "our heroes") + ", who stood up to the fight."];
  for (const award of parsed.slice(0, 6)) lines.push("Sing of " + award.name + ", crowned " + award.title + (award.why ? " for " + award.why : "") + ",");
  if (parsed.length) lines.push("And let the bards argue which deed shone the most.");
  lines.push("So raise your cups and roll once more, the night is nearly through,", "The story isn't over yet: next time, it's up to you.");
  return { title: "The Ballad of " + (String(title ?? "").trim() || "Tonight"), lines };
}

// ── Inspiration votes ───────────────────────────────────────────────────
// The DM opens a vote ("⭐ Inspiration vote: …"), every phone votes for
// someone else at the table, and the DM closes it: the most votes earn 5e
// Inspiration (advantage on one roll), ties all earn it. A vote is a story
// post by the voter's character tagged with the vote's update id, so the
// newest ballot per voter counts; the app hides ballots from the story and
// the AI DM doesn't answer them. Using it is "⭐ Uses Inspiration …".
export const INSPIRE = "⭐ ";
export const VOTE_OPEN = "⭐ Inspiration vote: ";
export const VOTE_BALLOT = "⭐ Vote: ";
export const INSPIRE_WON = "⭐ Inspiration: ";
export const INSPIRE_USED = "⭐ Uses Inspiration";
export const isInspirePost = text => String(text ?? "").startsWith(INSPIRE);
const voteClean = text => String(text ?? "").replace(/\s+/g, " ").trim();
export const voteScene = (question = "") => VOTE_OPEN + (voteClean(question).slice(0, 120) || "who had the best moment?") + " Vote on your phone.";
export const voteBallot = (name, round) => VOTE_BALLOT + voteClean(name).slice(0, 60) + " · vote " + String(round ?? "");
export function parseBallot(text) {
  const match = String(text ?? "").match(/^⭐ Vote: (.+) · vote (\S+)$/u);
  return match ? { name: match[1], round: match[2] } : null;
}
const sameName = (a, b) => short(a).toLowerCase() === short(b).toLowerCase();
// The newest ballot per voter for one vote: Map(voter → name voted for).
// Votes for yourself or for someone not in names don't count.
export function ballots(actions, round, names = []) {
  const votes = new Map();
  for (const action of [...(actions ?? [])].sort((a, b) => Number(a.id) - Number(b.id))) {
    const ballot = parseBallot(action.text);
    if (!ballot || ballot.round !== String(round)) continue;
    const target = names.find(name => sameName(name, ballot.name));
    if (!target || sameName(target, action.name)) continue;
    votes.set(action.name, target);
  }
  return votes;
}
// The vote in play: the newest vote update and whether a result came after
// it. Returns null, or { round, question, open, votes (Map), counts
// [{ name, votes }] most first, leaders [names], top }.
export function voteNow(scenes, actions, names = []) {
  const list = scenes ?? [];
  let index = -1;
  for (let i = list.length - 1; i >= 0; i--) if (String(list[i].text).startsWith(VOTE_OPEN)) { index = i; break; }
  if (index < 0) return null;
  const opened = list[index];
  const open = !list.slice(index + 1).some(scene => String(scene.text).startsWith(INSPIRE_WON));
  const votes = ballots(actions, opened.id, names);
  const tally = new Map(names.map(name => [name, 0]));
  for (const target of votes.values()) tally.set(target, (tally.get(target) ?? 0) + 1);
  const counts = [...tally].map(([name, count]) => ({ name, votes: count })).sort((a, b) => b.votes - a.votes);
  const top = counts[0]?.votes ?? 0;
  const question = String(opened.text).slice(VOTE_OPEN.length).replace(/ Vote on your phone\.$/, "").trim();
  return { round: String(opened.id), question, open, votes, counts, top, leaders: top ? counts.filter(entry => entry.votes === top).map(entry => entry.name) : [] };
}
const joinNames = list => list.length > 1 ? list.slice(0, -1).join(", ") + " and " + list.at(-1) : list[0] ?? "";
export function voteResultScene(leaders = [], top = 0) {
  const names = leaders.map(short).filter(Boolean);
  if (!names.length) return INSPIRE_WON + "no votes came in, so nobody earns it this time.";
  const votes = top + " vote" + (top === 1 ? "" : "s");
  return INSPIRE_WON + (names.length > 1
    ? "Tie! " + joinNames(names) + " each earn Inspiration (" + votes + " each): advantage on one roll of their choice."
    : names[0] + " earns Inspiration (" + votes + "): advantage on one roll of their choice.");
}
// Who a result update names, out of the party.
export function inspirationWinners(text, names = []) {
  const raw = String(text ?? "");
  if (!raw.startsWith(INSPIRE_WON)) return [];
  const head = raw.slice(INSPIRE_WON.length).split(/ each earn | earns /)[0];
  if (head === raw.slice(INSPIRE_WON.length)) return [];
  return names.filter(name => new RegExp("(^|[\\s,!])" + short(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?=$|[\\s,])", "i").test(head));
}
// tag: a few letters this device picks, so two devices spending the same
// award can tell whose use came first (inspirationSpender). The story shows
// the line without it (inspireShown).
export const useInspiration = (what = "", tag = "") => INSPIRE_USED + " for advantage" + (voteClean(what) ? " on " + voteClean(what).slice(0, 40) : "") + "."
  + (/^[a-z0-9]{4,12}$/.test(tag) ? " · use " + tag : "");
const USE_TAG = / · use ([a-z0-9]{4,12})$/;
export const inspireShown = text => String(text ?? "").startsWith(INSPIRE_USED) ? String(text).replace(USE_TAG, "") : stripFeatRound(text);
// Which use spent the latest award: the first use (by post id) after it.
// Returns { tag, id } or null. A second device that posted a use for the same
// award comes after it, so it gets no advantage.
export function inspirationSpender(scenes, actions, name, names = [name]) {
  if (!name) return null;
  const won = Math.max(0, ...(scenes ?? []).filter(scene => inspirationWinners(scene.text, names).some(winner => sameName(winner, name))).map(scene => Number(scene.created) || 0));
  if (!won) return null;
  const first = (actions ?? []).filter(action => sameName(action.name, name) && String(action.text).startsWith(INSPIRE_USED) && (Number(action.created) || 0) > won)
    .sort((a, b) => Number(a.id) - Number(b.id))[0];
  return first ? { id: first.id, tag: String(first.text).match(USE_TAG)?.[1] ?? "" } : null;
}
// Whether this character holds Inspiration now: won after they last used it.
// (5e: you have it or you don't; a second win doesn't stack.)
export function inspirationHeld(scenes, actions, name, names = [name]) {
  if (!name) return false;
  const won = Math.max(0, ...(scenes ?? []).filter(scene => inspirationWinners(scene.text, names).some(winner => sameName(winner, name))).map(scene => Number(scene.created) || 0));
  if (!won) return false;
  const used = Math.max(0, ...(actions ?? []).filter(action => sameName(action.name, name) && String(action.text).startsWith(INSPIRE_USED)).map(action => Number(action.created) || 0));
  return won > used;
}

// ── Tavern games ────────────────────────────────────────────────────────
// Between scenes the DM opens a game on the TV ("🍺 Tavern game: Arm
// wrestling, 10 gp a head. Play on your phone."). Each phone plays once: arm
// wrestling is an Athletics check, the drinking contest a Constitution save,
// and liar's dice a bluff (five dice in a cup only that phone sees, a claim,
// and a Deception roll to sell it). The entry is a story post under the
// character tagged with the game's update id; the first one per character
// counts. The TV shows the game, the pot and every score. At last call the
// DM's phone posts the result, and each player's win or loss as "🍺 wins 20
// gp at arm wrestling" / "🍺 loses 10 gp at arm wrestling", an inventory
// request the host's phone puts on the sheet once. No Claude call and no
// database change; the AI DM doesn't answer these posts.
export const TAVERN = "🍺 ";
export const TAVERN_OPEN = "🍺 Tavern game: ";
export const TAVERN_CALL = "🍺 Last call: ";
export const TAVERN_STAKE_MAX = 50;
export const TAVERN_GAMES = [
  { key: "arm", name: "Arm wrestling", icon: "💪", verb: "Grip and pull", ask: { kind: "skill", skill: "Athletics", ability: "STR", roll: "Athletics" },
    how: "Everyone rolls Athletics. The strongest arm takes the pot." },
  { key: "drink", name: "Drinking contest", icon: "🍻", verb: "Down a tankard", ask: { kind: "save", ability: "CON", roll: "Constitution save" },
    how: "Everyone rolls a Constitution save. The last one standing takes the pot." },
  { key: "liar", name: "Liar's dice", icon: "🎲", verb: "Shake the cup", ask: { kind: "skill", skill: "Deception", ability: "CHA", roll: "Deception" },
    how: "Shake five dice only you can see, then claim how many of a kind you have. Claim more than you've got and your Deception has to sell it. The best claim the table believes takes the pot." }
];
export const tavernGame = key => TAVERN_GAMES.find(game => game.key === key) ?? null;
const tavernGameNamed = name => TAVERN_GAMES.find(game => game.name.toLowerCase() === String(name ?? "").trim().toLowerCase()) ?? null;
export const tavernStake = value => Math.max(0, Math.min(TAVERN_STAKE_MAX, Math.round(Number(value) || 0)));
export const tavernScene = (key, stake = 0) => {
  const game = tavernGame(key) ?? TAVERN_GAMES[0];
  const gold = tavernStake(stake);
  return TAVERN_OPEN + game.name + ", " + (gold ? gold + " gp a head" : "for bragging rights") + ". Play on your phone.";
};
export function parseTavernScene(text) {
  const match = String(text ?? "").match(/^🍺 Tavern game: (.+?), (?:(\d+) gp a head|for bragging rights)\. Play on your phone\.$/u);
  const game = match ? tavernGameNamed(match[1]) : null;
  return game ? { game, stake: tavernStake(match[2] ?? 0) } : null;
}
export const isTavernPost = text => String(text ?? "").startsWith(TAVERN);

// Liar's dice: five d6 in the cup. The best hand is the most of one face (the
// higher face on a tie). A claim is a count of that face, 1 to 5.
export const NUMBER_WORDS = ["", "one", "two", "three", "four", "five"];
export function cupHand(dice) {
  const cup = (Array.isArray(dice) ? dice : []).map(Number).filter(face => Number.isInteger(face) && face >= 1 && face <= 6).slice(0, 5);
  let face = 0;
  let count = 0;
  for (let value = 6; value >= 1; value--) {
    const n = cup.filter(die => die === value).length;
    if (n > count) { face = value; count = n; }
  }
  return { face, count };
}
// The Deception roll a bluff needs: 10, and 3 more for every die over the truth.
export const bluffDc = over => 10 + 3 * Math.max(0, Number(over) || 0);
// Settles a claim. A natural 20 always sells it and a natural 1 never sells a
// bluff. Returns { score, caught, over }.
export function judgeClaim(claim, truth, total, natural) {
  const said = Math.max(1, Math.min(5, Math.round(Number(claim) || 1)));
  const over = Math.max(0, said - (Number(truth) || 0));
  if (!over) return { score: said, caught: false, over };
  const sold = natural === 20 || (natural !== 1 && Number(total) >= bluffDc(over));
  return { score: sold ? said : 0, caught: !sold, over };
}
const plural = (count, face) => NUMBER_WORDS[count] + " " + face + (count === 1 ? "" : "s");
// The entry post. For arm wrestling and the drinking contest: the roll's
// total and d20. For liar's dice: the claim, whether the table bought it, and
// the Deception roll.
export function tavernEntry(key, round, result) {
  const game = tavernGame(key) ?? TAVERN_GAMES[0];
  const tag = " · game " + String(round ?? "");
  const total = Math.round(Number(result?.total) || 0);
  const natural = Math.round(Number(result?.natural) || 0);
  if (game.key !== "liar") return TAVERN + game.name + ": " + total + " (d20: " + natural + ")" + tag;
  const claim = Math.max(1, Math.min(5, Math.round(Number(result?.claim) || 1)));
  const face = Math.max(1, Math.min(6, Math.round(Number(result?.face) || 6)));
  const caught = Boolean(result?.caught);
  return TAVERN + game.name + ": claims " + plural(claim, face) + ", " + (caught ? "caught bluffing" : "believed") + ": " + (caught ? 0 : claim)
    + " (Deception " + total + ", d20: " + natural + ")" + tag;
}
export function parseTavernEntry(text) {
  const raw = String(text ?? "");
  const liar = raw.match(/^🍺 Liar's dice: claims (\w+) (\d)s?, (believed|caught bluffing): (\d) \(Deception (-?\d+), d20: (\d+)\) · game (\S+)$/u);
  if (liar) return { game: tavernGame("liar"), score: Number(liar[4]), claim: NUMBER_WORDS.indexOf(liar[1]), face: Number(liar[2]), caught: liar[3] !== "believed", total: Number(liar[5]), natural: Number(liar[6]), round: liar[7] };
  const plain = raw.match(/^🍺 (.+?): (-?\d+) \(d20: (\d+)\) · game (\S+)$/u);
  const game = plain ? tavernGameNamed(plain[1]) : null;
  return game && game.key !== "liar" ? { game, score: Number(plain[2]), total: Number(plain[2]), natural: Number(plain[3]), round: plain[4] } : null;
}
// The story and the TV show an entry without its game tag.
export const tavernShown = text => parseTavernEntry(text) || /^🍺 (?:wins|loses) \d+ gp at .+ · game \S+$/u.test(String(text ?? ""))
  ? String(text).replace(/ · game \S+$/, "") : String(text ?? "");
// The game in play: the newest tavern game update and whether last call came
// after it. Returns null, or { round, game, stake, open, entries [{ name,
// score, text, id }] best first, pot, top, leaders [names] }. Only the
// first entry per character counts, and only party members play.
export function tavernNow(scenes, actions, names = []) {
  const list = scenes ?? [];
  let index = -1;
  for (let i = list.length - 1; i >= 0; i--) if (parseTavernScene(list[i].text)) { index = i; break; }
  if (index < 0) return null;
  const opened = list[index];
  const { game, stake } = parseTavernScene(opened.text);
  const open = !list.slice(index + 1).some(scene => String(scene.text).startsWith(TAVERN_CALL));
  const round = String(opened.id);
  const seen = new Map();
  for (const action of [...(actions ?? [])].sort((a, b) => Number(a.id) - Number(b.id))) {
    const entry = parseTavernEntry(action.text);
    if (!entry || entry.round !== round || entry.game.key !== game.key) continue;
    const name = names.find(member => sameName(member, action.name));
    if (!name || seen.has(name)) continue;
    seen.set(name, { name, score: entry.score, text: tavernShown(action.text), id: action.id, entry });
  }
  const entries = [...seen.values()].sort((a, b) => b.score - a.score || Number(a.id) - Number(b.id));
  const top = entries.length ? entries[0].score : 0;
  const leaders = entries.length ? entries.filter(entry => entry.score === top).map(entry => entry.name) : [];
  return { round, game, stake, open, entries, pot: stake * entries.length, top, leaders };
}
// Last call: the update for the TV and the gold lines, one per player
// ({ name, text }). The winners split the pot (any odd coin stays with the
// house); everyone else loses their stake. With fewer than two players
// nobody wins or loses anything.
const gameWord = game => game.name.charAt(0).toLowerCase() + game.name.slice(1);
export function tavernSettle(now) {
  if (!now?.game) return null;
  const what = gameWord(now.game);
  const entries = now.entries ?? [];
  if (entries.length < 2) return { scene: TAVERN_CALL + "not enough players for " + what + ", so no gold changes hands.", posts: [] };
  const winners = now.leaders.map(short);
  const share = now.leaders.length ? Math.floor(now.pot / now.leaders.length) : 0;
  const prize = now.stake ? " and " + (winners.length > 1 ? "split the " + now.pot + " gp pot" : "the " + now.pot + " gp pot") : "";
  const scene = TAVERN_CALL + (winners.length > 1
    ? joinNames(winners) + " tie at " + what + " (" + now.top + ")" + prize + "!"
    : winners[0] + " wins " + what + " (" + now.top + ")" + prize + "!");
  const posts = [];
  if (now.stake) {
    for (const entry of entries) {
      const won = now.leaders.includes(entry.name);
      const net = won ? share - now.stake : -now.stake;
      // The game tag lets the host's phone pay each game once, even when two
      // screens call last call at the same moment.
      const tag = " · game " + String(now.round ?? "");
      if (net > 0) posts.push({ name: entry.name, text: TAVERN + "wins " + net + " gp at " + what + tag });
      else if (net < 0) posts.push({ name: entry.name, text: TAVERN + "loses " + -net + " gp at " + what + tag });
    }
  }
  return { scene, posts };
}

// ── Chapter cards ───────────────────────────────────────────────────────
// The DM opens a new chapter with a DM update "🎬 Chapter: The Drowned Bell"
// (a line under it optional, on the next line). The TV plays it as a
// letterboxed title card, and every phone's story shows it as a divider.
// When the host moves the sky to a new time of day, the TV plays a card for
// that too ("Night falls"). No storage of its own and no Claude call.
export const CHAPTER = "🎬 Chapter: ";
export const CHAPTER_TITLE_MAX = 80;
export const CHAPTER_LINE_MAX = 160;
const tidy = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max).trim();
export function chapterPost(title, line = "") {
  const name = tidy(title, CHAPTER_TITLE_MAX);
  if (!name) return "";
  const under = tidy(line, CHAPTER_LINE_MAX);
  return CHAPTER + name + (under ? "\n" + under : "");
}
export function parseChapter(text) {
  const raw = String(text ?? "");
  if (!raw.startsWith(CHAPTER)) return null;
  const [first, ...rest] = raw.split("\n");
  const title = first.slice(CHAPTER.length).trim();
  return title ? { title, line: rest.join(" ").replace(/\s+/g, " ").trim() } : null;
}
// Where a chapter is set: a pin the TV already shows whose name is in the
// chapter's title or the line under it ("🎬 Chapter: Back to Thornwick").
// The longest name wins, so "Thornwick Keep" beats "Thornwick". `places` are
// the journal's pins (cleanPlaces); a pin still hidden from the TV never
// matches, so a chapter can't give away a place the party hasn't seen. No
// Claude call: the pin's own one-line reminder goes on the card.
const placeKey = name => String(name ?? "").toLowerCase().replace(/^the\s+/, "").replace(/\s+/g, " ").trim();
export function chapterPlace(chapter, places) {
  if (!chapter?.title) return null;
  const text = " " + (chapter.title + " " + (chapter.line ?? "")).toLowerCase().replace(/\s+/g, " ") + " ";
  let best = null;
  for (const place of Array.isArray(places) ? places : []) {
    const key = placeKey(place?.name);
    if (place?.shown !== true || key.length < 3) continue;
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp("[^\\p{L}\\p{N}]" + escaped + "[^\\p{L}\\p{N}]", "u").test(text)) continue;
    if (!best || key.length > placeKey(best.name).length) best = place;
  }
  return best;
}
// The chapter the table is in now: the newest chapter post among the scenes.
export function latestChapter(scenes) {
  for (const scene of [...(Array.isArray(scenes) ? scenes : [])].reverse()) {
    const chapter = parseChapter(scene?.text);
    if (chapter) return { ...chapter, id: scene.id };
  }
  return null;
}
// The card for the sky moving to a new time of day, or null (no change, or
// the board's first look at the sky).
const SKY_CARDS = { dawn: "Dawn breaks", day: "The sun is up", dusk: "Dusk falls", night: "Night falls" };
// The card the TV plays when a fight opens in the dark or in weather that
// hides things (sight: src/encounter.js mapSight; notes: what it does to
// eyes and torches). Null when it changes nothing.
export function fightSkyCard(sight, notes = []) {
  if (!sight) return null;
  const icons = { fog: "🌫️", storm: "⛈️", snow: "🌨️", rain: "🌧️" };
  const hour = { night: "🌙", dusk: "🌇", dawn: "🌅" };
  const wet = { fog: "Fog closes in", storm: "The storm breaks overhead", snow: "Snow blinds the field" };
  const title = sight.place === "dark" ? "Into the dark"
    : wet[sight.weather] ? wet[sight.weather] + (sight.dark === "night" ? ", and it's night" : "")
    : sight.dark === "night" ? sight.weather === "rain" ? "A black, wet night" : "Steel in the moonlight"
    : sight.time === "dawn" ? "First light" : "Fading light";
  return { icon: sight.place === "dark" ? "🕳️" : [sight.dark ? hour[sight.time] : "", icons[sight.weather]].filter(Boolean).join(" "), title, line: notes.join(" ") };
}
export function skyChapter(before, after) {
  if (!before || !after || before === after || !SKY_CARDS[after]) return null;
  return { time: after, title: SKY_CARDS[after] };
}

// ── Last time at the table: a card for the first look at a table that has
// been quiet for a while (a new game night, or a player who missed one).
// Where the story left off, one quest still open and who to talk to next,
// built only from what everyone already shares: the story posts every phone
// sees and the journal. A "🔒 To:" update (a split party's private line) is
// never read, and neither is anything only the DM keeps; no Claude call.
export const LAST_TIME_QUIET = 6 * 60 * 60 * 1000; // ms since the newest post
const LAST_TIME_STORY = 240;
const MACHINE_POST = /^\p{Extended_Pictographic}/u; // boss, shop, vote, chapter and the like start with one
const clip = (text, max) => {
  const flat = String(text ?? "").replace(/\s+/g, " ").trim();
  return flat.length > max ? flat.slice(0, max).replace(/\s+\S*$/, "") + "…" : flat;
};
const nameKey = name => String(name ?? "").toLowerCase().replace(/^the\s+/, "").replace(/\s+/g, " ").trim();
const mentions = (text, name) => {
  const key = nameKey(name);
  if (key.length < 3) return false;
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(^|[^\\p{L}\\p{N}])" + escaped + "($|[^\\p{L}\\p{N}])", "u").test(String(text ?? "").toLowerCase().replace(/\s+/g, " "));
};
export function storyLeftOff(scenes) {
  for (const scene of [...(Array.isArray(scenes) ? scenes : [])].reverse()) {
    const text = String(scene?.text ?? "").replace(/^PRACTICE TABLE:[^\n]*\n+/, "").trim();
    if (!text || sceneAudience(scene?.text) || MACHINE_POST.test(text)) continue;
    return { id: scene.id, text: clip(text, LAST_TIME_STORY) };
  }
  return null;
}
export function lastTime({ scenes = [], journal = null, chapter = null, place = null, now = Date.now() } = {}) {
  const list = Array.isArray(scenes) ? scenes : [];
  const newest = list.at(-1);
  const at = Number(newest?.created) || 0;
  if (!newest || !at || now - at < LAST_TIME_QUIET) return null;
  const story = storyLeftOff(list);
  const quests = Array.isArray(journal?.quests) ? journal.quests : [];
  const npcs = Array.isArray(journal?.npcs) ? journal.npcs : [];
  const open = [...quests].reverse().find(entry => entry?.title && entry.done !== true) ?? null;
  // Who next: someone at the place the story is in, then someone the open
  // quest names, then someone the last story post names, then the newest.
  const here = place?.name ? npcs.find(npc => npc?.where && (mentions(npc.where, place.name) || mentions(place.name, npc.where))) : null;
  const named = text => npcs.find(npc => mentions(text, npc?.name));
  const npc = here ?? (open ? named(open.title + " " + (open.note ?? "")) : null) ?? (story ? named(story.text) : null) ?? npcs.at(-1) ?? null;
  const where = chapter?.title ? "🎬 " + chapter.title + (place?.name ? " · " + place.name : "") : place?.name ? "📍 " + place.name : "";
  const card = {
    id: String(newest.id ?? ""),
    since: at,
    where,
    story: story?.text ?? "",
    quest: open ? { title: open.title, note: clip(open.note, 160) } : null,
    npc: npc ? { name: npc.name, where: clip(npc.where, 80), note: clip(npc.note, 140) } : null
  };
  return card.where || card.story || card.quest || card.npc ? card : null;
}
// "3 days ago", "last night": how long the table has been quiet, in words.
export function quietFor(since, now = Date.now()) {
  const hours = Math.max(0, (now - Number(since)) / 3600000);
  if (hours < 20) return "earlier today";
  const days = Math.round(hours / 24);
  if (days <= 1) return "yesterday";
  if (days < 14) return days + " days ago";
  const weeks = Math.round(days / 7);
  return weeks < 9 ? weeks + " weeks ago" : "a while ago";
}

// The last-time card as lines for a picture to share (the group chat before
// game night): the same shared story and journal lines, nothing more.
export function recapLines(card, { title = "", party = [], when = "" } = {}) {
  if (!card) return [];
  const names = (Array.isArray(party) ? party : []).map(name => String(name ?? "").replace(/^The /, "").trim()).filter(Boolean);
  return [
    { kind: "kicker", text: "LAST TIME AT THE TABLE" + (when ? " · " + when.toUpperCase() : "") },
    { kind: "title", text: String(title || "Our Campaign").trim() },
    card.where ? { kind: "where", text: card.where } : null,
    card.story ? { kind: "story", text: card.story } : null,
    card.quest ? { kind: "item", text: "📜 Still open: " + card.quest.title + (card.quest.note ? ". " + card.quest.note : "") } : null,
    card.npc ? { kind: "item", text: "🗣️ Talk to " + card.npc.name + (card.npc.where ? " (" + card.npc.where + ")" : "") } : null,
    names.length ? { kind: "party", text: "The party: " + names.join(" · ") } : null
  ].filter(Boolean);
}

// ── 🛡️ Hero card: one character as a picture for the group chat, drawn on
// the phone with the recap picture's canvas. From the sheet the table already
// shows (name, the role line's first three parts, up to three signature
// moves) and the Hall of Heroes' lifetime numbers and badges. No Claude call,
// no upload, nothing private: never secrets, whispers or notes.
const heroKey = name => String(name ?? "").replace(/^The /, "").trim().toLowerCase();
export function heroMoves(moves, count = 3) {
  const names = [];
  const rows = String(moves ?? "").split("\n").map(line => line.match(/^\s*([a-z]+)\s*\|\s*(.+)$/i)).filter(Boolean);
  const rank = kind => ["combat", "danger", "aid"].indexOf(kind.toLowerCase());
  for (const match of rows.filter(row => rank(row[1]) >= 0).sort((a, b) => rank(a[1]) - rank(b[1]))) {
    const name = match[2].split(/\s+[—–-]\s+/)[0].replace(/\s*\(.*?\)\s*/g, " ").trim();
    for (const part of name.split(/\s*,\s*/)) if (part && part.length <= 40 && !names.some(seen => seen.toLowerCase() === part.toLowerCase())) names.push(part);
    if (names.length >= count) break;
  }
  return names.slice(0, count);
}
export function heroCardLines(member, { title = "", hall = null } = {}) {
  const name = String(member?.name ?? "").trim();
  if (!name) return [];
  const role = String(member?.role ?? "").split(" · ").map(part => part.trim()).filter(Boolean).slice(0, 3).join(" · ");
  const lines = [
    { kind: "kicker", text: "HERO OF " + String(title || "Our Campaign").trim().toUpperCase() },
    { kind: "title", text: name },
    role ? { kind: "where", text: role } : null
  ];
  const moves = heroMoves(member?.moves);
  if (moves.length) lines.push({ kind: "item", text: "⚔️ Signature: " + moves.join(" · ") });
  const heroes = cleanHall(hall)?.heroes ?? {};
  const row = Object.entries(heroes).find(([known]) => heroKey(known) === heroKey(name))?.[1];
  if (row && row.nights) {
    lines.push({ kind: "story", text: row.nights + (row.nights === 1 ? " game night · " : " game nights · ") + row.nat20 + " nat 20s · " + row.dealt + " damage dealt" + (row.healed ? " · " + row.healed + " healed" : "") + (row.mvp ? " · " + row.mvp + "× MVP" : "") });
    const badges = row.badges.map(id => HALL_BADGES.find(badge => badge.id === id)).filter(Boolean);
    for (const badge of badges.slice(0, 4)) lines.push({ kind: "item", text: badge.icon + " " + badge.name });
  }
  return lines.filter(Boolean);
}

// ── 📝 Next session note (Dot's idea): one private line a player keeps for
// next time ("ask Mira about the map, buy rope"). It lives in this phone's
// storage only, under the table's code: never in the journal, the story, the
// recap picture or any Claude prompt, and it needs no database change.
export const NEXT_NOTE_MAX = 300;
export const nextNoteKey = room => "dnd-next-note:" + String(room ?? "").trim().toUpperCase();
export function cleanNextNote(text) {
  return String(text ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, NEXT_NOTE_MAX);
}

// ── Right now: one line for a phone coming back to the table (a reload, the
// connection back, or back from another app after a while). Whose turn it is
// and what the table is waiting on, from the snapshot alone. Words only: it
// reissues no prompt, chime or dice tray, so a roll asked an hour ago isn't
// asked again. `turn` is { name, kind } (kind "enemy" acts), `unrolled` the
// party still owing initiative before round 1, `owed` the open roll requests
// ({ who, label }), `me` the character this phone plays (null for the DM).
export function rightNow({ fight = false, round = 0, turn = null, unrolled = [], owed = [], me = null, ended = false, held = "" } = {}) {
  if (ended) return "";
  const mine = name => Boolean(me) && short(name).toLowerCase() === short(me).toLowerCase();
  const whose = name => mine(name) ? "your" : short(name) + "'s";
  let where = "";
  if (fight && held && turn?.name) where = "The fight is paused in round " + Math.max(1, Number(round) || 1) + ". " + (mine(turn.name) ? "You're" : short(turn.name) + " is") + " up when it picks back up.";
  else if (fight && turn?.name) where = "Round " + Math.max(1, Number(round) || 1) + ": " + (mine(turn.name) ? "your turn" : turn.kind === "enemy" ? short(turn.name) + " acts" : short(turn.name) + "'s turn") + ".";
  else if (fight) where = unrolled.length ? "A fight is starting: waiting on initiative from " + joinNames(unrolled.map(name => mine(name) ? "you" : short(name))) + "." : "A fight is starting: waiting for the DM to begin round 1.";
  const rolls = owed.filter(entry => entry?.who && entry?.label).slice(0, 3).map(entry => whose(entry.who) + " " + entry.label);
  const more = Math.max(0, owed.length - rolls.length);
  const waits = rolls.length ? "Waiting on " + joinNames(rolls) + (more ? " and " + more + " more" : "") + "." : "";
  const calm = !fight && !rolls.length ? (me ? "No fight on, and nothing's waiting on you." : "No fight on, and no rolls are waiting.") : "";
  return [where, waits, calm].filter(Boolean).join(" ");
}

// ── First steps: a phone at its first table is walked through picking a
// character, its first moves and how rolls work. `here` is the table's
// presence list ({ character, seconds }, other phones seen in the last two
// minutes); a character another phone is on reads as taken, never locked.
export function seatsFor(party, here) {
  const taken = new Set((Array.isArray(here) ? here : []).map(entry => Number(entry?.character)));
  return (Array.isArray(party) ? party : []).map((member, index) => ({
    index, name: String(member?.name ?? ""), role: String(member?.role ?? ""), taken: taken.has(index)
  })).filter(seat => seat.name);
}
// Up to three ability names for "your first moves" ("Longbow — 1d8+3" → "Longbow").
export function firstMoves(ready, max = 3) {
  const names = (Array.isArray(ready) ? ready : []).map(move => String(move ?? "").split(" — ")[0].replace(/\s+/g, " ").trim()).filter(Boolean);
  return [...new Set(names)].slice(0, max);
}

// The battle report on the TV when a fight ends: how many rounds it took,
// each hero's damage dealt as a bar, the fight's MVP (scored like the
// awards' MVP: damage and healing in full, damage soaked at half, 5 a crit
// or natural 20) and its biggest moments, read from this fight's own posts
// only. Ties go to the first in party order. null when nobody hit or healed.
export function fightRecap(actions = [], names = [], { rounds = 0, won = true } = {}) {
  const { rows } = sessionStats(actions, names);
  const busy = rows.filter(row => row.dealt || row.healed || row.taken || row.crits || row.nat20);
  if (!busy.some(row => row.dealt || row.healed)) return null;
  const top = (score, list = busy) => list.reduce((best, row) => (score(row) > (best ? score(best) : 0) ? row : best), null);
  const mvpScore = row => row.dealt + row.healed + Math.round(row.taken / 2) + 5 * row.crits + 5 * row.nat20;
  const mvp = top(mvpScore);
  const why = row => [row.dealt && row.dealt + " dealt", row.healed && row.healed + " healed", row.crits && row.crits + " crit" + (row.crits > 1 ? "s" : ""), row.nat20 && row.nat20 + " natural 20" + (row.nat20 > 1 ? "s" : "")].filter(Boolean).join(" · ");
  const most = Math.max(1, ...busy.map(row => row.dealt));
  const bars = busy.filter(row => row.dealt).sort((a, b) => b.dealt - a.dealt).slice(0, 6)
    .map(row => ({ name: short(row.name), dealt: row.dealt, crits: row.crits, share: Math.max(4, Math.round(row.dealt / most * 100)), mvp: row === mvp }));
  const lines = [];
  const big = top(row => row.biggest);
  if (big) lines.push("💥 Biggest hit: " + short(big.name) + " (" + big.biggest + ")");
  const crit = top(row => row.crits);
  if (crit) lines.push("🎯 Crits: " + short(crit.name) + " ×" + crit.crits);
  const medic = top(row => row.healed);
  if (medic) lines.push("🩹 Healing: " + short(medic.name) + " (" + medic.healed + " HP)");
  const wall = top(row => row.taken);
  if (wall) lines.push("🛡️ Took the most: " + short(wall.name) + " (" + wall.taken + ")");
  const combo = bestTagTeam(tagTeams(actions, names));
  if (combo) lines.push(tagTeamLine(combo));
  const turns = Math.max(0, Math.floor(Number(rounds) || 0));
  const total = busy.reduce((sum, row) => sum + row.dealt, 0);
  return {
    title: won ? "Victory" : "The fight is over",
    kicker: "⚔️ Battle report" + (turns ? " · " + turns + (turns === 1 ? " round" : " rounds") : ""),
    total,
    bars,
    mvp: mvp ? { name: short(mvp.name), why: why(mvp) } : null,
    lines: lines.slice(0, 5),
    say: (won ? "Victory! " : "The fight is over. ") + (mvp ? "Fight MVP: " + short(mvp.name) + "." : "")
  };
}

// ── 🎞️ End credits: the DM's last word of the night ─────────────────────
// The DM tools' "Roll the credits" posts "🎞️ Roll credits" (an episode title
// on the next line, optional). The TV rolls film credits built from the
// table's own story: the cast and their roles, the night's top performers
// (scored like the fight MVP), guest stars (journal NPCs the story named),
// locations (pins the TV shows that the story named), the finds, the dice,
// and "To be continued…". A "🔒 To:" update (a split party's private line)
// and a player's secret twist are never read. No storage of its own and no Claude call.
export const CREDITS = "🎞️ Roll credits";
export const CREDITS_TITLE_MAX = 80;
export function creditsPost(title = "") {
  const name = tidy(title, CREDITS_TITLE_MAX);
  return CREDITS + (name ? "\n" + name : "");
}
export function parseCredits(text) {
  const raw = String(text ?? "");
  if (raw !== CREDITS && !raw.startsWith(CREDITS + "\n")) return null;
  return { title: raw.slice(CREDITS.length).replace(/\s+/g, " ").trim() };
}
const CREDITS_LIST = 6;
const said = (text, name) => {
  const key = String(name ?? "").replace(/^the\s+/i, "").replace(/\s+/g, " ").trim().toLowerCase();
  if (key.length < 3) return false;
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(^|[^\\p{L}\\p{N}])" + escaped + "($|[^\\p{L}\\p{N}])", "u").test(text);
};
export function creditsRoll({ title = "", party = [], actions = [], scenes = [], journal = null } = {}) {
  const cast = (Array.isArray(party) ? party : []).map(member => ({ name: String(member?.name ?? "").trim(), role: String(member?.role ?? "").replace(/\s+/g, " ").trim().slice(0, 60) })).filter(member => member.name);
  if (!cast.length) return null;
  // A player's secret twist is for the DM alone, never the TV.
  const posts = (Array.isArray(actions) ? actions : []).filter(action => !isTwistPost(action?.text) && !isRoundCall(action?.text))
    .map(action => ({ name: action?.name, text: inspireShown(tavernShown(campShown(String(action?.text ?? "")))) }));
  const story = (Array.isArray(scenes) ? scenes : []).map(scene => String(scene?.text ?? "")).filter(text => !sceneAudience(text) && !parseCredits(text));
  const all = " " + [...story, ...posts.map(post => post.text)].join(" \n ").toLowerCase().replace(/\s+/g, " ") + " ";
  const { rows } = sessionStats(posts, cast.map(member => member.name));
  const score = row => row.dealt + row.healed + Math.round(row.taken / 2) + 5 * row.crits + 5 * row.nat20;
  const stars = rows.filter(row => score(row) > 0).sort((a, b) => score(b) - score(a)).slice(0, 3)
    .map(row => ({ name: short(row.name), why: [row.dealt && row.dealt + " damage", row.healed && row.healed + " healed", row.crits && row.crits + " crit" + (row.crits > 1 ? "s" : ""), row.nat20 && row.nat20 + " natural 20" + (row.nat20 > 1 ? "s" : "")].filter(Boolean).join(" · ") }));
  const npcs = (Array.isArray(journal?.npcs) ? journal.npcs : []).filter(npc => npc?.name && said(all, npc.name))
    .slice(-CREDITS_LIST).map(npc => ({ name: String(npc.name), note: String(npc.note ?? "").split(/(?<=[.!?])\s/)[0].slice(0, 60) }));
  const places = (Array.isArray(journal?.places) ? journal.places : []).filter(place => place?.shown === true && place?.name && said(all, place.name))
    .slice(-CREDITS_LIST).map(place => String(place.name));
  const finds = [];
  for (const post of posts) {
    const loot = lootFound(post.text);
    if (loot && cast.some(member => member.name === post.name)) finds.push({ item: loot.item, who: short(post.name) });
  }
  const dice = rows.reduce((sum, row) => ({ rolls: sum.rolls + (row.rolls || 0), nat20: sum.nat20 + row.nat20, nat1: sum.nat1 + row.nat1 }), { rolls: 0, nat20: 0, nat1: 0 });
  const sections = [{ head: "Starring", lines: cast.map(member => ({ name: member.name, note: member.role })) }];
  if (stars.length) sections.push({ head: "Tonight's top performers", lines: stars.map(star => ({ name: star.name, note: star.why })) });
  if (npcs.length) sections.push({ head: "Guest stars", lines: npcs.map(npc => ({ name: npc.name, note: npc.note })) });
  if (places.length) sections.push({ head: "Filmed on location", lines: places.map(name => ({ name, note: "" })) });
  if (finds.length) sections.push({ head: "Props department", lines: finds.slice(-CREDITS_LIST).map(find => ({ name: find.item, note: "carried by " + find.who })) });
  if (dice.rolls) sections.push({ head: "Dice", lines: [{ name: dice.rolls + " d20" + (dice.rolls === 1 ? "" : "s") + " rolled", note: [dice.nat20 && dice.nat20 + " natural 20" + (dice.nat20 > 1 ? "s" : ""), dice.nat1 && dice.nat1 + " natural 1" + (dice.nat1 > 1 ? "s" : "")].filter(Boolean).join(" · ") }] });
  const lines = sections.reduce((sum, section) => sum + 1 + section.lines.length, 0);
  return { title: String(title ?? "").replace(/\s+/g, " ").trim() || "Tonight's episode", sections, end: "To be continued…", ms: Math.min(60000, 9000 + lines * 1400) };
}

// ── ⚔️ Roll call: each hero's entrance on the TV ───────────────────────
// When a player's phone joins the table, the TV plays that hero's entrance:
// name, class, signature moves and their Hall of Heroes record, from the
// same lines as the hero card. Once per hero per TV session; the heroes
// already at the table when the TV opens are only noted. No Claude call.
export function rollCallNew(seen, here, size) {
  const out = [];
  for (const entry of Array.isArray(here) ? here : []) {
    const index = Number(entry?.character);
    if (!Number.isInteger(index) || index < 0 || index >= size || seen.has(index) || out.includes(index)) continue;
    if (Number(entry?.seconds) >= 90) continue;
    out.push(index);
  }
  return out;
}
// Dot's class crests (src/art/crests/<class>.svg): the first class named in
// the character's role ("Elf Wizard 7", "Fighter 3 / Rogue 2"), or the
// adventurer crest when it names none we know.
export const CREST_CLASSES = ["artificer", "barbarian", "bard", "cleric", "druid", "fighter", "monk", "paladin", "ranger", "rogue", "sorcerer", "warlock", "wizard"];
export function crestFor(member) {
  const words = String(member?.role ?? "").toLowerCase().match(/[a-z]+/g) ?? [];
  return words.find(word => CREST_CLASSES.includes(word)) ?? "adventurer";
}
export function heroEntrance(member, { title = "", hall = null } = {}) {
  const lines = heroCardLines(member, { title, hall });
  if (!lines.length) return null;
  const name = lines.find(line => line.kind === "title")?.text ?? "";
  const words = short(name).split(/\s+/).filter(Boolean);
  return {
    kicker: "Now entering",
    name,
    initials: (words.length > 1 ? words[0][0] + words.at(-1)[0] : (words[0] ?? "?").slice(0, 2)).toUpperCase(),
    role: lines.find(line => line.kind === "where")?.text ?? "",
    lines: lines.filter(line => line.kind === "item" || line.kind === "story").slice(0, 4).map(line => line.text),
    crest: crestFor(member),
    say: "Now entering: " + short(name) + "!"
  };
}

// ── ⬆️ Level up on the TV ─────────────────────────────────────────────────
// When the host applies a level-up, the table's feed gets "⬆️ reaches level
// N: what changed; …". The TV plays it on the roll call's hero card, with the
// new level in the emblem and what changed under the name. No Claude call.
export function parseLevelUp(text) {
  const match = String(text ?? "").trim().match(/^⬆️ reaches level (\d{1,2})(?::\s*([\s\S]+))?$/u);
  if (!match) return null;
  const level = Number(match[1]);
  if (!(level >= 2 && level <= 20)) return null;
  const changes = String(match[2] ?? "").split(/;\s*/).map(part => part.trim()).filter(Boolean).slice(0, 3);
  return { level, changes };
}
export function levelUpShow(member, post) {
  const name = String(member?.name ?? "").trim();
  if (!name || !post) return null;
  const role = String(member?.role ?? "").split(" · ").map(part => part.trim()).filter(Boolean).slice(0, 3).join(" · ");
  return {
    kicker: "Level up!",
    icon: "⬆️",
    variant: "level",
    name,
    initials: String(post.level),
    role: role || "Level " + post.level,
    lines: post.changes.length ? post.changes : ["Now level " + post.level],
    say: short(name) + " reaches level " + post.level + "!"
  };
}

// ── 💀 Finishing blow on the TV ───────────────────────────────────────────
// When a boss (one the DM gave a walkout) or the last enemy standing goes
// down, the TV plays it on the hero card: who landed the final blow and for
// how much, from a "🎯 hit <enemy> for N damage" post the DM applied (a
// pending or dismissed report never counts). Only a hit that itself knocked
// the enemy out gets the credit (the DM's screen marks it 💀 when it applies
// it), so a manual HP change never credits a hit that didn't do it. The TV
// also notes when it first saw each hit applied and credits only one applied
// in the last few seconds, the most recent first.
// Ordinary foes going down mid-fight don't interrupt the board. No Claude call.
const foeKey = name => String(name ?? "").trim().toLowerCase().replace(/^the\s+/, "").replace(/\s+\d+$/, "");
const foeName = name => String(name ?? "").trim().toLowerCase().replace(/^the\s+/, "");
const APPLIED = / · ✓ DM applied(?: (🩸|💀))?$/u;
export const BLOW_WINDOW_MS = 10000;
export function newlyDown(enemies, seen) {
  return (Array.isArray(enemies) ? enemies : []).filter(enemy => enemy?.status === "down" && enemy.id != null && !seen.has(enemy.id));
}
// Hit reports the DM has applied, by post id.
export function appliedHits(actions) {
  return new Set((Array.isArray(actions) ? actions : []).filter(action => action?.id != null && APPLIED.test(String(action.text ?? "")) && parseHitReport(action.text)).map(action => String(action.id)));
}
// When the TV first saw each hit applied (0 for what was already applied
// when the TV opened).
export function noteApplied(seen, actions, at) {
  for (const id of appliedHits(actions)) if (!seen.has(id)) seen.set(id, at);
  return seen;
}
// need: the mark the hit must carry, "💀" (it knocked the enemy out) or "🩸"
// (it took the enemy past half its hit points).
export function finalBlow(name, actions, seen = null, now = Date.now(), need = "💀", withPost = false) {
  const want = foeName(name);
  const list = Array.isArray(actions) ? actions : [];
  let best = null, bestAt = -Infinity;
  for (let at = list.length - 1; at >= 0; at--) {
    const text = String(list[at]?.text ?? "");
    const mark = text.match(APPLIED);
    if (!mark || mark[1] !== need) continue;
    const hit = parseHitReport(text);
    if (!hit || foeName(hit.enemy) !== want) continue;
    const blow = { who: String(list[at].name ?? ""), amount: hit.amount, crit: hit.crit, ...(withPost ? { id: list[at].id } : {}) };
    if (!seen) return blow;
    const when = seen.has(String(list[at].id)) ? seen.get(String(list[at].id)) : now;
    if (now - when > BLOW_WINDOW_MS) continue;
    if (when > bestAt) { best = blow; bestAt = when; }
  }
  return best;
}
// The fight's latest full assault (four or more heroes back to back, see
// tagTeams) on this foe, for the finishing-blow card to carry.
export function assaultOn(combos = [], name) {
  const want = foeName(name);
  return (Array.isArray(combos) ? combos : []).filter(combo => combo?.size >= 4 && foeName(combo.enemy) === want).at(-1) ?? null;
}
// How long the TV holds a full-assault flash, so a finishing blow on the
// same foe can carry it on its card instead of the two playing back to back.
export const ASSAULT_HOLD_MS = 4000;
export function finishingBlows(enemies, seen, actions, bosses = [], appliedSeen = null, now = Date.now(), combos = []) {
  const fresh = newlyDown(enemies, seen);
  if (!fresh.length) return [];
  const all = (Array.isArray(enemies) ? enemies : []).filter(Boolean);
  const won = all.length > 0 && all.every(enemy => enemy.status === "down");
  const bossKeys = new Set((bosses ?? []).map(foeKey).filter(Boolean));
  const out = fresh.filter(enemy => bossKeys.has(foeKey(enemy.name))).map(enemy => ({ enemy, boss: true, last: false }));
  if (won) {
    const lastOne = fresh.at(-1);
    const mine = out.find(entry => entry.enemy === lastOne);
    if (mine) mine.last = true; else out.push({ enemy: lastOne, boss: false, last: true });
  }
  const left = all.filter(enemy => enemy.status !== "down").length;
  return out.slice(-2).map(({ enemy, boss, last }) => {
    const blow = finalBlow(enemy.name, actions, appliedSeen, now, "💀", true);
    const who = blow ? short(blow.who) : "";
    const assault = blow?.id == null ? null : assaultOn(combos.filter(combo => String(combo.id) === String(blow.id)), enemy.name);
    return {
      kicker: last ? "Victory!" : "Boss down!",
      icon: "💀",
      variant: "down",
      name: String(enemy.name),
      initials: "☠",
      role: blow ? "Final blow: " + who + " · " + blow.amount + " damage" + (blow.crit ? " · critical!" : "") : "Defeated",
      lines: [last ? "The last enemy falls" + (boss ? ", and it was the boss" : "") : left === 1 ? "1 enemy still standing" : left + " enemies still standing", ...(assault ? ["⚡ Full assault: " + assault.size + " heroes on it"] : [])],
      say: String(enemy.name).replace(/^The /, "") + " is down!" + (who ? " Final blow, " + who + "." : "") + (assault ? " Full assault!" : ""),
      ...(assault ? { assault: assault.id } : {})
    };
  });
}

// ── 🩸 A boss bloodied on the TV ──────────────────────────────────────────
// The first time a boss (one the DM gave a walkout) drops to half its hit
// points, the TV marks the turn of the fight on the hero card, naming whose
// applied hit drew the blood (only a hit that itself crossed half, marked 🩸).
// Only bosses, once each, and never one that went
// straight from healthy to down (the finishing blow plays that). No Claude call.
export function bossBloodied(enemies, seen, actions, bosses = [], appliedSeen = null, now = Date.now()) {
  const bossKeys = new Set((bosses ?? []).map(foeKey).filter(Boolean));
  if (!bossKeys.size) return [];
  return (Array.isArray(enemies) ? enemies : [])
    .filter(enemy => enemy?.status === "bloodied" && enemy.id != null && !seen.has(enemy.id) && bossKeys.has(foeKey(enemy.name)))
    .slice(-1)
    .map(enemy => {
      const blow = finalBlow(enemy.name, actions, appliedSeen, now, "🩸");
      const who = blow ? short(blow.who) : "";
      return {
        kicker: "Bloodied!",
        icon: "🩸",
        variant: "blood",
        name: String(enemy.name),
        initials: "🩸",
        role: blow ? "Drawn by " + who + " · " + blow.amount + " damage" + (blow.crit ? " · critical!" : "") : "The tide is turning",
        lines: ["Half its strength is gone"],
        say: String(enemy.name).replace(/^The /, "") + " is bloodied!" + (who ? " " + who + " drew the blood." : "")
      };
    });
}

// ── 🏅 Feats of legend: one-night feats, unlocked live on the TV ─────────
// The Hall of Heroes keeps lifetime totals (10 natural 20s, 1,000 damage).
// Feats are the night's own stories: two natural 20s in a row, a hit for
// 30+, a natural 20 on a death save. Read from tonight's posts only, so every
// screen agrees and a reload never replays one (the TV notes what it has
// already shown).
export const FEATS = [
  { id: "lucky", icon: "🍀", name: "Lucky Streak", why: "Two natural 20s in a row" },
  { id: "hotdice", icon: "🔥", name: "Hot Dice", why: "Three natural 20s in one night" },
  { id: "snake", icon: "🐍", name: "Snake Eyes", why: "Two natural 1s in a row" },
  { id: "overkill", icon: "💥", name: "Overkill", why: "One hit for 30 or more damage" },
  { id: "centurion", icon: "💯", name: "Centurion", why: "100 damage dealt in one night" },
  { id: "hattrick", icon: "🎩", name: "Hat Trick", why: "Knocked out three enemies" },
  { id: "medic", icon: "🩹", name: "Field Medic", why: "Healed allies for 30 HP in one night" },
  { id: "defied", icon: "🕯️", name: "Defied Death", why: "Stabilized on death saves" },
  { id: "brink", icon: "✨", name: "Back from the Brink", why: "A natural 20 on a death save" },
  { id: "phoenix", icon: "🌅", name: "Phoenix", why: "Back from the brink, then knocked an enemy out" },
  { id: "everyone", icon: "🙌", name: "Everyone In", why: "Every hero landed a hit or a heal in one round" }
];
// The whole party's feat, earned together, so it isn't any one hero's.
export const PARTY = "The party";
// Feats with one of Dot's medallions (src/art/feats/<id>.svg).
export const FEAT_ART = new Set(["lucky", "hotdice", "snake", "overkill", "centurion", "hattrick", "medic", "defied", "brink", "phoenix"]);
// The previous fight cutoff and first enemy ID identify a fight. The tag is
// before the handled marker so a host edit preserves it and old clients can
// still parse a hit as an ordinary damage report with detail.
const FEAT_ROUND_TAG = / · \[feat ([0-9]+):([a-zA-Z0-9_-]+):([1-9][0-9]*)\](?= · ✓ DM|$)/u;
export const stripFeatRound = text => String(text ?? "").replace(FEAT_ROUND_TAG, "");
export const featRoundKey = text => String(text ?? "").match(FEAT_ROUND_TAG)?.slice(1).join(":") ?? null;
export function withFeatRound(text, state) {
  const c = state?.combat;
  const round = Number(c?.round), cutoff = Number(state?.fightEnd ?? 0);
  const enemy = String(c?.enemies?.[0]?.id ?? "");
  if (!c?.turn || !Object.hasOwn(state, "fightEnd") || !Number.isSafeInteger(cutoff) || cutoff < 0 ||
      !Number.isSafeInteger(round) || round < 1 || !/^[a-zA-Z0-9_-]{1,80}$/.test(enemy)) return text;
  // Hit detail is optional, but the original parser needs the " — " delimiter.
  return text + (text.startsWith("🎯 hit ") && !text.includes(" — ") ? " — Hit" : "") +
    " · [feat " + cutoff + ":" + enemy + ":" + round + "]";
}
// Only tracked rounds qualify. Never infer a round from who posted next.
export function everyoneIn(actions = [], names = []) {
  const table = new Set(), rounds = new Map();
  const need = Math.max(2, Math.min(3, names.length));
  for (const action of Array.isArray(actions) ? actions : []) {
    const { name, text } = action ?? {};
    if (!names.includes(name)) continue;
    table.add(name);
    const key = featRoundKey(text);
    if (!key) continue;
    const heal = String(text ?? "").match(/^💚 heals (.+?) for (\d+) HP/u);
    const hit = / · ✓ DM applied(?: 🩸| 💀)?$/u.test(text) && (parseHitReport(stripFeatRound(text))?.amount ?? 0) > 0;
    if (!hit && !(heal && Number(heal[2]) > 0 && names.some(ally => ally !== name && ally === heal[1]))) continue;
    const round = rounds.get(key) ?? new Set();
    round.add(name);
    rounds.set(key, round);
    if (table.size >= need && [...table].every(hero => round.has(hero))) return true;
  }
  return false;
}
const FEAT_APPLIED_KO = / · ✓ DM applied 💀$/u;
const featById = id => FEATS.find(feat => feat.id === id) ?? null;
const inARow = (list, face) => list.some((value, at) => value === face && list[at + 1] === face);
// Each hero's d20 faces from the app's dice and death saves, in order (the
// same lines sessionStats counts; a die rolled at the table says only its
// total's face, so streaks read the app's dice).
function d20Faces(list, names) {
  const faces = new Map(names.map(name => [name, []]));
  for (const action of list) {
    const text = String(action?.text ?? "");
    const face = text.match(/^🎲 .*?\(d20: (\d+)/u)?.[1] ?? text.match(/^💀 death save (\d+)/u)?.[1];
    if (face && faces.has(action?.name)) faces.get(action.name).push(Number(face));
  }
  return faces;
}
// Every feat each hero in `names` has earned in `actions` (the night's posts,
// oldest first), in party order and then FEATS order:
// [{ hero, id, icon, name, why }].
export function earnedFeats(actions = [], names = []) {
  const list = Array.isArray(actions) ? actions : [];
  const { rows } = sessionStats(list, names);
  const faces = d20Faces(list, names);
  const knockouts = new Map(), revived = new Map(), stable = new Set(), phoenix = new Set();
  for (const action of list) {
    const name = action?.name, text = String(action?.text ?? "");
    if (!names.includes(name)) continue;
    if (/^💀 death save 20\b.*back up/u.test(text)) { revived.set(name, true); continue; }
    if (/^💀 death save \d+: succeeds — stable/u.test(text)) { stable.add(name); continue; }
    if (FEAT_APPLIED_KO.test(text) && parseHitReport(text)) {
      knockouts.set(name, (knockouts.get(name) ?? 0) + 1);
      if (revived.get(name)) phoenix.add(name);
    }
  }
  const out = [];
  for (const row of rows) {
    const has = {
      lucky: inARow(faces.get(row.name) ?? [], 20),
      hotdice: row.nat20 >= 3,
      snake: inARow(faces.get(row.name) ?? [], 1),
      overkill: row.biggest >= 30,
      centurion: row.dealt >= 100,
      hattrick: (knockouts.get(row.name) ?? 0) >= 3,
      medic: row.healed >= 30,
      defied: stable.has(row.name),
      brink: revived.has(row.name),
      phoenix: phoenix.has(row.name)
    };
    for (const feat of FEATS) if (has[feat.id]) out.push({ hero: row.name, ...feat });
  }
  if (everyoneIn(list, names)) out.push({ hero: PARTY, ...featById("everyone") });
  return out;
}
// "hero|id" for each earned feat, so the TV can spot a new one.
export const featKeys = feats => (Array.isArray(feats) ? feats : []).map(feat => feat.hero + "|" + feat.id);
// The feats in `feats` the TV hasn't shown yet (a couple at most, so a busy
// minute never floods the board; the rest wait for the next read). Marks
// the ones it returns as seen.
export function newFeats(seen, feats, max = 2) {
  const fresh = (Array.isArray(feats) ? feats : []).filter(feat => !seen.has(feat.hero + "|" + feat.id)).slice(0, max);
  for (const feat of fresh) seen.add(feat.hero + "|" + feat.id);
  return fresh;
}
// The hero card for an unlocked feat.
export function featShow(member, feat) {
  const name = String(member?.name ?? feat?.hero ?? "").trim();
  const known = featById(feat?.id);
  if (!name || !known) return null;
  return {
    kicker: "Feat unlocked!",
    icon: "🏅",
    variant: "feat",
    medal: FEAT_ART.has(known.id) ? known.id : null,
    name: name === PARTY ? "The whole party" : name,
    initials: known.icon,
    role: known.name,
    lines: [known.why],
    say: name === PARTY ? "Everyone's in! The whole party earns " + known.name + "!" : short(name) + " earns " + known.name + "!"
  };
}
// One line per feat for the host's stats panel: "🍀 Mira: Lucky Streak".
export const featLine = feat => feat.icon + " " + (feat.hero === PARTY ? "Whole party" : short(feat.hero)) + ": " + feat.name;

// ── ⚖️ Momentum: a tug-of-war bar across the TV in a fight ──────────────
// Every party post in the fight pulls the knob: hits, crits, knockouts the DM
// applied, natural 20s and healing pull toward the party; misses, natural 1s,
// a hero taking damage or going down pull toward the foes. Older swings fade
// (each post keeps 85% of the pull so far), so the bar shows who has the
// fight right now. -10 (the foes' end) to 10 (the party's end).
export const MOMENTUM_MAX = 10;
export const MOMENTUM_SURGE = 8;   // a surge at ±8 or beyond
export const MOMENTUM_REARM = 4;   // the next surge needs the knob back inside ±4
const MOMENTUM_KEEP = 0.85;
export function momentumPull(text) {
  const raw = String(text ?? "");
  const hit = parseHitReport(raw);
  if (hit) {
    if (/ · ✓ DM dismissed/u.test(raw)) return 0;
    return 1 + (hit.crit ? 2 : 0) + (/ · ✓ DM applied 💀$/u.test(raw) ? 2 : 0) + (hit.amount >= 20 ? 1 : 0);
  }
  if (/^🎯 missed .+ \(natural 1\)$/u.test(raw)) return -3;
  if (/^🎯 missed /u.test(raw)) return -1;
  // Healing someone else, or a hero's own (a potion, Second Wind, a spell on themselves).
  if (/^💚 heals .+? for \d+ HP/u.test(raw) || /^💚 regains \d+ HP/u.test(raw)) return 1;
  const hurt = raw.match(/^🩸 takes (\d+)/u);
  if (hurt) return Number(hurt[1]) >= 15 ? -2 : -1;
  if (/^💀 took \d+ damage while down/u.test(raw) || /^💀 takes \d+ damage: massive/u.test(raw)) return -3;
  if (/^💀 death save 20\b/u.test(raw)) return 3;
  if (/^💀 death save \d+: fails — dead/u.test(raw)) return -4;
  const face = raw.match(/^🎲 .*?\(d20: (\d+)/u)?.[1];
  if (face === "20") return 2;
  if (face === "1") return -2;
  return 0;
}
// The knob's place after this fight's `actions` (oldest first) by the party
// in `names`, and how many posts moved it.
export function momentum(actions = [], names = []) {
  let value = 0, moves = 0;
  for (const action of Array.isArray(actions) ? actions : []) {
    if (!names.includes(action?.name)) continue;
    const pull = momentumPull(action?.text);
    if (!pull) continue;
    value = Math.max(-MOMENTUM_MAX, Math.min(MOMENTUM_MAX, value * MOMENTUM_KEEP + pull));
    moves++;
  }
  return { value: Math.round(value * 10) / 10, moves };
}
// "party" or "foes" when the knob reaches a surge it isn't already in, else
// null. `armed` says whether the last surge has re-armed (the knob came back
// inside ±MOMENTUM_REARM); returns the new armed state too.
export function momentumSurge(value, armed) {
  if (armed && value >= MOMENTUM_SURGE) return { surge: "party", armed: false };
  if (armed && value <= -MOMENTUM_SURGE) return { surge: "foes", armed: false };
  return { surge: null, armed: armed || Math.abs(value) <= MOMENTUM_REARM };
}
// ⏳ How long one side has held the fight: `pin` is { side, since } (the
// combat round the knob reached that end of the bar), kept while it stays
// there (±MOMENTUM_SURGE or beyond) and dropped when it leaves. Returns the
// new pin, or null.
export function momentumPin(pin, value, round) {
  const side = value >= MOMENTUM_SURGE ? "party" : value <= -MOMENTUM_SURGE ? "foes" : null;
  const now = Number(round) || 0;
  if (!side || now <= 0) return null;
  return pin?.side === side && pin.since <= now ? pin : { side, since: now };
}
// The quiet tag beside that end of the bar ("3 rounds") once a side has
// held it into a third round, else "".
export const MOMENTUM_HELD = 3;
export function momentumHeld(pin, round) {
  const held = pin ? (Number(round) || 0) - pin.since + 1 : 0;
  return held >= MOMENTUM_HELD ? held + " rounds" : "";
}
// The knob's place on the bar, 0 (foes' end) to 100 (party's end).
export const momentumPercent = value => Math.round((Math.max(-MOMENTUM_MAX, Math.min(MOMENTUM_MAX, Number(value) || 0)) + MOMENTUM_MAX) / (2 * MOMENTUM_MAX) * 1000) / 10;

// ── 🤝 Tag teams: heroes landing hits on the same foe back to back ────────
// Two different heroes hitting the same foe one after the other is a tag
// team; a third (or more) joining before anyone switches foes is a pile-on,
// four or more a full assault. A hit the DM dismissed is skipped (it neither
// counts nor breaks the chain), a hit on another foe starts a new chain, and
// the same hero hitting twice in a row starts over with that hero. Each
// combo is returned once, at the post that made it, with that post's id.
const TAG_ENEMY_MAX = 24;
export function tagTeams(actions = [], names = []) {
  const combos = [];
  let chain = null;
  (Array.isArray(actions) ? actions : []).forEach((action, at) => {
    if (!names.includes(action?.name)) return;
    const raw = String(action?.text ?? "");
    if (/ · ✓ DM dismissed/u.test(raw)) return;
    // Read like the session stats: a typed report may not follow the attack
    // card's "— detail" form.
    const hit = raw.match(/^🎯 hit (.+?) for (\d+) damage/u);
    if (!hit || !Number(hit[2])) return;
    const enemy = hit[1].trim();
    const key = enemy.toLowerCase();
    if (!chain || chain.key !== key || chain.last === action.name) {
      chain = { key, enemy, heroes: [action.name], last: action.name };
      return;
    }
    chain.last = action.name;
    if (chain.heroes.includes(action.name)) return;
    chain.heroes.push(action.name);
    combos.push({ at, id: action.id ?? null, enemy: chain.enemy, heroes: chain.heroes.slice(), size: chain.heroes.length });
  });
  return combos;
}
const tagFoe = enemy => {
  const name = String(enemy ?? "").replace(/\s+/g, " ").trim();
  return name.length > TAG_ENEMY_MAX ? name.slice(0, TAG_ENEMY_MAX - 1).trimEnd() + "…" : name;
};
const tagNames = heroes => {
  const list = heroes.map(short);
  return list.length > 1 ? list.slice(0, -1).join(", ") + " & " + list[list.length - 1] : list.join("");
};
// What the TV flashes for a combo, and its line in the battle report.
export function tagTeamFlash(combo) {
  const foe = tagFoe(combo.enemy);
  if (combo.size >= 4) return { text: ("Full assault · " + combo.size + " heroes on " + foe).toUpperCase(), kind: "red" };
  return { text: ((combo.size === 3 ? "Pile-on · " : "Tag team · ") + tagNames(combo.heroes) + " on " + foe).toUpperCase(), kind: "gold" };
}
export function tagTeamLine(combo) {
  const foe = tagFoe(combo.enemy);
  if (combo.size >= 4) return "⚡ Full assault: " + combo.size + " heroes on " + foe;
  return (combo.size === 3 ? "🔥 Pile-on: " : "🤝 Tag team: ") + tagNames(combo.heroes) + " on " + foe;
}
// The fight's best combo: the most heroes, the earliest on a tie.
export function bestTagTeam(combos = []) {
  return combos.reduce((best, combo) => (!best || combo.size > best.size ? combo : best), null);
}

// ── The current fight's posts on a TV that opened mid-fight ─────────────
// The room keeps fightEnd, the newest post id when its last fight ended
// (migration 0054). Posts at or before it belong to that fight (or earlier),
// so they never feed this fight's Momentum bar or tag teams. With no
// fightEnd (null: no fight has ended in this room yet) every post counts.
export function fightPostsAfter(actions = [], fightEnd = null) {
  const list = Array.isArray(actions) ? actions : [];
  const end = fightEnd == null || fightEnd === "" ? NaN : Number(fightEnd);
  return Number.isFinite(end) ? list.filter(action => (Number(action?.id) || 0) > end) : list.slice();
}

// ── The nemesis on the TV. The journal's nemesis (PR 190) lived on phones
// only; the TV now plays a card when they walk into a fight ("The nemesis
// returns") and when they slip away ("Got away", with what they hold against
// the party). Pure helpers: the TV reads the journal and the fight it already
// has, so it adds no Claude call and no database change.
const nemesisKey = name => String(name ?? "").toLowerCase().replace(/^the\s+/, "").replace(/\s+/g, " ").trim();
// The nemesis among this fight's enemies: an enemy named exactly like them,
// or their name followed by more ("Countess Vex, Ascended"). Down or fled
// enemies don't count. Returns that enemy, or null. A beaten nemesis never
// returns.
export function nemesisInFight(nemesis, enemies = []) {
  const name = nemesisKey(nemesis?.name);
  if (!name || nemesis?.beaten === true) return null;
  return (Array.isArray(enemies) ? enemies : []).find(enemy => {
    if (!enemy || enemy.fled === true || enemy.status === "down") return false;
    const key = nemesisKey(enemy.name);
    return key === name || (key.startsWith(name) && /^[\s,(:–—-]/u.test(key.slice(name.length)));
  }) ?? null;
}
const escapedTimes = count => count === 1 ? "Escaped once" : count === 2 ? "Escaped twice" : "Escaped " + count + " times";
// The entrance card: who, how often they've got away, and the newest grudge.
export function nemesisEntrance(nemesis) {
  const name = String(nemesis?.name ?? "").trim();
  if (!name) return null;
  const escapes = Math.max(0, Math.trunc(Number(nemesis?.escapes) || 0));
  const grudge = (Array.isArray(nemesis?.grudges) ? nemesis.grudges : []).at(-1) ?? "";
  return {
    mode: "returns",
    kicker: escapes || grudge ? "The nemesis returns" : "Your nemesis",
    name,
    title: escapes ? escapedTimes(escapes) + ", and back for more" : String(nemesis?.note ?? "").trim() || "They remember you",
    lines: grudge ? ["Remembers: " + grudge] : [],
    say: (escapes || grudge ? "The nemesis returns. " : "Your nemesis. ") + name + "!"
  };
}
// The getaway card, from the journal before and after a refresh: the same
// nemesis, not beaten, with more escapes than before. Lists up to three of
// their grudges, newest first. Null when nothing new happened.
export function nemesisGetaway(before, after) {
  if (!before || !after || after.beaten === true || nemesisKey(before.name) !== nemesisKey(after.name)) return null;
  const escapes = Math.max(0, Math.trunc(Number(after.escapes) || 0));
  if (escapes <= Math.max(0, Math.trunc(Number(before.escapes) || 0))) return null;
  const grudges = (Array.isArray(after.grudges) ? after.grudges : []).slice(-3).reverse();
  return {
    mode: "escaped",
    kicker: "Got away",
    name: after.name,
    title: escapedTimes(escapes) + ". They'll be back.",
    lines: grudges.map(grudge => "Remembers: " + grudge),
    say: after.name + " got away!"
  };
}
// A nemesis beaten for good (it was at large before this refresh).
export function nemesisFallen(before, after) {
  if (!before || !after || before.beaten === true || after.beaten !== true || nemesisKey(before.name) !== nemesisKey(after.name)) return null;
  return { text: "☠️ " + String(after.name).replace(/^The /, "") + " is beaten for good", kind: "gold" };
}

// ── "Previously on…", built for the DM. The recap used to be the history's
// last chapter only; now it adds what the table kept from last time: last
// night's MVP and best healer (the Hall of Heroes keeps each hero's numbers
// for the night its awards were posted), the natural 20s, where the nemesis
// stands and the quests still open. Pure, no Claude call. `night` is
// tonight's hall key, so awards already posted tonight aren't "last time".
const recapNames = name => String(name ?? "").replace(/^The /, "").trim();
const listWords = items => items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items.at(-1);
export function lastTimeRecap(journal, { night = "" } = {}) {
  const lines = [];
  const hall = cleanHall(journal?.hall);
  const last = hall?.night && hall.night !== night ? Object.entries(hall.last ?? {}) : [];
  if (last.length) {
    const by = stat => last.filter(([, row]) => (Number(row?.[stat]) || 0) > 0).sort((a, b) => b[1][stat] - a[1][stat] || b[1].dealt - a[1].dealt);
    const mvp = by("mvp")[0] ?? by("dealt")[0];
    if (mvp) lines.push(by("mvp")[0]
      ? "Last time, " + recapNames(mvp[0]) + " was the MVP" + (mvp[1].dealt ? ", with " + mvp[1].dealt + " damage dealt." : ".")
      : "Last time, " + recapNames(mvp[0]) + " dealt the most damage, " + mvp[1].dealt + ".");
    const healer = by("healed")[0];
    if (healer && healer[0] !== mvp?.[0]) lines.push(recapNames(healer[0]) + " kept the party standing with " + healer[1].healed + " healing.");
    const twenties = by("nat20");
    const total = twenties.reduce((sum, [, row]) => sum + row.nat20, 0);
    if (total) lines.push(total === 1 ? recapNames(twenties[0][0]) + " rolled a natural 20." : "The dice gave " + listWords(twenties.slice(0, 3).map(([name]) => recapNames(name))) + " " + total + " natural 20s.");
  }
  const nemesis = cleanNemesis(journal?.nemesis);
  if (nemesis && !nemesis.beaten) {
    const grudge = nemesis.grudges.at(-1);
    const times = nemesis.escapes === 1 ? "" : nemesis.escapes === 2 ? " (twice now)" : " (" + nemesis.escapes + " times now)";
    lines.push(nemesis.escapes
      ? nemesis.name + " got away" + times + (grudge ? " and hasn't forgotten: " + grudge.replace(/[.!]+$/, "") + "." : ".")
      : nemesis.name + " is still out there.");
  }
  const open = (Array.isArray(journal?.quests) ? journal.quests : []).filter(quest => quest?.title && quest.done !== true).slice(-2).reverse();
  if (open.length) lines.push("Still unfinished: " + open.map(quest => String(quest.title).replace(/[.!]+$/, "")).join("; ") + ".");
  return lines;
}
// The whole recap: the history's chapter (shortened to leave room) and the
// lines above, as one "🎬 Previously on…" post. Empty when there's nothing.
export const RECAP_MAX = 1400;
export function autoRecap(history, journal, options = {}) {
  const lines = lastTimeRecap(journal, options);
  const chapter = previouslyParts(previouslyOn(history, lines.length ? 520 : 700));
  if (!chapter && !lines.length) return "";
  const body = [chapter?.body, lines.join(" ")].filter(Boolean).join("\n\n");
  const text = PREVIOUSLY + (chapter?.title ? " " + chapter.title : "") + "\n\n" + body;
  return text.length > RECAP_MAX ? text.slice(0, RECAP_MAX).replace(/\s+\S*$/, "") + "…" : text;
}

// ── 🙏 Bless: +1d4 on the blessed's attack rolls and saving throws, added by
// the dice tray. The cast is a story post naming who gets it; in a fight the
// usual effect timer ("⏳ Bless (concentration): …") says how long it lasts.
// It lives here and not in encounter.js so the server's combat rules (which
// only read the totals) stay the same. No Claude call, no database change. ──
export const BLESS_MINUTES = 10; // how long one cast outside a fight stays up on the phones
export const blessMax = level => 2 + Math.max(1, Number(level) || 1); // three, one more per slot level above 1st
export const blessPost = names => "🙏 casts Bless on " + names.join(", ");
export function parseBless(text) {
  const match = String(text ?? "").match(/^🙏 casts Bless on (.+)$/u);
  return match ? match[1].split(", ").map(name => name.trim()).filter(Boolean) : null;
}
const concentrationOver = text => /^(🧠 loses concentration|is no longer concentrating|⏳ .+ \(concentration\): )/iu.test(text);
// Who a caster's newest Bless is on.
export const blessTargets = (lines, who) => parseBless([...(lines ?? [])].filter(line => line.name === who && parseBless(line.text))
  .sort((a, b) => Number(a.id) - Number(b.id)).at(-1)?.text) ?? [];
// Casts with no fight timer yet that are still up: [{ who, targets }].
export function blessWaiting(actions, now = Date.now()) {
  const up = new Map();
  for (const action of [...(actions ?? [])].sort((a, b) => Number(a.id) - Number(b.id))) {
    const targets = parseBless(action.text);
    if (targets) up.set(action.name, { who: action.name, targets, at: Number(action.created) || 0 });
    else if (concentrationOver(String(action.text ?? ""))) up.delete(action.name);
  }
  return [...up.values()].filter(entry => now - entry.at < BLESS_MINUTES * 60000).map(({ who, targets }) => ({ who, targets }));
}
// The recent cast and concentration lines, kept by each phone: the room read
// holds only the latest 40 posts, fewer than ten chatty minutes.
export function keepBless(kept, actions, now = Date.now()) {
  const lines = new Map((kept ?? []).map(line => [String(line.id), line]));
  for (const { id, name, text, created } of actions ?? []) if (parseBless(text) || concentrationOver(String(text ?? ""))) lines.set(String(id), { id, name, text, created });
  return [...lines.values()].filter(line => now - (Number(line.created) || 0) < BLESS_MINUTES * 60000).sort((a, b) => Number(a.id) - Number(b.id));
}
// The caster whose Bless this character has now, or null. effects: the
// fight's running timers; lines: the story lines kept for them.
export function blessedBy(name, { effects = [], lines = [], actions = [], now = Date.now() } = {}) {
  return effects.find(effect => effect.name === "Bless" && blessTargets(lines, effect.who).includes(name))?.who
    ?? blessWaiting(actions, now).find(entry => entry.targets.includes(name))?.who ?? null;
}
// Attack rolls and saving throws (death saves and concentration included),
// never damage, checks or initiative. Each label is tried by itself.
export const blessRoll = (...labels) => labels.some(label => /\bto hit\b|\bsaves?\b|\bsaving throw\b|^attack\b/i.test(String(label ?? "").trim()) && !/\bdamage\b/i.test(label));
// Added after the d20, so a natural 20 or 1 still counts as one.
export function withBless(result, die) {
  if (!result || result.natural == null) return result;
  return { ...result, total: result.total + die, bless: die, breakdown: result.breakdown + " + Bless " + die };
}
// A death save as deathSave() reads it: 20 and 1 only off the die itself.
export const blessedDeathSave = (total, natural) => natural === 20 || natural === 1 ? natural : Math.max(2, Math.min(19, total));

// A story line as the fight log on the Combat tab shows it, without the tags
// the app keeps for itself.
export const fightLogText = text => String(text ?? "").replace(/ · \[feat [^\]]*\]/gu, "").replace(/ · fight \S+$/u, "");

// ── 💥 The blast of an area attack on the battle map: what it covers, who it
// catches, and the story line that shows it on every map. Kept here, not in
// encounter.js, so the server's combat rules stay the same. ──
// self: it starts from the attacker. spares: it only touches enemies.
// spreads: it goes round corners (Fireball); anything else stops at walls.
const BLASTS = {
  "Fireball": { shape: "radius", feet: 20, spreads: true },
  "Flame Strike": { shape: "radius", feet: 10 },
  "Moonbeam": { shape: "radius", feet: 5 },
  "Call Lightning": { shape: "radius", feet: 5 },
  "Lightning Bolt": { shape: "line", feet: 100, self: true },
  "Cone of Cold": { shape: "cone", feet: 60, self: true },
  "Burning Hands": { shape: "cone", feet: 15, self: true },
  "Spirit Guardians": { shape: "radius", feet: 15, self: true, spares: true },
  "Radiance of the Dawn": { shape: "radius", feet: 30, self: true, spares: true },
  "Shadow Slash (E)": { shape: "radius", feet: 5, self: true, spares: true }
};
// An area attack's blast, or null (a volley has no shape). One the table above
// doesn't know (a new character's, one added by hand) is read from its words.
export function blastOf(attack, words = "") {
  if (!attack?.area || attack.split) return null;
  const known = BLASTS[attack.name];
  if (known) return { name: attack.name, ...known };
  const text = (attack.note ?? "") + " " + words;
  const far = "(\\d+)[- ](?:ft|foot|feet)";
  const cone = text.match(new RegExp(far + "[- ]cone", "i"));
  if (cone) return { name: attack.name, shape: "cone", feet: Number(cone[1]), self: true };
  const line = text.match(new RegExp(far + "(?: by \\d+[- ](?:ft|foot|feet))?[- ]line", "i"));
  if (line) return { name: attack.name, shape: "line", feet: Number(line[1]), self: true };
  const aura = text.match(new RegExp(far + "[- ](?:aura|emanation)", "i")) ?? text.match(new RegExp("within " + far + "\\b(?! of (?:it|the point|that point))", "i"));
  const round = text.match(new RegExp(far + "[- ](?:radius|sphere)", "i"));
  if (round) return { name: attack.name, shape: "radius", feet: Number(round[1]) };
  const cube = text.match(new RegExp(far + "[- ](?:cube|square)", "i"));
  if (cube) return { name: attack.name, shape: "radius", feet: Math.max(5, Math.round(Number(cube[1]) / 10) * 5) };
  return aura ? { name: attack.name, shape: "radius", feet: Number(aura[1]), self: true, spares: /\benem(?:y|ies)\b/i.test(text) } : null;
}
export const blastLabel = blast => blast.feet + "-ft " + blast.shape;
// The squares it covers. from: the attacker (null for one thrown at a point).
export function blastSquares(blast, from, target, walls = []) {
  if (!target || (blast.shape !== "radius" && (!from || (from[0] === target[0] && from[1] === target[1])))) return [];
  const wall = new Set(walls.map(([x, y]) => x + "," + y));
  let cells;
  if (blast.shape !== "radius") cells = areaSquares(blast, from, target);
  else if (blast.self || blast.feet <= 5) { // "within N ft", counted as the map counts moves
    cells = [];
    for (let y = 0; y < MAP_ROWS; y++) for (let x = 0; x < MAP_COLS; x++) if (mapFeet(target, [x, y]) <= blast.feet) cells.push([x, y]);
  } else cells = areaSquares(blast, null, target);
  cells = cells.filter(([x, y]) => !wall.has(x + "," + y));
  if (!wall.size) return cells;
  if (!blast.spreads) { const start = blast.shape === "radius" ? target : from; return cells.filter(cell => lineOfSight(start, cell, wall)); }
  // Round corners, never through a wall.
  const open = new Set(cells.map(([x, y]) => x + "," + y));
  const queue = open.delete(target[0] + "," + target[1]) ? [target] : [];
  for (const [x, y] of queue) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (open.delete((x + dx) + "," + (y + dy))) queue.push([x + dx, y + dy]);
  return queue;
}
// Of the pieces inside it, who it catches: enemies still standing, and friends
// even at 0 HP (damage there is a failed death save). me: the attacker.
export const blastVictims = (blast, inside, me = null) => ({
  foes: inside.filter(piece => piece.kind === "en" && piece.status !== "down").map(piece => piece.name),
  friends: blast.spares ? [] : inside.filter(piece => piece.kind === "pc" && !(blast.self && piece.index === me))
    .map(piece => piece.name + (piece.status === "down" ? " (down)" : ""))
});
// "📐 Fireball · 20-ft radius at F5 · catches Ogre, Goblin 1 · ⚠️ and Dum Dum"
export const blastLine = (blast, from, target, foes = [], friends = []) => "📐 " + blast.name + " · " + blastLabel(blast)
  + (blast.shape !== "radius" ? " from " + squareName(from) + " toward " + squareName(target) : (blast.self ? " around " : " at ") + squareName(target))
  + " · catches " + (foes.join(", ") || "no enemy") + (friends.length ? (blast.sculpts ? " · 🛡️ Sculpt Spells spares " : " · ⚠️ and ") + friends.join(", ") : "");
const spotOf = name => [name.charCodeAt(0) - 65, Number(name[1]) - 1];
export function parseBlast(text) {
  const found = String(text ?? "").match(/^📐 (.+?) · (\d+)-ft (radius|cone|line) (?:(at|around) ([A-L][1-8])|from ([A-L][1-8]) toward ([A-L][1-8])) · catches /u);
  if (!found) return null;
  const [, name, feet, shape, where, spot, from, toward] = found;
  return { blast: { name, shape, feet: Number(feet), self: where !== "at", spreads: Boolean(BLASTS[name]?.spreads), spares: Boolean(BLASTS[name]?.spares) },
    from: from ? spotOf(from) : null, target: spotOf(spot ?? toward) };
}

// ── Say it, do it: an attack typed in the story box on your own turn ("I
// drive my blade into the third one") names the enemy and the weapon, so the
// box offers it on one button that opens the Attack card with both picked.
// Words only, read right here: no Claude call, and nothing is rolled or sent
// until the player taps. Returns null or { enemy, attack }: the enemy's name
// (null when it could be more than one) and the attack's place in `attacks`
// (null when no weapon was named: the card keeps the one it had).
const STRIKE = /\b(?:attack|hit|strike|stab|slash|slice|swing|shoot|fire|punch|kick|smash|chop|cleave|hack|lunge|thrust|drive|throw|hurl|slam|bash|smite|blast|impale|skewer|jab|headbutt|tackle|snipe)(?:s|es|ing|ting|bing|ping)?\b/i;
// Going at someone counts only with who it is ("I press the second one").
const ENGAGE = /\b(?:press|rush|charge|engage|tackle|go for|go after|lay into|tear into|rip into)(?:es|s|d|ing)?\b/i;
const NOT_STRIKE = /\b(?:don['’]?t|do not|won['’]?t|not going to|instead of|stop|should|could|can) (?:\w+ ){0,2}(?:attack|hit|strike|shoot|fight)/i;
const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
const WEAPON_WORDS = [
  [/\b(?:arrows?|bow|shoot(?:s|ing)?|snipe)\b/i, /bow/i],
  [/\b(?:swords?|blades?|dagger|daggers|knife|knives)\b/i, /blade|sword|dagger|knife|rapier|scimitar/i],
  [/\b(?:fists?|punch(?:es|ing)?|kick(?:s|ing)?|headbutts?|elbow|knee)\b/i, /unarmed|fist|punch/i],
  [/\b(?:axe|hammer|maul|mace|club)\b/i, /axe|hammer|maul|mace|club|heavy/i]
];
const COMMON = /^(?:arrow|blade|sword)s?$/i; // said of any of them
const squash = text => String(text ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const wordsOf = text => String(text ?? "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const single = word => word.length > 3 ? word.replace(/s$/, "") : word;
export function readMove(text, { enemies = [], attacks = [] } = {}) {
  const said = String(text ?? "").replace(/\s+/g, " ").trim();
  if (said.length < 4 || /\?$/.test(said) || NOT_STRIKE.test(said)) return null;
  // The weapon or spell: its whole name ("hand axe" is a Handaxe), then a word
  // of its name, then what that kind of weapon is called.
  const flat = squash(said), words = new Set(wordsOf(said).map(single));
  const bare = attack => String(attack?.name ?? "").replace(/\(.*?\)| · .*$/g, "").trim();
  // The first of those that fit, when they're one weapon (a Longbow and its
  // Surprise Attack); two different ones are the player's to choose between.
  const only = fits => {
    const found = attacks.map((entry, index) => ({ index, name: squash(bare(entry)) })).filter(({ index }) => fits(attacks[index]));
    return new Set(found.map(entry => entry.name)).size === 1 ? found[0].index : -1;
  };
  const named = attacks.map((attack, index) => ({ index, name: squash(bare(attack)) })).filter(entry => entry.name.length > 3 && flat.includes(entry.name))
    .sort((a, b) => b.name.length - a.name.length)[0]?.index ?? -1;
  const partly = named >= 0 ? named : only(attack => wordsOf(bare(attack)).some(word => word.length > 3 && !STRIKE.test(word) && !COMMON.test(word) && words.has(single(word))));
  const strikes = STRIKE.test(said);
  const engages = !strikes && named < 0;
  if (engages && !ENGAGE.test(said)) return null;
  // "I cast Bless" or a spell that isn't an attack: nothing to offer.
  if (/\bcast(?:s|ing)?\b/i.test(said) && partly < 0) return null;
  let attack = partly;
  if (attack < 0) for (const [spoken, kind] of WEAPON_WORDS) if (attack < 0 && spoken.test(said)) attack = only(entry => kind.test(bare(entry)));
  // The enemy: the first one named after the blow (else the first named), by its name, its letter and number ("G2"),
  // "#2", "number two", "the second", or the only one it could be.
  const up = enemies.filter(enemy => enemy?.name && enemy.status !== "down");
  const lower = said.toLowerCase();
  const at = [];
  const see = (enemy, index) => { if (index >= 0) at.push({ enemy, index }); };
  const kinds = new Map();
  for (const enemy of up) {
    const name = enemy.name.toLowerCase();
    see(enemy, lower.search(new RegExp("(?<![\\p{L}\\p{N}])" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}])", "u")));
    const [, kind, number] = name.match(/^(.+?)(?: (\d+))?$/) ?? [];
    for (const word of new Set(wordsOf(kind).filter(word => word.length > 2 && word !== "the"))) kinds.set(word, [...(kinds.get(word) ?? []), enemy]);
    if (!number) continue;
    const parts = wordsOf(kind);
    const letters = [...new Set([...parts.map(word => word[0]), parts.map(word => word[0]).join("")])].join("|");
    const last = parts.at(-1) ?? "", ordinal = ORDINALS[number - 1];
    see(enemy, lower.search(new RegExp("(?:\\b(?:" + letters + ") ?" + number + "\\b|# ?" + number + "\\b|\\bnumber " + number + "\\b|\\b" + (last || "one") + "s? #?" + number + "\\b|\\b" + number + "(?:st|nd|rd|th)\\b" + (ordinal ? "|\\bthe " + ordinal + "\\b" : "") + ")")));
  }
  // "The second ogre" is never Goblin 2, though both have a 2.
  const kindOf = enemy => wordsOf(enemy.name);
  const fits = ({ enemy, index }) => {
    const next = wordsOf(lower.slice(index).replace(/^(?:the )?[^\s]+/u, "")).at(0) ?? "";
    const others = kinds.get(next) ?? kinds.get(single(next));
    return !others || kindOf(enemy).some(word => word === next || word === single(next));
  };
  for (const entry of [...at]) if (!fits(entry)) at.splice(at.indexOf(entry), 1);
  for (const [word, list] of kinds) if (list.length === 1) see(list[0], lower.search(new RegExp("\\b" + word + "s?\\b", "u")));
  if (engages && !at.length) return null;
  const blow = lower.search(STRIKE);
  at.sort((a, b) => (a.index < blow) - (b.index < blow) || a.index - b.index);
  // Two it could be ("the second one", with a Goblin 2 and an Ogre 2): ask.
  const first = new Set(at.filter(entry => entry.index === at[0].index).map(entry => entry.enemy));
  const enemy = first.size > 1 ? null : at[0]?.enemy ?? (up.length === 1 ? up[0] : null);
  return up.length ? { enemy: enemy?.name ?? null, attack: attack < 0 ? null : attack } : null;
}
export const moveLabel = (move, attacks = []) => move?.enemy == null && move?.attack == null ? "⚔️ Make it an attack" : "⚔️ Attack" + (move?.enemy ? " " + move.enemy : "") + (move?.attack != null && attacks[move.attack] ? " with " + String(attacks[move.attack].name).replace(/ ?\(.*?\)/g, "") : "");

// ── One-tap attacks: extra damage that's only decided once the attack hits
// (Sneak Attack, a smite). It changes neither the d20 nor who's hit, so the
// one tap doesn't ask for it up front: it stops on the hit and offers it.
export const laterOption = option => Boolean(option?.damage) && option.lasts === "attack" && !option.hit && !option.mode && !option.auto && !option.every && !option.cast && !option.choices;

// ── 🔮 Call the round: something to do while the others take their turns.
// Before a round's first hit lands, every player calls one thing about it on
// their phone (the biggest hit, the first enemy to fall, how many hits land);
// the TV says who called it. Bragging rights only: it changes no roll and no
// rule. A call is a post ("🔮 calls Mira (biggest hit) · call 41:foe:3") that
// no story, TV strip or Claude prompt shows. Every screen works out the answer
// from the fight's own hits, which carry their round (withFeatRound), so it
// needs no Claude call, no database change and nothing from the DM.
const CALL_MARK = "🔮 calls ";
const CALL_KINDS = { heavy: "biggest hit", falls: "first to fall", hits: "hits landed" };
const CALL_POST = /^🔮 calls (.{1,60}) \((biggest hit|first to fall|hits landed)\) · call (\d+:[a-zA-Z0-9_-]{1,80}):([1-9]\d*)$/u;
export const NOBODY_FALLS = "Nobody";
export const HIT_COUNTS = ["0 to 2", "3 to 5", "6 or more"];
const callName = pick => String(pick).replace(/[\n()]/g, " ").trim().slice(0, 60);
const CALL_FOES_MAX = 6; // with more, the first to fall is a lottery
export const isRoundCall = text => String(text ?? "").startsWith(CALL_MARK);
export const callPick = callName;
export const roundCallPost = (kind, pick, fight, round) => CALL_MARK + callName(pick) + " (" + CALL_KINDS[kind] + ") · call " + fight + ":" + round;
export function parseRoundCall(text) {
  const found = String(text ?? "").match(CALL_POST);
  return found ? { pick: found[1], kind: Object.keys(CALL_KINDS).find(kind => CALL_KINDS[kind] === found[2]), fight: found[3], round: Number(found[4]) } : null;
}
// The fight as its hits name it (see withFeatRound), or null.
export function callFight(state) {
  const enemy = String(state?.combat?.enemies?.[0]?.id ?? ""), cutoff = Number(state?.fightEnd ?? 0);
  return /^[a-zA-Z0-9_-]{1,80}$/.test(enemy) && Number.isSafeInteger(cutoff) && cutoff >= 0 && Object.hasOwn(state ?? {}, "fightEnd") ? cutoff + ":" + enemy : null;
}
const roundHits = (posts, fight, round) => (posts ?? []).filter(post => featRoundKey(post?.text) === fight + ":" + round && String(post.text).startsWith("🎯 hit "));
// What's open to call: this round until its first hit, then the next one.
// `names`: the heroes in the fight, in party order; `foesShown`: no enemy is
// hidden from the players, so naming them gives nothing away. The three
// questions take turns.
export function roundCallNow(state, posts, names, foesShown = true) {
  const fight = callFight(state), combat = state?.combat;
  if (!fight || (names ?? []).length < 2) return null;
  const current = Math.max(1, Number(combat.round) || 1);
  const round = roundHits(posts, fight, current).length ? current + 1 : current;
  const foes = (combat.enemies ?? []).filter(enemy => enemy.status !== "down").map(enemy => enemy.name);
  if (!foes.length) return null;
  const turn = (hash(fight) + round) % 3;
  const kind = turn === 1 && foesShown && foes.length <= CALL_FOES_MAX && new Set(foes).size === foes.length ? "falls" : turn === 2 ? "hits" : "heavy";
  return {
    fight, round, kind,
    question: kind === "heavy" ? "Who lands the biggest hit?" : kind === "falls" ? "Which enemy goes down first?" : "How many hits does the party land?",
    options: kind === "heavy" ? [...names] : kind === "falls" ? [...foes, NOBODY_FALLS] : HIT_COUNTS
  };
}
// Every round that was called, oldest first: { fight, round, calls: Map name →
// { pick, kind }, over, right: names who called it, answer: { heavy, falls,
// hits }, lead } . A call counts when it's in before the round's first hit; the
// newest one wins. A round is over once the fight moved past it (or ended) and
// the DM has settled its last hit.
export function roundCalls(state, posts, names) {
  const fight = callFight(state), now = Number(state?.combat?.round) || 0;
  const list = [...(posts ?? [])].sort((a, b) => Number(a.id) - Number(b.id));
  const rounds = new Map();
  for (const post of list) {
    const call = parseRoundCall(post?.text);
    if (!call || !(names ?? []).includes(post.name)) continue;
    const key = call.fight + ":" + call.round;
    if (!rounds.has(key)) rounds.set(key, { key, fight: call.fight, round: call.round, calls: new Map() });
    const first = roundHits(list, call.fight, call.round)[0];
    if (!first || Number(post.id) < Number(first.id)) rounds.get(key).calls.set(post.name, { pick: call.pick, kind: call.kind });
  }
  return [...rounds.values()].filter(entry => entry.calls.size).map(entry => {
    const sent = roundHits(list, entry.fight, entry.round);
    const hits = sent.filter(post => / · ✓ DM applied/u.test(post.text)).map(post => ({ name: post.name, amount: parseHitReport(stripFeatRound(post.text))?.amount ?? 0, enemy: parseHitReport(stripFeatRound(post.text))?.enemy ?? "", down: FEAT_APPLIED_KO.test(post.text) })).filter(hit => hit.amount > 0);
    const live = entry.fight === fight;
    const over = live ? now > entry.round && (now > entry.round + 1 || sent.every(post => / · ✓ DM /u.test(post.text))) : true;
    const top = Math.max(0, ...hits.map(hit => hit.amount));
    const heavy = [...new Set(hits.filter(hit => hit.amount === top).map(hit => hit.name))];
    const answer = { heavy, top, falls: hits.find(hit => hit.down)?.enemy ?? NOBODY_FALLS, hits: HIT_COUNTS[hits.length > 5 ? 2 : hits.length > 2 ? 1 : 0], count: hits.length };
    // A round the fight never got to (it ended first) has no answer.
    const played = live || sent.length > 0;
    const right = !over || !played ? [] : [...entry.calls].filter(([, call]) => call.kind === "heavy" ? heavy.some(name => sameName(callName(name), call.pick)) : sameName(callName(answer[call.kind]), call.pick)).map(([name]) => name);
    return { ...entry, over, played, answer, right };
  });
}
// How the calls went, per hero: { right, called }, the best first.
export function callTally(rounds) {
  const tally = new Map();
  for (const round of rounds ?? []) if (round.over && round.played) for (const name of round.calls.keys()) {
    const row = tally.get(name) ?? { name, right: 0, called: 0 };
    row.called++;
    if (round.right.includes(name)) row.right++;
    tally.set(name, row);
  }
  return [...tally.values()].sort((a, b) => b.right - a.right || a.called - b.called);
}
// "Mira's 26 was the biggest hit of round 3", for the TV and the phones.
export function callAnswer(round, kind) {
  const { heavy, top, falls, count } = round.answer;
  if (kind === "heavy") return heavy.length ? joinNames(heavy.map(short)) + (heavy.length > 1 ? " tied for the biggest hit of round " + round.round + " with " + top : " landed the biggest hit of round " + round.round + ": " + top) : "Nobody landed a hit in round " + round.round;
  if (kind === "falls") return sameName(falls, NOBODY_FALLS) ? "No enemy fell in round " + round.round : short(falls) + " fell first in round " + round.round;
  return "The party landed " + count + " hit" + (count === 1 ? "" : "s") + " in round " + round.round;
}
// The TV's card when somebody called it, or null.
export function callShow(round, tally = []) {
  if (!round?.over || !round.right.length) return null;
  const kinds = [...new Set(round.right.map(name => round.calls.get(name).kind))];
  const best = tally[0]?.right > 1 ? tally.filter(row => row.right === tally[0].right) : [];
  const who = joinNames(round.right.map(short));
  return { kicker: "Called it!", icon: "🔮", variant: "feat", initials: "🔮", name: who, role: "",
    lines: [...kinds.map(kind => callAnswer(round, kind)), ...(best.length ? [joinNames(best.map(row => short(row.name))) + (best.length > 1 ? " lead" : " leads") + " the night with " + best[0].right + " right"] : [])].slice(0, 3),
    say: who + " called it! " + callAnswer(round, kinds[0]) + "." };
}
// Tonight's award for the best eye at the table (two right calls or more).
export function oracleAward(tally) {
  const best = (tally ?? [])[0];
  return best?.right > 1 ? { title: "🔮 The Oracle", name: best.name, text: "🔮 The Oracle: " + short(best.name) + " (called " + best.right + " of " + best.called + " rounds)" } : null;
}
