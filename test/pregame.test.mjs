// The pre-game check (scripts/pregame.mjs): read-only, no Claude calls, and a
// report that says plainly what to fix before game night.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pregameSql, pregameChecks, pregameReport, publicChecks, validCode, ROOM_READ } from "../scripts/pregame.mjs";
import { RULES } from "../src/rules-version.js";

const ready = {
  code: "d0990259b8b72133516df2a8", now: "2026-12-06T06:02:57Z",
  room: { practice: true, fresh: true, keep_open: true, closes: null, party: 4, host_listed: true, last_active: "2026-12-06T04:45:10Z" },
  autopilot: { settings: { on: true, auto: true, narrate: 2 }, lease_by: null, lease_until: null, retry_at: null },
  ai_on: true, due_now: true, cron: { active: true, schedule: "10 seconds" }, cron_last_ok: "2026-12-06T06:02:55Z",
  cron_failed_1h: 0, cron_error: null, sweep_calls_1h: 361, sweep_bad_1h: 2, sweep_waited_1h: 1,
  sweep_last: { at: "2026-12-06T06:02:55Z", status: 200 }, key: true, ai_dm_used: 93, players_used: 14,
  screen: { is_host: true, newest: 471, here: 0, bytes: 35907, ms: 47 }, newest: 471,
  rules: { screen: RULES, screen_at: "2026-12-06T06:02:50Z", server: RULES },
};

test("the SQL only reads, and rolls back the screen read", async () => {
  const sql = pregameSql(ready.code);
  assert.match(sql, /^begin;/);
  assert.match(sql, /rollback;$/);
  assert.match(sql, new RegExp("public\\." + ROOM_READ + "\\('" + ready.code + "'\\)"));
  assert.match(sql, /offset 0\) first_read/, "timed after the screen's read, not before");
  assert.match(sql, /settings/);
  assert.match(sql, /jobname = 'dnd_autopilot'/);
  // Ask Claude's allowance counts everything but AI DM turns (DM tools too), as dnd-advise does.
  assert.match(sql, /'players_used', \(select count\(\*\) from public\.dnd_ai_usage where code = '[0-9a-f]+' and character_index <> -2\)/);
  assert.doesNotMatch(sql, /\b(insert|update|delete|truncate|drop|alter|create|grant|http_post|net\.http|vault\.create|cron\.schedule|cron\.unschedule)\b/i);
  assert.doesNotMatch(sql, /dnd-advise|anthropic|claude/i, "no Claude calls");
  // The screen read matches what the app calls.
  const backend = await readFile(new URL("../src/backend.js", import.meta.url), "utf8");
  assert.equal(ROOM_READ, "dnd_room_v" + backend.match(/let roomVersion = (\d+);/)[1]);
  // A code can't carry SQL.
  assert.throws(() => pregameSql("abc'; drop table x; --"));
  assert.equal(validCode("d0990259b8b72133516df2a8"), true);
  assert.equal(validCode(""), false);
});

test("a ready table reports ready", () => {
  const text = pregameReport(ready);
  assert.match(text, /^Pre-game check for table d0990259: the table is ready\.\n/);
  assert.match(text, /✅ Server autopilot is on/);
  assert.match(text, /✅ Screens get the newest update in 47 ms/);
  assert.match(text, /✅ The sweep reached dnd-advise 361 times in the last hour \(2 refused\)\./);
  assert.match(text, /✅ AI DM turns left: 157 of 250\./);
  assert.match(text, /✅ Ask Claude and DM tools left: 136 of 150\./);
  assert.match(text, /No Claude calls were made; nothing at the table was changed\.$/);
  assert.doesNotMatch(text, /❌|⚠️/);
});

