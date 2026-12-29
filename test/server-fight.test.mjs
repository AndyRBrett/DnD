// The server's fight, run for real: dnd-advise's index.ts (types stripped)
// against a small stand-in for the database, one sweep at a time. The other
// autopilot tests read its source; Dec 28's two bugs (a player's damage saved
// over, a hit waiting on a reaction that never landed) only show when it runs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { stripTypeScriptTypes } from "node:module";
import { cp, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pauseScene, resumeScene, reactionUsedText, mergeEncounter, createEnemies, publicEnemies } from "../src/encounter.js";
import { party as shipped } from "../src/campaign.js";

const CODE = "a".repeat(24), HOST = "11111111-2222-3333-4444-555555555555";
let handler, db, work;
async function server() {
  if (handler) return handler;
  const home = await mkdtemp(join(tmpdir(), "dnd-advise-"));
  const from = new URL("../supabase/functions/dnd-advise/", import.meta.url);
  await cp(from, home, { recursive: true });
  await writeFile(join(home, "package.json"), '{"type":"module"}');
  await writeFile(join(home, "index.js"), stripTypeScriptTypes(await readFile(new URL("index.ts", from), "utf8")));
  globalThis.Deno = { env: { get: name => ({ SUPABASE_URL: "http://db", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "s", ANTHROPIC_API_KEY: "k" })[name] }, serve: run => { handler = run; } };
  globalThis.EdgeRuntime = { waitUntil: promise => { work = promise; } };
  await import(join(home, "index.js"));
  return handler;
}
// What dnd_ap_call's functions do, on plain objects.
const calls = {
  room: () => structuredClone(db.room),
  encounter_get: () => structuredClone(db.encounter),
  encounter_swap({ enemies, seen }) {
    db.beforeSwap?.();
    if (seen !== db.encounter.updated) return false;
    db.encounter = { enemies, updated: db.encounter.updated + 1 };
    return true;
  },
  combat_enemies({ enemies }) { db.room.combat.enemies = enemies; },
  combat_set({ round, turn, enemies }) { Object.assign(db.room.combat, { round, turn, enemies }); },
  edit_action({ id, text }) { db.room.actions.find(action => action.id === id).text = text; },
  post_action({ character, text }) { db.room.actions.push({ id: ++db.next, character, name: db.room.party[character].name, text, created: Date.now() }); },
  post_scene({ text }) { db.room.scenes.push({ id: ++db.next, text, created: Date.now() }); },
  hp_adjust({ character, change }) { const hp = db.room.hp[db.room.party[character].name]; hp.hp = Math.max(0, hp.hp + change); },
  map_get: () => null, journal_get: () => null, resources_set() {}
};
async function sweep() {
  const run = await server();
  const real = globalThis.fetch;
  globalThis.fetch = async (url, { body } = {}) => {
    const answer = data => new Response(JSON.stringify(data ?? null), { status: 200 });
    const args = body ? JSON.parse(body) : {};
    const name = String(url).split("/rpc/")[1];
    if (name === "dnd_ap_key_ok") return answer(true);
    if (name === "dnd_ap_due") return answer([CODE]);
    if (name === "dnd_ap_claim") return answer({ claimed: true, host: HOST, settings: { on: true, auto: true, narrate: 0 }, mark: db.mark, memory: structuredClone(db.memory) });
    if (name === "dnd_ap_release") { db.memory = args.p_memory; db.failed = args.p_failed; return answer(); }
    if (name === "dnd_ap_call") {
      assert.ok(calls[args.p_fn], "unexpected call " + args.p_fn);
      return answer(calls[args.p_fn](args.p_args));
    }
    throw new Error("unexpected request " + url);
  };
  try {
    await run(new Request("http://db/fn", { method: "POST", headers: { "x-dnd-autopilot": "key" }, body: "{}" }));
    await work;
    assert.equal(db.failed, false, "the step ran through");
  } finally { globalThis.fetch = real; }
}
const ogre = { name: "Ogre", hp: 60, ac: 10, init: 0, speed: 30, attacks: [["Club", 30, "1d4+9"]], abilities: "", saves: [0, 0, 0, 0, 0, 0] };
function table(names, turn) {
  const party = names.map(name => structuredClone(shipped.find(member => member.name === name)));
  const enemies = createEnemies(ogre, 2).map((enemy, at) => ({ ...enemy, initiative: 5 - at }));
  db = { next: 100, mark: { after: 100, round: 9, at: Date.now(), down: [] }, memory: {}, encounter: { enemies, updated: 1 },
    room: { party, scenes: [], actions: [], here: [], resources: null, hp: Object.fromEntries(party.map(member => [member.name, { hp: 80, max: 80, temp: 0 }])),
      combat: { round: 1, turn: turn ?? "en:" + enemies[0].id, enemies: publicEnemies(enemies), party: Object.fromEntries(party.map((_, at) => [at, 20 - at])) } } };
  return enemies;
}

