// Claude suggestions, with the Anthropic API stubbed out: no network, no key.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "../dist/server/index.js";
import { openDatabase } from "../scripts/sqlite-db.mjs";

const realFetch = globalThis.fetch;
let requests;
let reply;
beforeEach(() => {
  requests = [];
  reply = () => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({
    situation: "Combat",
    options: [{ action: "Cast Sacred Flame at the nearest guard.", why: "No slot needed." },
      { action: "Move behind the bar.", why: "Cover from muskets." },
      { action: "Call out the reloading guard.", why: "Warns the party.", explain: "Free to speak on your turn.", declare: "The White Wizard shouts a warning." },
      { action: "extra", why: "dropped" }],
    ask_dm: "Can I see the guard?"
  }) }] });
  globalThis.fetch = async (url, init) => {
    if (!String(url).startsWith("https://api.anthropic.com/")) return realFetch(url, init);
    requests.push({ url: String(url), init, body: JSON.parse(init.body) });
    return Response.json(reply());
  };
});

async function room(env) {
  const call = async (path, init = {}) => {
    const response = await worker.fetch(new Request("http://localhost" + path, init), env);
    return { status: response.status, body: await response.json() };
  };
  const { body: { code, host } } = await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } });
  const post = (path, body, headers = {}) => call("/api/rooms/" + code + path, {
    method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body)
  });
  await post("/scene", { text: "Roll initiative. Two guards raise their muskets." }, { "x-table-host": host });
  return { call: path => call("/api/rooms/" + code + path), post, host };
}

test("off without a key: state says so and nothing is sent", async () => {
  const { call, post } = await room({ DB: openDatabase() });
  assert.equal((await call("")).body.ai, false);
  assert.equal((await post("/advise", { character: 0 })).status, 404);
  assert.equal(requests.length, 0);
});

test("a player can ask; the request respects the sheet and the answer is trimmed to three", async () => {
  const { call, post, host } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "test-key" });
  assert.equal((await call("")).body.ai, true);
  // Every sheet is settled now, so the DM marks one line on Roan's as unconfirmed.
  const { body: before } = await call("");
  const party = before.party.map((member, index) => ({ ...member, moves: index === 4 ? member.moves + "\ncheck | Test move — Proposed by the player; the DM confirms it." : member.moves }));
  assert.equal((await post("/party", { party }, { "x-table-host": host })).status, 200);
  const result = await post("/advise", { character: 4 });
  assert.equal(result.status, 200);
  assert.equal(result.body.options.length, 3);
  assert.equal(result.body.options[2].declare, "The White Wizard shouts a warning.");
  assert.equal(result.body.question, "Can I see the guard?");

  const [{ init, body }] = requests;
  assert.equal(init.headers["x-api-key"], "test-key");
  assert.equal(body.model, "claude-sonnet-5-5");
  assert.equal(body.output_config.format.type, "json_schema");
  const prompt = body.messages[0].content.map(block => block.text).join("\n");
  assert.ok(!body.messages[0].content.some(block => block.text.startsWith("CAMPAIGN HISTORY")), "no history block when the campaign has none");
  assert.match(prompt, /Roan the Last Shadow/);
  assert.match(prompt, /LATEST DM UPDATE:\nRoll initiative/);
  assert.match(prompt, /THIS SESSION SO FAR[\s\S]*Last time: the party reached the casino/);
  const [ready, unconfirmed] = prompt.split("UNCONFIRMED");
  assert.match(ready, /Razor Shuriken/);
  assert.doesNotMatch(ready, /Test move/);
  assert.match(unconfirmed, /Test move/);
  assert.match(body.system, /Never recommend anything listed under UNCONFIRMED/);
});

test("same scene and character is cached; a fast repeat for a new scene is throttled", async () => {
  const { post, host } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "k" });
  await post("/advise", { character: 1 });
  await post("/advise", { character: 1 });
  assert.equal(requests.length, 1);
  await post("/scene", { text: "The captain shouts." }, { "x-table-host": host });
  assert.equal((await post("/advise", { character: 1 })).status, 429);
  assert.equal((await post("/advise", { character: 2 })).status, 200);
  assert.equal(requests.length, 2);
});

test("refusals and bad input fail cleanly", async () => {
  const { post } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "k" });
  reply = () => ({ stop_reason: "refusal", content: [] });
  const refused = await post("/advise", { character: 3 });
  assert.equal(refused.status, 502);
  assert.match(refused.body.error, /declined/);
  assert.equal((await post("/advise", { character: 9 })).status, 400);
});

test("campaign history goes first, cached for an hour, and can't add abilities", async () => {
  const { claudeRequest } = await import("../src/advice.js");
  const character = { name: "Roan", role: "", moves: "explore | Shadow swap" };
  const body = JSON.parse(claudeRequest("k", character, [{ id: 1, text: "The vault door." }], "Session 1: Schalissa hired us.").body);
  const [history, turn] = body.messages[0].content;
  assert.match(history.text, /Schalissa/);
  assert.deepEqual(history.cache_control, { type: "ephemeral", ttl: "1h" });
  assert.match(turn.text, /LATEST DM UPDATE:\nThe vault door/);
  assert.equal(turn.cache_control, undefined);
  assert.match(body.system, /never count as available unless the character's sheet lists them as READY/);
});

test("Claude reads the whole session and is asked for the bigger picture", async () => {
  const { claudeRequest, sessionWindow, SESSION_CHARS, readAdvice } = await import("../src/advice.js");
  const scenes = Array.from({ length: 40 }, (_, index) => ({ id: index + 1, text: "Update " + (index + 1) + ": the employer's seal appears again." }));
  const body = JSON.parse(claudeRequest("k", { name: "Roan", role: "", moves: "" }, scenes, "History.").body);
  const [history, session, turn] = body.messages[0].content;
  assert.equal(history.cache_control.ttl, "1h");
  assert.match(session.text, /Update 1:[\s\S]*Update 39:/, "every earlier update is sent, not just the last six");
  assert.deepEqual(session.cache_control, { type: "ephemeral" });
  assert.match(turn.text, /LATEST DM UPDATE:\nUpdate 40:/);
  assert.match(body.system, /bigger picture the DM is building/);
  assert.ok(body.output_config.format.schema.required.includes("big_picture"));
  assert.equal(body.output_config.effort, "medium");

  const long = Array.from({ length: 400 }, (_, index) => ({ id: index, text: "x".repeat(200) }));
  const kept = sessionWindow(long);
  assert.ok(kept.length < 400 && kept.at(-1) === long.at(-1));
  assert.ok(kept.reduce((sum, scene) => sum + scene.text.length, 0) <= SESSION_CHARS);

  const advice = await readAdvice(Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({
    big_picture: "The DM seems to be building toward the employer being the strangler.", situation: "Investigating",
    options: [{ action: "a", why: "b" }, { action: "c", why: "d" }], ask_dm: "q" }) }] }));
  assert.match(advice.bigPicture, /employer/);
});

test("player actions are woven into the session and the newest are called out", async () => {
  const { claudeRequest } = await import("../src/advice.js");
  const scenes = [
    { id: 1, text: "Recap.", created: 1000 },
    { id: 2, text: "You cross to the tavern.", created: 2000 },
    { id: 3, text: "A hooded figure sits alone.", created: 4000 }
  ];
  const actions = [
    { name: "The White Wizard", text: "views his surroundings", created: 3000 },
    { name: "Dum Dum", text: "walks up to the hooded figure", created: 5000 }
  ];
  const body = JSON.parse(claudeRequest("k", { name: "Arcturus", role: "", moves: "" }, scenes, "", actions).body);
  const [session, turn] = body.messages[0].content;
  assert.match(session.text, /DM: You cross to the tavern\.\n- The White Wizard \(player\): views his surroundings/);
  assert.doesNotMatch(session.text, /Dum Dum/);
  assert.match(turn.text, /LATEST DM UPDATE:\nA hooded figure sits alone\.\n\nPLAYER ACTIONS SINCE THAT UPDATE[^\n]*\n- Dum Dum: walks up to the hooded figure/);
  assert.match(body.system, /Build on what this character already declared/);
});

