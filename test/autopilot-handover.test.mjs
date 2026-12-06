// Hand-overs between a host screen and the server's autopilot (Dot's three
// checks): a reaction still being chosen survives and its hit lands once;
// Shield, a reaction, legendary and lair actions aren't used twice and come
// back at their reset points; and the pre-game check tells an open tab or a
// server on older combat rules from one that matches.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fightUsed, usedAsk, reactionsDue, usedSettle, reactionWaitText, shieldFromUsed, reactionSpent, lairDueUsed,
  legendaryDueUsed, laterLegendary, laterRound, enemyTurn, REACTION_WAIT_MS } from "../src/autopilot.js";
import { reactionUsedText, reactionDeclinedText, publicEnemies } from "../src/encounter.js";
import { RULES } from "../src/rules-version.js";
import { rulesFingerprint, rulesFile } from "../scripts/rules-version.mjs";
import { pregameSql, pregameChecks, pregameReport } from "../scripts/pregame.mjs";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
// What the database hands the other driver: memory.used as JSON.
const handOver = used => JSON.parse(JSON.stringify({ used }));
const wizard = { name: "The Wizard", role: "Wizard", moves: "combat | Shield, Magic Missile — reactions and spells" };
const rogue = { name: "The Rogue", role: "Rogue", moves: "combat | Uncanny Dodge — halve a hit" };
const goblin = (id, extra = {}) => ({ id, name: "Goblin " + id, ac: 13, hp: 7, maxHp: 7, initiative: 12, saves: {}, attacks: [["Scimitar", 4, "1d6+2"]], conditions: [], ...extra });
const fightRoom = (enemies, combat = {}) => ({
  party: [wizard, rogue], actions: [],
  hp: { "The Wizard": { hp: 20, max: 20, ac: 14 }, "The Rogue": { hp: 20, max: 20, ac: 14 } },
  combat: { round: 1, turn: "en:1", party: { 0: 15, 1: 10 }, enemies: publicEnemies(enemies), ...combat }
});

test("a reaction the server asked survives the hand-over, and the screen settles its hit once", async () => {
  const enemies = [goblin("1")];
  const room = fightRoom(enemies);
  const t0 = 1_000_000;
  // The server's goblin hits the Wizard (15 vs AC 14): Shield is asked and the hit waits.
  const run = enemyTurn({ enemy: enemies[0], room, index: 0, random: () => 0.5 });
  assert.equal(run.reaction.name, "Shield");
  let used = usedAsk(fightUsed({}, room), { id: run.reaction.id, name: "Shield", index: 0, hits: run.held, saves: run.heldSaves,
    at: t0, round: 1, turn: "en:1", by: "server" });
  // The server stops; a screen takes over with what the table keeps.
  const atScreen = fightUsed(handOver(used), room);
  assert.equal(atScreen.reactions.length, 1);
  // No answer yet: it still waits, and the card says on whom and who can act.
  const waiting = reactionsDue(room, atScreen, t0 + 20000);
  assert.deepEqual([waiting.settle.length, waiting.waiting.length], [0, 1]);
  const text = reactionWaitText(room, atScreen, t0 + 20000);
  assert.match(text, /^Waiting on Wizard to answer Shield on their phone \(or the DM rules it on the card\): the hit lands as rolled in 40s\.$/);
  // The Wizard answers on their phone: the screen settles it, once.
  const answered = { ...room, actions: [{ id: 9, character: 0, text: reactionUsedText("Shield", run.reaction.id) }] };
  const due = reactionsDue(answered, atScreen, t0 + 25000);
  assert.equal(due.settle.length, 1);
  assert.equal(due.settle[0].used, true);
  assert.deepEqual(due.settle[0].outcome.hits, [], "Shield: the hit misses, nothing it carried lands");
  used = usedSettle(atScreen, due.settle[0].ask, true);
  assert.deepEqual(used.reactions, []);
  assert.deepEqual(used.settled, [run.reaction.id]);
  // Exactly once: back at the server (or another screen), the answer is still
  // in the story, but the hit is never settled again.
  const back = fightUsed(handOver(used), answered);
  assert.deepEqual(reactionsDue(answered, back, t0 + 30000).settle, []);
  assert.deepEqual(reactionsDue(answered, { ...back, reactions: [due.settle[0].ask] }, t0 + 30000).settle, [], "even if a stale copy lists it");
  // Shield stays up and the reaction is spent, wherever the fight is run.
  assert.equal(shieldFromUsed(answered, enemies, back, 0), true);
  assert.equal(reactionSpent(answered, enemies, back, 0), true);
});

