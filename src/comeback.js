// ⏸️ The fight waits: what a paused fight shows until the DM picks it back up.
// The TV holds a "to be continued" screen with the fight's best moments and
// lights each hero's crest as their phone joins; every phone says where its
// player left off. All of it is read from the fight's own posts, so it costs
// no Claude call, stores nothing and never changes the fight. Pure helpers
// (no DOM), so tests can check them; app.js draws them.
import { parseHitReport, resourceLeft, resourceMax, slotKey } from "./encounter.js";
import { featRoundKey, stripFeatRound, fightPostsAfter } from "./gamenight.js";

const plain = name => String(name ?? "").replace(/^The /, "").trim();
const HURT = /^🩸 takes (\d{1,3})(?: more)? damage/u;
const DISMISSED = / · ✓ DM dismissed(?: (?:🩸|💀))?$/u;
const plural = (count, word) => count + " " + word + (count === 1 ? "" : "s");

// This fight's posts, oldest first. fightEnd cuts off the fight before; where
// a table has no fightEnd yet, the hits name their fight ("[feat 41:id:2]"),
// and nothing before the first one that names this fight counts.
export function fightPosts(actions, combat, fightEnd = null) {
  const list = fightPostsAfter(actions, fightEnd).slice().sort((a, b) => Number(a?.id) - Number(b?.id));
  if (fightEnd != null && fightEnd !== "") return list;
  const foe = String(combat?.enemies?.[0]?.id ?? "");
  const other = list.findLastIndex(action => { const key = featRoundKey(action?.text); return key && key.split(":")[1] !== foe; });
  return list.slice(other + 1);
}

const weaponOf = detail => (String(detail ?? "").match(/^with ([^,]+)/)?.[1] ?? "").replace(/\s*\([^)]*\)/g, "").trim();
// The hits one hero landed in a row (a volley, a Fireball, four swings) are
// one move: { id, hero, round, hits, amount, enemies, weapon, crit, fell, bloodied }.
export function fightMoves(posts, names) {
  const moves = [];
  let open = null;
  for (const post of Array.isArray(posts) ? posts : []) {
    const text = String(post?.text ?? "");
    if (!names.includes(post?.name)) continue;
    const hit = DISMISSED.test(text) ? null : parseHitReport(stripFeatRound(text));
    if (!hit) {
      // Someone's turn ending, or a blow taken, closes the move.
      if (/^(?:⏭️|🩸) /u.test(text)) open = null;
      continue;
    }
    const round = Number(featRoundKey(text)?.split(":")[2]) || 0;
    if (!open || open.hero !== post.name || (open.round && round && open.round !== round)) {
      open = { id: Number(post.id) || 0, hero: post.name, round, hits: 0, amount: 0, enemies: [], weapons: [], crit: false, fell: "", bloodied: "" };
      moves.push(open);
    }
    open.round ||= round;
    open.hits += 1;
    open.amount += hit.amount;
    open.crit ||= hit.crit;
    if (!open.enemies.includes(hit.enemy)) open.enemies.push(hit.enemy);
    const weapon = weaponOf(hit.detail);
    if (weapon && !open.weapons.includes(weapon)) open.weapons.push(weapon);
    if (text.endsWith("💀")) open.fell = hit.enemy;
    if (text.endsWith("🩸")) open.bloodied = hit.enemy;
  }
  // Hits from before the app marked rounds, with round 1 still to come: round 1.
  const first = moves.findIndex(move => move.round);
  if (first > 0 && moves[first].round === 1) for (const move of moves.slice(0, first)) move.round = 1;
  return moves;
}
const withWeapon = move => move.weapons.length === 1 ? " with " + move.weapons[0] : "";
// A move in the words the TV and the phones use: { title, line }.
export function moveWords(move) {
  const who = plain(move.hero), on = move.enemies.length === 1 ? move.enemies[0] : "";
  const line = move.amount + " damage" + withWeapon(move);
  if (move.fell) return { title: who + " brings down " + move.fell, line };
  if (move.enemies.length > 1) return { title: who + " hits " + move.enemies.length + " enemies at once", line };
  if (move.crit) return { title: who + " lands a critical hit", line: move.amount + " damage on " + on + withWeapon(move) };
  if (move.hits > 1) return { title: who + " lands " + plural(move.hits, "hit"), line: move.amount + " damage on " + on + withWeapon(move) };
  return { title: who + " strikes " + on, line };
}
const moveScore = move => move.amount + (move.fell ? 60 : 0) + (move.crit ? 25 : 0) + (move.enemies.length > 1 ? 10 : 0) + (move.bloodied ? 8 : 0);