test("a question reaches Claude, and three options come back with explanations and editable lines", async () => {
  const { claudeRequest, readAdvice, adviceSchema } = await import("../src/advice.js");
  const body = JSON.parse(claudeRequest("k", { name: "The White Wizard", role: "cleric", moves: "combat | Silence" },
    [{ id: 1, text: "Two guards hold your arms.", created: 1 }], "", [], "Can I cast Silence with one arm held?").body);
  assert.match(body.messages[0].content.at(-1).text, /THE PLAYER'S QUESTION:\nCan I cast Silence with one arm held\?/);
  assert.match(body.system, /exactly three options/);
  assert.match(body.system, /bonus action, reaction/);
  assert.deepEqual(adviceSchema.properties.options.items.required, ["action", "why", "explain", "declare"]);
  assert.ok(adviceSchema.required.includes("answer"));

  const advice = await readAdvice(Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({
    answer: "Probably: Silence needs a free hand for its gesture, and one arm is free. The DM decides.",
    big_picture: "", situation: "Restrained", ask_dm: "Is my casting hand free?",
    options: ["a", "b", "c", "d"].map(letter => ({ action: letter, why: "w", explain: "Uses your action.", declare: "The White Wizard does " + letter + "." }))
  }) }] }));
  assert.match(advice.answer, /free hand/);
  assert.equal(advice.options.length, 3);
  assert.equal(advice.options[0].explain, "Uses your action.");
  assert.equal(advice.options[2].declare, "The White Wizard does c.");
});

test("local server: a question gets its own answer, not the cached scene answer", async () => {
  const { post } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "k" });
  await post("/advise", { character: 4 });
  await new Promise(resolve => setTimeout(resolve, 10));
  reply = () => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({
    answer: "Yes, if your shadow is within range.", big_picture: "", situation: "Question", ask_dm: "q",
    options: [{ action: "a", why: "b", explain: "c", declare: "d" }] }) }] });
  const asked = await post("/advise", { character: 3, question: "Can Roan swap with his shadow from here?" });
  assert.equal(asked.status, 200);
  assert.match(asked.body.answer, /shadow/);
  assert.match(requests.at(-1).body.messages[0].content.at(-1).text, /Can Roan swap/);
});

test("spent abilities from the player's phone reach Claude", async () => {
  const { post } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "k" });
  const spent = ["Fireball: no 3rd-level or higher spell slot left"];
  assert.equal((await post("/advise", { character: 0, spent })).status, 200);
  assert.equal(requests.length, 1);
  const prompt = requests[0].body.messages[0].content.map(block => block.text).join("\n");
  const [ready, rest] = prompt.split("SPENT right now");
  assert.ok(rest && /- Fireball: no 3rd-level/.test(rest));
  assert.ok(!/- Fireball —/.test(ready), "Fireball isn't listed as READY");
  assert.match(requests[0].body.system, /Never recommend anything listed under SPENT/);
});

test("the table snapshot (turn, HP, what's left) reaches Claude", async () => {
  const { post } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "k" });
  const table = "In combat, round 2. It is The White Wizard's turn right now.\nWhite Wizard: HP 30/75; AC 17.";
  assert.equal((await post("/advise", { character: 0, table })).status, 200);
  const prompt = requests[0].body.messages[0].content.map(block => block.text).join("\n");
  assert.match(prompt, /TABLE STATE \(from the app, right now\):\nIn combat, round 2\. It is The White Wizard's turn right now\./);
  assert.match(requests[0].body.system, /Enemy HP and AC are hidden: never guess numbers/);
  assert.equal(requests[0].body.model, "claude-sonnet-5-5");
});

test("the DM's asks: host only; enemies come back as tracker stat blocks, numbers clamped", async () => {
  const { post, host } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "test-key" });
  reply = () => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({
    enemies: [{ name: "Masked Croupier", count: 3, cr: "5", ac: 15, hp: "11d8+22", init: 3, speed: 30, saves: [4, 5, 3, 0, 3],
      attacks: [{ name: "Brass Rake (×2)", hit: 7, damage: "1d10+4", extra_damage: "", extra_type: "", save: "Str", dc: 14, effect: "pulled 10 ft" },
        { name: "Bad dice", hit: 99, damage: "lots", extra_damage: "", extra_type: "", save: "", dc: 0, effect: "" },
        { name: "Thrown chip", hit: 7, damage: "2d6+3", extra_damage: "1d6", extra_type: "force", save: "", dc: 0, effect: "" }],
      routine: [0, 2, 7], abilities: "They fight in a line." },
    { name: "The House", count: 40, cr: "9", ac: 99, hp: "oops", init: 2, speed: 30, saves: [1, 1, 1, 1, 1, 1], attacks: [], routine: [], abilities: "" }],
    note: "A fair fight."
  }) }] });
  assert.equal((await post("/advise", { mode: "enemies", prompt: "croupiers" })).status, 403, "players can't ask");
  assert.equal((await post("/advise", { mode: "enemies", prompt: " " }, { "x-table-host": host })).status, 400);
  assert.equal(requests.length, 0);
  const result = await post("/advise", { mode: "enemies", prompt: "Three masked croupiers", table: "Fight: round 2" }, { "x-table-host": host });
  assert.equal(result.status, 200);
  const [croupier, house] = result.body.enemies;
  assert.deepEqual(croupier.attacks, [["Brass Rake (×2)", 7, "1d10+4", { save: "Str", dc: 14, effect: "pulled 10 ft" }], ["Thrown chip", 7, "2d6+3", { damage: "1d6", type: "force" }]]);
  assert.deepEqual(croupier.saves, [4, 5, 3, 0, 3, 0], "six saves, missing ones 0");
  assert.deepEqual(croupier.routine, [0, 1], "the routine follows the attacks that were kept (the chip moved from 2 to 1)");
  assert.equal(croupier.count, 3);
  assert.deepEqual([house.count, house.ac, house.hp], [12, 30, "10"], "clamped, and HP that doesn't roll falls back");
  assert.equal(result.body.note, "A fair fight.");
  const { body } = requests.at(-1);
  assert.equal(body.model, "claude-sonnet-5-5");
  assert.ok(body.system.includes("enemy stat blocks"));
  assert.deepEqual(body.output_config.format.schema.required, ["enemies", "note"]);
  const text = body.messages[0].content.map(block => block.text).join("\n");
  assert.ok(text.includes("Roll initiative. Two guards raise their muskets."), "the session goes along");
  assert.ok(text.includes("Logan Ninefingers") && text.includes("Fight: round 2") && text.includes("Three masked croupiers"));
  // Right after: the cooldown.
  assert.equal((await post("/advise", { mode: "dm", prompt: "a twist" }, { "x-table-host": host })).status, 429);
});

