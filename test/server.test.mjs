// Drives the built worker (dist/server/index.js) against an in-memory SQLite
// database, the same way scripts/local.mjs serves it. Run via `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../dist/server/index.js";
import { openDatabase } from "../scripts/sqlite-db.mjs";

const env = { DB: openDatabase() };
const call = async (path, init = {}) => {
  const response = await worker.fetch(new Request("http://localhost" + path, init), env);
  const type = response.headers.get("content-type") ?? "";
  return { status: response.status, body: type.includes("json") ? await response.json() : await response.text() };
};
const post = (path, body, headers = {}) => call(path, {
  method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body)
});

test("serves the app shell and assets", async () => {
  for (const path of ["/", "/app.js", "/scene-options.js", "/music.js", "/cast.js", "/storybook.js", "/gamenight.js", "/style.css"]) {
    assert.equal((await call(path)).status, 200, path);
  }
  assert.equal((await call("/secret")).status, 404);
  const font = await worker.fetch(new Request("http://local/fonts/barlow-400-latin.woff2"), env);
  assert.equal(font.status, 200);
  assert.equal(font.headers.get("content-type"), "font/woff2");
  assert.equal(new TextDecoder().decode((await font.arrayBuffer()).slice(0, 4)), "wOF2");
  const icon = await worker.fetch(new Request("http://local/icons/icon-192.png"), env);
  assert.equal(icon.headers.get("content-type"), "image/png");
  for (const name of ["manifest.json", "sw.js"]) assert.equal((await worker.fetch(new Request("http://local/" + name), env)).status, 200, name);
});

test("room lifecycle: create, read, publish, correct, edit party, close", async () => {
  assert.equal((await call("/api/rooms", { method: "POST" })).status, 400);
  const created = await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } });
  assert.equal(created.status, 200);
  const { code, host } = created.body;
  const room = "/api/rooms/" + code;

  const first = await call(room);
  assert.equal(first.body.party.length, 6);
  assert.deepEqual(first.body.party.map(member => member.name),
    ["The White Wizard", "Arcturus", "Logan Ninefingers", "Dum Dum", "Roan the Last Shadow", "JPeso"]);
  assert.equal(first.body.scenes.length, 1);

  assert.equal((await post(room + "/scene", { text: "Roll initiative." })).status, 403);
  assert.equal((await post(room + "/scene", { text: "Roll initiative." }, { "x-table-host": host })).status, 200);
  const published = (await call(room)).body.scenes.at(-1);
  assert.equal(published.text, "Roll initiative.");

  await post(room + "/scene", { text: "Roll for initiative.", id: published.id }, { "x-table-host": host });
  const corrected = (await call(room)).body.scenes;
  assert.equal(corrected.length, 2);
  assert.equal(corrected.at(-1).text, "Roll for initiative.");

  assert.equal((await post(room + "/scene", { text: "" }, { "x-table-host": host })).status, 400);
  assert.equal((await post(room + "/scene", { text: "x".repeat(1501) }, { "x-table-host": host })).status, 400);

  const party = first.body.party.map(member => ({ ...member }));
  party[3].moves += "\ncombat | Grapple — confirmed by the DM.";
  assert.equal((await post(room + "/party", { party }, { "x-table-host": host })).status, 200);
  assert.match((await call(room)).body.party[3].moves, /Grapple/);
  assert.equal((await post(room + "/party", { party: [] }, { "x-table-host": host })).status, 400);
  assert.equal((await post(room + "/party", { party: [...party, ...party] }, { "x-table-host": host })).status, 400, "up to eight");

  assert.equal((await post(room + "/close", {}, { "x-table-host": host })).status, 200);
  assert.equal((await call(room)).status, 404);
});

test("rejects malformed room links", async () => {
  assert.equal((await call("/api/rooms/not-a-room")).status, 404);
});