test("no answer within the minute: the hit lands as rolled, once, by whoever runs the fight", () => {
  const enemies = [goblin("1")];
  const room = fightRoom(enemies);
  const ask = { id: "dodge1", name: "Uncanny Dodge", index: 1, hits: [{ amount: 9, crit: false, source: "Goblin 1's Scimitar" }], saves: [], at: 1000, round: 1, turn: "en:1", by: "screen" };
  const used = usedAsk(fightUsed({}, room), ask);
  const late = reactionsDue(room, fightUsed(handOver(used), room), 1000 + REACTION_WAIT_MS + 1);
  assert.equal(late.settle.length, 1);
  assert.equal(late.settle[0].answered, false);
  assert.deepEqual(late.settle[0].outcome.hits.map(hit => hit.amount), [9]);
  const after = usedSettle(used, ask, false);
  assert.equal(reactionSpent(room, enemies, after, 1), false, "not used: their reaction is still there");
  assert.deepEqual(reactionsDue(room, after, 1000 + REACTION_WAIT_MS * 2).settle, []);
  // Took the hit (declined): lands as rolled too.
  const declined = { ...room, actions: [{ id: 3, character: 1, text: reactionDeclinedText("dodge1") }] };
  assert.equal(reactionsDue(declined, used, 1010).settle[0].used, false);
  // Uncanny Dodge answered: half, and the saves it held go through.
  const withSave = usedAsk(fightUsed({}, room), { ...ask, saves: [{ save: { roll: "Constitution save" }, source: "Goblin 1's poison", failed: 7, saved: 3 }] });
  const dodged = reactionsDue({ ...room, actions: [{ id: 4, character: 1, text: reactionUsedText("Uncanny Dodge", "dodge1") }] }, withSave, 1010).settle[0];
  assert.deepEqual(dodged.outcome.hits.map(hit => hit.amount), [4]);
  assert.equal(dodged.outcome.saves.length, 1);
});

