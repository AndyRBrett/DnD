// The battle report on the TV when a fight ends (`fightRecap` in
// src/gamenight.js, `showReport` and the fight marks in src/app.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fightRecap } from "../src/gamenight.js";

const A = (name, text) => ({ name, text });
const party = ["Roan", "The White Wizard", "Theo"];

test("the report: bars by damage dealt, the fight's MVP and its biggest moments", () => {
  const report = fightRecap([
    A("Roan", "🎯 hit Ogre for 12 damage (Longsword)"),
    A("The White Wizard", "🎯 hit Ogre for 24 damage, critical (Fireball)"),
    A("The White Wizard", "💚 heals Roan for 7 HP (Cure Wounds)"),
    A("Roan", "🩸 takes 9 damage"),
    A("Roan", "🎯 hit Goblin for 5 damage (Longsword)")
  ], party, { rounds: 3 });
  assert.equal(report.title, "Victory");
  assert.equal(report.kicker, "⚔️ Battle report · 3 rounds");
  assert.equal(report.total, 41);
  assert.deepEqual(report.bars.map(bar => [bar.name, bar.dealt, bar.share, bar.mvp]), [["White Wizard", 24, 100, true], ["Roan", 17, 71, false]]);
  assert.deepEqual(report.mvp, { name: "White Wizard", why: "24 dealt · 7 healed · 1 crit" });
  assert.deepEqual(report.lines, ["💥 Biggest hit: White Wizard (24)", "🎯 Crits: White Wizard ×1", "🩹 Healing: White Wizard (7 HP)", "🛡️ Took the most: Roan (9)", "🤝 Tag team: Roan & White Wizard on Ogre"]);
  assert.equal(report.say, "Victory! Fight MVP: White Wizard.");
});

test("a fight that ends without every enemy down, one round, ties to party order", () => {
  const report = fightRecap([A("Theo", "🎯 hit Bandit for 6 damage"), A("Roan", "🎯 hit Bandit for 6 damage")], party, { rounds: 1, won: false });
  assert.equal(report.title, "The fight is over");
  assert.equal(report.kicker, "⚔️ Battle report · 1 round");
  assert.equal(report.mvp.name, "Roan");
  assert.deepEqual(report.bars.map(bar => bar.name), ["Roan", "Theo"]);
});

test("a natural 20 counts toward the MVP even with no damage dealt", () => {
  const report = fightRecap([A("Roan", "🎯 hit Ogre for 4 damage"), A("Theo", "🎲 Athletics: 25 (d20: 20 + 5)")], party);
  assert.deepEqual(report.mvp, { name: "Theo", why: "1 natural 20" });
  assert.deepEqual(report.bars.map(bar => [bar.name, bar.mvp]), [["Roan", false]]);
});

test("no hits and no healing: no report; someone off the party list never counts", () => {
  assert.equal(fightRecap([], party), null);
  assert.equal(fightRecap([A("Roan", "🩸 takes 4 damage"), A("Roan", "🎲 Athletics: 14 (d20: 9 + 5)")], party), null);
  assert.equal(fightRecap([A("Stranger", "🎯 hit Ogre for 40 damage")], party), null);
  const report = fightRecap([A("Roan", "🎯 hit Ogre for 3 damage")], party);
  assert.equal(report.kicker, "⚔️ Battle report");
  assert.deepEqual(report.lines, ["💥 Biggest hit: Roan (3)"]);
});

test("the TV plays it once per fight it saw begin, after the VICTORY flash, text only", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../src/index.html", import.meta.url), "utf8");
  assert.match(app, /board\.fightFrom = first \? null : Math\.max\(0, \.\.\.\(state\.actions \?\? \[\]\)\.map/);
  assert.match(app, /if \(board\.fightFrom != null && board\.fightLog\) keepFightPosts\(state\.actions\);/);
  assert.match(app, /setTimeout\(\(\) => boardShow\(\{ type: "report", \.\.\.report \}\), won \? 3000 : 0\)/);
  assert.match(app, /if \(!combat\) \{ board\.fightFrom = null; board\.fightLog = null; \}/);
  assert.match(app, /report: "board-report"[,} ]/);
  const show = app.slice(app.indexOf("function showReport("), app.indexOf("function showChapter("));
  assert.ok(show.length > 100 && !/innerHTML/.test(show));
  assert.match(html, /id="board-report" class="board-report" hidden/);
});