test("the DM assistant answers with ideas and lines to read out", async () => {
  const { post, host } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "test-key" });
  reply = () => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({
    answer: "The croupiers fall back to protect the wheel.",
    ideas: [{ title: "The wheel spins", detail: "It shows what the house wants.", line: "The wheel begins to turn on its own." },
      { title: "Quiet", detail: "No line.", line: "" }, { title: "a", detail: "b", line: "c" }, { title: "dropped", detail: "", line: "" }]
  }) }] });
  const result = await post("/advise", { mode: "dm", prompt: "What would the croupiers do now?" }, { "x-table-host": host });
  assert.equal(result.status, 200);
  assert.equal(result.body.answer, "The croupiers fall back to protect the wheel.");
  assert.equal(result.body.ideas.length, 3);
  assert.equal(result.body.ideas[0].line, "The wheel begins to turn on its own.");
  assert.ok(requests.at(-1).body.system.includes("Dungeon Master"));
  assert.deepEqual(requests.at(-1).body.output_config.format.schema.required, ["answer", "ideas"]);
});

test("a split party: Claude's latest update is the one this character heard", async () => {
  const { claudeRequest, sceneHeardBy } = await import("../src/advice.js");
  const scenes = [
    { text: "The door booms shut.", created: 1 },
    { text: "🔒 To: The White Wizard\nThe wheel spins for you alone.", created: 2 },
    { text: "🔒 To: Logan Ninefingers, Dum Dum\nRakes come down in the corridor.", created: 3 }
  ];
  const text = request => JSON.parse(request.body).messages[0].content.map(block => block.text).join("\n");
  const wizard = text(claudeRequest("k", { name: "The White Wizard", moves: "" }, scenes));
  assert.match(wizard, /LATEST DM UPDATE:\n🔒 To: The White Wizard\nThe wheel spins/);
  assert.ok(wizard.includes("Rakes come down"), "the other group's update stays in the session, labeled");
  assert.match(text(claudeRequest("k", { name: "Logan Ninefingers", moves: "" }, scenes)), /LATEST DM UPDATE:\n🔒 To: Logan Ninefingers, Dum Dum/);
  // Never heard one: no latest update, rather than someone else's.
  assert.match(text(claudeRequest("k", { name: "Arcturus", moves: "" }, scenes.slice(1))), /LATEST DM UPDATE:\n\(none yet\)/);
  // Their update fell out of the session window: it's still their latest.
  const long = [scenes[1], ...Array.from({ length: 40 }, (_, i) => ({ text: "🔒 To: Logan Ninefingers\n" + "x".repeat(1000), created: 10 + i }))];
  assert.match(text(claudeRequest("k", { name: "The White Wizard", moves: "" }, long)), /LATEST DM UPDATE:\n🔒 To: The White Wizard/);
  assert.equal(sceneHeardBy("🔒 To: White Wizard\nx", "The White Wizard"), true);
  assert.equal(sceneHeardBy("🔒 To: Dum Dum\nx", "Arcturus"), false);
  assert.equal(sceneHeardBy("Everyone.", "Arcturus"), true);
});

// ── Cost: the running recap and token counts ──
const longScenes = (count, size = 400) => Array.from({ length: count }, (_, index) =>
  ({ id: index + 1, text: "Update " + index + " " + "x".repeat(size), created: 1000 + index * 10 }));

test("the recap is due only once enough has piled up, and keeps the newest lines word for word", async () => {
  const { recapPlan, storySignature, RECAP_TRIGGER, RECAP_KEEP } = await import("../src/advice.js");
  assert.equal(recapPlan(longScenes(5), []).due, false);
  const scenes = longScenes(40);
  const actions = [{ name: "Roan the Last Shadow", text: "throws a shuriken", created: 1005 }];
  const plan = recapPlan(scenes, actions);
  assert.equal(plan.due, true);
  assert.match(plan.lines[0], /^DM: Update 0 /);
  assert.equal(plan.lines[1], "Roan the Last Shadow (player): throws a shuriken");
  const keptText = scenes.filter(scene => scene.created > plan.uptoAt).map(scene => "DM: " + scene.text);
  assert.ok(keptText.join("   ").length <= RECAP_KEEP && keptText.length > 0);
  assert.ok(scenes.length * 400 > RECAP_TRIGGER);
  // After a recap, only what came later counts toward the next one.
  assert.equal(recapPlan(scenes, actions, { text: "So far.", uptoAt: plan.uptoAt, sig: storySignature(scenes, actions, plan.uptoAt) }).due, false);
});

test("with a recap, Claude gets it (cached for an hour) and only the lines after it", async () => {
  const { claudeRequest, dmRequest, storySignature } = await import("../src/advice.js");
  const scenes = longScenes(10, 20);
  const recap = { text: "The party met the dwarf mage.", uptoAt: scenes[6].created, sig: storySignature(scenes, [], scenes[6].created) };
  const body = JSON.parse(claudeRequest("k", { name: "Arcturus", role: "ranger", moves: "combat | Longbow — shoot" }, scenes, "History.", [], "", "", recap).body);
  const blocks = body.messages[0].content;
  const recapBlock = blocks.find(block => block.text.startsWith("THIS SESSION, EARLIER"));
  assert.match(recapBlock.text, /dwarf mage/);
  assert.deepEqual(recapBlock.cache_control, { type: "ephemeral", ttl: "1h" });
  const since = blocks.find(block => block.text.startsWith("THIS SESSION SINCE THAT RECAP"));
  assert.doesNotMatch(since.text, /Update 5 /);
  assert.match(since.text, /Update 7 /);
  assert.ok(blocks.filter(block => block.cache_control).length <= 4);
  const dm = JSON.parse(dmRequest("k", "dm", { scenes, recap, prompt: "A twist?" }).body);
  assert.ok(dm.messages[0].content.some(block => block.text.startsWith("THIS SESSION, EARLIER")));
  // No recap: the session block is as before.
  const plain = JSON.parse(claudeRequest("k", { name: "Arcturus", moves: "" }, scenes).body);
  assert.ok(plain.messages[0].content.some(block => block.text.startsWith("THIS SESSION SO FAR")));
});

test("the recap uses the cheap model at low effort, reports its tokens, and a failure keeps the old one", async () => {
  const { refreshRecap, storySignature, RECAP_MODEL } = await import("../src/advice.js");
  const scenes = longScenes(40);
  const used = [];
  const sent = [];
  const ok = async (url, init) => { sent.push(JSON.parse(init.body)); return Response.json({ model: RECAP_MODEL, stop_reason: "end_turn", content: [{ type: "text", text: "Recap: the vault." }], usage: { input_tokens: 900, output_tokens: 120 } }); };
  const fresh = await refreshRecap("k", scenes, [], null, [{ name: "Arcturus" }], usage => used.push(usage), ok);
  assert.equal(fresh.changed, true);
  assert.equal(fresh.recap.text, "Recap: the vault.");
  assert.equal(sent[0].model, "claude-haiku-5-5");
  assert.equal(sent[0].output_config.effort, "low");
  assert.equal(sent[0].fallbacks, undefined);
  assert.match(sent[0].messages[0].content, /THE PARTY: Arcturus/);
  assert.deepEqual(used[0], { model: "claude-haiku-5-5", input_tokens: 900, output_tokens: 120, cache_read: 0, cache_write: 0 });
  const old = { text: "Old recap.", uptoAt: 0, sig: storySignature(scenes, [], 0) };
  const failed = await refreshRecap("k", scenes, [], old, [], () => {}, async () => new Response("down", { status: 529 }));
  assert.deepEqual(failed, { recap: old, changed: false });
});

test("every answer reports the tokens it used", async () => {
  const { readAdvice, readDmHelp } = await import("../src/advice.js");
  const used = [];
  const usage = { input_tokens: 5000, output_tokens: 700, cache_read_input_tokens: 4000, cache_creation_input_tokens: 300 };
  await readAdvice(Response.json({ ...reply(), model: "claude-sonnet-5-5", usage }), value => used.push(value));
  await readDmHelp(Response.json({ model: "claude-sonnet-5-5", stop_reason: "end_turn", usage, content: [{ type: "text", text: JSON.stringify({ answer: "Yes.", ideas: [] }) }] }), value => used.push(value));
  assert.deepEqual(used[0], { model: "claude-sonnet-5-5", input_tokens: 5000, output_tokens: 700, cache_read: 4000, cache_write: 300 });
  assert.equal(used.length, 2);
});