test("combat: host starts it, players add initiative, enemy HP never stored", async () => {
  const { code, host } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  assert.equal((await call(room)).body.combat, null);
  assert.equal((await post(room + "/initiative", { character: 1, value: 12 })).status, 400); // not started
  const enemies = [{ id: "g1", name: "Guard 1", initiative: 14, status: "bloodied", hp: 3, maxHp: 13, ac: 16, conditions: ["Prone"] }];
  assert.equal((await post(room + "/combat", { round: 1, turn: null, enemies, reset: true })).status, 403);
  assert.equal((await post(room + "/combat", { round: 1, turn: null, enemies, reset: true }, { "x-table-host": host })).status, 200);
  assert.equal((await post(room + "/initiative", { character: 1, value: 17 })).status, 200);
  assert.equal((await post(room + "/initiative", { character: 1, value: 99 })).status, 400);
  assert.equal((await post(room + "/combat", { round: 2, turn: "pc:1", enemies }, { "x-table-host": host })).status, 200);
  const { combat } = (await call(room)).body;
  assert.deepEqual(combat, { round: 2, turn: "pc:1", party: { 1: 17 },
    enemies: [{ id: "g1", name: "Guard 1", initiative: 14, status: "bloodied", conditions: ["Prone"] }] });
  // The DM sits a character out of the fight, and brings them back.
  assert.equal((await post(room + "/combat", { sitOut: { character: 0, out: true } })).status, 403);
  assert.equal((await post(room + "/combat", { sitOut: { character: 9, out: true } }, { "x-table-host": host })).status, 400);
  assert.equal((await post(room + "/combat", { sitOut: { character: 0, out: true } }, { "x-table-host": host })).status, 200);
  assert.deepEqual((await call(room)).body.combat.party, { 0: "out", 1: 17 });
  assert.equal((await post(room + "/combat", { sitOut: { character: 0, out: false } }, { "x-table-host": host })).status, 200);
  assert.deepEqual((await call(room)).body.combat.party, { 1: 17 });
  assert.equal((await post(room + "/combat", { end: true }, { "x-table-host": host })).status, 200);
  assert.equal((await call(room)).body.combat, null);
  assert.equal((await post(room + "/combat", { sitOut: { character: 0, out: true } }, { "x-table-host": host })).status, 400); // no fight
});

test("the host can edit and delete any story update", async () => {
  const { code, host } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  for (const text of ["The vault door creaks.", "A guard shouts."]) await post(room + "/scene", { text }, { "x-table-host": host });
  const [opening, first, second] = (await call(room)).body.scenes;
  assert.equal((await post(room + "/scene", { id: first.id, text: "The vault door groans open." }, { "x-table-host": host })).status, 200);
  assert.equal((await post(room + "/scene", { id: opening.id, delete: true })).status, 403);
  assert.equal((await post(room + "/scene", { id: opening.id, delete: true }, { "x-table-host": host })).status, 200);
  assert.deepEqual((await call(room)).body.scenes.map(scene => scene.text), ["The vault door groans open.", second.text]);
});

test("party HP: anyone at the table sets and adjusts it, temp HP first", async () => {
  const { code } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  assert.equal((await post(room + "/hp-adjust", { character: 0, change: -5 })).status, 400); // no max yet
  assert.equal((await post(room + "/hp", { character: 0, hp: 63, max: 75, temp: 5 })).status, 200);
  assert.equal((await post(room + "/hp-adjust", { character: 0, change: -12 })).status, 200);
  assert.deepEqual((await call(room)).body.hp["The White Wizard"], { hp: 56, max: 75, temp: 0 });
  assert.equal((await post(room + "/hp-adjust", { character: 0, change: 100 })).status, 200);
  assert.equal((await call(room)).body.hp["The White Wizard"].hp, 75);
  assert.equal((await post(room + "/hp", { character: 0, hp: 10, max: 0 })).status, 400);
  assert.equal((await post(room + "/hp", { character: 0, hp: 75, max: 75, ac: 19 })).status, 200);
  assert.equal((await post(room + "/hp", { character: 0, hp: 60, max: 75 })).status, 200); // AC kept
  assert.deepEqual((await call(room)).body.hp["The White Wizard"], { hp: 60, max: 75, temp: 0, ac: 19 });
  assert.equal((await post(room + "/hp", { character: 0, hp: 60, max: 75, ac: 99 })).status, 400);
});

