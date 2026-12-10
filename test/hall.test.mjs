import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cleanHall, inductHall, hallLines, hallBadgeKeys, hallBadgeById, HALL_BADGES, HALL_MAX, cleanJournal, mergeJournal, sessionStats } from "../src/encounter.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const row = (name, more = {}) => ({ name, dealt: 0, taken: 0, healed: 0, nat20: 0, nat1: 0, crits: 0, rolls: 3, votes: 0, ...more });

test("hall: each night adds to the lifetime tally, and a badge is earned once", () => {
  let hall = null;
  const earnedAll = [];
  for (let night = 1; night <= 5; night++) {
    const result = inductHall(hall, [row("The Mira", { dealt: 30, nat20: 2 }), row("Oslo", { healed: 12 })],
      [{ title: "🌟 MVP", name: "The Mira" }, { title: "⭐ Fan Favorite", name: "Oslo" }], "ABCD:2026-12-0" + night);
    hall = result.hall;
    earnedAll.push(...result.earned.map(({ name, badge }) => name + "|" + badge.id));
  }
  assert.equal(hall.heroes["The Mira"].nights, 5);
  assert.equal(hall.heroes["The Mira"].nat20, 10);
  assert.equal(hall.heroes["The Mira"].mvp, 5);
  assert.equal(hall.heroes.Oslo.fan, 5);
  assert.deepEqual(earnedAll.sort(), ["Oslo|darling", "Oslo|veteran", "The Mira|fortune", "The Mira|mvp", "The Mira|veteran"].sort());
  const again = inductHall(hall, [row("The Mira", { nat20: 1 })], [], "ABCD:2026-12-06");
  assert.deepEqual(again.earned, [], "a badge already in the hall isn't earned again");
});

test("hall: posting the awards again the same night swaps that night's numbers instead of adding twice", () => {
  const first = inductHall(null, [row("Mira", { dealt: 40 })], [{ title: "🌟 MVP", name: "Mira" }], "ABCD:2026-12-10").hall;
  const twice = inductHall(first, [row("Mira", { dealt: 55 })], [{ title: "🌟 MVP", name: "Mira" }], "ABCD:2026-12-10").hall;
  assert.equal(twice.heroes.Mira.nights, 1);
  assert.equal(twice.heroes.Mira.dealt, 55);
  assert.equal(twice.heroes.Mira.mvp, 1);
  const next = inductHall(twice, [row("mira", { dealt: 5 })], [], "ABCD:2026-12-11").hall;
  assert.equal(next.heroes.Mira.nights, 2, "a hero is matched by name, whatever the case or a leading The");
  assert.equal(next.heroes.Mira.dealt, 60);
  assert.equal(Object.keys(next.heroes).length, 1);
});

test("hall: a table reused on another night adds only what's new in its log", () => {
  const night1 = inductHall(null, [row("Mira", { dealt: 40, nat20: 1 })], [], "ABCD:2026-12-10", "ABCD").hall;
  const night2 = inductHall(night1, [row("Mira", { dealt: 50, nat20: 1 })], [], "ABCD:2026-12-11", "ABCD").hall;
  assert.equal(night2.heroes.Mira.dealt, 50, "40 then 10 more is 50, not 90");
  assert.equal(night2.heroes.Mira.nat20, 1);
  assert.equal(night2.heroes.Mira.nights, 2);
  const again = inductHall(night2, [row("Mira", { dealt: 70, nat20: 2 })], [], "ABCD:2026-12-11", "ABCD").hall;
  assert.equal(again.heroes.Mira.dealt, 70, "posting again the same night swaps that night's share");
  assert.equal(again.heroes.Mira.nights, 2);
  const idle = inductHall(again, [row("Mira", { dealt: 70, nat20: 2 })], [], "ABCD:2026-12-12", "ABCD").hall;
  assert.equal(idle.heroes.Mira.nights, 2, "a night with nothing new in the log isn't a night played");
  const fresh = inductHall(again, [row("Mira", { dealt: 5 })], [], "WXYZ:2026-12-12", "WXYZ").hall;
  assert.equal(fresh.heroes.Mira.dealt, 75, "a new table's log counts from zero");
  const shorter = inductHall(again, [row("Mira", { dealt: 6 })], [], "ABCD:2026-12-13", "ABCD").hall;
  assert.equal(shorter.heroes.Mira.dealt, 76, "a log shorter than last time counts from zero");
  assert.equal(cleanHall(again).seen.Mira.dealt, 70, "the log's totals are kept with the hall");
});

