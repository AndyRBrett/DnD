import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { NPC_TALK, NPC_TABLE_LIMIT, NPC_KEEP, npcPrompt, npcScene, parseNpcTalk, npcTalkAdd } from "../src/gamenight.js";
import { NPC_MODE, NPC_PROMPT_CHARS, DM_TOOL_MODES, npcRequest, readNpc, npcSystem } from "../src/advice.js";
import { castParts } from "../src/cast.js";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("the NPC prompt carries who they are, the journal, the scene and the talk, oldest lines dropped to fit", () => {
  const prompt = npcPrompt({ name: "Mira", who: "the innkeeper", known: "Hid the party from the guard", scene: "The inn is quiet.", talk: [{ who: "The Roan", said: "Evening." }, { who: "Mira", said: "Evening, love." }], speaker: "The Roan", said: "Seen any \"strangers\"?" });
  assert.match(prompt, /^THE NPC: Mira, the innkeeper\nWHAT THE PARTY KNOWS OF THEM: Hid the party from the guard\nTHE SCENE: The inn is quiet\.\nEARLIER IN THIS TALK:\nRoan: Evening\.\nMira: Evening, love\.\nNOW ROAN SAYS: Seen any strangers\?$/);
  assert.equal(npcPrompt({ name: "Mira", said: "Hi" }), "THE NPC: Mira\nNOW A PLAYER SAYS: Hi");
  const long = Array.from({ length: 12 }, (_, i) => ({ who: i % 2 ? "Mira" : "Roan", said: "line " + i + " " + "x".repeat(150) }));
  const fitted = npcPrompt({ name: "Mira", scene: "y".repeat(400), talk: long, speaker: "Roan", said: "z".repeat(300) });
  assert.ok(fitted.length <= NPC_PROMPT_CHARS);
  assert.match(fitted, /line 11/, "the newest line stays");
  assert.doesNotMatch(fitted, /line 0 /, "the oldest goes first");
  assert.match(fitted, /NOW ROAN SAYS: z+$/, "what was just said always stays");
});

test("an NPC's answer posts as an update the TV reads in their own voice", () => {
  const text = npcScene("Mira", "The Roan", "No strangers \"here\", love.");
  assert.equal(text, NPC_TALK + "Mira answers Roan: \"No strangers here, love.\"");
  assert.deepEqual(parseNpcTalk(text), { name: "Mira", speaker: "Roan", line: "No strangers here, love." });
  assert.deepEqual(parseNpcTalk(npcScene("Old: Tom", "", "Hm.")), { name: "Old Tom", speaker: "", line: "Hm." });
  assert.equal(parseNpcTalk("Mira says hi"), null);
  const voiced = castParts(text).filter(part => part.quoted);
  assert.equal(voiced.length, 1);
  assert.equal(voiced[0].speaker, "Mira", "spoken in Mira's cast voice, not the narrator's");
});

test("each NPC remembers only the last few exchanges", () => {
  let talk = [];
  for (let i = 0; i < NPC_KEEP + 3; i++) talk = npcTalkAdd(talk, "The Roan", "q" + i, "Mira", "a" + i);
  assert.equal(talk.length, NPC_KEEP * 2);
  assert.deepEqual(talk.at(-2), { who: "Roan", said: "q" + (NPC_KEEP + 2) });
  assert.deepEqual(talk.at(-1), { who: "Mira", said: "a" + (NPC_KEEP + 2) });
  assert.deepEqual(npcTalkAdd(null, "", "hi", "Mira", "hey")[0], { who: "A player", said: "hi" });
  assert.ok(NPC_TABLE_LIMIT > 0 && NPC_TABLE_LIMIT <= 40);
});

test("Claude for an NPC: the cheap model, short, in character, never the session (stubbed)", async () => {
  assert.equal(NPC_MODE, "npc");
  assert.ok(!DM_TOOL_MODES.includes(NPC_MODE), "an NPC never gets the session");
  const request = JSON.parse(npcRequest("key", "x".repeat(3000)).body);
  assert.equal(request.model, "claude-haiku-5-5");
  assert.ok(request.max_tokens <= 300);
  assert.equal(request.messages[0].content.length, NPC_PROMPT_CHARS);
  assert.match(npcSystem, /Never invent treasure, rewards/);
  assert.match(npcSystem, /Never speak or act for the player characters/);
  const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });
  const text = value => reply({ stop_reason: "end_turn", model: "m", usage: { input_tokens: 50, output_tokens: 20 }, content: [{ type: "text", text: value }] });
  assert.deepEqual(await readNpc(text("\"No strangers\nhere, love.\"")), { line: "No strangers here, love." });
  const cut = await readNpc(text("word ".repeat(100)));
  assert.ok(cut.line.length <= 321 && cut.line.endsWith("…"));
  await assert.rejects(readNpc(reply({ stop_reason: "refusal", content: [] })));
  await assert.rejects(readNpc(reply({ error: "x" }, 429)), /busy/);
});

test("the hosted and Worker backends answer an NPC only for a live table's host, like the merchant", async () => {
  const edge = await read("supabase/functions/dnd-advise/index.ts");
  const dm = edge.slice(edge.indexOf("async function answerDm"));
  assert.ok(dm.indexOf("Only the DM can ask this.") < dm.indexOf("mode === NPC_MODE"), "the host check comes first");
  assert.ok(dm.indexOf("mode === NPC_MODE") < dm.indexOf("loadStory(code)"), "no story load for an NPC");
  assert.match(edge, /input\.mode === NPC_MODE \? NPC_PROMPT_CHARS : 600/);
  assert.match(edge, /readNpc\(await fetch\(CLAUDE_URL, \{ \.\.\.npcRequest\(ANTHROPIC_API_KEY, prompt\)/);
  const worker = await read("src/worker.js");
  assert.match(worker, /body\.mode === NPC_MODE \? NPC_PROMPT_CHARS : 600/);
  assert.match(worker, /body\.mode === MERCHANT_MODE \|\| body\.mode === NPC_MODE\) return await dmAsk/);
  assert.match(worker, /readNpc\(response, logTokens\("npc"\)\)/);
  const app = await read("src/app.js");
  assert.match(app, /backend\.dmAsk\(room, "npc", prompt\)/);
  assert.ok(app.includes("const latest = [...(state.scenes ?? [])].reverse().find(scene => !sceneAudience(scene.text) && !parseNpcTalk(scene.text));"), "the scene is the newest public update that isn't an NPC's answer, not just the last one");
  assert.match(app, /if \(asHost && \$\("npc"\)\.open\) drawNpc\(\);/);
});