test("party resources are shared through the room", async () => {
  const { code } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  assert.deepEqual((await call(room)).body.resources, {});
  assert.equal((await post(room + "/resources", { character: 2, state: { used: { Rage: 1, "slot:3": "x" }, raging: true } })).status, 200);
  assert.deepEqual((await call(room)).body.resources["Logan Ninefingers"], { used: { Rage: 1 }, raging: true });
  assert.equal((await post(room + "/resources", { character: 2, state: [] })).status, 400);
  assert.equal((await post(room + "/resources", { character: 9, state: { used: {} } })).status, 400);
});

test("the player whose turn it is can pass it, in initiative order", async () => {
  const { code, host } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  const enemies = [{ id: "a", name: "Bandit 1", initiative: 15 }, { id: "b", name: "Bandit 2", initiative: 12 }, { id: "c", name: "Bandit 3", initiative: 20, status: "down" }];
  await post(room + "/combat", { round: 1, turn: "pc:0", enemies, reset: true }, { "x-table-host": host });
  await post(room + "/initiative", { character: 0, value: 18 });
  await post(room + "/initiative", { character: 2, value: 12 });
  assert.equal((await post(room + "/pass-turn", { character: 1 })).status, 400); // not your turn
  assert.deepEqual((await post(room + "/pass-turn", { character: 0 })).body, { turn: "en:a", round: 1 }); // skips downed Bandit 3
  await post(room + "/combat", { round: 1, turn: "pc:2", enemies }, { "x-table-host": host });
  assert.deepEqual((await post(room + "/pass-turn", { character: 2 })).body, { turn: "en:b", round: 1 }); // party first on ties
  await post(room + "/combat", { round: 3, turn: "pc:5", enemies }, { "x-table-host": host });
  assert.deepEqual((await post(room + "/pass-turn", { character: 5 })).body, { turn: "pc:0", round: 4 }); // new round
  assert.equal((await call(room)).body.combat.turn, "pc:0");
  // A character sitting out is skipped.
  await post(room + "/combat", { sitOut: { character: 0, out: true } }, { "x-table-host": host });
  await post(room + "/combat", { round: 4, turn: "pc:5", enemies }, { "x-table-host": host });
  assert.deepEqual((await post(room + "/pass-turn", { character: 5 })).body, { turn: "en:a", round: 5 });
});

test("tables stay open while there's activity, and close after 3 idle days", async () => {
  const { code, host } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  const hour = 60 * 60 * 1000;
  env.DB.sql.prepare("UPDATE rooms SET created = ?, last_active = ? WHERE code = ?").run(Date.now() - 20 * hour, Date.now() - 20 * hour, code);
  assert.equal((await call(room)).status, 200, "idle overnight: still open, the game picks up where it stopped");
  env.DB.sql.prepare("UPDATE rooms SET created = ?, last_active = ? WHERE code = ?").run(Date.now() - 80 * hour, Date.now() - 80 * hour, code);
  env.DB.sql.prepare("UPDATE scenes SET created = ? WHERE code = ?").run(Date.now() - 80 * hour, code);
  assert.equal((await call(room)).status, 404, "no activity for over 3 days: closed");
  env.DB.sql.prepare("UPDATE rooms SET last_active = ? WHERE code = ?").run(Date.now() - hour, code);
  assert.equal((await call(room)).status, 200, "activity an hour ago keeps it open");
  assert.equal((await post(room + "/scene", { text: "Roll initiative." }, { "x-table-host": host })).status, 200);
  const latest = (await call(room)).body.scenes.at(-1);
  assert.equal((await post(room + "/scene", { delete: true, id: latest.id }, { "x-table-host": host })).status, 200);
  assert.equal((await call(room)).status, 200, "deleting the newest scene doesn't end the table");
});

