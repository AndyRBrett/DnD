// Spectator seats: the stands on the TV board, chants for a hero, the local
// server's seats and chants, and the hosted migration (0049).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import worker from "../dist/server/index.js";
import { openDatabase } from "../scripts/sqlite-db.mjs";
import { CHANTS, cleanStandsName, chantText, standsLine, newChants } from "../src/gamenight.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const env = { DB: openDatabase() };
const call = async (path, init = {}) => {
  const response = await worker.fetch(new Request("http://localhost" + path, init), env);
  const type = response.headers.get("content-type") ?? "";
  return { status: response.status, body: type.includes("json") ? await response.json() : await response.text() };
};
const post = (path, body, headers = {}) => call(path, {
  method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body)
});

test("chants read as a line for the TV, and names are tidy", () => {
  assert.deepEqual(CHANTS.map(chant => chant.kind), ["go", "bravo", "lookout", "legend"]);
  assert.equal(chantText({ kind: "go", hero: "The Roan", by: "  Sam   Lee " }), "📣 Sam Lee: Go, Roan!");
  assert.equal(chantText({ kind: "legend", hero: "Mira" }), "🏆 Mira is a legend!");
  assert.equal(chantText({ kind: "boo", hero: "Mira", by: "Sam" }), "", "an unknown chant says nothing");
  assert.equal(chantText({ kind: "go", hero: "", by: "Sam" }), "");
  assert.equal(cleanStandsName("x".repeat(40)).length, 24);
  assert.equal(standsLine(0), "");
  assert.equal(standsLine(1), "👀 1 fan in the stands");
  assert.equal(standsLine("3"), "👀 3 fans in the stands");
});

test("the TV shows only chants it hasn't shown, fresh ones, oldest first", () => {
  const chants = [
    { id: 3, kind: "go", hero: "Roan", by: "Sam", seconds: 2 },
    { id: 1, kind: "go", hero: "Roan", by: "Sam", seconds: 50 },
    { id: 2, kind: "bravo", hero: "Mira", by: "Bo", seconds: 4 },
    { id: 4, kind: "nope", hero: "Mira", by: "Bo", seconds: 1 }
  ];
  assert.deepEqual(newChants(chants, null), [], "a board that just opened doesn't replay the minute");
  assert.deepEqual(newChants(chants, 0).map(chant => chant.id), [2, 3]);
  assert.deepEqual(newChants(chants, 2).map(chant => chant.id), [3]);
  assert.deepEqual(newChants(chants, 0, 1).map(chant => chant.id), [3]);
});

test("local server: a seat in the stands, chants for a hero, rate-limited, and the room read", async () => {
  const { code } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  const fan = phone => ({ "x-table-phone": phone });
  const first = (await call(room)).body;
  assert.equal(first.stands, 0);
  assert.deepEqual(first.chants, []);
  assert.equal((await post(room + "/cheer", { character: 0, kind: "go" }, fan("fan-a"))).status, 400, "a seat comes first");
  assert.equal((await post(room + "/spectate", { name: "   " }, fan("fan-a"))).status, 400, "a name comes first");
  assert.equal((await post(room + "/spectate", { name: "Sam   Lee" }, fan("fan-a"))).body, true);
  assert.equal((await post(room + "/spectate", { name: "Bo" }, fan("fan-b"))).body, true);
  assert.equal((await post(room + "/spectate", { name: "Sam Lee" }, fan("fan-a"))).body, true, "checking in again keeps the one seat");
  assert.equal((await call(room)).body.stands, 2);
  assert.equal((await post(room + "/cheer", { character: 0, kind: "boo" }, fan("fan-a"))).status, 400);
  assert.equal((await post(room + "/cheer", { character: 9, kind: "go" }, fan("fan-a"))).status, 400);
  assert.equal((await post(room + "/cheer", { character: 0, kind: "go" }, fan("fan-a"))).body, true);
  assert.equal((await post(room + "/cheer", { character: 1, kind: "bravo" }, fan("fan-a"))).body, false, "one every few seconds");
  assert.equal((await post(room + "/cheer", { character: 1, kind: "legend" }, fan("fan-b"))).body, true);
  const { chants, party } = (await call(room)).body;
  assert.deepEqual(chants.map(chant => [chant.kind, chant.hero, chant.by]), [["go", party[0].name, "Sam Lee"], ["legend", party[1].name, "Bo"]]);
  assert.ok(chants.every(chant => !("phone" in chant)), "never says which phone");
  const before = (await call(room)).body.scenes.length;
  assert.equal(before, first.scenes.length, "a chant never posts to the story");
});