test("local server: a long session is recapped once by the cheap model, and Ask Claude carries the recap", async () => {
  const env = { DB: openDatabase(), ANTHROPIC_API_KEY: "test-key" };
  const { post, host } = await room(env);
  for (let index = 0; index < 40; index++) await post("/scene", { text: "The vault hums, part " + index + ". " + "y".repeat(400) }, { "x-table-host": host });
  globalThis.fetch = async (url, init) => {
    if (!String(url).startsWith("https://api.anthropic.com/")) return realFetch(url, init);
    const body = JSON.parse(init.body);
    requests.push({ body });
    if (body.model === "claude-haiku-5-5") return Response.json({ model: body.model, stop_reason: "end_turn", content: [{ type: "text", text: "Recap: the party crept into the humming vault." }], usage: {} });
    return Response.json(reply());
  };
  const first = await post("/advise", { character: 0 });
  assert.equal(first.status, 200);
  assert.deepEqual(requests.map(request => request.body.model), ["claude-haiku-5-5", "claude-sonnet-5-5"]);
  assert.ok(requests[1].body.messages[0].content.some(block => /humming vault/.test(block.text)));
  // The next ask reuses the recap: no second recap call.
  await post("/advise", { character: 1 });
  assert.deepEqual(requests.map(request => request.body.model), ["claude-haiku-5-5", "claude-sonnet-5-5", "claude-sonnet-5-5"]);
});

test("after a recap, an action between its cutoff and the next DM update still reaches Claude", async () => {
  const { claudeRequest, dmRequest, storySignature } = await import("../src/advice.js");
  const scenes = longScenes(6, 20);
  const cut = scenes[2].created;
  const recap = { text: "Earlier.", uptoAt: cut, sig: storySignature(scenes, [], cut) };
  const actions = [{ name: "JPeso", text: "casts Hold Monster", created: cut + 1 }, { name: "Roan the Last Shadow", text: "hides", created: scenes[5].created + 1 }];
  const text = body => JSON.parse(body).messages[0].content.map(block => block.text).join("\n");
  assert.match(text(claudeRequest("k", { name: "Arcturus", moves: "" }, scenes, "", actions, "", "", recap).body), /JPeso \(player\): casts Hold Monster/);
  assert.match(text(dmRequest("k", "dm", { scenes, actions, recap, prompt: "?" }).body), /JPeso \(player\): casts Hold Monster/);
});

test("editing or deleting a line the recap covers drops it, and the next recap starts over", async () => {
  const { claudeRequest, refreshRecap, storySignature } = await import("../src/advice.js");
  const scenes = longScenes(40);
  const cut = scenes[20].created;
  const recap = { text: "The mage is called Valerian.", uptoAt: cut, sig: storySignature(scenes, [], cut) };
  const edited = scenes.map(scene => scene.id === 3 ? { ...scene, text: "The mage is called Vael." } : scene);
  const text = list => JSON.parse(claudeRequest("k", { name: "Arcturus", moves: "" }, list, "", [], "", "", recap).body).messages[0].content.map(block => block.text).join("\n");
  assert.match(text(scenes), /Valerian/);
  assert.doesNotMatch(text(edited), /Valerian/);
  assert.match(text(edited), /called Vael/);
  assert.doesNotMatch(text(scenes.filter(scene => scene.id !== 3)), /Valerian/);
  // A rebuild folds from the start, without the stale recap.
  const sent = [];
  const fresh = await refreshRecap("k", edited, [], recap, [], () => {}, async (url, init) => {
    sent.push(JSON.parse(init.body));
    return Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: "Rebuilt." }], usage: {} });
  });
  assert.equal(fresh.changed, true);
  assert.match(sent[0].messages[0].content, /RECAP SO FAR:\n\(none yet\)/);
  assert.match(sent[0].messages[0].content, /called Vael/);
  assert.equal(fresh.recap.sig, storySignature(edited, [], fresh.recap.uptoAt));
});

// ── AI DM (step 1) ──
const sheetsFor = ["The White Wizard", "Arcturus"].map(name => ({ name, role: "Level 10", moves: "explore | Perception — +8" }));

test("an AI DM turn carries the sheets and secret notes (cached), the newest rolls, and the host's direction", async () => {
  const { aiDmRequest, aiDmSystem } = await import("../src/advice.js");
  const scenes = [{ id: 1, text: "You stand before the vault door.", created: 10 }];
  const actions = [{ name: "Arcturus", text: "🎲 Perception: 17 (table dice: 11 + 6)", created: 20 }];
  const body = JSON.parse(aiDmRequest("k", { scenes, history: "Earlier: the casino.", actions, party: sheetsFor, notes: "The mage is behind the mirror.", prompt: "Make it tense.", table: "Round 1" }).body);
  const blocks = body.messages[0].content;
  assert.equal(body.system, aiDmSystem);
  assert.equal(body.output_config.effort, "low"); // a DM turn has to come back fast
  assert.deepEqual(body.output_config.format.schema.required, ["narration", "to", "rolls", "host_note", "updates_json"]);
  assert.deepEqual(body.output_config.format.schema.properties.updates_json, { type: "string" });
  assert.ok(JSON.stringify(body.output_config.format.schema).length < 1000);
  assert.match(body.system, /Put combat, loot, milestone/);
  assert.match(blocks[0].text, /^CAMPAIGN HISTORY/);
  assert.match(blocks[1].text, /^ADVENTURE NOTES \(secret; from the host\):\nThe mage is behind the mirror\./);
  assert.match(blocks[1].text, /Character: Arcturus \(Level 10\)/);
  assert.ok(blocks[1].cache_control);
  assert.match(blocks.map(block => block.text).join("\n"), /Arcturus \(player\): 🎲 Perception: 17/);
  assert.match(blocks.at(-1).text, /HOST SAYS:\nMake it tense\./);
  assert.ok(blocks.filter(block => block.cache_control).length <= 4);
  assert.match(aiDmSystem, /You decide outcomes/);
  assert.match(aiDmSystem, /Never decide what a player character does/);
});

test("compact DM turns keep combat maps and journal updates, and fail closed on bad updates or private recipients", async () => {
  const { readAiDm } = await import("../src/advice.js");
  const reply = (updates_json, to = ["Arcturus"]) => Response.json({
    content: [{ type: "text", text: JSON.stringify({ narration: "A bell tolls.", to, rolls: [], host_note: "", updates_json }) }]
  });
  const turn = await readAiDm(reply(JSON.stringify({
    combat: {start: true, enemies: [{ name: "Sentinel", count: 1, ac: 12, hp: "2d8", attacks: [{ name: "Claw", hit: 3, damage: "1d6" }] }], map: {walls: [{x: 3, y: 2}]}},
    journal_quests: [{title: "The bell", note: "Find the tower.", done: false}]
  })), sheetsFor);
  assert.deepEqual(turn.to, ["Arcturus"]);
  assert.equal(turn.combat.enemies[0].name, "Sentinel");
  assert.deepEqual(turn.combat.map.walls, [[3, 2]]);
  assert.equal(turn.journal.quests[0].title, "The bell");
  assert.deepEqual((await readAiDm(reply("{}", []), sheetsFor)).to, []);
  // Updates never choose who hears a turn: a stray "to" in them is ignored.
  assert.deepEqual((await readAiDm(reply('{"to": ["The White Wizard"]}'), sheetsFor)).to, ["Arcturus"]);
  await assert.rejects(readAiDm(reply('{"combat":{"start":true,"enemies":[null]}}'), sheetsFor), /No turn was posted/);
  await assert.rejects(readAiDm(reply("[]"), sheetsFor), /No turn was posted/);
  await assert.rejects(readAiDm(reply('{"combat":{"start":true,"enemies":null}}'), sheetsFor), /No turn was posted/);
  assert.equal((await readAiDm(reply('{"combat":{"start":true,"enemies":[]}}'), sheetsFor)).combat.start, false);
  await assert.rejects(readAiDm(reply("{truncated"), sheetsFor), /No turn was posted/);
  await assert.rejects(readAiDm(reply("{}", ["Not a character"]), sheetsFor), /intended recipients/);
});