test("enemy-only updates keep the turn and never reopen an ended fight", async () => {
  const { code, host } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  const enemies = [{ id: "a", name: "Orc", initiative: 5, status: "ok", conditions: [] }];
  await post(room + "/combat", { round: 1, turn: null, enemies, reset: true }, { "x-table-host": host });
  await post(room + "/initiative", { character: 0, value: 18 });
  await post(room + "/combat", { round: 1, turn: "pc:0", enemies }, { "x-table-host": host });
  await post(room + "/pass-turn", { character: 0 }); // the player passes...
  const hurt = [{ ...enemies[0], status: "bloodied" }];
  await post(room + "/combat", { enemies: hurt, enemiesOnly: true }, { "x-table-host": host }); // ...as the DM updates the orc
  const combat = (await call(room)).body.combat;
  assert.equal(combat.turn, "en:a");
  assert.equal(combat.enemies[0].status, "bloodied");
  await post(room + "/combat", { end: true }, { "x-table-host": host });
  assert.equal((await post(room + "/combat", { enemies: hurt, enemiesOnly: true }, { "x-table-host": host })).status, 200);
  assert.equal((await call(room)).body.combat, null);
});

test("two players rolling initiative at once both count", async () => {
  const { code, host } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  assert.equal((await post(room + "/initiative", { character: 0, value: 12 })).status, 400); // no fight yet
  await post(room + "/combat", { round: 1, turn: null, enemies: [], reset: true }, { "x-table-host": host });
  await Promise.all([post(room + "/initiative", { character: 0, value: 12 }), post(room + "/initiative", { character: 1, value: 7 })]);
  assert.deepEqual((await call(room)).body.combat.party, { 0: 12, 1: 7 });
});

test("a practice table keeps its own HP; the campaign's carries between tables", async () => {
  const create = practice => call("/api/rooms", { method: "POST", headers: { "x-table-action": "create", ...(practice ? { "x-table-practice": "1" } : {}) } });
  const real = "/api/rooms/" + (await create(false)).body.code;
  const next = "/api/rooms/" + (await create(false)).body.code;
  const practice = "/api/rooms/" + (await create(true)).body.code;
  assert.match((await call(practice)).body.scenes[0].text, /^PRACTICE TABLE/);
  await post(real + "/hp", { character: 1, hp: 60, max: 60 });
  await post(practice + "/hp", { character: 1, hp: 60, max: 60 });
  await post(practice + "/hp-adjust", { character: 1, change: -10 });
  const name = (await call(real)).body.party[1].name;
  assert.equal((await call(practice)).body.hp[name].hp, 50);
  assert.equal((await call(real)).body.hp[name].hp, 60, "practice damage stays on the practice table");
  assert.equal((await call(next)).body.hp[name].hp, 60, "campaign HP carries to the next table");
});

test("who's at the table: phones check in by character, never keep the table open, and death saves share", async () => {
  const { code } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  assert.deepEqual((await call(room)).body.here, []);
  assert.equal((await post(room + "/here", { character: 2, phone: "phone-a" })).status, 200);
  assert.equal((await post(room + "/here", { character: 4, phone: "phone-b" })).status, 200);
  assert.equal((await post(room + "/here", { character: 3, phone: "phone-a" })).status, 200); // switched characters
  assert.deepEqual((await call(room)).body.here.map(entry => entry.character), [3, 4]);
  assert.equal((await post(room + "/here", { character: 9, phone: "phone-a" })).status, 400);
  assert.equal((await post(room + "/here", { character: 1 })).status, 400);
  // Death saves ride in the shared resources record.
  assert.equal((await post(room + "/resources", { character: 2, state: { used: { "Death successes": 1, "Death failures": 2 }, raging: false } })).status, 200);
  assert.deepEqual((await call(room)).body.resources["Logan Ninefingers"].used, { "Death successes": 1, "Death failures": 2 });
});

