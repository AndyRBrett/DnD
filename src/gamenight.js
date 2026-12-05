// Game-night moments for the TV board and the phones: crit and fumble
// cinematics, loot reveals and the awards ceremony. Pure helpers (no DOM), so
// tests can check them; app.js draws them.
import { boardMoment, parseHitReport } from "./encounter.js";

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
