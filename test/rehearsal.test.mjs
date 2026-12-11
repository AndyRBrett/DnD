// The game-night rehearsal, automated: a throwaway table with a host phone, a
// player's phone that joins fresh and takes a turn, and a TV that drops off
// the network while an NPC's answer is still being written, then comes back.
// Each screen runs the browser's own backend.js (as the server serves it,
// with its own storage and its own network) against the built worker, and the
// TV refreshes with the app's own sync(). Claude is stubbed: no key, no cost.
// Plus the sky check: with Reduce Motion on, a storm still reads as a storm
// and never flashes the screen.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import worker from "../dist/server/index.js";
import { openDatabase } from "../scripts/sqlite-db.mjs";
import { npcPrompt, npcScene, parseNpcTalk } from "../src/gamenight.js";
import { skyLabel } from "../src/encounter.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const env = { DB: openDatabase(), ANTHROPIC_API_KEY: "rehearsal-stub" };
const serve = path => worker.fetch(new Request("http://localhost" + path), env);

// ── Claude, stubbed. An answer is held until the test lets it go, so it can
// be "in flight" while a screen drops. Anything else leaving the machine fails.
const realFetch = globalThis.fetch;
const claude = { asked: [], hold: null, release: () => {} };
globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith("https://api.anthropic.com/")) throw new Error("rehearsal: no network beyond the stub (" + url + ")");
  claude.asked.push(JSON.parse(init.body));
  if (claude.hold) await claude.hold;
  return Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: "Strangers? Only you lot, and you're dripping on my floor." }],
    usage: { input_tokens: 10, output_tokens: 10 } });
};
const temp = await mkdtemp(join(tmpdir(), "dnd-rehearsal-"));
after(async () => { claude.release(); globalThis.fetch = realFetch; await rm(temp, { recursive: true, force: true }); });

// ── A screen: the served backend.js with its own storage and network. ──
const memoryStorage = () => {
  const items = new Map();
  return { getItem: key => items.has(key) ? items.get(key) : null, setItem: (key, value) => items.set(key, String(value)), removeItem: key => items.delete(key),
    key: index => [...items.keys()][index] ?? null, get length() { return items.size; } };
};
const backendSource = await (await serve("/backend.js")).text();
const configSource = await (await serve("/config.js")).text();
async function screen(name) {
  const net = { online: true, sent: 0 };
  // Off the network a request hangs with no answer and no error, the way a
  // phone's browser leaves it (Dec 6), until the request's own timeout lets go.
  net.fetch = (address, options = {}) => {
    net.sent++;
    if (!net.online) return new Promise(() => {});
    const { cache, signal, ...init } = options;
    return worker.fetch(new Request("http://localhost" + address, init), env);
  };
  globalThis.__rehearsal ??= {};
  globalThis.__rehearsal[name] = { local: memoryStorage(), session: memoryStorage(), net };
  const dir = join(temp, name);
  await mkdir(dir);
  await writeFile(join(dir, "config.js"), configSource);
  await writeFile(join(dir, "backend.js"), "const { local: localStorage, session: sessionStorage } = globalThis.__rehearsal." + name + ";\n"
    + "const fetch = (...args) => globalThis.__rehearsal." + name + ".net.fetch(...args);\n" + backendSource);
  const module = await import(pathToFileURL(join(dir, "backend.js")).href);
  module.TIMEOUTS.poll = 80; // a dropped refresh gives up in 80 ms here, not 8 s
  return { name, net, backend: module.backend, TIMEOUTS: module.TIMEOUTS };
}

// ── The TV's refresh: app.js's own sync(), run with the TV's backend and a
// board that records what it was handed. ──
async function tvBoard(backend, room) {
  const app = await read("src/app.js");
  const start = app.indexOf("const SYNC_STALL = ");
  const end = app.indexOf("// Draws the table from a room snapshot");
  assert.ok(start > 0 && end > start, "sync() found in app.js");
  const elements = {};
  const board = { applied: [], cached: 0, ended: false };
  const context = vm.createContext({
    Date, console, clearInterval() {}, document: { hidden: false }, navigator: { onLine: true },
    room, ended: false, boardMode: true, isHost: false, currentTab: "table", poll: undefined, syncing: false, backend,
    $: id => elements[id] ??= { id, hidden: false, textContent: "", classList: { remove() {}, add() {} } },
    applyRoom: fresh => { board.applied.push(fresh); elements.connection.textContent = "TV"; },
    cacheRoom: () => { board.cached++; }, aiDmTick() {}, apBeat() {}, drawDmJump() {}, stopMic() {}, showLobby() {}, drawBoard() {},
    rejoining: false, showRightNow() { board.rightNow = (board.rightNow ?? 0) + 1; }
  });
  vm.runInContext("var syncing = false, ended = false;\n" + app.slice(start, end) + "\nthis.sync = sync;\nthis.pace = () => ({ fails: syncFails, next: syncNext });\nthis.waitOver = () => { syncNext = 0; };", context);
  elements.connection = { id: "connection", hidden: false, textContent: "TV", classList: { remove() {}, add() {} } };
  board.sync = force => context.sync(force);
  board.context = context;
  board.connection = () => elements.connection.textContent;
  board.latest = () => board.applied.at(-1);
  return board;
}

