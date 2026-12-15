import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cleanPlaces, mergePlaces, suggestPlaces, placeLayout, placeLines, guessPlaceKind, placeIcon,
  cleanJournal, mergeJournal, journalLines, PLACES_MAX } from "../src/encounter.js";
import { journalAfter, tableText } from "../src/autopilot.js";
import { readAiDm, aiDmSchema, aiDmSystem } from "../src/advice.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const response = answer => new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(answer) }], usage: {} }), { status: 200 });
const baseTurn = { narration: "The road bends.", to: [], rolls: [], combat: { start: false, end: false, enemies: [] }, loot: [], milestone: "",
  journal_quests: [], journal_npcs: [], nemesis: { name: "", note: "", grudge: "", escaped: false, beaten: false, taunt_to: "", taunt: "" }, clocks: [], factions: [], host_note: "" };

test("places: names don't repeat, kinds are known or guessed, at most twelve in visit order", () => {
  const places = cleanPlaces([
    { name: "Saltmarsh Harbor", kind: "water", line: "Arrived by barge", shown: true },
    { name: "the saltmarsh harbor", kind: "town" },
    { name: "Whisperwood", kind: "volcano" },
    { name: "  " },
    ...Array.from({ length: 15 }, (_, index) => ({ name: "Place " + index }))
  ]);
  assert.equal(places.length, PLACES_MAX);
  assert.equal(places[0].name, "Saltmarsh Harbor", "the first visit stays first");
  assert.equal(places[0].shown, true);
  assert.equal(places[1].kind, "wild", "an unknown kind falls back to a guess");
  assert.equal(guessPlaceKind("The Sunken Crypt"), "dungeon");
  assert.equal(guessPlaceKind("Castle Ravenloft"), "castle");
  assert.equal(guessPlaceKind("Ruins of Aldor"), "ruin");
  assert.equal(guessPlaceKind("The Yawning Portal Tavern"), "town");
  assert.equal(guessPlaceKind("Neverwinter Wood"), "wild");
  assert.equal(placeIcon("castle"), "🏰");
});

test("places: a DM turn adds a shown pin, updates a known one's line, and leaves the host's choice alone", () => {
  let { places, changes } = mergePlaces([], [{ name: "Saltmarsh Harbor", kind: "water", line: "The party arrived by barge" }]);
  assert.equal(places.length, 1);
  assert.equal(places[0].shown, true, "a new pin shows on the TV at once (Dec 13: hidden pins never reached the TV)");
  assert.match(changes[0], /New place for the map: Saltmarsh Harbor$/);
  assert.equal(mergePlaces([], [{ name: "Ash Vale", shown: false }]).places[0].shown, false, "a pin asked for hidden stays hidden");
  places[0].shown = false;
  ({ places, changes } = mergePlaces(places, [{ name: "saltmarsh harbor", kind: "town", line: "The harbor burned" }]));
  assert.equal(places[0].shown, false, "a pin the host hid stays hidden");
  places[0].shown = true;
  assert.equal(places[0].kind, "water", "a pin keeps its kind");
  assert.equal(places[0].line, "The harbor burned");
  ({ changes } = mergePlaces(places, [{ name: "Saltmarsh Harbor", line: "" }]));
  assert.deepEqual(changes, [], "no line, no change");
  const full = cleanPlaces(Array.from({ length: PLACES_MAX }, (_, index) => ({ name: "Spot " + index })));
  assert.equal(mergePlaces(full, [{ name: "One too many" }]).places.length, PLACES_MAX, "no room, no new pin");
});

test("places: pins keep their spot as the map fills in, inside the parchment and apart", () => {
  const names = ["Saltmarsh Harbor", "Old Crypt", "Whisperwood", "Castle Dunmar", "Ruins of Aldor", "Greyport", "Bramble Inn", "Frostfang Pass"];
  const all = placeLayout(names.map(name => ({ name, id: name.toLowerCase().replace(/\W/g, "").slice(0, 16) })));
  const first = placeLayout(names.slice(0, 3).map(name => ({ name, id: name.toLowerCase().replace(/\W/g, "").slice(0, 16) })));
  for (let index = 0; index < 3; index++) assert.deepEqual([first[index].x, first[index].y], [all[index].x, all[index].y]);
  for (const place of all) assert.ok(place.x >= 8 && place.x <= 92 && place.y >= 12 && place.y <= 84);
  const close = all.flatMap((a, i) => all.slice(i + 1).map(b => Math.hypot(a.x - b.x, (a.y - b.y) * 0.6))).filter(gap => gap < 6);
  assert.equal(close.length, 0, "no two pins on top of each other");
});

