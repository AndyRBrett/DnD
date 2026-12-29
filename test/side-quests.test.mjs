import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { SIDE_QUEST_MODE, SIDE_QUEST_STEPS, SIDE_QUEST_GOLD, SIDE_QUEST_PROMPT_CHARS, CLAUDE_MODEL, DM_TOOL_MODES, sideQuestWeek, sideQuestNext, sideQuestPrompt, sideQuestRequest, readSideQuest, sideQuestSystem, aiDmSystem } from "../src/advice.js";
import { sideQuestLine, sideQuestReward, inventoryRequest, applyInventory, readInventory, SIDE_QUEST_GOLD_MAX } from "../src/encounter.js";
import { dmMadePost, storyReady } from "../src/autopilot.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });
const answer = value => reply({ stop_reason: "end_turn", model: "m", usage: { input_tokens: 900, output_tokens: 300 }, content: [{ type: "text", text: JSON.stringify(value) }] });

test("a side quest a week: the week is its Monday, the next opens seven days later", () => {
  assert.equal(sideQuestWeek(Date.parse("2026-12-07T00:00:00Z")), "2026-12-07");
  assert.equal(sideQuestWeek(Date.parse("2026-12-13T23:59:59Z")), "2026-12-07");
  assert.equal(sideQuestWeek(Date.parse("2026-12-06T12:00:00Z")), "2026-11-30");
  assert.equal(sideQuestNext("2026-12-07"), Date.parse("2026-12-14T00:00:00Z"));
  assert.equal(SIDE_QUEST_STEPS, 3);
  assert.equal(SIDE_QUEST_GOLD, SIDE_QUEST_GOLD_MAX);
});

test("the side quest prompt: the character, the story, the journal, and the quest so far with the choice just made", () => {
  const first = sideQuestPrompt({ name: "The Roan", role: "Human Fighter 3", recap: "The party took the Onyx Jewel.", journal: "QUESTS OPEN: Find the vault key" });
  assert.match(first, /^THE CHARACTER: Roan \(Human Fighter 3\)\nTHE STORY SO FAR: The party took the Onyx Jewel\.\nTHE JOURNAL: QUESTS OPEN: Find the vault key\nNOW: write scene 1 of 3\.$/);
  const last = sideQuestPrompt({ name: "Mira", title: "The Drowned Bell", steps: [{ scene: "A bell tolls.", choices: ["a", "b", "c"], picked: "Dive in" }, { scene: "The water is cold.", choices: ["x", "y", "z"] }], choice: "Ring it" });
  assert.match(last, /THE SIDE QUEST SO FAR \(The Drowned Bell\):\nScene 1: A bell tolls\.\nMira chose: Dive in\nScene 2: The water is cold\.\nMira chose: Ring it\nNOW: write scene 3 of 3, which ends the quest\.$/);
  assert.match(sideQuestPrompt({ name: "Mira" }), /a new campaign/);
  const long = sideQuestPrompt({ name: "M", recap: "r".repeat(9000), journal: "j".repeat(9000), steps: [{ scene: "s".repeat(9000), picked: "p".repeat(900) }, { scene: "t".repeat(9000) }], choice: "c".repeat(900) });
  assert.ok(long.length <= SIDE_QUEST_PROMPT_CHARS);
});