test("one odd field in a DM turn's updates never costs the table the turn or its fight (Dec 21)", async () => {
  const { readAiDm, aiDmSystem } = await import("../src/advice.js");
  const read = updates => readAiDm(Response.json({
    content: [{ type: "text", text: JSON.stringify({ narration: "The fight is on.", to: [], rolls: [], host_note: "", updates_json: JSON.stringify(updates) }) }]
  }), sheetsFor);
  const warn = console.warn;
  const warned = [];
  console.warn = line => warned.push(line);
  try {
    const guest = { name: "The Hollow Guest", count: "1", cr: 9, ac: "16", hp: "17d10+51", init: 2, speed: "30", saves: [8, "+2", 7, 0, 3, 4], type: "fiend",
      attacks: [{ name: "Chain Lash (×2)", hit: "+8", damage: "2d10+5", type: "cold", save: null }], routine: 0, legendary: 1, lair: "", phase: null, abilities: ["Feeds on loneliness.", "Hates lanterns."] };
    const turn = await read({ mood: "tense", clocks: [{ name: "The sky shatters", kind: "doom", size: 6, tick: 1 }],
      combat: { start: "true", enemies: [guest, null], map: { walls: [[3, 2], "D4", { x: 5, y: 1 }, "nowhere"], difficult: null, enemies: [{ name: "The Hollow Guest", x: 7, y: 3 }] } } });
    assert.equal(turn.combat.start, true);
    assert.equal(turn.combat.enemies.length, 1);
    const [enemy] = turn.combat.enemies;
    assert.deepEqual([enemy.count, enemy.cr, enemy.ac, enemy.hp, enemy.speed, enemy.legendary], [1, "9", 16, "17d10+51", 30, 1]);
    assert.deepEqual(enemy.saves, [8, 2, 7, 0, 3, 4]);
    assert.deepEqual(enemy.attacks, [["Chain Lash (×2)", 8, "2d10+5"]]);
    assert.deepEqual(enemy.routine, [0]);
    assert.equal(enemy.abilities, "Feeds on loneliness. Hates lanterns.");
    assert.deepEqual(turn.combat.map.walls, [[3, 2], [3, 3], [5, 1]]);
    assert.equal(turn.journal.clocks[0].kind, "danger");
    // A bad save or attack keeps its place, so the others still line up.
    const placed = await read({ combat: { start: true, enemies: [{ name: "Wolf", saves: [1, "bad", 3, null, 5, 6], routine: [1], attacks: [null, { name: "Bite", hit: 4, damage: "2d4" }] }] } });
    assert.deepEqual(placed.combat.enemies[0].saves, [1, 0, 3, 0, 5, 6]);
    assert.deepEqual([placed.combat.enemies[0].attacks, placed.combat.enemies[0].routine], [[["Bite", 4, "2d4"]], [0]]);
    assert.match(warned.join(), /mood.*combat\.enemies\[0\]\.type/);
    assert.doesNotMatch(warned.join(), /Hollow|lantern/); // names of fields, never the story
  } finally { console.warn = warn; }
  // The shape the prompt shows is one the app reads whole.
  const shown = JSON.parse(aiDmSystem.match(/^A fight in updates_json.*?(\{"combat".*\})$/m)[1]);
  const example = await read(shown);
  assert.equal(example.combat.enemies[0].count, 2);
  assert.equal(example.combat.enemies[0].attacks.length, 1);
  assert.deepEqual(example.combat.map, { walls: [[5, 3]], difficult: [[6, 4]], enemies: [{ name: "Masked Croupier", x: 7, y: 3 }], place: "lit" });
});

test("an AI DM turn keeps only real names, one roll each, and sensible DCs", async () => {
  const { readAiDm } = await import("../src/advice.js");
  const used = [];
  const answer = { narration: "The door groans. \"Who goes there?\"", to: ["arcturus", "Nobody"], host_note: "DC 15: the guard is bribable.",
    rolls: [{ character: "Arcturus", roll: "Insight", dc: 15 }, { character: "Arcturus", roll: "Stealth", dc: 12 }, { character: "Ghost", roll: "Perception", dc: 10 }, { character: "The White Wizard", roll: "Wisdom save", dc: 99 }] };
  const turn = await readAiDm(Response.json({ model: "claude-sonnet-5-5", stop_reason: "end_turn", usage: { output_tokens: 300 }, content: [{ type: "text", text: JSON.stringify(answer) }] }), sheetsFor, usage => used.push(usage));
  assert.deepEqual(turn.to, ["Arcturus"]);
  assert.deepEqual(turn.rolls, [{ character: "Arcturus", roll: "Insight", dc: 15 }, { character: "The White Wizard", roll: "Wisdom save", dc: 30 }]);
  assert.equal(turn.hostNote, "DC 15: the guard is bribable.");
  assert.equal(used[0].output_tokens, 300);
  // Everyone named is the same as everyone.
  const all = await readAiDm(Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ ...answer, to: ["Arcturus", "The White Wizard"] }) }] }), sheetsFor);
  assert.deepEqual(all.to, []);
  await assert.rejects(readAiDm(Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ ...answer, narration: " " }) }] }), sheetsFor), /nothing to say/);
});

test("local server: the AI DM is host-only, works at any table, and has its own allowance", async () => {
  const env = { DB: openDatabase(), ANTHROPIC_API_KEY: "test-key" };
  const call = async (path, init = {}) => {
    const response = await worker.fetch(new Request("http://localhost" + path, init), env);
    return { status: response.status, body: await response.json() };
  };
  const ask = (code, headers = {}, mode = "run") => call("/api/rooms/" + code + "/advise", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify({ mode, prompt: mode === "run" ? "" : "A twist?", notes: "Secret: the mirror." }) });
  reply = () => ({ model: "claude-sonnet-5-5", stop_reason: "end_turn", usage: {}, content: [{ type: "text", text: JSON.stringify({ narration: "The vault hums.", to: [], rolls: [{ character: "Arcturus", roll: "Perception", dc: 15 }], updates_json: "{}", host_note: "", answer: "Yes.", ideas: [] }) }] });
  const campaign = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create" } })).body;
  const practice = (await call("/api/rooms", { method: "POST", headers: { "x-table-action": "create", "x-table-practice": "1" } })).body;
  // The room says whether it's a practice table, whatever its first update was.
  assert.equal((await call("/api/rooms/" + practice.code)).body.practice, true);
  assert.equal((await call("/api/rooms/" + campaign.code)).body.practice, false);
  assert.equal((await ask(campaign.code)).status, 403);
  const turn = await ask(campaign.code, { "x-table-host": campaign.host });
  assert.equal(turn.status, 200);
  assert.equal(turn.body.narration, "The vault hums.");
  assert.deepEqual(turn.body.rolls, [{ character: "Arcturus", roll: "Perception", dc: 15 }]);
  assert.deepEqual(turn.body.combat, { start: false, end: false, enemies: [], map: { walls: [], difficult: [], enemies: [] } });
  const sent = requests.at(-1).body;
  assert.equal(sent.system.startsWith("You are the Dungeon Master"), true);
  assert.match(sent.messages[0].content.map(block => block.text).join("\n"), /Secret: the mirror\./);
  // An AI DM turn and the DM assistant have separate cooldowns: one doesn't block the other.
  assert.equal((await ask(campaign.code, { "x-table-host": campaign.host }, "dm")).status, 200);
  assert.equal((await ask(campaign.code, { "x-table-host": campaign.host })).status, 429);
});

