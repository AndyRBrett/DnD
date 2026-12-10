// Pre-game check: is a hosted table ready for game night? It makes no Claude
// calls and changes nothing. Three parts:
//
// 1. The database (run the SQL from `node scripts/pregame.mjs <code> --sql`
//    with the Supabase SQL tool or editor; it rolls itself back). It checks the
//    table is open, the AI DM and the server autopilot are switched on (the
//    switch that was off at Saturday's table), nothing holds the autopilot or
//    makes it back off, the server sweep (the dnd_autopilot cron job) is
//    running and reaching dnd-advise, its key is in Vault, the allowances have
//    room, and that a screen's refresh (dnd_room_v8, read as the host) answers
//    with the table's newest update, and how fast.
// 2. The public side (this script does it): the site loads, and dnd-advise
//    answers its CORS preflight (OPTIONS, which never reaches Claude).
// 3. Optionally, when dnd-advise was last deployed (Supabase's edge function
//    list), passed in as --deployed <ISO time>.
//
// `node scripts/pregame.mjs <code> --report result.json [--deployed <time>]`
// prints the short report to post in #dnd. result.json is the SQL's result:
// the `report` object, or the tool's [{ report: {...} }] rows.

import { readFile } from "node:fs/promises";
import { RULES } from "../src/rules-version.js";

export const SITE_URL = "https://andyrbrett.github.io/DnD/";
export const ADVISE_URL = "https://gkccophrdqtqcowmblre.supabase.co/functions/v1/dnd-advise";
export const ROOM_READ = "dnd_room_v9"; // what a screen's 1.5-second refresh calls (src/backend.js roomVersion)
export const LIMITS = { aiDm: 250, players: 150 }; // dnd-advise AI_DM_TABLE_LIMIT and TABLE_LIMIT
export const SLOW_MS = 800;
export const SITE_ORIGIN = "https://andyrbrett.github.io"; // a refresh slower than this shows as lag on the screens
export const TAB_FRESH_MS = 120000; // a host tab that beat this recently counts as open

export function validCode(code) {
  return /^[a-z0-9]{6,40}$/i.test(String(code ?? ""));
}

// The database part: one transaction that reads as the host and rolls back,
// so nothing it calls (the screen's refresh included) leaves a trace.
export function pregameSql(code) {
  if (!validCode(code)) throw new Error("A table code is letters and numbers only.");
  const c = "'" + code + "'";
  return `begin;
select set_config('request.jwt.claims', json_build_object('sub', (select host_id from public.dnd_rooms where code = ${c}), 'role', 'authenticated', 'is_anonymous', false)::text, true);
select set_config('pregame.t0', clock_timestamp()::text, true);
with room as (select * from public.dnd_rooms where code = ${c}),
ap as (select * from public.dnd_autopilot where code = ${c}),
job as (select * from cron.job where jobname = 'dnd_autopilot'),
runs as (select d.* from cron.job_run_details d join job using (jobid) where d.start_time > now() - interval '1 hour'),
calls as (select * from net._http_response where created > now() - interval '1 hour'),
screen as (select j, round(extract(epoch from clock_timestamp() - current_setting('pregame.t0')::timestamptz) * 1000) as ms
  from (select case when exists (select 1 from room) then public.${ROOM_READ}(${c}) end as j offset 0) first_read)
select jsonb_build_object(
  'code', ${c},
  'now', now(),
  'room', (select jsonb_build_object('practice', practice, 'fresh', fresh, 'keep_open', keep_open,
    'last_active', last_active, 'closes', case when keep_open then null else last_active + interval '3 days' end,
    'party', coalesce(jsonb_array_length(party), 0),
    'host_listed', exists (select 1 from public.dnd_hosts h where h.user_id = room.host_id)) from room),
  'autopilot', (select jsonb_build_object('settings', settings, 'lease_by', lease_by, 'lease_until', lease_until,
    'retry_at', retry_at, 'log', (select jsonb_agg(e) from (select e from jsonb_array_elements(log) e limit 3) x)) from ap),
  'ai_on', (select coalesce((ap.settings->>'on')::boolean, room.practice) from room left join ap on true),
  'due_now', exists (select 1 from public.dnd_ap_due() d where d = ${c}),
  'cron', (select jsonb_build_object('active', active, 'schedule', schedule) from job),
  'cron_last_ok', (select max(start_time) from runs where status = 'succeeded'),
  'cron_failed_1h', (select count(*) from runs where status <> 'succeeded'),
  'cron_error', (select return_message from runs where status <> 'succeeded' order by start_time desc limit 1),
  'sweep_calls_1h', (select count(*) from calls),
  'sweep_bad_1h', (select count(*) from calls where status_code >= 400),
  'sweep_waited_1h', (select count(*) from calls where status_code is null),
  'sweep_last', (select jsonb_build_object('at', created, 'status', status_code, 'error', error_msg) from calls order by id desc limit 1),
  'key', exists (select 1 from vault.secrets where name = 'dnd_autopilot_key'),
  'ai_dm_used', (select count(*) from public.dnd_ai_usage where code = ${c} and character_index = -2),
  'players_used', (select count(*) from public.dnd_ai_usage where code = ${c} and character_index <> -2),
  'screen', (select case when j is null then null else jsonb_build_object('is_host', j->'isHost',
    'newest', (select max((e->>'id')::bigint) from jsonb_array_elements(j->'scenes') e),
    'here', jsonb_array_length(coalesce(j->'here', '[]'::jsonb)),
    'bytes', length(j::text), 'ms', ms) end from screen),
  'newest', (select max(id) from public.dnd_scenes where code = ${c}),
  'rules', jsonb_build_object('screen', (select screen_rules from ap), 'screen_at', (select screen_rules_at from ap),
    'server', (select substring(content from '"rules":"(r-[0-9a-f]{8})"') from calls where content like '%"rules":"r-%' order by id desc limit 1))
) as report;
rollback;`;
}

