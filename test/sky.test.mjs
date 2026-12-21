import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cleanSky, skyLabel, skyLines, SKY_TIMES, SKY_WEATHER, cleanJournal, mergeJournal, journalLines } from "../src/encounter.js";
import { tableText } from "../src/autopilot.js";
import { aiDmSystem } from "../src/advice.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("sky: only known hours and weather are kept, and one alone fills the other in", () => {
  assert.deepEqual(cleanSky({ time: "night", weather: "rain" }), { time: "night", weather: "rain" });
  assert.deepEqual(cleanSky({ time: "night" }), { time: "night", weather: "clear" });
  assert.deepEqual(cleanSky({ weather: "fog", extra: "x" }), { time: "day", weather: "fog" });
  assert.equal(cleanSky({ time: "noon", weather: "hail" }), null);
  assert.equal(cleanSky("night"), null);
  assert.equal(cleanSky(null), null);
  assert.equal(new Set(SKY_TIMES.map(entry => entry.id)).size, 4);
  assert.equal(new Set(SKY_WEATHER.map(entry => entry.id)).size, 6);
});

test("sky: the label for the phone and TV, and the line the AI DM reads first", () => {
  assert.equal(skyLabel({ time: "night", weather: "rain" }), "🌙 Night · 🌧️ Rain");
  assert.equal(skyLabel(null), "");
  const journal = cleanJournal({ quests: [{ title: "Find the key" }], npcs: [], sky: { time: "dusk", weather: "storm" } });
  assert.match(skyLines(journal), /^SKY \(set by the host; color your narration with it, never change it\): dusk, fading light.*thunderstorm/);
  assert.ok(journalLines(journal).startsWith("SKY "), "the sky comes first, so a long journal never cuts it");
  assert.equal(skyLines({}), "");
  const room = { party: [{ name: "Mira" }], actions: [], scenes: [], here: [] };
  assert.match(tableText({ room, journal, mark: { after: 0 } }), /SKY \(set by the host/);
  assert.match(aiDmSystem, /SKY in TABLE STATE/);
  assert.match(aiDmSystem, /Only the host changes it/);
});

test("sky rides in the journal: kept by a DM turn's merge, saved hosted, painted on the TV, and the copies match", async () => {
  const journal = cleanJournal({ quests: [], npcs: [], sky: { time: "night", weather: "snow" } });
  assert.deepEqual(journal.sky, { time: "night", weather: "snow" });
  assert.equal(cleanJournal({ quests: [], npcs: [] }).sky, undefined);
  assert.deepEqual(mergeJournal(journal, { quests: [{ title: "Find the key" }] }).journal.sky, { time: "night", weather: "snow" }, "a DM turn's merge keeps it");
  const sql = await read("supabase/migrations/0051_dnd_journal_sky.sql");
  assert.match(sql, /p_data \? 'sky' and jsonb_typeof\(p_data -> 'sky'\) not in \('object', 'null'\)/);
  assert.match(sql, /jsonb_build_object\('sky', p_data -> 'sky'\)/);
  for (const key of ["nemesis", "clocks", "factions", "places", "stronghold", "hall"]) assert.match(sql, new RegExp("jsonb_build_object\\('" + key + "', p_data -> '" + key + "'\\)"));
  assert.match(sql, /dnd_host_room\(p_code\)/);
  assert.match(await read("src/worker.js"), /data\.sky \? \{ sky: data\.sky \}/);
  const html = await read("src/index.html");
  for (const id of ["journal-sky-box", "journal-sky-label", "journal-sky-pick", "board-sky"]) assert.match(html, new RegExp('id="' + id + '"'));
  assert.match(html, /class="board-sky" aria-hidden="true">(<i><\/i>){16}</);
  const css = await read("src/style.css");
  for (const weather of SKY_WEATHER.filter(entry => entry.id !== "clear")) assert.match(css, new RegExp('data-sky-weather="' + weather.id + '"'));
  for (const time of SKY_TIMES) assert.match(css, new RegExp('data-sky-time="' + time.id + '"'));
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.board-sky i\{animation:none!important;display:none!important\}/);
  const app = await read("src/app.js");
  assert.match(app, /function drawSky\(\)/);
  assert.match(app, /function drawBoardSky\(\)/);
  assert.match(app, /drawBoardHall\(\); drawBoardSky\(\);(?: drawBoardNemesis\(\);)? \}/);
  for (const name of ["advice.js", "autopilot.js", "encounter.js", "rules-version.js"]) {
    assert.equal(await read("supabase/functions/dnd-advise/" + name), await read("src/" + name));
  }
});