test("an AI DM turn can start a fight with tracker-ready enemies, or end one", async () => {
  const { readAiDm } = await import("../src/advice.js");
  const answer = combat => Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ narration: "Steel rings out.", to: [], rolls: [], host_note: "", combat }) }] });
  const enemy = { name: "Masked Croupier", count: 3, cr: "3", ac: 15, hp: "10d8+20", init: 2, speed: 30, saves: [3, 2, 2, 0, 1, 0], routine: [0], abilities: "Pulls with the rake.",
    attacks: [{ name: "Brass Rake (×2)", hit: 6, damage: "1d10+4", extra_damage: "", extra_type: "", save: "Str", dc: 14, effect: "pulled 10 ft" }, { name: "Bad", hit: 5, damage: "lots", extra_damage: "", extra_type: "", save: "", dc: 0, effect: "" }] };
  const fight = await readAiDm(answer({ start: true, end: false, enemies: [enemy] }), sheetsFor);
  assert.equal(fight.combat.start, true);
  assert.equal(fight.combat.enemies.length, 1);
  assert.equal(fight.combat.enemies[0].count, 3);
  assert.deepEqual(fight.combat.enemies[0].attacks, [["Brass Rake (×2)", 6, "1d10+4", { save: "Str", dc: 14, effect: "pulled 10 ft" }]]);
  const empty = await readAiDm(answer({ start: true, end: false, enemies: [] }), sheetsFor);
  assert.equal(empty.combat.start, false);
  const over = await readAiDm(answer({ start: false, end: true, enemies: [enemy] }), sheetsFor);
  assert.deepEqual(over.combat, { start: false, end: true, enemies: [], map: { walls: [], difficult: [], enemies: [] } });
});

test("every request keeps cache lifetimes in order (no 1-hour block after a 5-minute one), recap or not", async () => {
  const { claudeRequest, dmRequest, aiDmRequest, storySignature } = await import("../src/advice.js");
  const scenes = longScenes(10, 20);
  const cut = scenes[5].created;
  const recap = { text: "Earlier: the vault.", uptoAt: cut, sig: storySignature(scenes, [], cut) };
  const ordered = request => {
    let short = false;
    for (const block of JSON.parse(request.body).messages[0].content) {
      if (!block.cache_control) continue;
      const hour = block.cache_control.ttl === "1h";
      if (hour && short) return false;
      if (!hour) short = true;
    }
    return true;
  };
  for (const withRecap of [null, recap]) {
    for (const history of ["", "Campaign notes."]) {
      assert.ok(ordered(claudeRequest("k", { name: "Arcturus", moves: "" }, scenes, history, [], "", "", withRecap)));
      for (const mode of ["dm", "enemies", "adventure", "character", "chapter"]) assert.ok(ordered(dmRequest("k", mode, { scenes, history, recap: withRecap, prompt: "?" })), mode);
      // The case that broke the first AI DM practice table once its recap was written.
      const turn = aiDmRequest("k", { scenes, history, party: sheetsFor, notes: "Secret.", recap: withRecap });
      assert.ok(ordered(turn), "AI DM request, recap " + Boolean(withRecap) + ", history " + Boolean(history));
      assert.ok(JSON.parse(turn.body).messages[0].content.filter(block => block.cache_control).length <= 4);
    }
  }
});

test("starting something new: an adventure from scratch and a character sheet, host only", async () => {
  const { post, host } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "test-key" });
  reply = () => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({
    title: "The Drowned Lantern", pitch: "A lighthouse has gone dark.", notes: "PREMISE: a keeper bargained with the sea.\nTHREAT: …", opening: "Salt wind tugs at your cloaks." }) }] });
  assert.equal((await post("/advise", { mode: "adventure" })).status, 403, "players can't ask");
  const adventure = await post("/advise", { mode: "adventure", prompt: "" }, { "x-table-host": host });
  assert.equal(adventure.status, 200, "the pitch is optional");
  assert.deepEqual(adventure.body, { title: "The Drowned Lantern", pitch: "A lighthouse has gone dark.", notes: "PREMISE: a keeper bargained with the sea.\nTHREAT: …", opening: "Salt wind tugs at your cloaks." });
  let { body } = requests.at(-1);
  assert.ok(body.system.includes("ready-to-run adventure"));
  assert.deepEqual(body.output_config.format.schema.required, ["title", "pitch", "notes", "opening"]);
  assert.match(body.messages[0].content.at(-1).text, /THE ADVENTURE THE DM WANTS:\n\(no preference: surprise us\)/);
  assert.match(body.messages[0].content.at(-1).text, /Logan Ninefingers/, "sized for the party");

  await new Promise(resolve => setTimeout(resolve, 0));
  reply = () => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({
    name: "Pip Quickfingers", role: "Halfling Thief rogue · Level 10 · AC 15", hp: 999, ac: 15, backstory: "Dealt cards at the casino.",
    moves: [{ kind: "combat", name: "Rapier", detail: "+9 to hit, 1d8+5 piercing.\nSneak Attack 5d6 once a turn." },
      { kind: "sorcery", name: "Cunning Action — Dash | Hide", detail: "Bonus action." }, { kind: "explore", name: "", detail: "dropped" }] }) }] });
  assert.equal((await post("/advise", { mode: "character", prompt: " " }, { "x-table-host": host })).status, 400, "a concept is needed");
  const realNow = Date.now;
  Date.now = () => realNow() + 60000; // past the DM tools' cooldown
  try {
    const character = await post("/advise", { mode: "character", prompt: "Level 10. A halfling card sharp." }, { "x-table-host": host });
    assert.equal(character.status, 200);
    assert.equal(character.body.name, "Pip Quickfingers");
    assert.equal(character.body.hp, 500, "clamped");
    assert.equal(character.body.moves, "combat | Rapier — +9 to hit, 1d8+5 piercing. Sneak Attack 5d6 once a turn.\nany | Cunning Action - Dash Hide — Bonus action.",
      "the app's sheet format: one line each, a known kind, no stray | or — in the name");
  } finally {
    Date.now = realNow;
  }
  ({ body } = requests.at(-1));
  assert.ok(body.system.includes("player character"));
  assert.deepEqual(body.output_config.format.schema.properties.moves.items.properties.kind.enum, ["combat", "danger", "explore", "social", "aid", "any"]);
});

test("a generated sheet fits what the party store keeps, dropping whole lines rather than cutting one", async () => {
  const { readCharacter, SHEET_CHARS } = await import("../src/advice.js");
  const moves = Array.from({ length: 40 }, (_, index) => ({ kind: "combat", name: "Ability " + index, detail: "x".repeat(290) }));
  const sheet = await readCharacter(Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ name: "Pip", role: "Rogue · Level 3", hp: 20, ac: 14, backstory: "", moves }) }] }));
  assert.ok(sheet.moves.length <= SHEET_CHARS && SHEET_CHARS === 5000);
  const lines = sheet.moves.split("\n");
  assert.ok(lines.length > 10 && lines.length < 40);
  assert.ok(lines.every(line => line.endsWith("x".repeat(290))), "no line is cut short");
});