// The public side: plain GETs and a preflight, no keys, nothing reaches Claude.
export async function publicChecks(fetchImpl = fetch) {
  const timed = async (url, init) => {
    const started = Date.now();
    try {
      const res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(10000) });
      return { status: res.status, ms: Date.now() - started, allow: res.headers.get("access-control-allow-origin") };
    } catch (error) {
      return { status: 0, ms: Date.now() - started, error: String(error?.message ?? error) };
    }
  };
  return {
    site: await timed(SITE_URL),
    advise: await timed(ADVISE_URL, { method: "OPTIONS", headers: { Origin: SITE_ORIGIN, "Access-Control-Request-Method": "POST" } }),
  };
}

const ago = (now, at) => {
  const secs = Math.round((new Date(now) - new Date(at)) / 1000);
  if (!Number.isFinite(secs)) return "never";
  if (secs < 90) return secs + " seconds ago";
  if (secs < 5400) return Math.round(secs / 60) + " minutes ago";
  return Math.round(secs / 3600) + " hours ago";
};

// Each check: { ok: true | false | "warn" | null (couldn't check), text }. Order is what to fix first.
export function pregameChecks(report, pub = null, deployed = null, repoRules = RULES) {
  const r = report ?? {};
  const now = r.now ?? new Date().toISOString();
  const checks = [];
  const add = (ok, text) => checks.push({ ok, text });
  if (!r.room) {
    add(false, "Table " + (r.code ?? "?") + " doesn't exist (or was closed).");
    return checks;
  }
  const room = r.room;
  if (room.keep_open) add(true, "Table stays open (Keep this table open is ticked).");
  else {
    const hours = (new Date(room.closes) - new Date(now)) / 3600000;
    if (hours <= 0) add(false, "Table has closed: it sat idle 3 days. Start a new one or reopen it.");
    else if (hours < 48) add("warn", "Table closes in " + Math.round(hours) + " hours unless someone plays or the host ticks Keep this table open.");
    else add(true, "Table is open (closes after 3 idle days).");
  }
  add(room.party > 0 ? true : false, room.party > 0 ? "Party: " + room.party + " characters." : "No characters at the table yet.");
  add(room.host_listed ? true : false, room.host_listed ? "Host can run the AI DM." : "The host isn't in dnd_hosts, so the AI DM and DM tools are refused.");
  const settings = r.autopilot?.settings ?? {};
  add(r.ai_on ? true : false, r.ai_on ? "AI DM is on." : "AI DM is off: the host switches it on in the DM tab.");
  if (!r.autopilot) add(false, "Server autopilot has no settings for this table yet: the host opens the DM tab once and switches Autopilot on.");
  else add(settings.auto === true ? true : false, settings.auto === true
    ? "Server autopilot is on: DM turns keep coming with every screen locked."
    : "Server autopilot is off, so DM turns stop when the host's screen locks. The host switches Autopilot on in the DM tab.");
  const ap = r.autopilot ?? {};
  if (ap.retry_at && new Date(ap.retry_at) > new Date(now)) add("warn", "The server is backing off after a failed step until " + ap.retry_at + ".");
  if (ap.lease_by && ap.lease_until && new Date(ap.lease_until) > new Date(now)) {
    add(true, (String(ap.lease_by).startsWith("screen:") ? "A host screen" : "The server") + " is driving the autopilot right now.");
  }
  const cronOk = r.cron?.active && r.cron_last_ok && (new Date(now) - new Date(r.cron_last_ok)) < 60000;
  if (!r.cron) add(false, "The server sweep (cron job dnd_autopilot) isn't scheduled: rerun migration 0035.");
  else if (!r.cron.active) add(false, "The server sweep (cron job dnd_autopilot) is switched off.");
  else add(cronOk ? (r.cron_failed_1h ? "warn" : true) : false, cronOk
    ? "Server sweep is running every " + r.cron.schedule + (r.cron_failed_1h ? ", but " + r.cron_failed_1h + " runs failed in the last hour" + (r.cron_error ? " (" + String(r.cron_error).slice(0, 120) + ")" : "") : "") + "."
    : "Server sweep hasn't run since " + (r.cron_last_ok ? ago(now, r.cron_last_ok) : "over an hour ago") + ".");
  add(r.key ? true : false, r.key ? "The sweep's key is in Vault." : "The sweep's key is missing from Vault, so dnd-advise refuses the sweep: rerun migration 0035.");
  // A call that outlasts pg_net's 3-second wait isn't a failure: dnd-advise
  // keeps going with the step. An answer of 400 or more is.
  if (r.sweep_calls_1h > 0) {
    const bad = Number(r.sweep_bad_1h) || 0;
    const lastBad = Number(r.sweep_last?.status) >= 400;
    const worry = lastBad || bad > Math.max(2, r.sweep_calls_1h * 0.05);
    add(worry ? "warn" : true, worry
      ? bad + " of " + r.sweep_calls_1h + " sweep calls to dnd-advise were refused in the last hour" + (lastBad ? ", the latest one too (" + r.sweep_last.status + ")" : "") + "."
      : "The sweep reached dnd-advise " + r.sweep_calls_1h + " times in the last hour" + (bad ? " (" + bad + " refused)" : "") + ".");
  } else add(true, "No table needed the server in the last hour, so the sweep hasn't called dnd-advise" + (r.due_now ? " (this table is due now)" : "") + ".");
  // The players' allowance also counts the host's DM tools (character -1),
  // as dnd-advise and dnd_advise_begin_v2 do: everything but AI DM turns.
  const dmLeft = LIMITS.aiDm - (Number(r.ai_dm_used) || 0);
  const playersLeft = LIMITS.players - (Number(r.players_used) || 0);
  const level = (left, low) => left >= low ? true : left > 0 ? "warn" : false;
  add(level(dmLeft, 40), "AI DM turns left: " + Math.max(0, dmLeft) + " of " + LIMITS.aiDm + ".");
  add(level(playersLeft, 20), "Ask Claude and DM tools left: " + Math.max(0, playersLeft) + " of " + LIMITS.players + ".");
  const screen = r.screen;
  if (!screen) add(false, "A screen's refresh (" + ROOM_READ + ") didn't answer for the host.");
  else {
    const current = r.newest == null || screen.newest === r.newest;
    const fast = Number(screen.ms) <= SLOW_MS;
    add(current && fast ? true : current ? "warn" : false, !current
      ? "A screen's refresh is behind: it shows update " + screen.newest + ", the table has " + r.newest + "."
      : "Screens get the newest update in " + screen.ms + " ms (" + Math.round(screen.bytes / 1024) + " KB per refresh)" + (fast ? "." : ", slower than " + SLOW_MS + " ms, so it may lag."));
  }
  // Which combat rules the host's open tab and the server run, against this
  // repo's (src/rules-version.js). A healthy sweep only shows the server
  // answers; this shows it runs the same rules as the tab.
  const rules = r.rules ?? {};
  const tabOpen = rules.screen && rules.screen_at && (new Date(now) - new Date(rules.screen_at)) < TAB_FRESH_MS;
  const serverOld = rules.server !== repoRules;
  const tabOld = tabOpen && rules.screen !== repoRules;
  if (serverOld) add("warn", "Server update pending: " + (rules.server
    ? "dnd-advise runs combat rules " + rules.server + ", this repo's are " + repoRules + "."
    : "dnd-advise didn't say which combat rules it runs (it predates the rules check), so it may not have this repo's (" + repoRules + ").")
    + " Redeploy dnd-advise from main.");
  if (tabOld) add("warn", "Reload this tab: the host's open tab runs " + (rules.screen === "old" ? "an older version" : "combat rules " + rules.screen)
    + ", this repo's are " + repoRules + ".");
  if (!serverOld && !tabOld) add(true, tabOpen ? "The host's open tab and the server run the same combat rules (" + repoRules + ")."
    : "The server runs this repo's combat rules (" + repoRules + "). No host tab is open to compare.");
  if (pub) {
    const reached = check => check && check.status > 0;
    if (reached(pub.site)) add(pub.site.status === 200 ? true : false, pub.site.status === 200 ? "The site loads (" + pub.site.ms + " ms)." : "The site answered " + pub.site.status + ".");
    else add(null, "the site (no connection from here)");
    if (reached(pub.advise)) {
      // Up isn't enough: it has to let the site's own pages call it.
      const up = pub.advise.status === 204 || pub.advise.status === 200;
      const allowed = pub.advise.allow === SITE_ORIGIN || pub.advise.allow === "*";
      add(up && allowed ? true : false, !up ? "dnd-advise answered " + pub.advise.status + "."
        : allowed ? "dnd-advise is up (" + pub.advise.ms + " ms)."
          : "dnd-advise is up but doesn't let the site call it (DND_ALLOWED_ORIGINS leaves out " + SITE_ORIGIN + ").");
    } else add(null, "dnd-advise from outside (no connection from here)");
  }
  if (deployed) add(true, "dnd-advise was last deployed " + ago(now, deployed) + ".");
  return checks;
}