test("Claude for a side quest: one scene at a time, three choices, a small reward at the end (stubbed)", async () => {
  assert.equal(SIDE_QUEST_MODE, "sidequest");
  assert.ok(!DM_TOOL_MODES.includes(SIDE_QUEST_MODE), "never the session");
  const request = JSON.parse(sideQuestRequest("key", "x".repeat(9000)).body);
  assert.equal(request.model, CLAUDE_MODEL);
  assert.ok(request.max_tokens <= 1500);
  assert.equal(request.output_config.format.type, "json_schema");
  assert.equal(request.messages[0].content.length, SIDE_QUEST_PROMPT_CHARS);
  assert.match(sideQuestSystem, /never killed, maimed, cursed/);
  assert.match(sideQuestSystem, /Don't advance or resolve the campaign's main plot/);
  assert.match(sideQuestSystem, /never a magic weapon or armor/);
  const scene = await readSideQuest(answer({ title: " The  Drowned Bell ", scene: "A bell\ntolls.", choices: ["Dive", "Wait", "Ask", "Run"], ending: "x", gold: 40, item: "rope", lead: "y" }));
  assert.deepEqual(scene, { title: "The Drowned Bell", scene: "A bell tolls.", choices: ["Dive", "Wait", "Ask"], ending: "", gold: 0, item: "", lead: "" });
  await assert.rejects(readSideQuest(answer({ title: "T", scene: "s", choices: ["one"], ending: "", gold: 0, item: "", lead: "" })), /lost the thread/);
  const end = await readSideQuest(answer({ title: "T", scene: "You ring it.", choices: ["more"], ending: "Mira rang the bell.", gold: 500, item: "A Tarnished Compass", lead: "A diver saw lights." }), () => {}, true);
  assert.deepEqual(end, { title: "T", scene: "You ring it.", choices: [], ending: "Mira rang the bell.", gold: SIDE_QUEST_GOLD, item: "Tarnished Compass", lead: "A diver saw lights." });
  assert.equal((await readSideQuest(answer({ title: "", scene: "s", choices: [], ending: "", gold: -3, item: "", lead: "" }), () => {}, true)).gold, 0);
  await assert.rejects(readSideQuest(reply({}, 429)), /busy/);
});

test("the finished quest is one story line, 300 characters at most, whose 🎁 goes on the sheet once", () => {
  const line = sideQuestLine("The Drowned Bell", { ending: "Mira rang the bell 🎁 and woke the drowned choir.", gold: 25, item: "Tarnished Compass", lead: "A diver saw lights under the pier." });
  assert.equal(line, "📜 Side quest (The Drowned Bell): Mira rang the bell and woke the drowned choir. Lead: A diver saw lights under the pier. 🎁 25 gp + Tarnished Compass");
  assert.deepEqual(inventoryRequest(line), { kind: "sidequest", gold: 25, item: "Tarnished Compass" });
  const long = sideQuestLine("T".repeat(90), { ending: "word ".repeat(80), gold: 999, item: "Tinderbox + Rope", lead: "lead ".repeat(40) });
  assert.ok(long.length <= 300);
  assert.match(long, /… 🎁 50 gp \+ Tinderbox and Rope$/, "a long ending is cut, the lead dropped, the reward kept and capped");
  assert.deepEqual(sideQuestReward("50 gp + Tinderbox and Rope"), { gold: 50, item: "Tinderbox and Rope" });
  const plain = sideQuestLine("Quiet Week", { ending: "Roan rested.", gold: 0, item: "", lead: "" });
  assert.equal(plain, "📜 Side quest (Quiet Week): Roan rested.");
  assert.equal(inventoryRequest(plain), null, "nothing to put on the sheet");
  const party = [{ name: "Mira", role: "Bard", moves: "any | 💰 Gold — 10 gp" }];
  const applied = applyInventory(party, "Mira", inventoryRequest(line), 7);
  assert.deepEqual(readInventory(applied.party[0].moves), { gold: 35, items: [{ name: "Tarnished Compass", detail: "" }], upto: 7 });
  assert.match(applied.note, /Mira brought back 25 gp and Tarnished Compass from a side quest\./);
  assert.ok(applyInventory(applied.party, "Mira", inventoryRequest(line), 7).skipped, "the same line twice is applied once");
});