// "Last time, in this fight": up to `max` moments in the order they happened,
// the biggest first when there are too many, each hero once before anyone
// twice, plus the hardest blow a hero took. [{ hero, round, title, line, kind }]
export function lastTimeBeats(posts, names, max = 5) {
  const moves = fightMoves(posts, names).map(move => ({ ...move, score: moveScore(move) })).sort((a, b) => b.score - a.score);
  const seen = new Set();
  const once = moves.filter(move => !seen.has(move.hero) && seen.add(move.hero));
  let worst = null;
  for (const post of Array.isArray(posts) ? posts : []) {
    const amount = names.includes(post?.name) ? Number(String(post?.text ?? "").match(HURT)?.[1]) || 0 : 0;
    if (amount && amount > (worst?.amount ?? 0)) worst = { id: Number(post.id) || 0, hero: post.name, amount };
  }
  const room = Math.max(1, max - (worst ? 1 : 0));
  const picked = [...once, ...moves.filter(move => !once.includes(move))].slice(0, room)
    .map(move => ({ id: move.id, hero: move.hero, round: move.round, kind: move.fell ? "fell" : "hit", ...moveWords(move) }));
  if (worst) picked.push({ id: worst.id, hero: worst.hero, round: 0, kind: "hurt", title: plain(worst.hero) + " takes a heavy blow", line: worst.amount + " damage in one go" });
  return picked.sort((a, b) => a.id - b.id);
}

// Who the TV's crests stand for: the heroes in this fight.
export const fightersIn = (party, combat, isOut = () => false) => (party ?? []).map((member, index) => ({ index, name: member.name }))
  .filter(({ index }) => !isOut(index) && (!combat?.party || !Object.values(combat.party).some(Number.isFinite) || Number.isFinite(combat.party[index])));

const LOOKS = { ok: "still fresh", bloodied: "bloodied", down: "down" };
export const foeLook = enemy => LOOKS[enemy?.status] ?? "still fresh";
export const foesLeft = combat => {
  const foes = combat?.enemies ?? [], up = foes.filter(enemy => enemy.status !== "down").length;
  return foes.length ? (up ? plural(up, "enemy").replace("enemys", "enemies") + " still standing" : "Every enemy is down") : "";
};
// When this player goes: "You're up first", or after whom.
export function whenUp(order, turn, myKey) {
  const live = (order ?? []).filter(entry => entry.status !== "down" || entry.key === turn);
  const at = live.findIndex(entry => entry.key === turn), mine = live.findIndex(entry => entry.key === myKey);
  if (at < 0 || mine < 0) return "";
  if (at === mine) return "You're up first";
  const before = live[(mine - 1 + live.length) % live.length];
  return "You go after " + plain(before.name);
}
const NTH = { 1: "1st", 2: "2nd", 3: "3rd" };
// What's left on the sheet that runs out: "Spell slots: 1st 2, 3rd 1", "Rage 2 of 4".
export function whatsLeft(sheet, used, max = 5) {
  const out = [];
  for (const resource of sheet?.resources ?? []) {
    if (resource.slots) {
      const levels = Object.keys(resource.slots).map(Number).sort((a, b) => a - b);
      out.push("Spell slots: " + (levels.map(level => [level, resourceLeft(sheet, used, slotKey(level))]).filter(([, left]) => left > 0)
        .map(([level, left]) => (NTH[level] ?? level + "th") + " ×" + left).join(", ") || "none left"));
    } else if (resourceMax(sheet, resource.name) > 0) {
      out.push(String(resource.name).replace(/\s*\([^)]*\)/g, "") + ": " + resourceLeft(sheet, used, resource.name) + " of " + resourceMax(sheet, resource.name));
    }
  }
  return out.slice(0, max);
}
// The player's own last move, or "".
export function lastMove(posts, name) {
  const mine = fightMoves(posts, [name]).at(-1);
  if (!mine) return "";
  const { title, line } = moveWords(mine);
  const did = title.slice(plain(name).length + 1);
  return "You " + did.replace(/^brings/, "brought").replace(/^hits/, "hit").replace(/^lands/, "landed").replace(/^strikes/, "struck") + ": " + line;
}