test("a reaction the screen asked is the server's to settle after a hand-over, and the screen drops its own copy", async () => {
  const enemies = [goblin("1")];
  const room = fightRoom(enemies);
  // The screen's ask, as it keeps it with the table: the weapon hit and a rider's save.
  const ask = { id: "scr123", name: "Shield", index: 0, at: 5, round: 1, turn: "en:1", by: "screen",
    hits: [{ amount: 6, crit: false, source: "Goblin 1's Scimitar" }],
    saves: [{ save: { roll: "Constitution save", target: { kind: "DC", value: 12 } }, source: "Goblin 1's Scimitar", failed: 4, saved: 2, type: "", condition: null }] };
  const used = usedAsk(fightUsed({}, room), ask);
  const declined = { ...room, actions: [{ id: 7, character: 0, text: reactionDeclinedText("scr123") }] };
  const atServer = reactionsDue(declined, fightUsed(handOver(used), declined), 30);
  assert.equal(atServer.settle.length, 1);
  assert.deepEqual(atServer.settle[0].outcome.hits.map(hit => hit.amount), [6]);
  assert.equal(atServer.settle[0].outcome.saves[0].failed, 4);
  const settled = usedSettle(used, ask, false);
  assert.ok(settled.settled.includes("scr123"));
  // An ask from an earlier fight is never settled in this one.
  const nextFight = fightRoom([goblin("2")]);
  assert.deepEqual(fightUsed(handOver(used), nextFight).reactions, []);
  // The wiring: the server settles every pending ask from the shared record;
  // the screen mirrors its asks there, settles the server's, and drops a
  // ruling the server already settled without landing it again.
  const index = await read("supabase/functions/dnd-advise/index.ts");
  assert.match(index, /const \{ settle, waiting \} = reactionsDue\(room, used\);/);
  assert.match(index, /setUsed\(usedSettle\(used, ask, usedIt\)\);/);
  assert.match(index, /setUsed\(usedAsk\(used, \{ id: run\.reaction\.id/);
  const app = await read("src/app.js");
  assert.match(app, /if \(!asked\) usedSave\(kept => usedAsk\(kept, \{ id: askId, name: reaction\.name, index, hits: heldHits, saves: heldSaves/);
  const step = app.slice(app.indexOf("function aiDmFightStep(now)"));
  assert.ok(step.indexOf("if (aiDmSharedReactions(now)) return true;") < step.indexOf("const all = openRulings();"), "shared asks first");
  assert.match(app, /openRulings\(\)\.filter\(entry => entry\.ask && shared\.used\.settled\.includes\(entry\.ask\)\)/);
  assert.match(app, /if \(ruling\?\.ask && !usedNow\(\)\?\.settled\?\.includes\(ruling\.ask\)\) usedSave\(shared => usedSettle\(shared, \{ id: ruling\.ask, index: ruling\.index \}, false\)\);/);
  assert.match(app, /const sharedWait = aiDmSharedWait\(now\);/);
  // A screen that asked and then handed the fight over doesn't land the answer
  // too: it reads answers only while it drives, and skips any already settled.
  const answers = app.slice(app.indexOf("function settleReactionAnswers(fresh)"), app.indexOf('$("oa-go").onclick'));
  assert.ok(answers.indexOf("if (!apDrives()) return;") > 0 && answers.indexOf("if (!apDrives()) return;") < answers.indexOf("reactionAnswerSeen = Math.max"), "the answers stay unread while watching");
  assert.match(answers, /if \(usedNow\(\)\?\.settled\?\.includes\(String\(answer\.id\)\)\) continue;/);
});

test("Shield and a used reaction carry over a hand-over in either direction, and come back at the caster's turn", () => {
  const enemies = [goblin("1")];
  const room = fightRoom(enemies);
  const ask = { id: "s1", name: "Shield", index: 0, hits: [], saves: [], at: 0, round: 1, turn: "en:1" };
  // Cast while the screen ran the fight; the server takes over.
  const cast = usedSettle(usedAsk(fightUsed({}, room), ask), ask, true);
  const atServer = fightUsed(handOver(cast), room);
  assert.equal(shieldFromUsed(room, enemies, atServer, 0), true);
  assert.equal(reactionSpent(room, enemies, atServer, 0), true);
  // The goblin swings again: Shield's +5 holds (15 misses AC 19), and no second reaction is asked.
  const again = enemyTurn({ enemy: enemies[0], room, index: 0, random: () => 0.5,
    shielded: shieldFromUsed(room, enemies, atServer, 0), canReact: !reactionSpent(room, enemies, atServer, 0) });
  assert.match(again.line, /15 misses/);
  assert.equal(again.reaction, null);
  // The same, cast under the server and read back on a screen.
  assert.equal(shieldFromUsed(room, enemies, fightUsed(handOver(atServer), room), 0), true);
  // At the start of the Wizard's next turn, both come back.
  const theirTurn = { ...room, combat: { ...room.combat, round: 2, turn: "pc:0" } };
  assert.equal(shieldFromUsed(theirTurn, enemies, atServer, 0), false);
  assert.equal(reactionSpent(theirTurn, enemies, atServer, 0), false);
  const nextSwing = enemyTurn({ enemy: enemies[0], room: { ...theirTurn, combat: { ...theirTurn.combat, turn: "en:1" } }, index: 0, random: () => 0.5,
    canReact: !reactionSpent(theirTurn, enemies, atServer, 0) });
  assert.equal(nextSwing.reaction?.name, "Shield", "their reaction is back");
  // The other character's reaction was never touched.
  assert.equal(reactionSpent(room, enemies, atServer, 1), false);
});

test("legendary actions: the boss keeps only what's left across a hand-over, and gets them back at its own turn", () => {
  // Order: Wizard (15), the boss (12), Rogue (10).
  const boss = goblin("9", { name: "Bell Keeper", legendary: 2, initiative: 12 });
  const enemies = [boss];
  const at = (round, turn) => fightRoom(enemies, { round, turn });
  // On the screen: one legendary action after the Rogue's turn in round 1.
  let used = legendaryDueUsed(at(2, "pc:0"), enemies, "pc:1@1", fightUsed({}, at(2, "pc:0"))).used;
  assert.deepEqual(used.legendary["9"], { round: 1, count: 1 });
  // The server takes over: that ended turn was answered already, so no second swing for it.
  const atServer = fightUsed(handOver(used), at(2, "pc:0"));
  assert.equal(legendaryDueUsed(at(2, "pc:0"), enemies, "pc:1@1", atServer), null);
  // With both spent under the same stamp, none is left until its turn.
  const spent = { ...atServer, legendary: { 9: { round: 1, count: 2 } }, legendaryAfter: null };
  assert.equal(legendaryDueUsed(at(2, "pc:0"), enemies, "pc:1@1", spent), null);
  // One left: one swing, and the count shows it.
  assert.equal(legendaryDueUsed(at(2, "pc:0"), enemies, "pc:1@1", { ...atServer, legendaryAfter: null }).used.legendary["9"].count, 2);
  // The boss's own turn starts a new stamp: the uses come back.
  const later = legendaryDueUsed(at(3, "pc:0"), enemies, "pc:1@2", spent);
  assert.deepEqual(later.used.legendary["9"], { round: 2, count: 1 });
  // A screen merging its own record with the table's keeps the later one.
  assert.deepEqual(laterLegendary({ round: 1, count: 1 }, { round: 1, count: 2 }), { round: 1, count: 2 });
  assert.deepEqual(laterLegendary({ round: 2, count: 1 }, { round: 1, count: 2 }), { round: 2, count: 1 });
  assert.deepEqual(laterLegendary(undefined, { round: 1, count: 1 }), { round: 1, count: 1 });
  assert.deepEqual(laterLegendary({ round: 1, count: 1 }, undefined), { round: 1, count: 1 });
});

test("the lair acts once a round across a hand-over, and again next round", () => {
  const lord = goblin("7", { name: "Drowned King", lair: [["Tide surge", 0, "0", { save: "Dex", dc: 14 }]] });
  const enemies = [lord];
  const room = fightRoom(enemies, { round: 3, turn: "pc:0" });
  // The server's lair acted in round 3; a screen takes over in the same round.
  const used = { ...fightUsed({}, room), lair: { 7: 3 } };
  const atScreen = fightUsed(handOver(used), room);
  assert.equal(lairDueUsed(room, enemies, atScreen), null);
  assert.equal(laterRound(undefined, atScreen.lair["7"]), 3, "the screen's button reads it as used");
  assert.equal(laterRound(2, 3), 3);
  assert.equal(laterRound(3, undefined), 3);
  assert.equal(laterRound(undefined, undefined), undefined);
  assert.equal(lairDueUsed({ ...room, combat: { ...room.combat, round: 4 } }, enemies, atScreen).id, "7");
});

test("the screen and the server read and write the same record, and a late server step can't undo a screen's", async () => {
  const app = await read("src/app.js");
  // The screen's buttons and its autopilot go by the merged record.
  assert.match(app, /const legendaryRecord = id => laterLegendary\(legendaryUsed\.get\(id\), usedNow\(\)\?\.legendary\?\.\[id\]\);/);
  assert.match(app, /const lairRecord = id => laterRound\(lairUsed\.get\(id\), usedNow\(\)\?\.lair\?\.\[id\]\);/);
  assert.doesNotMatch(app, /legendaryUsed\.get\(enemy\.id\)|lairUsed\.get\(enemy\.id\)/);
  assert.match(app, /usedSave\(shared => \(\{ \.\.\.shared, legendary: \{ \.\.\.shared\.legendary, \[enemy\.id\]: spent \} \}\)\);/);
  assert.match(app, /usedSave\(shared => \(\{ \.\.\.shared, lair: \{ \.\.\.shared\.lair, \[enemy\.id\]: lairRound \} \}\)\);/);
  assert.match(app, /const shielded = index => markUp\(readJson\(SHIELD_KEY\(\), \{\}\)\[index\], index\) \|\| markUp\(usedNow\(\)\?\.shields\?\.\[index\], index\);/);
  assert.match(app, /: reactionSpentHere\(index\) \? null/);
  assert.match(app, /const turnBefore = \(apShared\(\) && shared\?\.seen\) \|\| aiDmLastTurn;/);
  assert.match(app, /turnBefore !== shared\?\.legendaryAfter/);
  // A beat sent before the screen's own save finished doesn't undo it.
  assert.match(app, /if \(sentAt && !apUsedSaving && sentAt > apUsedSavedAt && row\.memory/);
  const index = await read("supabase/functions/dnd-advise/index.ts");
  assert.match(index, /let used = fightUsed\(memory, room\);/);
  assert.match(index, /const before = used\.seen \?\? memory\.lastTurn;/);
  assert.doesNotMatch(index, /memory\.(reactions|shields|reacted|lair|legendary)\b/);
  const sql = await read("supabase/migrations/0040_dnd_autopilot_shared_uses.sql");
  // The screen saves only while it drives (or nobody does); the server's step keeps memory only while it holds the lease.
  assert.match(sql, /where code = r\.code and \(\(lease_by = me and lease_until > now\(\)\) or lease_by is null or lease_until is null or lease_until < now\(\)\);/);
  assert.match(sql, /and \(lease_by is null or lease_by = 'server' or lease_until is null or lease_until < now\(\)\) then p_memory else memory end/);
  assert.match(sql, /grant execute on function public\.dnd_autopilot_used\(text, text, jsonb\) to authenticated;/);
  assert.match(sql, /r public\.dnd_rooms := public\.dnd_host_room\(p_code\);/);
  // A record with no fight tag is refused, not let through by a null check (0041).
  const check = await read("supabase/migrations/0041_dnd_autopilot_used_check.sql");
  assert.match(check, /if coalesce\(jsonb_typeof\(p_used\), ''\) <> 'object' or coalesce\(jsonb_typeof\(p_used->'fight'\), ''\) <> 'string'/);
  assert.match(check, /grant execute on function public\.dnd_autopilot_used\(text, text, jsonb\) to authenticated;/);
  const backend = await read("src/backend.js");
  assert.match(backend, /rpc\("dnd_autopilot_used", \{ p_code: code, p_screen: screen, p_used: used \}\)/);
});

test("rules version: one fingerprint for the app and dnd-advise, sent by the tab and the server", async () => {
  assert.equal(RULES, await rulesFingerprint(), "the combat rule files changed: run node scripts/rules-version.mjs");
  assert.equal(await read("src/rules-version.js"), rulesFile(RULES));
  assert.equal(await read("supabase/functions/dnd-advise/rules-version.js"), await read("src/rules-version.js"));
  const index = await read("supabase/functions/dnd-advise/index.ts");
  assert.match(index, /return reply\(\{ tables: codes\.length, rules: RULES \}\);/);
  const app = await read("src/app.js");
  assert.match(app, /backend\.autopilotBeat\(room, AP_SCREEN, drive, RULES\)/);
  const backend = await read("src/backend.js");
  assert.match(backend, /p_drive: Boolean\(drive\), p_rules: rules/);
  const sql = await read("supabase/migrations/0040_dnd_autopilot_shared_uses.sql");
  assert.match(sql, /update public\.dnd_autopilot set screen_rules = 'old', screen_rules_at = now\(\) where code = r\.code;/, "a tab from before shows as old");
  assert.match(sql, /function public\.dnd_autopilot_beat\(p_code text, p_screen text, p_drive boolean, p_rules text\)/);
  for (const file of ["scripts/build-site.mjs", "scripts/build.mjs", "src/sw.js", "src/worker.js"]) {
    const text = await read(file);
    assert.ok(text.includes('"autopilot.js"') && text.includes('"rules-version.js"'), file + " ships the modules the app imports");
  }
});

test("pre-game check: the open tab and the server on the same rules, or what to do", () => {
  const now = "2026-12-06T18:00:00Z";
  const base = { code: "d0990259b8b72133516df2a8", now, room: { keep_open: true, party: 4, host_listed: true }, ai_on: true,
    autopilot: { settings: { auto: true } }, cron: { active: true, schedule: "10 seconds" }, cron_last_ok: now, key: true,
    sweep_calls_1h: 0, ai_dm_used: 0, players_used: 0, screen: { newest: 1, ms: 40, bytes: 2048 }, newest: 1 };
  const rules = (screen, server, ago = 10) => ({ ...base, rules: { screen, server, screen_at: new Date(Date.parse(now) - ago * 1000).toISOString() } });
  const lines = report => pregameChecks(report, null, null, "r-aaaaaaaa").filter(check => /rules|Reload|update pending/.test(check.text));
  assert.deepEqual(lines(rules("r-aaaaaaaa", "r-aaaaaaaa")), [{ ok: true, text: "The host's open tab and the server run the same combat rules (r-aaaaaaaa)." }]);
  assert.deepEqual(lines(rules("r-aaaaaaaa", "r-bbbbbbbb")).map(check => [check.ok, check.text.split(":")[0]]), [["warn", "Server update pending"]]);
  assert.match(lines(rules("r-aaaaaaaa", "r-bbbbbbbb"))[0].text, /dnd-advise runs combat rules r-bbbbbbbb, this repo's are r-aaaaaaaa\. Redeploy dnd-advise from main\.$/);
  assert.match(lines(rules("r-aaaaaaaa", null))[0].text, /^Server update pending: dnd-advise didn't say which combat rules it runs/);
  assert.deepEqual(lines(rules("r-cccccccc", "r-aaaaaaaa")).map(check => [check.ok, check.text]),
    [["warn", "Reload this tab: the host's open tab runs combat rules r-cccccccc, this repo's are r-aaaaaaaa."]]);
  assert.match(lines(rules("old", "r-aaaaaaaa"))[0].text, /^Reload this tab: the host's open tab runs an older version/);
  // Both behind: both named.
  assert.deepEqual(lines(rules("old", null)).map(check => check.text.split(":")[0]), ["Server update pending", "Reload this tab"]);
  // A tab that hasn't beaten in over two minutes isn't open: only the server is compared.
  assert.deepEqual(lines(rules("old", "r-aaaaaaaa", 600)), [{ ok: true, text: "The server runs this repo's combat rules (r-aaaaaaaa). No host tab is open to compare." }]);
  // Not a full green check when they differ.
  assert.match(pregameReport(rules("r-cccccccc", "r-aaaaaaaa"), null, null, "r-aaaaaaaa"), /^Pre-game check for table d0990259: ready, with 1 thing to watch\.\n\n⚠️ Reload this tab/);
  // The SQL reads both versions and still only reads.
  const sql = pregameSql(base.code);
  assert.match(sql, /'screen', \(select screen_rules from ap\), 'screen_at', \(select screen_rules_at from ap\)/);
  assert.match(sql, /substring\(content from '"rules":"\(r-\[0-9a-f\]\{8\}\)"'\)/);
  assert.doesNotMatch(sql, /\b(insert|update|delete|drop|alter|create|grant)\b/i);
});