test("a side quest line isn't acting at the table: the AI DM doesn't take a turn for it between game nights", async () => {
  const post = { id: 9, name: "Mira", text: "📜 Side quest (T): Mira rang the bell.", created: Date.now() - 600000 };
  assert.ok(dmMadePost(post));
  const room = { party: [{ name: "Mira" }], actions: [post], here: [{ character: 0 }] };
  assert.equal(storyReady({ room, mark: { after: 0 } }).go, false);
  assert.equal(storyReady({ room: { ...room, actions: [{ ...post, text: "I open the door." }] }, mark: { after: 0 } }).go, true, "a real move still would");
  const app = await read("src/app.js");
  assert.ok(app.includes("const dmMadePost = action => /^(🎲 DM asks|🎒 found |🎬 |⭐ |📜 |🌀 Twist: |🍺 |🏕️ At camp: |🔮 calls )/u.test(String(action.text));"), "the host screen's test matches the server's");
  assert.match(aiDmSystem, /A player line that starts with 📜 is a side quest/);
});

test("the hosted side quest: a live table, the player's own character, a row a week, and caps of its own", async () => {
  const edge = await read("supabase/functions/dnd-advise/index.ts");
  const body = edge.slice(edge.indexOf("async function answerSideQuest"), edge.indexOf("// ── The DM's asks ──"));
  assert.ok(body.indexOf("rpc/dnd_room_v2") < body.indexOf("method: \"POST\",\n      headers: { ...service"), "the live-table check comes before anything is written");
  assert.match(body, /Authorization: req\.headers\.get\("Authorization"\)/, "the room is read with the player's own token");
  assert.match(body, /if \(quest\.user_id !== uid\) return reply/, "only the player who started it goes on");
  assert.match(edge, /const SIDE_TABLE_WEEK = 8;/);
  assert.match(edge, /const SIDE_DAY_LIMIT = 150;/);
  assert.ok(body.indexOf("SIDE_DAY_LIMIT") < body.indexOf("CLAUDE_URL"));
  assert.ok(body.indexOf("SIDE_TABLE_WEEK") < body.indexOf("CLAUDE_URL"));
  assert.match(body, /busy_until\.is\.null,busy_until\.lt\./, "one call at a time");
  assert.match(body, /\{ method: "DELETE", headers: service \}/, "a quest whose first scene failed doesn't use up the week");
  assert.ok(!/dnd_ai_usage/.test(body), "kept out of the Ask Claude and DM counts");
  const sql = await read("supabase/migrations/0044_dnd_side_quests.sql");
  assert.match(sql, /unique \(code, character_index, week\)/);
  assert.match(sql, /revoke all on public\.dnd_side_quests from anon, authenticated;/);
  assert.match(sql, /references public\.dnd_rooms\(code\) on delete cascade/);
  const app = await read("src/app.js");
  assert.match(app, /return Boolean\(backend\.sideQuest\) && index !== null/, "no card without the hosted server");
  // Codex review on #193: one post for every device, under the quest's character,
  // and a failed save is an error, not a success.
  assert.match(body, /if \(!after\) throw new AdviceError/, "an unsaved scene goes through the error path");
  assert.ok(!/view\(after \?\?/.test(body), "no success from an unsaved scene");
  assert.match(body, /step === "post" \? "&posted_at=is\.null"/, "the table post is claimed once on the server");
  assert.match(body, /won: step === "post" && claimed\.length > 0/);
  assert.match(edge, /\["get", "start", "choose", "post", "unpost"\]\.includes/);
  assert.match(sql, /posted_at timestamptz/);
  assert.match(sql, /add column if not exists posted_at timestamptz;/);
  assert.ok(!/sideQuestPosted|dnd-sidequest-posted/.test(app), "no per-browser marker");
  const post = app.slice(app.indexOf("async function postSideQuest"), app.indexOf('$("sq-start").onclick'));
  assert.match(post, /const index = data\?\.character;/, "posts as the character who played the quest");
  assert.ok(!/myIndex\(\)/.test(post), "not whichever character is picked now");
  assert.ok(post.indexOf('"post"') < post.indexOf("backend.postAction(room"), "claims before posting");
  assert.match(post, /if \(claim\.won\)/);
  assert.match(post, /if \(claimed && !posted\)[\s\S]*"unpost"/, "a failed post gives the claim back");
  assert.match(app, /sideQuest\.data = \{ \.\.\.data, character: index \};/);
  assert.match(app, /!quest\.posted && backend\.postAction/);
});