// The post for #dnd: a first line that says ready or not, then what to fix,
// then the rest in a line.
export function pregameReport(report, pub = null, deployed = null, repoRules = RULES) {
  const checks = pregameChecks(report, pub, deployed, repoRules);
  const fails = checks.filter(check => check.ok === false);
  const warns = checks.filter(check => check.ok === "warn");
  const fine = checks.filter(check => check.ok === true);
  const table = report?.code ? " for table " + String(report.code).slice(0, 8) : "";
  const first = fails.length
    ? "Pre-game check" + table + ": " + fails.length + (fails.length === 1 ? " thing needs" : " things need") + " fixing before the game."
    : warns.length ? "Pre-game check" + table + ": ready, with " + warns.length + " thing" + (warns.length === 1 ? "" : "s") + " to watch."
      : "Pre-game check" + table + ": the table is ready.";
  const lines = [first, ""];
  for (const check of fails) lines.push("❌ " + check.text);
  for (const check of warns) lines.push("⚠️ " + check.text);
  if (fails.length || warns.length) lines.push("");
  for (const check of fine) lines.push("✅ " + check.text);
  const skipped = checks.filter(check => check.ok === null);
  if (skipped.length) lines.push("Not checked: " + skipped.map(check => check.text).join(", ") + ".");
  lines.push("", "No Claude calls were made; nothing at the table was changed.");
  return lines.join("\n");
}

function readResult(text) {
  const data = JSON.parse(text);
  const row = Array.isArray(data) ? data[0] : data;
  return row?.report ?? row;
}

async function main(argv) {
  const [code, ...rest] = argv;
  if (!validCode(code)) {
    console.error("Usage: node scripts/pregame.mjs <table code> --sql | --report result.json [--deployed <ISO time>]");
    process.exit(2);
  }
  if (rest.includes("--sql")) {
    console.log(pregameSql(code));
    return;
  }
  const file = rest[rest.indexOf("--report") + 1];
  if (!rest.includes("--report") || !file) {
    console.log(JSON.stringify(await publicChecks(), null, 2));
    return;
  }
  const deployed = rest.includes("--deployed") ? rest[rest.indexOf("--deployed") + 1] : null;
  const report = readResult(await readFile(file, "utf8"));
  console.log(pregameReport(report, await publicChecks(), deployed));
}

if (import.meta.url === "file://" + process.argv[1]) await main(process.argv.slice(2));