test("tonight's chapter: host only, no note needed, the session written up with threads and people", async () => {
  const { post, host } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "test-key" });
  reply = () => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({
    title: "The Mirror  Hall", summary: "The party fought the Shard Wraiths.", threads: ["Who sent Vey?", "  ", "x".repeat(300)], people: Array.from({ length: 10 }, (_, i) => "NPC " + i + ": someone") }) }] });
  assert.equal((await post("/advise", { mode: "chapter" })).status, 403, "players can't ask");
  const result = await post("/advise", { mode: "chapter", prompt: "" }, { "x-table-host": host });
  assert.equal(result.status, 200);
  assert.equal(result.body.title, "The Mirror Hall");
  assert.deepEqual(result.body.threads, ["Who sent Vey?", "x".repeat(240)], "blank lines dropped, long ones cut");
  assert.equal(result.body.people.length, 8);
  const { body } = requests.at(-1);
  assert.ok(body.system.includes("campaign history"));
  assert.deepEqual(body.output_config.format.schema.required, ["title", "summary", "threads", "people"]);
  assert.match(body.messages[0].content.at(-1).text, /WRITE UP THIS SESSION/);
  assert.match(body.messages[0].content.map(block => block.text).join("\n"), /Roll initiative\. Two guards raise their muskets\./, "the session goes along");
});

test("an AI DM turn can hand out loot to real party members, and flag a milestone", async () => {
  const { readAiDm } = await import("../src/advice.js");
  const answer = body => Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ narration: "The guards fall.", to: [], rolls: [], host_note: "", combat: { start: false, end: false, enemies: [] }, ...body }) }] });
  const turn = await readAiDm(answer({
    loot: [{ character: "arcturus", item: "Potion of Healing", detail: "Action: drink\nto regain 2d4+2 HP." },
      { character: "Nobody", item: "Crown", detail: "" },
      { character: "The White Wizard", item: "Ring | of — Warmth", detail: "Resistance to cold." },
      { character: "Arcturus", item: "", detail: "dropped" }],
    milestone: "  The mirror hall is cleared. "
  }), sheetsFor);
  assert.deepEqual(turn.loot, [
    { character: "Arcturus", item: "Potion of Healing", detail: "Action: drink to regain 2d4+2 HP." },
    { character: "The White Wizard", item: "Ring of - Warmth", detail: "Resistance to cold." }
  ], "only real names, one line each, no stray | or — that would break the sheet line");
  assert.equal(turn.milestone, "The mirror hall is cleared.");
  const quiet = await readAiDm(answer({}), sheetsFor);
  assert.deepEqual([quiet.loot, quiet.milestone], [[], ""]);
});

test("AI DM turns re-cache only the newest lines: the last turn's cached block is still a block, unchanged", async () => {
  const { aiDmRequest, SESSION_CHUNK } = await import("../src/advice.js");
  const scenes = Array.from({ length: 9 }, (_, index) => ({ id: index + 1, text: "Update " + (index + 1) + ": the vault hums.", created: index * 10 }));
  const actions = Array.from({ length: 9 }, (_, index) => ({ name: "Roan", text: "I check the door " + index + ".", created: index * 10 + 5 }));
  const blocksAt = count => JSON.parse(aiDmRequest("k", { scenes: scenes.slice(0, count), actions: actions.slice(0, count), history: "Notes.", party: [{ name: "Roan", role: "", moves: "" }] }).body).messages[0].content;
  for (let count = 4; count < 9; count++) {
    const before = blocksAt(count);
    const after = blocksAt(count + 1);
    const marked = before.findLastIndex(block => block.cache_control);
    // The block the last turn cached is byte-identical at the same place, so the next turn reads it back.
    // (The mark itself may move on to a newer chunk; the lookback finds the old entry at this boundary.)
    assert.equal(after[marked].text, before[marked].text, "turn " + count);
    assert.ok(after.findLastIndex(block => block.cache_control) >= marked);
    assert.ok(after.filter(block => block.cache_control).length <= 4);
    // Nothing is lost or reordered: the session reads the same as one block would.
    const session = after.filter(block => !/^(CAMPAIGN HISTORY|ADVENTURE NOTES|TABLE STATE|Take your DM turn)/.test(block.text)).map(block => block.text).join("\n");
    assert.match(session, new RegExp("THIS SESSION SO FAR[^\\n]*\\n- DM: Update 1:[\\s\\S]*- Roan \\(player\\): I check the door " + count + "\\.$"));
  }
  // The newest lines (fewer than a chunk) ride along uncached; whole chunks are cached for an hour.
  const blocks = blocksAt(8);
  const sessionBlocks = blocks.slice(2, -1);
  assert.equal(sessionBlocks.length, Math.ceil(16 / SESSION_CHUNK));
  assert.deepEqual(sessionBlocks.at(-2).cache_control, { type: "ephemeral", ttl: "1h" });
  assert.equal(sessionBlocks.at(-1).cache_control, undefined);
});

test("an AI DM turn's journal changes are read safely, and the prompt keeps secrets out of the journal", async () => {
  const { readAiDm, aiDmSystem } = await import("../src/advice.js");
  const reply = body => Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ narration: "Madame Vey smiles.", to: [], rolls: [], host_note: "", combat: { start: false, end: false, enemies: [] }, ...body }) }] });
  const turn = await readAiDm(reply({
    journal_quests: [{ title: "Rescue the girl\nnow", note: "Vey holds her", done: false }, { title: "", note: "", done: true }],
    journal_npcs: [{ name: "Madame Vey", note: "Owns the Gilded Die", where: "Casino floor" }, { name: "", note: "x", where: "" }]
  }), [{ name: "Roan" }]);
  assert.deepEqual(turn.journal, {
    quests: [{ title: "Rescue the girl now", note: "Vey holds her", done: false }],
    npcs: [{ name: "Madame Vey", note: "Owns the Gilded Die", where: "Casino floor" }]
  });
  assert.deepEqual((await readAiDm(reply({}), [{ name: "Roan" }])).journal, { quests: [], npcs: [] }, "an older answer without the fields still reads");
  assert.match(aiDmSystem, /Never put secrets the party hasn't learned in the journal/);
});