test("the whole session reads past the room's latest 30 updates, and reading it isn't activity", async () => {
  const { code, host } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  for (let index = 0; index < 35; index++) await post(room + "/scene", { text: "update " + index }, { "x-table-host": host });
  assert.equal((await call(room)).body.scenes.length, 30);
  const before = env.DB.prepare("SELECT last_active FROM rooms WHERE code = ?").bind(code);
  const active = (await before.first()).last_active;
  const log = await call(room + "/session");
  assert.equal(log.status, 200);
  assert.equal(log.body.scenes.length, 36);
  assert.equal(log.body.scenes[1].text, "update 0");
  assert.equal(log.body.scenes.at(-1).text, "update 34");
  assert.equal((await before.first()).last_active, active);
  assert.equal((await call("/api/rooms/" + "0".repeat(24) + "/session")).status, 404);
});

test("the journal: everyone reads it, only the host saves it, campaign tables share it and a practice table keeps its own", async () => {
  const create = practice => call("/api/rooms", { method: "POST", headers: { "x-table-action": "create", ...(practice ? { "x-table-practice": "1" } : {}) } });
  const first = (await create(false)).body;
  const second = (await create(false)).body;
  const practice = (await create(true)).body;
  const journal = { quests: [{ id: "a1", title: "Find the vault key", note: "", done: false }], npcs: [{ id: "b2", name: "Madame Vey", note: "Owns the casino", where: "The Gilded Die" }] };
  assert.deepEqual((await call("/api/rooms/" + first.code + "/journal")).body, {});
  assert.equal((await post("/api/rooms/" + first.code + "/journal", { data: journal })).status, 403, "players can't save it");
  assert.equal((await post("/api/rooms/" + first.code + "/journal", { data: { quests: "no" } }, { "x-table-host": first.host })).status, 400);
  assert.equal((await post("/api/rooms/" + first.code + "/journal", { data: { quests: [{ title: "x".repeat(21000) }] } }, { "x-table-host": first.host })).status, 400);
  assert.equal((await post("/api/rooms/" + first.code + "/journal", { data: journal }, { "x-table-host": first.host })).status, 200);
  assert.deepEqual((await call("/api/rooms/" + first.code + "/journal")).body, journal);
  assert.deepEqual((await call("/api/rooms/" + second.code + "/journal")).body, journal, "the next campaign table carries it");
  assert.deepEqual((await call("/api/rooms/" + practice.code + "/journal")).body, {}, "a practice table has its own");
});

const tokensOf = ({ _terrain, _lights, ...tokens }) => tokens;

test("the battle map: anyone moves a character's token, only the host moves enemies or clears it, one token at a time", async () => {
  const room = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const map = "/api/rooms/" + room.code + "/map";
  assert.deepEqual(tokensOf((await call(map)).body), {});
  assert.equal((await post(map, { key: "pc:Arcturus", x: 1, y: 3 })).status, 200, "a player moves a character");
  assert.equal((await post(map, { key: "en:abc", x: 2, y: 3 })).status, 403, "players can't move enemies");
  assert.equal((await post(map, { key: "en:abc", x: 2, y: 3 }, { "x-table-host": room.host })).status, 200);
  assert.equal((await post(map, { key: "pc:Roan", x: 30, y: 0 })).status, 400, "off the map");
  assert.equal((await post(map, { key: "npc:x", x: 1, y: 1 })).status, 400, "not a token");
  assert.deepEqual(tokensOf((await call(map)).body), { "pc:Arcturus": [1, 3], "en:abc": [2, 3] });
  assert.equal((await post(map, { key: "pc:Arcturus", x: null })).status, 200, "taken off the map");
  assert.deepEqual(tokensOf((await call(map)).body), { "en:abc": [2, 3] });
  assert.equal((await post(map, { reset: true })).status, 403, "only the host clears it");
  assert.equal((await post(map, { reset: true }, { "x-table-host": room.host })).status, 200);
  assert.deepEqual(tokensOf((await call(map)).body), {});
});