test("places: suggestions come from where the journal's NPCs were met", () => {
  const journal = { quests: [], npcs: [{ name: "Bram", where: "The Drowned Lantern Inn" }, { name: "Vess", where: "Saltmarsh Harbor" }, { name: "Ola", where: "" }],
    places: [{ name: "Saltmarsh Harbor", kind: "water" }] };
  assert.deepEqual(suggestPlaces(journal), [{ name: "The Drowned Lantern Inn", kind: "town", line: "Where you met Bram" }]);
});

test("places ride in the journal: kept, merged, read by the AI DM, and saved only when they change", () => {
  const journal = cleanJournal({ quests: [], npcs: [], places: [{ name: "Saltmarsh Harbor", kind: "water", line: "Arrived by barge", shown: true }] });
  assert.equal(journal.places.length, 1);
  assert.equal(cleanJournal({ quests: [], npcs: [] }).places, undefined, "no places, no key");
  assert.match(journalLines(journal), /MAP \(places the party has been, first visit first\):\n- Saltmarsh Harbor \(water\): Arrived by barge/);
  assert.equal(placeLines({}), "");
  assert.equal(mergeJournal(journal, { places: [{ name: "Old Crypt", kind: "dungeon", line: "Skeletons" }] }).journal.places.length, 2);
  assert.ok(journalAfter(journal, { quests: [], npcs: [], places: [{ name: "Old Crypt", kind: "dungeon", line: "" }] }));
  assert.equal(journalAfter(journal, { quests: [], npcs: [], places: [{ name: "Saltmarsh Harbor", line: "Arrived by barge" }] }), null);
  assert.match(tableText({ room: { party: [], actions: [], scenes: [] }, journal }), /Saltmarsh Harbor/);
});

test("readAiDm keeps the places the DM sent, at most three a turn", async () => {
  assert.ok(aiDmSchema.required.includes("places"));
  assert.deepEqual(aiDmSchema.properties.places.items.properties.kind.enum, ["town", "castle", "dungeon", "ruin", "wild", "water"]);
  assert.match(aiDmSystem, /places: the party's world map/);
  assert.match(aiDmSystem, /Never add a place the party has only heard about/);
  const turn = await readAiDm(response({ ...baseTurn, places: [
    { name: "Saltmarsh Harbor", kind: "water", line: "Arrived by barge" },
    { name: "", kind: "town", line: "" },
    { name: "A", kind: "town", line: "" }, { name: "B", kind: "town", line: "" }, { name: "C", kind: "town", line: "" }
  ] }), [{ name: "Mira" }]);
  assert.equal(turn.journal.places.length, 2);
  assert.deepEqual(turn.journal.places[0], { name: "Saltmarsh Harbor", kind: "water", line: "Arrived by barge" });
  const quiet = await readAiDm(response({ ...baseTurn, places: [] }), [{ name: "Mira" }]);
  assert.equal(quiet.journal.places, undefined);
});

test("places: the local journal keeps them, migration 0047 keeps them hosted, the phone and TV show them, and the copies match", async () => {
  const sql = await read("supabase/migrations/0047_dnd_journal_places.sql");
  assert.match(sql, /p_data \? 'places' and jsonb_typeof\(p_data -> 'places'\) not in \('array', 'null'\)/);
  assert.match(sql, /jsonb_build_object\('places', p_data -> 'places'\)/);
  for (const key of ["nemesis", "clocks", "factions"]) assert.match(sql, new RegExp("jsonb_build_object\\('" + key + "', p_data -> '" + key + "'\\)"), "the " + key + " key is still kept");
  assert.match(sql, /dnd_host_room\(p_code\)/, "host only");
  assert.match(sql, /revoke all on function public\.dnd_journal_save\(text, jsonb\) from public, anon/);
  assert.match(await read("src/worker.js"), /data\.places\?\.length \? \{ places: data\.places \}/);
  const html = await read("src/index.html");
  for (const id of ["board-world", "journal-places-box", "journal-world", "journal-places", "journal-place-form", "journal-place-suggest"]) assert.match(html, new RegExp('id="' + id + '"'));
  const app = await read("src/app.js");
  assert.match(app, /function drawPlaces\(\)/);
  assert.match(app, /function drawBoardWorld\(\)/);
  assert.match(app, /filter\(place => place\.shown\)/, "the TV shows only the pins the host revealed");
  assert.match(app, /JSON\.stringify\(\[here\?\.id \?\? "", \.\.\.places\.map\(place => \[place\.id, place\.name, place\.kind, place\.line\]\)\]\)/, "a new line for a shown place (or a new chapter's place) redraws the TV");
  assert.match(app, /turn\.journal\?\.places\?\.length/, "the host's AI DM turn saves new places");
  for (const name of ["advice.js", "autopilot.js", "encounter.js", "rules-version.js"]) {
    assert.equal(await read("supabase/functions/dnd-advise/" + name), await read("src/" + name));
  }
});
