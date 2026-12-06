// The server autopilot, stage 4: open screens only watch, the server drives,
// and a post nudges the server instead of waiting for its next sweep.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("a screen gets the lease only as a fallback; the server takes it back", async () => {
  const sql = await read("supabase/migrations/0037_dnd_autopilot_screens_watch.sql");
  // Set up here: the cron job and the key.
  assert.match(sql, /jobname = 'dnd_autopilot' and active/);
  assert.match(sql, /from vault\.secrets where name = 'dnd_autopilot_key'/);
  // A screen asking to drive is noted, and granted only when it may drive.
  assert.match(sql, /set wanted_at = coalesce\(wanted_at, now\(\)\)/);
  assert.match(sql, /if public\.dnd_ap_screen_may_drive\(r\.code\) and not \(public\.dnd_ap_server_ok\(\)/);
  // A fallback screen hands back every 3 minutes once the server is set up.
  assert.match(sql, /wanted_at < now\(\) - interval '180 seconds'/);
  assert.match(sql, /a\.wanted_at < now\(\) - interval '60 seconds'/);
  assert.match(sql, /jsonb_build_object\('watching', watch, 'held'/);
  // The server never takes a live lease from a screen: a screen lets go
  // through a 30-second yield, so a step it started finishes first.
  assert.doesNotMatch(sql, /like 'screen:%'/);
  assert.match(sql, /and \(a\.lease_until is null or a\.lease_until < now\(\)\)/);
  assert.match(sql, /lease_by = 'yield', lease_until = now\(\) \+ interval '30 seconds'/);
  assert.equal((sql.match(/perform public\.dnd_ap_yield\(r\.code, me\);/g) ?? []).length, 2);
  assert.match(sql, /revoke all on function public\.dnd_ap_yield\(text, text\) from public, anon, authenticated;/);
  assert.match(sql, /server_at = now\(\), wanted_at = null/);
  assert.match(sql, /lease_until < now\(\) or lease_by = 'server'\);/);
  // Server-only functions stay server-only; the beat and the nudge are the client's.
  for (const fn of ["dnd_ap_server_ok\\(\\)", "dnd_ap_screen_may_drive\\(text\\)", "dnd_ap_due\\(\\)", "dnd_ap_claim\\(text, int\\)"])
    assert.match(sql, new RegExp("revoke all on function public\\." + fn + " from public, anon, authenticated;"));
  assert.match(sql, /grant execute on function public\.dnd_ap_due\(\) to service_role;/);
  assert.match(sql, /grant execute on function public\.dnd_ap_claim\(text, int\) to service_role;/);
  assert.match(sql, /grant execute on function public\.dnd_autopilot_beat\(text, text, boolean\) to authenticated;/);
  assert.match(sql, /grant execute on function public\.dnd_ap_nudge\(text\) to authenticated;/);
  assert.doesNotMatch(sql, /\b(ufc|fighters|events)\b/i);
});

test("a post nudges the server, at most every 3 seconds and only when the table is due", async () => {
  const sql = await read("supabase/migrations/0037_dnd_autopilot_screens_watch.sql");
  // Signed in with email first, as every player call, then a live room.
  assert.match(sql, /uid uuid := public\.dnd_account\(\);[^\n]*\n\s+r public\.dnd_rooms := public\.dnd_live_room\(p_code\);/);
  assert.match(sql, /nudged_at < now\(\) - interval '3 seconds'/);
  assert.match(sql, /if found and exists \(select 1 from public\.dnd_ap_due\(\) d\(code\) where d\.code = r\.code\) then\s+perform public\.dnd_ap_kick\(\);/);
  const backend = await read("src/backend.js");
  assert.match(backend, /rpc\("dnd_ap_nudge", \{ p_code: code \}\)\.catch\(\(\) => \{\}\);/);
});

test("the host screen says the server is running it and follows along", async () => {
  const app = await read("src/app.js");
  assert.match(app, /if \("watching" in row\) apWatching = Boolean\(row\.watching\);/);
  assert.match(app, /const apServerDrives = \(\) => apLease === "server" \|\| \(apWatching && !String\(apLease \?\? ""\)\.startsWith\("screen:"\)\);/);
  assert.match(app, /The server is running the autopilot\. This screen follows along\./);
  // Locally (no database) the screen still drives.
  assert.match(app, /const apShared = \(\) => Boolean\(backend\.autopilotBeat\) && isHost && !apMissing;/);
  assert.match(app, /const apDrives = \(\) => !apShared\(\) \|\| apHeld;/);
});