test("hall: a hero who did nothing tonight isn't added, and the hall is capped and cleaned", () => {
  assert.equal(inductHall(null, [row("Mira", { rolls: 0 })], [], "x").hall, null);
  const many = inductHall(null, Array.from({ length: HALL_MAX + 4 }, (_, i) => row("Hero " + i, { dealt: 1 })), [], "x").hall;
  assert.equal(Object.keys(many.heroes).length, HALL_MAX);
  const clean = cleanHall({ heroes: { Mira: { nights: -3, dealt: "12", badges: ["veteran", "made-up", "veteran"] } } });
  assert.deepEqual(clean.heroes.Mira.badges, ["veteran"]);
  assert.equal(clean.heroes.Mira.nights, 0);
  assert.equal(clean.heroes.Mira.dealt, 12);
  assert.equal(cleanHall("nope"), null);
  assert.equal(cleanHall({ heroes: {} }), null);
});

test("hall: the journal card lists the most decorated first, and the TV keys spot a new badge", () => {
  const hall = cleanHall({ heroes: { Oslo: { nights: 2 }, "The Mira": { nights: 6, nat20: 11, dealt: 300, mvp: 2, badges: ["veteran", "fortune"] } } });
  const lines = hallLines(hall);
  assert.equal(lines[0].name, "Mira");
  assert.equal(lines[0].text, "6 nights · 11 nat 20s · 300 dealt · 2× MVP");
  assert.deepEqual(lines[0].badges.map(badge => badge.name), ["Veteran", "Fortune's Favorite"]);
  assert.deepEqual(lines[1].badges, []);
  assert.deepEqual(hallBadgeKeys(hall), ["The Mira|veteran", "The Mira|fortune"]);
  assert.equal(hallBadgeById("gremlin").name, "Dice Gremlin");
  assert.equal(new Set(HALL_BADGES.map(badge => badge.id)).size, HALL_BADGES.length);
});

test("hall: it works on tonight's real stats and awards", () => {
  const actions = [
    { name: "Mira", text: "🎯 hit the goblin for 9 damage, critical" },
    { name: "Mira", text: "🎲 Attack: 25 (d20: 20 + 5)" },
    { name: "Oslo", text: "💚 heals Mira for 7 HP (Cure Wounds)" },
    { name: "Oslo", text: "⭐ Vote: Mira · vote 4" }
  ];
  const stats = sessionStats(actions, ["Mira", "Oslo"]);
  const { hall } = inductHall(null, stats.rows, stats.awards, "ABCD:2026-12-10");
  assert.deepEqual({ ...hall.heroes.Mira, badges: undefined }, { nights: 1, dealt: 9, healed: 0, taken: 0, nat20: 1, nat1: 0, crits: 1, mvp: 1, fan: 1, badges: undefined });
  assert.equal(hall.heroes.Oslo.healed, 7);
  assert.equal(hall.heroes.Oslo.nights, 1);
});

test("hall rides in the journal: kept by a DM turn's merge, saved hosted, shown on the phone and TV, and the copies match", async () => {
  const hall = inductHall(null, [row("Mira", { dealt: 10 })], [], "x").hall;
  const journal = cleanJournal({ quests: [], npcs: [], hall });
  assert.equal(journal.hall.heroes.Mira.dealt, 10);
  assert.equal(cleanJournal({ quests: [], npcs: [] }).hall, undefined);
  assert.ok(mergeJournal(journal, { quests: [{ title: "Find the key" }] }).journal.hall, "a DM turn's merge keeps it");
  const sql = await read("supabase/migrations/0050_dnd_journal_hall.sql");
  assert.match(sql, /p_data \? 'hall' and jsonb_typeof\(p_data -> 'hall'\) not in \('object', 'null'\)/);
  assert.match(sql, /jsonb_build_object\('hall', p_data -> 'hall'\)/);
  for (const key of ["nemesis", "clocks", "factions", "places", "stronghold"]) assert.match(sql, new RegExp("jsonb_build_object\\('" + key + "', p_data -> '" + key + "'\\)"));
  assert.match(sql, /dnd_host_room\(p_code\)/);
  assert.match(await read("src/worker.js"), /data\.hall \? \{ hall: data\.hall \}/);
  const html = await read("src/index.html");
  for (const id of ["journal-hall-box", "journal-hall"]) assert.match(html, new RegExp('id="' + id + '"'));
  const app = await read("src/app.js");
  assert.match(app, /function drawHall\(\)/);
  assert.match(app, /function drawBoardHall\(\)/);
  assert.match(app, /await addToHall\(lastStats\);/, "posting the awards adds the night to the hall");
  for (const name of ["advice.js", "autopilot.js", "encounter.js", "rules-version.js"]) {
    assert.equal(await read("supabase/functions/dnd-advise/" + name), await read("src/" + name));
  }
});