test("the report reads every post of the fight, past the room's newest 40", async () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const keep = app.slice(app.indexOf("function keepFightPosts("), app.indexOf("async function showFightReport("));
  const show = app.slice(app.indexOf("async function showFightReport("), app.indexOf("function nextShow("));
  const shown = [];
  const run = new Function("board", "backend", "isPractice", "room", "state", "inspireShown", "fightRecap", "boardShow", "setTimeout",
    keep + show + "; return { keepFightPosts, showFightReport };");
  const log = { actions: Array.from({ length: 60 }, (_, i) => ({ id: i + 11, name: "Roan", text: "🎯 hit Ogre for 1 damage" })) };
  const board = { fightFrom: 10, fightLog: new Map() };
  const api = run(board, { sessionLog: async () => log }, () => false, "ROOM", { party: [{ name: "Roan" }] }, text => text,
    (actions) => ({ total: actions.length }), item => shown.push(item), fn => fn());
  // The TV only ever saw the newest 40 (ids 31–70) and one older post (id 9).
  api.keepFightPosts([{ id: 9, name: "Roan", text: "🎯 hit Ogre for 1 damage" }, ...log.actions.slice(20)]);
  assert.equal(board.fightLog.size, 40);
  await api.showFightReport(10, board.fightLog, 3, true);
  assert.deepEqual(shown, [{ type: "report", total: 60 }]);
});

test("a missed batch mid-fight reads the log, so the biggest hit isn't lost", async () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const keep = app.slice(app.indexOf("function keepFightPosts("), app.indexOf("async function showFightReport("));
  const show = app.slice(app.indexOf("async function showFightReport("), app.indexOf("function nextShow("));
  const shown = [];
  const run = new Function("board", "backend", "isPractice", "room", "state", "inspireShown", "fightRecap", "boardShow", "setTimeout",
    keep + show + "; return { keepFightPosts, showFightReport };");
  const all = Array.from({ length: 100 }, (_, i) => ({ id: i + 11, name: "Roan", text: "🎯 hit Ogre for " + (i === 50 ? 40 : 1) + " damage" }));
  const board = { fightFrom: 10, fightLog: new Map(), fightGap: false };
  const api = run(board, { sessionLog: async () => ({ actions: all }) }, () => false, "ROOM", { party: [{ name: "Roan" }] }, text => text,
    (actions) => ({ total: actions.length, top: Math.max(...actions.map(a => Number(a.text.match(/for (\d+)/)[1]))) }), item => shown.push(item), fn => fn());
  // The first read had the fight's start; the TV then lost its connection
  // while the 40-damage hit (id 61) and others went by.
  api.keepFightPosts(all.slice(0, 40));
  assert.equal(board.fightGap, false);
  api.keepFightPosts(all.slice(60));
  assert.equal(board.fightGap, true);
  await api.showFightReport(10, board.fightLog, 5, true, board.fightGap);
  assert.deepEqual(shown, [{ type: "report", total: 100, top: 40 }]);
  // Overlapping reads never count as a gap.
  const b2 = { fightFrom: 10, fightLog: new Map(), fightGap: false };
  const api2 = run(b2, {}, () => false, "ROOM", {}, t => t, () => null, () => {}, fn => fn());
  api2.keepFightPosts(all.slice(0, 40));
  api2.keepFightPosts(all.slice(30, 70));
  assert.equal(b2.fightGap, false);
});