test("game-night rehearsal: a fresh phone takes its turn, the TV drops during an NPC answer and comes back right", async () => {
  const host = await screen("host");
  const phone = await screen("phone");
  const tv = await screen("tv");

  // The host opens a throwaway table and sets the scene.
  const code = await host.backend.createRoom();
  assert.match(code, /^[a-f0-9]{24}$/);
  const opening = "Rain hammers the shutters of the Gilded Gull. Mira the innkeeper eyes the party over the bar.";
  await host.backend.postScene(code, opening);

  // The TV opens the board.
  const board = await tvBoard(tv.backend, code);
  await board.sync();
  assert.equal(board.latest().scenes.at(-1).text, opening);
  assert.equal(board.latest().isHost, false, "the TV holds no host key");

  // A phone that has never been here joins as Roan and says so.
  const roan = 4;
  const joined = await phone.backend.room(code);
  assert.equal(joined.isHost, false);
  assert.equal(joined.party[roan].name, "Roan the Last Shadow");
  await phone.backend.here(code, roan);
  assert.ok((await host.backend.room(code)).here.some(entry => entry.character === roan), "the host sees Roan's phone at the table");

  // A fight: Roan rolls initiative, it's Roan's turn, Roan acts and passes.
  const enemies = [{ id: "a", name: "Dock Thug", initiative: 10 }];
  await host.backend.combatSet(code, { round: 1, turn: "pc:" + roan, enemies, reset: true });
  await phone.backend.combatInitiative(code, roan, 16);
  const roll = "🎲 Stealth: 17 (d20: 12 + 5) · ✓ meets DC 15";
  await phone.backend.postAction(code, roan, roll);
  assert.deepEqual(await phone.backend.combatPassTurn(code, roan), { turn: "en:a", round: 1 });
  const mine = (await phone.backend.room(code)).actions.find(action => action.text === roll);
  assert.ok(mine?.mine, "the phone's own turn is marked as its own");

  // The host asks Mira for an answer; while Claude is still writing it, the TV drops.
  // (A failing step lets the held answer go in after(), so a failure ends
  // the run at once instead of waiting out the request timeouts.)
  claude.hold = new Promise(resolve => { claude.release = resolve; });
  const asked = host.backend.dmAsk(code, "npc", npcPrompt({ name: "Mira", who: "the innkeeper", speaker: "Roan the Last Shadow", said: "Seen any strangers tonight?", scene: opening }));
  while (!claude.asked.length) await new Promise(resolve => setTimeout(resolve, 5));
  tv.net.online = false;
  const before = board.applied.length;
  await board.sync();
  assert.equal(board.connection(), "RECONNECTING", "a dropped TV says so instead of freezing");
  assert.equal(board.applied.length, before, "nothing half-read is drawn");
  // The table carries on without it: the phone still refreshes.
  assert.equal((await phone.backend.room(code)).combat.turn, "en:a");

  // Mira answers; the host's phone posts it for the TV, which is still away.
  claude.release();
  const { line } = await asked;
  claude.hold = null;
  assert.ok(line);
  await host.backend.postScene(code, npcScene("Mira", "Roan the Last Shadow", line));
  await board.sync();
  assert.equal(board.connection(), "RECONNECTING");

  // The TV comes back (the browser's "online" event refreshes at once).
  tv.net.online = true;
  await board.sync(true);
  const back = board.latest();
  assert.equal(board.connection(), "TV", "back to normal");
  assert.equal(board.rightNow, 1, "coming back says where the table stands, once");
  await board.sync(true);
  assert.equal(board.rightNow, 1, "an ordinary refresh after that says nothing more");
  assert.deepEqual(parseNpcTalk(back.scenes.at(-1).text), { name: "Mira", speaker: "Roan the Last Shadow", line }, "Mira's answer is on the TV");
  assert.ok(back.scenes.some(scene => scene.text === opening), "the scene before it is still there");
  assert.ok(back.actions.some(action => action.text === roll && !action.mine), "Roan's turn is on the TV (as Roan's, not the TV's)");
  assert.deepEqual({ round: back.combat.round, turn: back.combat.turn }, { round: 1, turn: "en:a" }, "the fight is where the table left it");

  // Nothing is stuck: the next ordinary refresh goes through, and so do later ones.
  const count = board.applied.length;
  await board.sync();
  await board.sync();
  assert.equal(board.applied.length, count + 2);
  // One Claude call for the whole rehearsal (Mira's line), against the stub.
  assert.equal(claude.asked.length, 1);
  assert.match(JSON.stringify(claude.asked[0]), /Seen any strangers tonight/);
});

