// The server autopilot's stuck-turn alarm: a table the server hasn't picked
// up in 2 minutes, or whose server steps keep failing, gets a fallback screen
// at once and an alarm (the host's card, and Slack when a webhook is saved).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("the watchdog finds stuck tables, steps in, and alarms once", async () => {
  const sql = await read("supabase/migrations/0039_dnd_autopilot_alarm.sql");
  assert.match(sql, /perform public\.dnd_ap_watchdog\(\);\s+if not exists \(select 1 from public\.dnd_ap_due\(\)\) then return; end if;/);
  assert.match(sql, /server_at = now\(\), wanted_at = null, due_since = null/);
  assert.match(sql, /a\.fails >= 3 or a\.due_since < now\(\) - interval '2 minutes'/);
  // A stuck table lets a screen drive at once; otherwise the 0038 rules hold.
  assert.match(sql, /select \(a\.fails >= 3 or a\.due_since < now\(\) - interval '2 minutes'\s+or \(a\.wanted_at < now\(\) - interval '60 seconds'/);
  assert.match(sql, /a\.server_at < now\(\) - interval '6 minutes'/);
  // The server still never takes a live screen lease (0037's fence).
  assert.doesNotMatch(sql, /like 'screen:%'/);
  // "Running again" only once the server itself picked the table up.
  assert.match(sql, /elsif why is null and t\.alarm_open and coalesce\(t\.server_at > t\.alarm_at, false\) then/);
  assert.match(sql, /not t\.alarm_open or t\.alarm_at < now\(\) - interval '15 minutes'/);
  // The outage timer runs through a screen covering for the server, and
  // pauses only while the server itself holds the table.
  assert.match(sql, /create or replace function public\.dnd_ap_waiting\(\) returns setof text/);
  assert.match(sql, /set due_since = now\(\)\s+where due_since is null and code in \(select w from public\.dnd_ap_waiting\(\) w\)/);
  assert.doesNotMatch(sql, /code in \(select d from public\.dnd_ap_due\(\) d\)/);
  // Only tables the server still serves get alarms (open room, recent posts).
  assert.match(sql, /create or replace function public\.dnd_ap_served\(\) returns setof text/);
  assert.match(sql, /r\.keep_open or r\.last_active > now\(\) - interval '3 days'/);
  assert.match(sql, /and a\.code in \(select s from public\.dnd_ap_served\(\) s\)/);
  assert.match(sql, /set fails = 0, alarm_open = false\s+where \(fails > 0 or alarm_open\) and code not in \(select s from public\.dnd_ap_served\(\) s\)/);
  for (const fn of ["dnd_ap_waiting\\(\\)", "dnd_ap_served\\(\\)"])
    assert.match(sql, new RegExp("revoke all on function public\\." + fn + " from public, anon, authenticated;"));
  assert.match(sql, /running from the server again/);
  // Failures in a row are counted; any other step clears the count.
  assert.match(sql, /fails = case when coalesce\(p_failed, false\) then least\(fails \+ 1, 1000\) else 0 end/);
  // Slack only to a real incoming-webhook address saved in Vault.
  assert.match(sql, /name = 'dnd_slack_webhook'/);
  assert.match(sql, /hook ~ '\^https:\/\/hooks\\\.slack\\\.com\/services\/\[A-Za-z0-9\/_-\]\+\$'/);
  for (const fn of ["dnd_ap_alarm\\(text, text\\)", "dnd_ap_watchdog\\(\\)", "dnd_ap_kick\\(\\)", "dnd_ap_release\\(text, jsonb, jsonb, jsonb, int, boolean\\)"])
    assert.match(sql, new RegExp("revoke all on function public\\." + fn + " from public, anon, authenticated;"));
  assert.match(sql, /grant execute on function public\.dnd_ap_release\(text, jsonb, jsonb, jsonb, int, boolean\) to service_role;/);
  assert.equal((sql.match(/create or replace function public\.dnd_ap_screen_may_drive/g) ?? []).length, 1);
  const index = await read("supabase/functions/dnd-advise/index.ts");
  assert.match(index, /p_retry_secs: retry, p_failed: failed \}/);
  assert.match(index, /await release\(taken, 60, true\)\.catch\(\(\) => null\);/);
});