test("migration 0049: seats and chants only through the functions, rate-limited, and never who's behind a seat", async () => {
  const sql = await read("supabase/migrations/0049_dnd_spectators.sql");
  for (const table of ["dnd_spectators", "dnd_chants"]) {
    assert.match(sql, new RegExp("alter table public\\." + table + " enable row level security"));
    assert.match(sql, new RegExp("revoke all on public\\." + table + " from anon, authenticated"));
  }
  assert.match(sql, /function public\.dnd_spectate[\s\S]*?public\.dnd_live_room\(p_code\)[\s\S]*?'The stands are full\.'/);
  assert.match(sql, /function public\.dnd_cheer[\s\S]*?r\.party -> p_character is null[\s\S]*?seen_at > now\(\) - interval '2 minutes'[\s\S]*?interval '3 seconds'[\s\S]*?>= 12 then\s+return false;/);
  assert.match(sql, /function public\.dnd_room_v9[\s\S]*?public\.dnd_room_v8\(p_code\) \|\| jsonb_build_object/);
  const read9 = sql.slice(sql.indexOf("'chants', coalesce"), sql.lastIndexOf("end $$"));
  assert.doesNotMatch(read9, /account/, "chants never say whose account");
  assert.match(sql, /revoke all on function public\.dnd_spectate\(text, text\), public\.dnd_cheer\(text, int, text\), public\.dnd_room_v9\(text\) from public, anon;/);
  assert.doesNotMatch(sql, /last_active/, "watching and chanting aren't table activity");
  const backend = await read("src/backend.js");
  assert.ok(backend.includes("let roomVersion = 9;"));
  assert.ok(backend.includes('rpc("dnd_spectate"') && backend.includes('rpc("dnd_cheer"'));
});

test("the app: a stands link for players, a stands bar on the stands board, and the AI DM never reads chants", async () => {
  const app = await read("src/app.js");
  const html = await read("src/index.html");
  for (const id of ["stands-bar", "stands-link", "board-stands-count", "board-stands-chants"]) assert.ok(html.includes('id="' + id + '"'), id);
  assert.match(app, /const standsMode = new URLSearchParams\(location\.search\)\.get\("board"\) === "1" && new URLSearchParams\(location\.search\)\.get\("stands"\) === "1";/);
  assert.match(app, /link\.href = "\?room=" \+ room \+ "&board=1&stands=1"/);
  const advice = await read("src/advice.js");
  assert.doesNotMatch(advice, /\bchants?\b|stands/i);
  const block = app.slice(app.indexOf("// ── Spectator seats"), app.indexOf("function popMyAwards"));
  assert.doesNotMatch(block, /innerHTML/);
  assert.doesNotMatch(block, /postAction|postScene|setHp|saveParty/, "a chant never touches the game");
});

test("spectators: nothing at the top of app.js reads boardMode before it is declared", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const lines = app.split("\n");
  const declared = lines.findIndex(line => /^const boardMode = /.test(line));
  assert.ok(declared > 0);
  const early = lines.slice(0, declared).filter(line => /^(const|let|var) /.test(line) && /\bboardMode\b/.test(line));
  assert.deepEqual(early, [], "a top-level line using boardMode before its declaration throws on every page load");
});