test("enemy stat blocks from Claude carry legendary actions and spells with saves", async () => {
  const { cleanEnemies, enemySchema, aiDmSystem, enemySystem } = await import("../src/advice.js");
  assert.ok(enemySchema.properties.enemies.items.required.includes("legendary"));
  const [boss] = cleanEnemies([{ name: "Madame Vey", count: 1, cr: "9", ac: 16, hp: "18d8+36", init: 3, speed: 30, saves: [0, 3, 2, 4, 5, 6], routine: [0],
    legendary: 7, abilities: "A sorcerer.",
    attacks: [{ name: "Rapier", hit: 8, damage: "1d8+4", extra_damage: "", extra_type: "", save: "", dc: 0, effect: "" },
      { name: "Fireball", hit: 0, damage: "0", extra_damage: "8d6", extra_type: "fire", save: "Dex", dc: 15, effect: "half on a success" }] }]);
  assert.equal(boss.legendary, 3, "clamped to three");
  assert.deepEqual(boss.attacks[1], ["Fireball", 0, "0", { damage: "8d6", type: "fire", save: "Dex", dc: 15, effect: "half on a success", half: true }]);
  assert.equal(cleanEnemies([{ name: "Rat", attacks: [] }])[0].legendary, 0);
  assert.match(enemySystem, /hit 0, damage "0"/);
  assert.match(aiDmSystem, /legendary \(0 for most; 1 to 3 for a boss/);
});

test("Claude's breath weapons recharge: only a save move keeps a recharge of 4 to 6", async () => {
  const { cleanEnemies, enemySchema } = await import("../src/advice.js");
  assert.ok(enemySchema.properties.enemies.items.properties.attacks.items.required.includes("recharge"));
  const base = { name: "", hit: 0, damage: "0", extra_damage: "", extra_type: "", save: "", dc: 0, effect: "", recharge: 0 };
  const [drake] = cleanEnemies([{ name: "Drake", attacks: [
    { ...base, name: "Bite", hit: 6, damage: "2d8+3", recharge: 5 },
    { ...base, name: "Frost Breath", extra_damage: "6d8", extra_type: "cold", save: "Con", dc: 14, effect: "half on a success", recharge: 5 },
    { ...base, name: "Roar", save: "Wis", dc: 13, effect: "frightened", recharge: 9 }] }]);
  assert.equal(drake.attacks[0].length, 3, "a weapon attack never recharges");
  assert.equal(drake.attacks[1][3].recharge, 5);
  assert.equal(drake.attacks[2][3].recharge, 6, "clamped");
});

test("level up: host only, Claude reads that character's whole sheet, and the answer is a clean sheet with changes and choices", async () => {
  const { post, host } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "test-key" });
  const { levelupPrompt } = await import("../src/encounter.js");
  reply = () => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({
    role: "Human Champion fighter · Level 11 · AC 18", hp: 104, ac: 18, proficiency: 4, slots: [],
    moves: [{ kind: "combat", name: "Extra Attack (2)", detail: "Three attacks with the Attack action." }, { kind: "any", name: "🎒 Potion of Healing", detail: "Action: drink." }],
    changes: ["+9 max HP", "Extra Attack: three attacks", " "], choices: Array.from({ length: 7 }, (_, i) => "Choice " + i) }) }] });
  assert.equal((await post("/advise", { mode: "levelup", prompt: levelupPrompt("Logan Ninefingers", 11) })).status, 403, "players can't ask");
  assert.equal((await post("/advise", { mode: "levelup", prompt: " " }, { "x-table-host": host })).status, 400, "who to level up is needed");
  const realNow = Date.now;
  Date.now = () => realNow() + 60000; // past the DM tools' cooldown
  let result;
  try {
    result = await post("/advise", { mode: "levelup", prompt: levelupPrompt("Logan Ninefingers", 11, "Take the Sentinel feat") }, { "x-table-host": host });
  } finally {
    Date.now = realNow;
  }
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { role: "Human Champion fighter · Level 11 · AC 18", hp: 104, ac: 18, proficiency: 4, slots: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    moves: "combat | Extra Attack (2) — Three attacks with the Attack action.\nany | 🎒 Potion of Healing — Action: drink.",
    changes: ["+9 max HP", "Extra Attack: three attacks"], choices: ["Choice 0", "Choice 1", "Choice 2", "Choice 3", "Choice 4"] });
  const { body } = requests.at(-1);
  assert.ok(body.system.includes("level up a player character"));
  assert.deepEqual(body.output_config.format.schema.required, ["role", "hp", "ac", "proficiency", "slots", "moves", "changes", "choices"]);
  const ask = body.messages[0].content.at(-1).text;
  assert.match(ask, /LEVEL UP: Logan Ninefingers \(/, "that character's sheet goes along");
  assert.match(ask, /THE DM ASKS:\nLevel up Logan Ninefingers to level 11\. Take the Sentinel feat/);
  assert.equal((ask.match(/^(combat|danger|explore|social|aid|any|check) \|/gm) ?? []).length > 3, true, "the raw sheet lines");
  assert.doesNotMatch(ask, /LEVEL UP: Arcturus/, "only the one asked about");
});

test("level up: the target is found by name (the longest that fits), and other DM tools never carry sheets", async () => {
  const { levelupTarget, dmRequest } = await import("../src/advice.js");
  const party = [{ name: "Roan", role: "Rogue", moves: "combat | Dagger — +7" }, { name: "Roan the Last Shadow", role: "Rogue 10", moves: "combat | Rapier — +9" }];
  assert.equal(levelupTarget(party, "Level up Roan the Last Shadow to level 11.").name, "Roan the Last Shadow");
  assert.equal(levelupTarget(party, "level up roan to level 4.").name, "Roan");
  assert.equal(levelupTarget(party, "Make Roan level 4"), null);
  const text = mode => JSON.parse(dmRequest("k", mode, { party, prompt: "Level up Roan to level 4." }).body).messages[0].content.at(-1).text;
  assert.match(text("levelup"), /LEVEL UP: Roan \(Rogue\)\ncombat \| Dagger — \+7/);
  assert.doesNotMatch(text("dm"), /Dagger/, "the assistant gets names and roles only");
});

test("Claude's bosses can have a lair (effects with a save) and a phase at half HP", async () => {
  const { cleanEnemies, enemySchema, aiDmSystem } = await import("../src/advice.js");
  const item = enemySchema.properties.enemies.items;
  assert.ok(item.required.includes("lair") && item.required.includes("phase"));
  const [boss] = cleanEnemies([{ name: "Vey", attacks: [], phase: "  The mirrors\nshatter. ", lair: [
    { name: "Quake", save: "dex", dc: 15, damage: "2d6", damage_type: "bludgeoning", effect: "" },
    { name: "Whispers", save: "Wis", dc: 14, damage: "", damage_type: "", effect: "frightened" },
    { name: "No save", save: "", dc: 0, damage: "4d6", damage_type: "fire", effect: "" },
    { name: "Fourth", save: "Con", dc: 12, damage: "1d6", damage_type: "", effect: "" }] }]);
  assert.deepEqual(boss.lair, [["Quake", 0, "0", { save: "Dex", dc: 15, damage: "2d6", type: "bludgeoning", half: true }], ["Whispers", 0, "0", { save: "Wis", dc: 14, effect: "frightened" }]],
    "at most three, each with a save; a no-save effect is dropped");
  assert.equal(boss.phase, "The mirrors shatter.");
  assert.match(aiDmSystem, /lair \(empty for most/);
});

test("on a laptop table, Claude reads the players' actions, and a new action gets a fresh answer", async () => {
  const { post } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "k" });
  assert.equal((await post("/action", { character: 2, text: "Logan flips the card table for cover." })).status, 200);
  assert.equal((await post("/advise", { character: 1 })).status, 200);
  const prompt = requests[0].body.messages[0].content.map(block => block.text).join("\n");
  assert.match(prompt, /Logan flips the card table for cover/);
  // The same ask again is the cached answer…
  assert.equal((await post("/advise", { character: 1 })).status, 200);
  assert.equal(requests.length, 1);
  // …but after a new player action it isn't: the fast repeat reaches the
  // per-character cooldown (checked only after the cache) instead.
  await post("/action", { character: 0, text: "The White Wizard ducks behind Logan." });
  assert.equal((await post("/advise", { character: 1 })).status, 429);
  assert.equal(requests.length, 1);
});

test("the AI DM and the DM's tools on a laptop table read the players' actions too", async () => {
  const { post, host } = await room({ DB: openDatabase(), ANTHROPIC_API_KEY: "k" });
  await post("/action", { character: 3, text: "Dum Dum asks the bartender about the vault." });
  await post("/advise", { mode: "dm", prompt: "What does the bartender know?" }, { "x-table-host": host });
  const prompt = requests.at(-1).body.messages[0].content.map(block => block.text).join("\n");
  assert.match(prompt, /Dum Dum asks the bartender about the vault/);
});
