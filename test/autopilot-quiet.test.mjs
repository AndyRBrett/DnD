// The server autopilot looks at a quiet table every 5 minutes, not every
// 10 seconds, and a new post brings it back at once.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("a table with nothing posted for 30 minutes is swept every 5 minutes", async () => {
  const sql = await read("supabase/migrations/0038_dnd_autopilot_quiet_tables.sql");
  assert.match(sql, /create or replace function public\.dnd_ap_due\(\) returns setof text/);
  assert.match(sql, /a\.server_at is null or a\.server_at < now\(\) - interval '5 minutes'/);
  assert.match(sql, /x\.created_at > now\(\) - interval '30 minutes'/);
  assert.match(sql, /s\.created_at > now\(\) - interval '30 minutes'/);
  // Everything 0037 checked still holds: a live lease keeps the server out.
  assert.match(sql, /and \(a\.lease_until is null or a\.lease_until < now\(\)\)/);
  assert.match(sql, /character_index = -2 and u\.created_at > now\(\) - interval '30 seconds'/);
  assert.match(sql, /revoke all on function public\.dnd_ap_due\(\) from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.dnd_ap_due\(\) to service_role;/);
  // A screen doesn't take a quiet table over between the server's looks.
  assert.match(sql, /create or replace function public\.dnd_ap_screen_may_drive\(p_code text\)/);
  assert.match(sql, /a\.server_at < now\(\) - interval '6 minutes'/);
  assert.match(sql, /revoke all on function public\.dnd_ap_screen_may_drive\(text\) from public, anon, authenticated;/);
  assert.doesNotMatch(sql, /\b(ufc|fighters|events)\b/i);
});