test("game-night rehearsal: a TV whose refresh never answers is not left waiting on it", async () => {
  const host = await screen("host2");
  const tv = await screen("tv2");
  const code = await host.backend.createRoom();
  await host.backend.postScene(code, "The bell tolls midnight.");
  const board = await tvBoard(tv.backend, code);
  tv.net.online = false;
  const started = Date.now();
  await board.sync();
  assert.ok(Date.now() - started < 2000, "the refresh gave up on its own timeout");
  // While that answer never comes, a refresh still runs once the network is back.
  tv.net.online = true;
  await board.sync();
  assert.equal(board.latest().scenes.at(-1).text, "The bell tolls midnight.");
});

// ── The sky check. A tiny cascade for the storm's lightning layer: every rule
// that styles .board-sky::after on a stormy board, with and without Reduce
// Motion, ranked the way the browser ranks them. ──
function skyAfterRules(css, reduced) {
  const rules = [];
  let order = 0;
  const walk = (text, inReduced) => {
    let at = 0;
    while (at < text.length) {
      const open = text.indexOf("{", at);
      if (open < 0) break;
      const head = text.slice(at, open).replace(/\/\*[\s\S]*?\*\//g, "").trim();
      let depth = 1, close = open + 1;
      while (depth && close < text.length) { if (text[close] === "{") depth++; else if (text[close] === "}") depth--; close++; }
      const body = text.slice(open + 1, close - 1);
      if (head.startsWith("@media")) { if (/prefers-reduced-motion:\s*reduce/.test(head)) walk(body, true); }
      else if (!head.startsWith("@")) {
        for (const selector of head.split(",").map(part => part.trim())) {
          const prefix = selector.endsWith(".board-sky::after") ? selector.slice(0, -".board-sky::after".length).trim() : null;
          if (prefix === null || !["", 'body[data-sky-weather="storm"]'].includes(prefix)) continue;
          if (inReduced && !reduced) continue;
          const specificity = (selector.match(/[.[]/g) ?? []).length * 10 + (selector.match(/(^|\s)[a-z]+/g) ?? []).length + 1;
          for (const declaration of body.split(";")) {
            const [property, ...value] = declaration.split(":");
            if (!value.length) continue;
            const raw = value.join(":").trim();
            rules.push({ property: property.trim(), value: raw.replace(/\s*!important$/, ""), important: /!important$/.test(raw), specificity, order: order++ });
          }
        }
      }
      at = close;
    }
  };
  walk(css, false);
  const winner = property => rules.filter(rule => rule.property === property)
    .sort((a, b) => (b.important - a.important) || (b.specificity - a.specificity) || (b.order - a.order))[0]?.value ?? null;
  return { animation: winner("animation"), opacity: winner("opacity"), background: winner("background") };
}

test("sky check: a storm flashes lightning, but with Reduce Motion it reads as a storm with no flash", async () => {
  const css = await read("src/style.css");
  const normal = skyAfterRules(css, false);
  assert.match(normal.animation, /^sky-lightning /, "the storm's lightning runs normally");
  assert.equal(normal.background, "#fff");
  const still = skyAfterRules(css, true);
  assert.equal(still.animation, "none", "no lightning animation with Reduce Motion");
  assert.doesNotMatch(still.background, /#fff\b|white|255,\s*255,\s*255/, "nothing white across the screen");
  assert.ok(Number(still.opacity) > 0, "the storm still darkens the board");
  // The falling rain stops too, and the TV's label still names the storm.
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.board-sky i\{animation:none!important;display:none!important\}/);
  assert.match(skyLabel({ time: "night", weather: "storm" }), /Storm/);
});

test("game-night rehearsal: on weak wifi the TV's refresh eases off, and anything else still refreshes at once", async () => {
  const host = await screen("host3");
  const tv = await screen("tv3");
  const code = await host.backend.createRoom();
  await host.backend.postScene(code, "The bridge creaks underfoot.");
  const board = await tvBoard(tv.backend, code);
  await board.sync();
  assert.equal(board.applied.length, 1);
  // The network drops: the refresh fails, and the next ticks wait 3, 6, then 10 seconds.
  tv.net.online = false;
  await board.sync("tick"); // 1.5 seconds haven't passed since the last one: nothing sent
  assert.equal(board.connection(), "TV");
  await board.sync();
  assert.equal(board.connection(), "RECONNECTING");
  assert.equal(board.context.pace().fails, 1);
  await board.sync("tick"); // inside the 3-second wait: skipped, so no second failure
  assert.equal(board.context.pace().fails, 1, "a tick inside the wait sends nothing");
  await board.sync(); // a post or a tap still refreshes at once
  assert.equal(board.context.pace().fails, 2);
  assert.ok(board.context.pace().next - Date.now() > 5000, "two failures in a row: the next tick waits about 6 seconds");
  board.context.waitOver();
  await board.sync("tick");
  assert.equal(board.context.pace().fails, 3);
  board.context.navigator.onLine = false;
  await board.sync(true);
  assert.equal(board.connection(), "OFFLINE", "no network at all says so");
  // Back online: the first answer puts the tick back to every 1.5 seconds.
  tv.net.online = true;
  board.context.navigator.onLine = true;
  await board.sync(true);
  assert.equal(board.connection(), "TV");
  assert.equal(board.context.pace().fails, 0);
  assert.equal(board.applied.length, 2);
});
