// Dot's manual checks from Dec 6, automated, so nobody has to run them by hand:
// - #187: a host tab left open across a deploy says "Reload this tab", and a
//   reload really gets the new combat rules (every module the page imports is
//   stamped with the release, so no stale copy from the browser's cache).
// - #189: Inspiration spends once. Two devices of the same player tap "Use"
//   for the same award: one roll gets advantage, the other is normal, and the
//   star is gone on every screen, even after 40 more posts push the award and
//   the use out of the room read.
// - #190: a nemesis the party corners is captured, not let go: no escape is
//   counted, the journal says beaten, and nobody gets a whisper from them,
//   not even one written in the same turn as the capture.
// Each runs the real code paths (the served backend.js against the built
// worker, the hosted build script, the AI DM's own reader) with no network.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { cp, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import worker from "../dist/server/index.js";
import { openDatabase } from "../scripts/sqlite-db.mjs";
import { RULES } from "../src/rules-version.js";
import { pregameChecks } from "../scripts/pregame.mjs";
import { voteScene, voteBallot, voteResultScene, useInspiration, inspirationHeld, inspirationSpender } from "../src/gamenight.js";
import { cleanJournal, mergeJournal, nemesisLines, nemesisTauntReady, journalLines } from "../src/encounter.js";
import { tauntPost } from "../src/autopilot.js";
import { readAiDm } from "../src/advice.js";

const run = promisify(execFile);
const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const env = { DB: openDatabase() };
const serve = path => worker.fetch(new Request("http://localhost" + path), env);
const temp = await mkdtemp(join(tmpdir(), "dnd-dot-checks-"));
after(() => rm(temp, { recursive: true, force: true }));

// A device: the served backend.js with its own storage (so its own player id).
const memoryStorage = () => {
  const items = new Map();
  return { getItem: key => items.has(key) ? items.get(key) : null, setItem: (key, value) => items.set(key, String(value)), removeItem: key => items.delete(key),
    key: index => [...items.keys()][index] ?? null, get length() { return items.size; } };
};
const backendSource = await (await serve("/backend.js")).text();
const configSource = await (await serve("/config.js")).text();
async function device(name, storage = { local: memoryStorage(), session: memoryStorage() }) {
  globalThis.__dotChecks ??= {};
  globalThis.__dotChecks[name] = {
    ...storage,
    fetch: (address, { cache, signal, ...init } = {}) => worker.fetch(new Request("http://localhost" + address, init), env)
  };
  const dir = join(temp, name);
  await mkdir(dir);
  await writeFile(join(dir, "config.js"), configSource);
  await writeFile(join(dir, "backend.js"), "const { local: localStorage, session: sessionStorage } = globalThis.__dotChecks[" + JSON.stringify(name) + "];\n"
    + "const fetch = (...args) => globalThis.__dotChecks[" + JSON.stringify(name) + "].fetch(...args);\n" + backendSource);
  return (await import(pathToFileURL(join(dir, "backend.js")).href)).backend;
}