test("the battle map: a square holds one token, so two phones can't both take it", async () => {
  const room = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const map = "/api/rooms/" + room.code + "/map";
  assert.equal((await post(map, { key: "pc:Arcturus", x: 4, y: 4 })).status, 200);
  assert.equal((await post(map, { key: "pc:Roan", x: 4, y: 4 })).status, 409, "taken");
  assert.equal((await post(map, { key: "pc:Arcturus", x: 4, y: 4 })).status, 200, "staying put is fine");
  assert.deepEqual(tokensOf((await call(map)).body), { "pc:Arcturus": [4, 4] });
});

test("the battle map's terrain: walls, difficult terrain and a picture, host only, kept when a fight clears the tokens", async () => {
  const room = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const map = "/api/rooms/" + room.code + "/map";
  const terrain = { image: "https://example.com/tavern.png", walls: [[3, 0], [3, 1]], difficult: [[5, 5]] };
  assert.equal((await post(map, { terrain })).status, 403, "players can't change it");
  assert.equal((await post(map, { terrain: { ...terrain, image: "javascript:alert(1)" } }, { "x-table-host": room.host })).status, 400, "only an https picture");
  assert.equal((await post(map, { terrain }, { "x-table-host": room.host })).status, 200);
  assert.equal((await post(map, { key: "pc:Roan", x: 1, y: 1 })).status, 200);
  assert.equal((await post(map, { reset: true }, { "x-table-host": room.host })).status, 200);
  assert.deepEqual((await call(map)).body, { _terrain: { ...terrain, hazards: [], fog: false, ai: false }, _lights: {} }, "the tokens go, the layout stays");
  const fire = [[4, 4, "fire"], [4, 5, "acid"]];
  assert.equal((await post(map, { terrain: { ...terrain, hazards: fire } }, { "x-table-host": room.host })).status, 200);
  assert.deepEqual((await call(map)).body._terrain.hazards, fire, "hazards are kept with the layout");
  assert.equal((await post(map, { terrain: { ...terrain, hazards: "lava" } }, { "x-table-host": room.host })).status, 400, "hazards must be a list");
  assert.equal((await post(map, { terrain: { ...terrain, fog: true } }, { "x-table-host": room.host })).status, 200);
  assert.equal((await call(map)).body._terrain.fog, true, "the fog switch is kept");
  assert.equal((await post(map, { terrain: { ...terrain, fog: "yes" } }, { "x-table-host": room.host })).status, 200);
  assert.equal((await call(map)).body._terrain.fog, false, "only true turns the fog on");
});