test("a player's damage stays off the enemy when the host's phone saves at the same moment", async () => {
  const [first, second] = table(["Dum Dum"], "pc:0");
  await sweep(); // the server has seen the fight
  db.room.actions.push({ id: ++db.next, character: 0, name: "Dum Dum", text: "🎯 hit " + first.name + " for 13 damage — with Heavy Weapon, 18 to hit", created: Date.now() });
  // The host's phone gets its own change in between the server's read and save.
  let once = true;
  db.beforeSwap = () => {
    if (!once) return;
    once = false;
    db.encounter = { updated: db.encounter.updated + 1, enemies: db.encounter.enemies.map(enemy => enemy.id === second.id ? { ...enemy, hp: enemy.hp - 5 } : { ...enemy, conditions: ["Prone"] }) };
  };
  await sweep();
  const [a, b] = db.encounter.enemies;
  assert.match(db.room.actions.at(-1).text, /✓ DM applied/);
  assert.equal(a.hp, first.maxHp - 13, "the hit is off the enemy it hit");
  assert.deepEqual(a.conditions, ["Prone"], "and so is what the host tagged");
  assert.equal(b.hp, second.maxHp - 5, "and what the host took off the other one");
  // The host's phone saves its own stale copy next, merged as the app does it.
  const stale = [first, { ...second, hp: second.maxHp - 5 }];
  const host = stale.map(enemy => ({ ...enemy, conditions: ["📍 Near"] }));
  const merged = mergeEncounter(stale, host, db.encounter.enemies);
  assert.equal(merged[0].hp, first.maxHp - 13, "a zone change on the phone doesn't heal it back");
  assert.deepEqual(merged[0].conditions, ["Prone", "📍 Near"]);
});

test("a hit that waits on a Counter lands when nobody answers, once", async () => {
  table(["Arcturus"]);
  // Every d20 is an 11 and every d4 a 3, so a club hit is 12.
  Object.defineProperty(globalThis.crypto, "getRandomValues", { configurable: true, value: list => list.fill(0x80000000) });
  const hp = () => db.room.hp.Arcturus.hp;
  const lines = () => db.room.actions.map(action => action.text).join("\n");
  try {
    await sweep();
    assert.match(lines(), /⚔️ Ogre 1 attacks Arcturus \(Club\): 41 hits · 12 damage · Arcturus may use Counter/);
    assert.match(lines(), /⚡ Reaction\?/);
    assert.equal(hp(), 80, "it waits on the answer");
    assert.deepEqual(db.memory.used.reactions?.map(ask => ask.hits[0].amount), [12], "and the table remembers what's waiting");
    await sweep();
    assert.equal(hp(), 80, "still waiting");
    assert.equal(db.room.combat.turn, "en:" + db.encounter.enemies[0].id, "and the fight waits too");
    db.memory.used.reactions[0].at -= 61000;
    await sweep();
    assert.equal(hp(), 68, "a minute later the hit lands as rolled");
    assert.equal(lines().match(/🩸 takes 12 damage/g).length, 1, "once");
    // Ogre 2's turn came next; this time the Counter is rolled high enough.
    assert.match(lines(), /⚔️ Ogre 2 attacks Arcturus/);
    const ask = db.memory.used.reactions[0];
    db.room.actions.push({ id: ++db.next, character: 0, name: "Arcturus", text: reactionUsedText("Counter", ask.id), created: Date.now() });
    await sweep();
    assert.equal(hp(), 68, "a Counter that works stops the hit");
    assert.equal(db.memory.used.reactions.length, 0);
  } finally { delete globalThis.crypto.getRandomValues; }
});

test("an enemy takes one turn a round, whoever ran it", async () => {
  const [first] = table(["Dum Dum"]);
  // The host's phone just ran it and saved: its turn stamp is on the table's copy.
  db.encounter.enemies = db.encounter.enemies.map(enemy => enemy.id === first.id ? { ...enemy, ran: 1 } : enemy);
  await sweep();
  assert.doesNotMatch(db.room.actions.map(action => action.text).join("\n"), /Ogre 1 attacks/);
  // And the server's own stamp survives a save from a phone that hasn't seen it.
  const base = db.encounter.enemies.map(({ ran, ...enemy }) => enemy);
  const merged = mergeEncounter(base, base.map(enemy => ({ ...enemy, conditions: ["📍 Far"] })), db.encounter.enemies);
  assert.equal(merged[0].ran, 1);
});

test("a paused fight waits on the server, and goes on when it's picked back up", async () => {
  const [first] = table(["Dum Dum"]);
  const attacks = () => db.room.actions.filter(action => action.text.startsWith("⚔️ ")).length;
  db.room.scenes.push({ id: ++db.next, text: pauseScene(db.room.combat, first.name), created: Date.now() });
  await sweep();
  await sweep();
  assert.equal(attacks(), 0);
  assert.equal(db.room.combat.turn, "en:" + first.id);
  db.room.scenes.push({ id: ++db.next, text: resumeScene({ combat: db.room.combat, up: first.name }), created: Date.now() });
  await sweep();
  assert.ok(attacks() > 0);
});

test("the enemies don't go for a table that's only just come back", async () => {
  const [first] = table(["Dum Dum"]);
  const week = Date.now() - 7 * 86400000;
  db.room.actions.push({ id: ++db.next, character: 0, name: "Dum Dum", text: "🎯 missed " + first.name + " with Heavy Weapon", created: week },
    { id: ++db.next, character: 0, name: "Dum Dum", text: "Hello again everyone", created: Date.now() });
  await sweep();
  assert.equal(db.room.actions.filter(action => action.text.startsWith("⚔️ ")).length, 0);
});