test("#187: a tab open across a deploy says Reload, and the reload gets the new rules", async () => {
  // The hosted build, as the Pages deploy runs it, in a scratch copy.
  const copy = join(temp, "site-build");
  await mkdir(copy);
  for (const dir of ["src", "scripts"]) await cp(new URL("../" + dir, import.meta.url), join(copy, dir), { recursive: true });
  await run(process.execPath, ["scripts/build-site.mjs"], { cwd: copy, env: { ...process.env, GITHUB_SHA: "abcdef1234567890" } });
  const site = join(copy, "site");
  const names = (await readdir(site)).filter(name => name.endsWith(".js"));
  for (const name of names) {
    const text = await readFile(join(site, name), "utf8");
    // Every relative module import carries the release, so a reload never
    // pairs a new app.js with a cached old rules file (Pages caches 10 min).
    const imports = [...text.matchAll(/(?:from|import)\s*\(?\s*["'](\.\/[\w-]+\.js[^"']*)["']/g)].map(match => match[1]);
    for (const path of imports) assert.match(path, /\?v=abcdef1234$/, name + " imports " + path + " without the release stamp");
  }
  const html = await readFile(join(site, "index.html"), "utf8");
  assert.match(html, /app\.js\?v=abcdef1234/);
  const sw = await readFile(join(site, "sw.js"), "utf8");
  assert.ok(sw.includes('"rules-version.js?v=abcdef1234"'), "the offline copy holds this release's rules");
  // What the reloaded tab runs is this repo's fingerprint.
  const served = await import(pathToFileURL(join(site, "rules-version.js")).href + "?fresh");
  assert.equal(served.RULES, RULES);

  // The pre-game check, before and after the reload.
  const now = "2026-12-12T18:00:00Z";
  const report = screen => ({ code: "d0990259b8b72133516df2a8", now, room: { keep_open: true, party: 4, host_listed: true }, ai_on: true,
    autopilot: { settings: { auto: true } }, cron: { active: true, schedule: "10 seconds" }, cron_last_ok: now, key: true,
    sweep_calls_1h: 0, ai_dm_used: 0, players_used: 0, screen: { newest: 1, ms: 40, bytes: 2048 }, newest: 1,
    rules: { screen, server: served.RULES, screen_at: new Date(Date.parse(now) - 15000).toISOString() } });
  const rulesLines = screen => pregameChecks(report(screen), null, null, RULES).filter(check => /rules|Reload/.test(check.text));
  const stale = rulesLines("r-00000000");
  assert.equal(stale.length, 1);
  assert.equal(stale[0].ok, "warn");
  assert.match(stale[0].text, /^Reload this tab: the host's open tab runs combat rules r-00000000/);
  assert.deepEqual(rulesLines(served.RULES).map(check => check.ok), [true], "after the reload: a green check");
});

test("#189: Inspiration spends once, even tapped on two devices, and stays spent", async () => {
  const host = await device("host");
  const phone = await device("bram-phone");
  const laptop = await device("bram-laptop");
  const code = await host.createRoom();
  const table = await host.room(code);
  const names = table.party.map(member => member.name);
  const bram = 1;
  const me = names[bram];

  // The DM opens a vote, two players vote for Bram, the DM closes it.
  await host.postScene(code, voteScene("best moment at the docks?"));
  const vote = (await host.room(code)).scenes.at(-1);
  await phone.here(code, bram);
  await host.postAction(code, 0, voteBallot(me, vote.id));
  await host.postAction(code, 2, voteBallot(me, vote.id));
  await host.postScene(code, voteResultScene([me], 2));
  let now = await phone.room(code);
  assert.equal(inspirationHeld(now.scenes, now.actions, me, names), true, "Bram holds Inspiration");

  // Both of Bram's devices still show the star and tap Use.
  await phone.postAction(code, bram, useInspiration("Athletics", "phone1"));
  await laptop.postAction(code, bram, useInspiration("Athletics", "lapt01"));
  now = await laptop.room(code);
  const spender = inspirationSpender(now.scenes, now.actions, me, names);
  assert.equal(spender?.tag, "phone1", "the first use spent it: only that roll gets advantage");
  assert.notEqual(spender?.tag, "lapt01", "the second device's roll stays normal");
  assert.equal(inspirationHeld(now.scenes, now.actions, me, names), false, "the star is gone");

  // 45 more posts push the award and both uses out of the room read: the
  // whole-session log (what each phone merges in) still says it's spent.
  for (let i = 0; i < 45; i++) await host.postAction(code, i % 4, "🎲 Perception: " + (10 + (i % 9)) + " (d20: " + (8 + (i % 9)) + " + 2)");
  now = await phone.room(code);
  assert.ok(!now.actions.some(action => String(action.text).startsWith("⭐ Uses Inspiration")), "the uses scrolled out of the room read");
  const log = await phone.sessionLog(code);
  const merge = (older, live) => [...new Map([...older, ...live].map(entry => [String(entry.id), entry])).values()];
  assert.equal(inspirationHeld(merge(log.scenes, now.scenes), merge(log.actions, now.actions), me, names), false);

  // A new award gives it back, once (5e: it doesn't stack).
  await host.postScene(code, voteResultScene([me], 3));
  now = await phone.room(code);
  assert.equal(inspirationHeld(merge(log.scenes, now.scenes), merge(log.actions, now.actions), me, names), true);
});

test("#190: a cornered nemesis is captured, not let go, and whispers nothing after", async () => {
  const party = [{ name: "Oslo" }, { name: "Mira" }];
  const vex = { name: "Countess Vex", note: "Runs the casino's vault", grudges: ["Oslo burned her ledger"], escapes: 1, beaten: false };
  const journal = cleanJournal({ quests: [], npcs: [], nemesis: vex });
  assert.ok(nemesisTauntReady(journal, [], null), "at large, out of a fight: a taunt is on offer");
  assert.match(journalLines(journal, 1500, true), /Taunt ready/);
  // The turn where the party bars every door: the model marks her beaten. It
  // may also (wrongly) mark an escape, and still write the taunt it was offered.
  const answer = { narration: "The doors are barred. Vex drops her blade and the city watch clap her in irons.", to: [], rolls: [],
    combat: { start: false, end: true, enemies: [] }, loot: [], milestone: "", journal_quests: [], journal_npcs: [], host_note: "",
    nemesis: { name: "Countess Vex", note: "", grudge: "", escaped: true, beaten: true, taunt_to: "Oslo", taunt: "This isn't over, little arsonist." } };
  const turn = await readAiDm(new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(answer) }], usage: {} }), { status: 200 }), party);
  const merged = mergeJournal(journal, { nemesis: turn.journal.nemesis });
  assert.equal(merged.journal.nemesis.beaten, true, "captured is beaten");
  assert.equal(merged.journal.nemesis.escapes, 1, "no escape is counted");
  assert.ok(merged.changes.includes("Countess Vex is beaten for good"));
  assert.ok(!merged.changes.some(line => /escaped/.test(line)));
  // No whisper from the cell: not from this turn (server or host screen),
  // and none offered on later turns.
  assert.equal(tauntPost(journal, turn, [], null), "", "the server posts no taunt from the turn that captured her");
  const app = await read("src/app.js");
  assert.match(app, /const taunt = tauntReady && turn\.taunt && turn\.journal\?\.nemesis\?\.beaten !== true \?/, "nor does the host screen");
  assert.equal(nemesisTauntReady(merged.journal, [], null), false);
  assert.match(nemesisLines(merged.journal), /beaten for good/);
  // The journal keeps her beaten across a reload (the local server's journal).
  const host = await device("nemesis-host");
  const code = await host.createRoom();
  await host.saveJournal(code, merged.journal);
  const reloaded = cleanJournal(await (await device("nemesis-tv")).journal(code));
  assert.deepEqual(reloaded.nemesis, merged.journal.nemesis);
  // A plain getaway still counts as an escape.
  const fled = mergeJournal(journal, { nemesis: { name: "Countess Vex", escaped: true, beaten: false } });
  assert.equal(fled.journal.nemesis.escapes, 2);
  assert.equal(fled.journal.nemesis.beaten, false);
});