test("a New game starts with the party it picked, its own HP, and no campaign recap", async () => {
  const create = party => call("/api/rooms", { method: "POST", headers: { "x-table-action": "create", "x-table-fresh": "1", "content-type": "application/json" }, body: JSON.stringify({ party }) });
  assert.equal((await create([])).status, 400);
  assert.equal((await create(Array.from({ length: 9 }, (_, index) => ({ name: "Hero " + index })))).status, 400);
  assert.equal((await create([{ name: " " }])).status, 400);
  const campaign = "/api/rooms/" + (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body.code;
  const { code, host } = (await create([{ name: "Arcturus", role: "Wood Elf ranger", moves: "combat | Longbow — +11 to hit" }, { name: "Seraphine Vale", role: "paladin", moves: "" }])).body;
  const game = "/api/rooms/" + code;
  const state = (await call(game)).body;
  assert.deepEqual(state.party.map(member => member.name), ["Arcturus", "Seraphine Vale"]);
  assert.equal(state.practice, true);
  assert.equal(state.fresh, true);
  assert.equal(state.scenes.length, 1);
  assert.match(state.scenes[0].text, /^NEW GAME/);
  assert.doesNotMatch(state.scenes[0].text, /Last time/, "no campaign recap");
  assert.equal((await call(campaign)).body.fresh, false);
  await post(campaign + "/hp", { character: 1, hp: 84, max: 84 });
  await post(game + "/hp", { character: 0, hp: 84, max: 84 });
  await post(game + "/hp-adjust", { character: 0, change: -30 });
  assert.equal((await call(game)).body.hp.Arcturus.hp, 54);
  assert.equal((await call(campaign)).body.hp.Arcturus.hp, 84, "the campaign's Arcturus isn't touched");
  // Removing a character is a party save without them.
  assert.equal((await post(game + "/party", { party: [state.party[1]] }, { "x-table-host": host })).status, 200);
  assert.deepEqual((await call(game)).body.party.map(member => member.name), ["Seraphine Vale"]);
});

test("player actions on a laptop table: anyone posts one, its phone or the host changes or removes it, and the room and session reads carry them", async () => {
  const { code, host } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  const action = room + "/action";
  const phone = id => ({ "x-table-phone": id });
  assert.deepEqual((await call(room)).body.actions, []);

  assert.equal((await post(action, { character: 2, text: "Logan kicks the door in." }, phone("logan-phone"))).status, 200);
  assert.equal((await post(action, { character: 1, text: "🎲 Roll: Perception check (DC 14)" }, { ...phone("dm-phone"), "x-table-host": host })).status, 200);
  assert.equal((await post(action, { character: 99, text: "Nobody" })).status, 400);
  assert.equal((await post(action, { character: -1, text: "Nobody" })).status, 400);
  assert.equal((await post(action, { character: 2, text: " " })).status, 400);
  assert.equal((await post(action, { character: 2, text: "x".repeat(1001) })).status, 400);

  const read = await call(room, { headers: phone("logan-phone") });
  assert.deepEqual(read.body.actions.map(({ character, name, text, mine }) => ({ character, name, text, mine })), [
    { character: 2, name: "Logan Ninefingers", text: "Logan kicks the door in.", mine: true },
    { character: 1, name: "Arcturus", text: "🎲 Roll: Perception check (DC 14)", mine: false }
  ]);
  assert.ok(read.body.actions.every(entry => Number.isSafeInteger(entry.id) && Number.isFinite(entry.created)));
  const [kick, roll] = read.body.actions;

  // Another phone can't change or remove Logan's line; his phone and the host can.
  assert.equal((await post(action, { id: kick.id, text: "Logan opens the door." }, phone("other-phone"))).status, 403);
  assert.equal((await post(action, { id: kick.id, delete: true }, phone("other-phone"))).status, 403);
  assert.equal((await post(action, { id: kick.id, text: "Logan opens the door." })).status, 403, "no phone id, no edits");
  assert.equal((await post(action, { id: kick.id, text: "Logan shoulders the door open." }, phone("logan-phone"))).status, 200);
  assert.equal((await post(action, { id: kick.id, text: "" }, phone("logan-phone"))).status, 400);
  assert.equal((await post(action, { id: roll.id, text: "🎲 Roll: Perception check (DC 12)" }, { "x-table-host": host })).status, 200);
  assert.deepEqual((await call(room)).body.actions.map(entry => entry.text), ["Logan shoulders the door open.", "🎲 Roll: Perception check (DC 12)"]);
  assert.equal((await call(room)).body.actions[0].mine, false, "mine only for the phone that wrote it");

  // The room read keeps the latest 40; the session read has them all.
  for (let index = 0; index < 45; index++) await post(action, { character: 0, text: "Line " + index }, phone("wizard-phone"));
  const latest = (await call(room)).body.actions;
  assert.equal(latest.length, 40);
  assert.equal(latest.at(-1).text, "Line 44");
  const session = (await call(room + "/session", { headers: phone("logan-phone") })).body;
  assert.equal(session.actions.length, 47);
  assert.equal(session.actions[0].text, "Logan shoulders the door open.");
  assert.equal(session.actions[0].mine, true);

  assert.equal((await post(action, { id: roll.id, delete: true }, { "x-table-host": host })).status, 200);
  assert.equal((await call(room + "/session")).body.actions.length, 46);
  assert.equal((await post(action, { id: roll.id, delete: true }, { "x-table-host": host })).status, 403, "already gone");

  // At most 400 a table, like the hosted app.
  for (let index = 46; index < 400; index++) await post(action, { character: 0, text: "More " + index });
  assert.equal((await post(action, { character: 0, text: "One too many" })).status, 400);

  // Closing the table removes its actions.
  assert.equal((await post(room + "/close", {}, { "x-table-host": host })).status, 200);
  assert.equal(env.DB.prepare("SELECT COUNT(*) AS count FROM actions WHERE code = ?").bind(code).first().count, 0);
});

test("secret whispers reach only the phone playing that character, and the DM; mood taps show for a minute", async () => {
  const { code, host } = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const room = "/api/rooms/" + code;
  const as = phone => ({ headers: { "x-table-phone": phone } });
  await post(room + "/here", { character: 2, phone: "phone-a" });
  await post(room + "/here", { character: 4, phone: "phone-b" });
  assert.equal((await post(room + "/whisper", { character: 2, text: "You hear your name in the wind." })).status, 403, "host only");
  assert.equal((await post(room + "/whisper", { character: 2, text: "  " }, { "x-table-host": host })).status, 400);
  assert.equal((await post(room + "/whisper", { character: 9, text: "Hi" }, { "x-table-host": host })).status, 400);
  assert.equal((await post(room + "/whisper", { character: 2, text: "You hear your name in the wind." }, { "x-table-host": host })).status, 200);
  assert.deepEqual((await call(room, as("phone-a"))).body.whispers.map(whisper => whisper.text), ["You hear your name in the wind."]);
  assert.deepEqual((await call(room, as("phone-b"))).body.whispers, [], "another player never sees it");
  assert.deepEqual((await call(room)).body.whispers, [], "nor the TV, signed in as no one");
  assert.equal((await call(room, { headers: { "x-table-host": host } })).body.whispers.length, 1, "the DM sees what they sent");

  // Removing a character shifts the others down: a whisper stays with its character.
  const party = (await call(room)).body.party;
  const logan = party[2].name;
  assert.equal((await post(room + "/party", { party: party.slice(1) }, { "x-table-host": host })).status, 200);
  await post(room + "/here", { character: 2, phone: "phone-b" }); // the next character, now at index 2
  assert.deepEqual((await call(room, as("phone-b"))).body.whispers, [], "never passes to whoever moved into the slot");
  await post(room + "/here", { character: 1, phone: "phone-a" }); // the same character at its new index
  assert.deepEqual((await call(room, as("phone-a"))).body.whispers.map(whisper => whisper.name), [logan]);

  assert.deepEqual((await call(room)).body.mood, []);
  assert.equal((await post(room + "/mood", { kind: "boo" }, { "x-table-phone": "phone-a" })).status, 400);
  assert.equal((await post(room + "/mood", { kind: "cheer" }, { "x-table-phone": "phone-a" })).body, true);
  assert.equal((await post(room + "/mood", { kind: "cheer" }, { "x-table-phone": "phone-a" })).body, false, "one a second per phone");
  assert.equal((await post(room + "/mood", { kind: "groan" }, { "x-table-phone": "phone-b" })).body, true);
  assert.deepEqual((await call(room)).body.mood.map(tap => tap.kind), ["cheer", "groan"]);
});