test("Saturday's missing switch: server autopilot off is the first thing to fix", () => {
  const off = { ...ready, autopilot: { ...ready.autopilot, settings: { on: true, auto: false } } };
  const text = pregameReport(off);
  assert.match(text, /^Pre-game check for table d0990259: 1 thing needs fixing before the game\.\n\n❌ Server autopilot is off, so DM turns stop when the host's screen locks\./);
  // No settings saved at all.
  assert.match(pregameReport({ ...ready, autopilot: null }), /❌ Server autopilot has no settings for this table yet/);
});

test("each other problem is named", () => {
  const checks = report => pregameChecks(report).filter(check => check.ok !== true).map(check => check.text);
  assert.deepEqual(checks({ ...ready, room: null }), ["Table d0990259b8b72133516df2a8 doesn't exist (or was closed)."]);
  assert.match(checks({ ...ready, room: { ...ready.room, keep_open: false, closes: "2026-12-07T06:00:00Z" } })[0], /^Table closes in 24 hours/);
  assert.match(checks({ ...ready, room: { ...ready.room, keep_open: false, closes: "2026-12-05T06:00:00Z" } })[0], /^Table has closed/);
  assert.match(checks({ ...ready, cron: null })[0], /isn't scheduled/);
  assert.match(checks({ ...ready, cron: { active: false, schedule: "10 seconds" } })[0], /switched off/);
  assert.match(checks({ ...ready, cron_last_ok: "2026-12-06T05:30:00Z" })[0], /^Server sweep hasn't run since 33 minutes ago/);
  assert.match(checks({ ...ready, key: false })[0], /key is missing from Vault/);
  assert.match(checks({ ...ready, sweep_bad_1h: 40 })[0], /^40 of 361 sweep calls to dnd-advise were refused/);
  assert.match(checks({ ...ready, sweep_last: { status: 500 } })[0], /the latest one too \(500\)/);
  assert.match(checks({ ...ready, ai_dm_used: 240 })[0], /AI DM turns left: 10 of 250/);
  // The players' allowance is checked on its own: used up is something to fix.
  const spent = pregameChecks({ ...ready, players_used: 150 }).find(check => /Ask Claude/.test(check.text));
  assert.deepEqual(spent, { ok: false, text: "Ask Claude and DM tools left: 0 of 150." });
  assert.match(pregameReport({ ...ready, players_used: 150 }), /1 thing needs fixing/);
  assert.match(checks({ ...ready, ai_on: false })[0], /AI DM is off/);
  assert.match(checks({ ...ready, screen: { ...ready.screen, newest: 470 } })[0], /refresh is behind: it shows update 470, the table has 471/);
  assert.match(checks({ ...ready, screen: { ...ready.screen, ms: 1500 } })[0], /slower than 800 ms/);
  assert.match(checks({ ...ready, screen: null })[0], /didn't answer for the host/);
  assert.match(checks({ ...ready, autopilot: { ...ready.autopilot, retry_at: "2026-12-06T07:00:00Z" } })[0], /backing off/);
  // A step that outlasted pg_net's wait isn't counted as a failure.
  assert.deepEqual(checks({ ...ready, sweep_waited_1h: 30 }), []);
});

test("the public side makes no Claude call, and a blocked connection is 'not checked'", async () => {
  const seen = [];
  const fake = (allow = "https://andyrbrett.github.io") => async (url, init = {}) => {
    seen.push([url, init.method ?? "GET"]);
    return { status: url.includes("dnd-advise") ? 204 : 200, headers: { get: name => name === "access-control-allow-origin" && url.includes("dnd-advise") ? allow : null } };
  };
  const pub = await publicChecks(fake());
  assert.deepEqual(seen.map(([, method]) => method), ["GET", "OPTIONS"], "only a page load and a preflight");
  seen.length = 0;
  const text = pregameReport(ready, pub);
  assert.match(text, /✅ The site loads/);
  assert.match(text, /✅ dnd-advise is up/);
  // Up, but not letting the site's pages call it.
  const wrong = pregameReport(ready, await publicChecks(fake("http://localhost:4173")));
  assert.match(wrong, /❌ dnd-advise is up but doesn't let the site call it/);
  const blocked = await publicChecks(async () => { throw new Error("fetch failed"); });
  const shown = pregameReport(ready, blocked);
  assert.match(shown, /the table is ready/);
  assert.match(shown, /Not checked: the site \(no connection from here\), dnd-advise from outside \(no connection from here\)\./);
});