test("a hit posted after the fight ended never counts, kept or from the log", async () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const keep = app.slice(app.indexOf("function keepFightPosts("), app.indexOf("async function showFightReport("));
  const show = app.slice(app.indexOf("async function showFightReport("), app.indexOf("function nextShow("));
  const run = new Function("board", "backend", "isPractice", "room", "state", "inspireShown", "fightRecap", "boardShow", "setTimeout",
    keep + show + "; return { keepFightPosts, showFightReport };");
  const recap = actions => ({ total: actions.length, top: Math.max(...actions.map(a => Number(a.text.match(/for (\d+)/)[1]))) });
  // The fight ran ids 11–30; a 45-damage hit (id 31) was logged after it ended.
  const all = Array.from({ length: 21 }, (_, i) => ({ id: i + 11, name: "Roan", text: "🎯 hit Ogre for " + (i === 20 ? 45 : 2) + " damage" }));
  const shown = [];
  const board = { fightFrom: 10, fightLog: new Map(), fightGap: false };
  const api = run(board, { sessionLog: async () => ({ actions: all }) }, () => false, "ROOM", { party: [{ name: "Roan" }] }, t => t, recap, item => shown.push(item), fn => fn());
  api.keepFightPosts(all);
  await api.showFightReport(10, board.fightLog, 3, true, false, 30);
  assert.deepEqual(shown, [{ type: "report", total: 20, top: 2 }]);
  // The same from the session log after a missed batch.
  const shown2 = [];
  const b2 = { fightFrom: 10, fightLog: new Map(), fightGap: false };
  const api2 = run(b2, { sessionLog: async () => ({ actions: all }) }, () => false, "ROOM", { party: [{ name: "Roan" }] }, t => t, recap, item => shown2.push(item), fn => fn());
  api2.keepFightPosts(all.slice(0, 5));
  api2.keepFightPosts(all.slice(15));
  await api2.showFightReport(10, b2.fightLog, 3, true, b2.fightGap, 30);
  assert.deepEqual(shown2, [{ type: "report", total: 20, top: 2 }]);
  // A TV that missed the fight's last updates (ids 21–30, the 30-damage kill
  // among them) still counts them from the log, up to the room's fight end.
  const late = all.map(a => a.id === 30 ? { ...a, text: "🎯 hit Ogre for 30 damage" } : a);
  const shown3 = [];
  const b3 = { fightFrom: 10, fightLog: new Map(), fightGap: false };
  const api3 = run(b3, { sessionLog: async () => ({ actions: late }) }, () => false, "ROOM", { party: [{ name: "Roan" }] }, t => t, recap, item => shown3.push(item), fn => fn());
  api3.keepFightPosts(late.slice(0, 10));
  api3.keepFightPosts(late.slice(15));
  await api3.showFightReport(10, b3.fightLog, 3, true, b3.fightGap, 30);
  assert.deepEqual(shown3, [{ type: "report", total: 20, top: 30 }]);
  // The bound is the room's fightEnd (kept when combat ended), or else the
  // newest post the TV saw while the fight was on.
  assert.match(app, /if \(combat && board\.fightFrom != null\) board\.fightTo = Math\.max\(board\.fightTo \?\? board\.fightFrom, \.\.\.\(state\.actions \?\? \[\]\)\.map\(action => Number\(action\?\.id\) \|\| 0\)\);/);
  assert.match(app, /const to = Number\.isFinite\(ended\) && state\.fightEnd != null && ended >= board\.fightFrom \? ended : board\.fightTo \?\? null;\s+showFightReport\(board\.fightFrom, board\.fightLog, board\.fightRound, Boolean\(allDown\), Boolean\(board\.fightGap\), to\)/);
  // The hosted room keeps it when combat ends (migration 0054), and so does the local server.
  const sql = readFileSync(new URL("../supabase/migrations/0054_dnd_fight_end.sql", import.meta.url), "utf8");
  assert.match(sql, /set fight_end = coalesce\(\(select max\(a\.id\) from public\.dnd_actions a where a\.code = r\.code\), 0\)[^]*?delete from public\.dnd_combats where code = r\.code;/);
  assert.match(sql, /'fightEnd', \(select r\.fight_end from public\.dnd_rooms r where r\.code = p_code\)/);
  const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
  assert.match(worker, /fightEnds\.set\(code, Number\(last\?\.id\) \|\| 0\);\s+await db\.prepare\("DELETE FROM combats WHERE code = \?"\)/);
  assert.match(worker, /fightEnd: fightEnds\.get\(code\) \?\? null/);
});
