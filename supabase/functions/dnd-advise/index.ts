// D&D Table Live: "Ask Claude" for the hosted app.
//
// POST { code, character } with the player's Supabase access token. The
// player's own token calls dnd_advise_begin, which checks they are signed in,
// the room is live, and the limits allow it (or returns a cached answer). The
// Claude call uses this project's ANTHROPIC_API_KEY secret; the answer is cached
// with the service role. advice.js is a copy of src/advice.js (npm test checks).
import { storyReady, newestActionId, tableText, turnPosts, tauntPost, lootPlan, journalAfter, fightJoin, newFoes, downNow, logWith, publicEnemies,
  fightMemory, attackCalls, hitPlans, hitLine, handledText, initiativeStep, nextStep, turnEnded, enemyTarget, enemyTurn, landHit,
  saveAnswer, saveAskText, narrationDue, roundDue, alreadyRan, conditionLine, turnEndCursor,
  lairTurn, lairDamage, phaseStep, fightUsed, shieldFromUsed, reactionSpent, usedAsk, reactionsDue, usedSettle, reactionWaitText,
  lairDueUsed, legendaryDueUsed, fightLayout, enemyMove, turnMapPlan, mapPiecesOf, mapZones, enemyFlee, coverOn, strikeFrom, strikesFromAfar, noStrikeLine, withSight, sightEdge, seesFrom, FIGHT_OVER } from "./autopilot.js";
import { fightHeld, mergeEncounter, enemyTurnCheck, fightTurnNow, freshFight, zoneFromMap, withZone, zoneOf, cleanMap, cleanTerrain, OPPORTUNITY, enemyOut, cleanSky, tidyMoves, tidyParty } from "./encounter.js";
import { RULES } from "./rules-version.js";
import { CLAUDE_URL, AdviceError, claudeRequest, readAdvice, dmRequest, readEnemies, readDmHelp, readAdventure, readCharacter, readChapter, readLevelup, DM_TOOL_MODES, refreshRecap, aiDmRequest, readAiDm, FLOURISH_MODE, flourishRequest, readFlourish, MERCHANT_MODE, merchantRequest, readMerchant, NPC_MODE, NPC_PROMPT_CHARS, npcRequest, readNpc, readRiddle, readBallad, SIDE_QUEST_MODE, SIDE_QUEST_STEPS, sideQuestWeek, sideQuestNext, sideQuestPrompt, sideQuestRequest, readSideQuest } from "./advice.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
// Calls a table may make, a player may make in a day, and the whole app in a
// day (dnd_advise_begin_v2 in migration 0021 uses the same numbers).
const TABLE_LIMIT = 150;
const PLAYER_DAY_LIMIT = 60;
const DAY_LIMIT = 600;
// AI DM turns have their own allowance per table (counted as character -2),
// so a night of DM turns doesn't use up the players' Ask Claude or the host's
// daily limit (migration 0022 leaves them out of those counts).
const AI_DM_TABLE_LIMIT = 250;
const AI_DM = -2;
const notAiDm = "&character_index=neq." + AI_DM;
const ORIGINS = (Deno.env.get("DND_ALLOWED_ORIGINS") ?? "https://andyrbrett.github.io,http://localhost:4173")
  .split(",").map(origin => origin.trim()).filter(Boolean);

function headers(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey",
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  };
}

Deno.serve(async req => {
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: headers(req) });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: headers(req) });
  if (req.method !== "POST") return reply({ error: "Method unavailable." }, 405);
  if (!ANTHROPIC_API_KEY) return reply({ error: "Claude suggestions are off on this server." }, 503);
  // The server's autopilot (migration 0035's cron job), not a player.
  if (req.headers.get("x-dnd-autopilot")) return await autopilotSweep(req, reply);

  let input: { code?: unknown; character?: unknown; question?: unknown; spent?: unknown; table?: unknown; mode?: unknown; prompt?: unknown; notes?: unknown; step?: unknown; choice?: unknown; journal?: unknown };
  try {
    input = await req.json();
  } catch {
    return reply({ error: "Invalid request." }, 400);
  }
  const code = typeof input.code === "string" && /^[a-f0-9]{24}$/.test(input.code) ? input.code : "";
  // The DM's asks: enemies from a description, the DM assistant, a new
  // adventure or character, or an AI DM turn ("run": the host's turn for
  // Claude as DM). The prompt is optional for a turn and an adventure.
  // A flourish (one line for a natural 20 or 1) is a DM tool too, counted the same way.
  // So is a merchant's line (one haggling reply, the price set by the app),
  // and an NPC's spoken answer to a player (Talk to an NPC), which carries
  // the last few lines of that talk, so its prompt may run longer.
  if (DM_TOOL_MODES.includes(input.mode as string) || input.mode === "run" || input.mode === FLOURISH_MODE || input.mode === MERCHANT_MODE || input.mode === NPC_MODE) {
    if (!code) return reply({ error: "Invalid request." }, 400);
    const prompt = typeof input.prompt === "string" ? input.prompt.trim().slice(0, input.mode === NPC_MODE ? NPC_PROMPT_CHARS : 600) : "";
    if (!prompt && !["run", "adventure", "chapter"].includes(input.mode as string)) {
      return reply({ error: input.mode === "enemies" ? "Describe the enemies you want." : input.mode === "character" ? "Describe the character you want." : "Ask the assistant something." }, 400);
    }
    const notes = typeof input.notes === "string" ? input.notes.slice(0, 3000) : "";
    return await answerDm(req, reply, code, input.mode as string, prompt, typeof input.table === "string" ? input.table.slice(0, 3000) : "", notes);
  }
  // A side quest between game nights (any player at the table, for a character).
  if (input.mode === SIDE_QUEST_MODE) {
    const who = Number(input.character);
    if (!code || !Number.isInteger(who) || who < 0 || who > 7) return reply({ error: "Invalid request." }, 400);
    const step = ["get", "start", "choose", "post", "unpost"].includes(input.step as string) ? input.step as string : "get";
    const choice = typeof input.choice === "string" ? input.choice.replace(/\s+/g, " ").trim().slice(0, 200) : "";
    return await answerSideQuest(req, reply, code, who, step, choice, typeof input.journal === "string" ? input.journal.slice(0, 600) : "");
  }
  const character = Number(input.character);
  if (!code || !Number.isInteger(character) || character < 0 || character > 7) return reply({ error: "Invalid request." }, 400);
  const question = typeof input.question === "string" ? input.question.trim().slice(0, 300) : "";
  // Abilities the player's phone says are out of uses ("Fireball: no 3rd-level
  // or higher spell slot left"). Advice that depends on them skips the cache.
  const spent = Array.isArray(input.spent) ? input.spent.slice(0, 40).map(item => String(item).slice(0, 120)) : [];
  // The table as the player's phone sees it now (turn, HP, conditions, what's
  // left). It changes every turn, so such requests skip the cache too.
  const table = typeof input.table === "string" ? input.table.slice(0, 2000) : "";
  if (question || spent.length || table) return await answerQuestion(req, reply, code, character, question, spent, table);

  const begin = await fetch(SUPABASE_URL + "/rest/v1/rpc/dnd_advise_begin_v2", {
    method: "POST",
    headers: { apikey: ANON_KEY, Authorization: req.headers.get("Authorization") ?? "", "Content-Type": "application/json" },
    body: JSON.stringify({ p_code: code, p_character: character })
  });
  const plan = await begin.json().catch(() => ({}));
  if (!begin.ok) return reply({ error: plan.message ?? "Could not reach the room." }, begin.status === 401 ? 401 : begin.status);
  if (plan.limit) return reply({ error: plan.limit }, 429);
  if (plan.cached) return reply({ ...plan.cached, sceneId: plan.sceneId });

  const tokens = tokenLog(code, "advice");
  try {
    // The whole session, not just the last few updates (claudeRequest trims
    // to its character budget). Read with the service role: the tables have
    // no client grants, and dnd_advise_begin already checked this player.
    const story = await loadStory(code);
    const recap = await currentRecap(code, story);
    const advice = await readAdvice(await fetch(CLAUDE_URL, {
      ...claudeRequest(ANTHROPIC_API_KEY, { ...plan.character, moves: tidyMoves(plan.character?.moves) }, story.scenes.length ? story.scenes : plan.scenes, story.history, story.actions.length ? story.actions : plan.actions ?? [], "", "", recap),
      signal: AbortSignal.timeout(60000)
    }), tokens.onUsage);
    await fetch(SUPABASE_URL + "/rest/v1/dnd_advice", {
      method: "POST",
      headers: { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY, "Content-Type": "application/json", Prefer: "resolution=ignore-duplicates" },
      body: JSON.stringify({ code, character_index: character, scene_id: plan.sceneId, sheet_hash: plan.hash, advice })
    }).catch(error => console.error("cache write failed", error));
    await tokens.flush();
    return reply({ ...advice, sceneId: plan.sceneId });
  } catch (error) {
    await tokens.flush();
    if (!(error instanceof AdviceError)) console.error(error);
    return reply({ error: error instanceof AdviceError ? error.message : "Claude could not answer. Try again." }, 502);
  }
});

// ── Questions ("Can I cast Silence with one arm held?"), and advice when
// something is spent ──
// Not cached (every question is different, and spent abilities change). The player's own token reads the
// room through dnd_room_v2, which checks they are signed in and the table is
// live; the same limits as dnd_advise_begin are then applied with the service
// role, which also reads the history and the full session.
const service = { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY };

async function countUsage(filter: string): Promise<number> {
  const response = await fetch(SUPABASE_URL + "/rest/v1/dnd_ai_usage?select=id&" + filter, {
    headers: { ...service, Prefer: "count=exact", Range: "0-0" }
  });
  const total = Number((response.headers.get("content-range") ?? "").split("/")[1]);
  return Number.isFinite(total) ? total : 0;
}

function tokenSubject(req: Request): string {
  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.sub === "string" ? payload.sub : "";
  } catch {
    return "";
  }
}

type Scene = { id: number; text: string; created: number };
type Action = { name: string; text: string; created: number };
type Recap = { text: string; uptoAt: number; sig: string } | null;

// Everything a Claude call reads about a table, with the service role: the
// campaign history (none for a New game), the whole session (DM updates and player actions), the
// party's names, and the running recap.
async function loadStory(code: string) {
  const get = (path: string) => fetch(SUPABASE_URL + "/rest/v1/" + path, { headers: service })
    .then(response => response.ok ? response.json() : []).catch(() => []);
  const [historyRows, sceneRows, actionRows, roomRows, recapRows] = await Promise.all([
    get("dnd_campaigns?select=history&name=eq." + encodeURIComponent("The Onyx Jewel")),
    get("dnd_scenes?select=id,text,created_at&code=eq." + code + "&order=id.desc&limit=400"),
    get("dnd_actions?select=character_name,text,created_at&code=eq." + code + "&order=id.desc&limit=400"),
    get("dnd_rooms?select=party,fresh&code=eq." + code),
    get("dnd_recaps?select=text,upto_at,sig&code=eq." + code)
  ]);
  const at = (value: string) => Date.parse(value);
  return {
    // A New game (migration 0029) is its own story: no campaign history.
    history: roomRows[0]?.fresh === true ? "" : String(historyRows[0]?.history ?? ""),
    scenes: (sceneRows as { id: number; text: string; created_at: string }[]).reverse()
      .map(scene => ({ id: scene.id, text: scene.text, created: at(scene.created_at) })) as Scene[],
    actions: (actionRows as { character_name: string; text: string; created_at: string }[]).reverse()
      .map(action => ({ name: action.character_name, text: action.text, created: at(action.created_at) })) as Action[],
    party: ((roomRows[0]?.party ?? []) as { name: string }[]).map(member => ({ name: String(member?.name ?? "") })),
    recap: (recapRows[0] ? { text: String(recapRows[0].text), uptoAt: Number(recapRows[0].upto_at), sig: String(recapRows[0].sig) } : null) as Recap
  };
}

// The recap, brought up to date (by the cheap model) when enough has happened
// since it was written. A failure keeps the old one.
async function currentRecap(code: string, story: Awaited<ReturnType<typeof loadStory>>): Promise<Recap> {
  const recapTokens = tokenLog(code, "recap");
  const { recap, changed } = await refreshRecap(ANTHROPIC_API_KEY, story.scenes, story.actions, story.recap, story.party, recapTokens.onUsage);
  await recapTokens.flush();
  if (changed && recap) {
    await fetch(SUPABASE_URL + "/rest/v1/rpc/dnd_recap_save", {
      method: "POST",
      headers: { ...service, "Content-Type": "application/json" },
      body: JSON.stringify({ p_code: code, p_text: recap.text, p_upto_at: recap.uptoAt, p_sig: recap.sig })
    }).catch(error => console.error("recap save failed", error));
  }
  return recap;
}

// Records what each Claude call used (dnd_ai_tokens). Never blocks an answer.
function tokenLog(code: string, mode: string) {
  const pending: Promise<unknown>[] = [];
  return {
    onUsage(usage: Record<string, unknown>) {
      pending.push(fetch(SUPABASE_URL + "/rest/v1/dnd_ai_tokens", {
        method: "POST",
        headers: { ...service, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ code, mode, ...usage })
      }).catch(error => console.error("token log failed", error)));
    },
    flush: () => Promise.all(pending.splice(0))
  };
}

async function answerQuestion(req: Request, reply: (body: unknown, status?: number) => Response, code: string, character: number, question: string, spent: string[] = [], table = "") {
  const roomResponse = await fetch(SUPABASE_URL + "/rest/v1/rpc/dnd_room_v2", {
    method: "POST",
    headers: { apikey: ANON_KEY, Authorization: req.headers.get("Authorization") ?? "", "Content-Type": "application/json" },
    body: JSON.stringify({ p_code: code })
  });
  const room = await roomResponse.json().catch(() => ({}));
  if (room.party) room.party = tidyParty(room.party);
  if (!roomResponse.ok) return reply({ error: room.message ?? "Could not reach the room." }, roomResponse.status);
  const sheet = room.party?.[character] ? { ...room.party[character], spent } : null;
  const uid = tokenSubject(req);
  if (!sheet || !/^[0-9a-f-]{36}$/.test(uid)) return reply({ error: "Pick a character." }, 400);

  const since = (ms: number) => encodeURIComponent(new Date(Date.now() - ms).toISOString());
  if (await countUsage("created_at=gte." + since(86400000)) >= DAY_LIMIT) return reply({ error: "Claude suggestions are paused for today. Try again tomorrow." }, 429);
  if (await countUsage("user_id=eq." + uid + "&created_at=gte." + since(86400000) + notAiDm) >= PLAYER_DAY_LIMIT) return reply({ error: "You have used today's Claude suggestions." }, 429);
  if (await countUsage("code=eq." + code + notAiDm) >= TABLE_LIMIT) return reply({ error: "This session has used its Claude suggestions." }, 429);
  if (await countUsage("code=eq." + code + "&character_index=eq." + character + "&created_at=gte." + since(8000)) > 0) {
    return reply({ error: "One moment — Claude was just asked for this character." }, 429);
  }
  await fetch(SUPABASE_URL + "/rest/v1/dnd_ai_usage", {
    method: "POST",
    headers: { ...service, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ code, character_index: character, user_id: uid })
  });

  const tokens = tokenLog(code, question ? "question" : "advice");
  try {
    const story = await loadStory(code);
    const recap = await currentRecap(code, story);
    const advice = await readAdvice(await fetch(CLAUDE_URL, {
      ...claudeRequest(ANTHROPIC_API_KEY, sheet, story.scenes.length ? story.scenes : room.scenes, story.history, story.actions.length ? story.actions : room.actions ?? [], question, table, recap),
      signal: AbortSignal.timeout(60000)
    }), tokens.onUsage);
    await tokens.flush();
    return reply({ ...advice, sceneId: room.scenes?.at(-1)?.id ?? null, ...(question ? { asked: question } : {}) });
  } catch (error) {
    await tokens.flush();
    if (!(error instanceof AdviceError)) console.error(error);
    return reply({ error: error instanceof AdviceError ? error.message : "Claude could not answer. Try again." }, 502);
  }
}

// ── Side quests between game nights ──
// Any player at a live table (dnd_room_v2 with their own token), for a
// character in the party: one quest a week per character (a row per week in
// dnd_side_quests, migration 0044), three Claude calls a quest, at most
// SIDE_TABLE_WEEK quests a table a week and SIDE_DAY_LIMIT calls app-wide a
// day. Kept apart from the Ask Claude and DM counts. Only the player who
// started a quest can go on with it. Rewards go on the sheet from the
// player's phone, through the usual 💰 and 🎒 lines.
const SIDE_TABLE_WEEK = 8;
const SIDE_DAY_LIMIT = 150;
type SideStep = { scene: string; choices: string[]; picked?: string };
type SideRow = { id: number; user_id: string; title: string; steps: SideStep[]; outcome: Record<string, unknown> | null; busy_until: string | null; posted_at: string | null };

async function answerSideQuest(req: Request, reply: (body: unknown, status?: number) => Response, code: string, character: number, step: string, choice: string, journal: string) {
  const roomResponse = await fetch(SUPABASE_URL + "/rest/v1/rpc/dnd_room_v2", {
    method: "POST",
    headers: { apikey: ANON_KEY, Authorization: req.headers.get("Authorization") ?? "", "Content-Type": "application/json" },
    body: JSON.stringify({ p_code: code })
  });
  const room = await roomResponse.json().catch(() => ({}));
  if (room.party) room.party = tidyParty(room.party);
  if (!roomResponse.ok) return reply({ error: room.message ?? "Could not reach the room." }, roomResponse.status);
  const member = room.party?.[character];
  const uid = tokenSubject(req);
  if (!member || !/^[0-9a-f-]{36}$/.test(uid)) return reply({ error: "Pick a character." }, 400);

  const week = sideQuestWeek();
  const next = sideQuestNext(week);
  const table = SUPABASE_URL + "/rest/v1/dnd_side_quests";
  const fields = "select=id,user_id,title,steps,outcome,busy_until,posted_at";
  const read = async (): Promise<SideRow | null> => {
    const response = await fetch(table + "?" + fields + "&code=eq." + code + "&character_index=eq." + character + "&week=eq." + week, { headers: service });
    const rows = response.ok ? await response.json() : [];
    return rows[0] ?? null;
  };
  const view = (row: SideRow | null) => row ? { title: row.title, steps: row.steps, outcome: row.outcome, mine: row.user_id === uid, posted: Boolean(row.posted_at) } : null;
  let quest = await read();
  // Posting the finished quest to the table: "post" claims it once for every
  // device (won: true only for the caller that should post the line), and
  // "unpost" gives the claim back when that post failed, so it can be retried.
  if (step === "post" || step === "unpost") {
    if (!quest?.outcome) return reply({ error: "Finish the side quest first." }, 409);
    if (quest.user_id !== uid) return reply({ error: "Only the player who went on this side quest can add it to the table." }, 403);
    const claim = await fetch(table + "?" + fields + "&id=eq." + quest.id + "&user_id=eq." + uid + (step === "post" ? "&posted_at=is.null" : "&posted_at=not.is.null"), {
      method: "PATCH",
      headers: { ...service, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ posted_at: step === "post" ? new Date().toISOString() : null })
    });
    if (!claim.ok) return reply({ error: "Couldn't reach the side quest. Try again." }, 502);
    const claimed = await claim.json();
    return reply({ quest: view(claimed[0] ?? await read()), next, won: step === "post" && claimed.length > 0 });
  }
  // A quest whose first scene never came back (a call cut off) can be started again.
  if (step === "get" || (step === "start" && quest?.steps.length) || quest?.outcome) return reply({ quest: view(quest), next });
  if (!quest) {
    if (step !== "start") return reply({ error: "Start this week's side quest first." }, 409);
  } else {
    if (quest.user_id !== uid) return reply({ error: "Someone else is playing this character's side quest this week." }, 403);
    if (quest.steps.length >= SIDE_QUEST_STEPS) return reply({ quest: view(quest), next });
    if (!choice && quest.steps.length) return reply({ error: "Pick what to do." }, 400);
    if (!quest.steps.length && step !== "start") return reply({ quest: view(quest), next });
  }

  const since = encodeURIComponent(new Date(Date.now() - 86400000).toISOString());
  const calls = await fetch(SUPABASE_URL + "/rest/v1/dnd_ai_tokens?select=id&mode=eq." + SIDE_QUEST_MODE + "&created_at=gte." + since, {
    headers: { ...service, Prefer: "count=exact", Range: "0-0" }
  });
  if (Number((calls.headers.get("content-range") ?? "").split("/")[1]) >= SIDE_DAY_LIMIT) return reply({ error: "Side quests are paused for today. Try again tomorrow." }, 429);
  const busy = new Date(Date.now() + 90000).toISOString();
  if (!quest) {
    const started = await fetch(table + "?" + fields + "&code=eq." + code + "&week=eq." + week, { headers: { ...service, Prefer: "count=exact", Range: "0-0" } });
    if (Number((started.headers.get("content-range") ?? "").split("/")[1]) >= SIDE_TABLE_WEEK) {
      return reply({ error: "This table has had its side quests for the week. New ones open Monday." }, 429);
    }
    const insert = await fetch(table + "?" + fields, {
      method: "POST",
      headers: { ...service, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ code, character_index: character, user_id: uid, week, busy_until: busy })
    });
    // Two taps at once: the other one started it.
    if (insert.status === 409) return reply({ quest: view(await read()), next });
    if (!insert.ok) return reply({ error: "Couldn't start the side quest. Try again." }, 502);
    quest = (await insert.json())[0] as SideRow;
  } else {
    const claim = await fetch(table + "?" + fields + "&id=eq." + quest.id + "&or=(busy_until.is.null,busy_until.lt." + encodeURIComponent(new Date().toISOString()) + ")", {
      method: "PATCH",
      headers: { ...service, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ busy_until: busy })
    });
    const claimed = claim.ok ? await claim.json() : [];
    if (!claimed.length) return reply({ error: "One moment — your side quest is still being written." }, 429);
    quest = claimed[0] as SideRow;
  }

  const row = quest as SideRow;
  const recapRows = await fetch(SUPABASE_URL + "/rest/v1/dnd_recaps?select=text&code=eq." + code, { headers: service })
    .then(response => response.ok ? response.json() : []).catch(() => []);
  const last = row.steps.length + 1 === SIDE_QUEST_STEPS;
  const tokens = tokenLog(code, SIDE_QUEST_MODE);
  try {
    const prompt = sideQuestPrompt({ name: member.name, role: member.role, recap: recapRows[0]?.text ?? "", journal, title: row.title, steps: row.steps, choice });
    const scene = await readSideQuest(await fetch(CLAUDE_URL, { ...sideQuestRequest(ANTHROPIC_API_KEY, prompt), signal: AbortSignal.timeout(60000) }), tokens.onUsage, last);
    await tokens.flush();
    const steps = row.steps.map((old, at) => at === row.steps.length - 1 ? { ...old, picked: choice } : old);
    steps.push({ scene: scene.scene, choices: scene.choices });
    const outcome = last ? { ending: scene.ending, gold: scene.gold, item: scene.item, lead: scene.lead } : null;
    const saved = await fetch(table + "?" + fields + "&id=eq." + row.id, {
      method: "PATCH",
      headers: { ...service, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ title: row.title || scene.title, steps, outcome, busy_until: null, updated_at: new Date().toISOString() })
    });
    // Only a scene that was saved counts: otherwise the catch below gives the
    // quest back (or clears an empty one) and the player can try again.
    const after = saved.ok ? (await saved.json())[0] as SideRow | undefined : undefined;
    if (!after) throw new AdviceError("Couldn't save the side quest. Try again.");
    return reply({ quest: view(after), next });
  } catch (error) {
    await tokens.flush();
    // A quest that never got its first scene doesn't use up the week.
    await fetch(table + "?id=eq." + row.id, row.steps.length
      ? { method: "PATCH", headers: { ...service, "Content-Type": "application/json" }, body: JSON.stringify({ busy_until: null }) }
      : { method: "DELETE", headers: service }).catch(() => {});
    if (!(error instanceof AdviceError)) console.error(error);
    return reply({ error: error instanceof AdviceError ? error.message : "Claude could not answer. Try again." }, 502);
  }
}

// ── The DM's asks ──
// Only the table's host: the player's token reads the room (dnd_room_v2 checks
// they're signed in and the table is live, and says whether they host it).
// Same daily and per-table limits as questions, counted as character -1; AI DM
// turns have their own per-table allowance, counted as character -2.
async function answerDm(req: Request, reply: (body: unknown, status?: number) => Response, code: string, mode: string, prompt: string, table: string, notes = "") {
  const since = (ms: number) => encodeURIComponent(new Date(Date.now() - ms).toISOString());
  const slot = mode === "run" ? AI_DM : -1;
  // The room check and the AI DM's counts go out together (each is a round
  // trip, and a DM turn waits on all of them); the counts are read only once
  // the caller is known to be the host.
  const [roomResponse, dayCount, dmCount] = await Promise.all([
    fetch(SUPABASE_URL + "/rest/v1/rpc/dnd_room_v2", {
      method: "POST",
      headers: { apikey: ANON_KEY, Authorization: req.headers.get("Authorization") ?? "", "Content-Type": "application/json" },
      body: JSON.stringify({ p_code: code })
    }),
    countUsage("created_at=gte." + since(86400000)),
    mode === "run" ? countUsage("code=eq." + code + "&character_index=eq." + AI_DM) : Promise.resolve(0)
  ]);
  const room = await roomResponse.json().catch(() => ({}));
  if (room.party) room.party = tidyParty(room.party);
  if (!roomResponse.ok) return reply({ error: room.message ?? "Could not reach the room." }, roomResponse.status);
  const uid = tokenSubject(req);
  if (!room.isHost || !/^[0-9a-f-]{36}$/.test(uid)) return reply({ error: "Only the DM can ask this." }, 403);
  if (dayCount >= DAY_LIMIT) return reply({ error: "Claude suggestions are paused for today. Try again tomorrow." }, 429);
  if (mode === "run") {
    if (dmCount >= AI_DM_TABLE_LIMIT) return reply({ error: "The AI DM has used this table's turns. Start a new table to keep going." }, 429);
  } else {
    if (await countUsage("user_id=eq." + uid + "&created_at=gte." + since(86400000) + notAiDm) >= PLAYER_DAY_LIMIT) return reply({ error: "You have used today's Claude suggestions." }, 429);
    if (await countUsage("code=eq." + code + notAiDm) >= TABLE_LIMIT) return reply({ error: "This session has used its Claude suggestions." }, 429);
  }
  // One at a time per table: the host's phone, laptop and other tabs can each
  // run the autopilot and ask for the same DM turn in the same second (the
  // token log showed turns paid for two and three times). Each request
  // records itself, then defers to any earlier one in the window: the first
  // goes ahead, the rest are refused before Claude is called and take their
  // record back, so they cost nothing and post nothing.
  const window = mode === "run" ? 20000 : 8000;
  const mark = await fetch(SUPABASE_URL + "/rest/v1/dnd_ai_usage", {
    method: "POST",
    headers: { ...service, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({ code, character_index: slot, user_id: uid })
  }).then(response => response.ok ? response.json() : []).catch(() => []);
  const mine = Number(Array.isArray(mark) ? mark[0]?.id : NaN);
  if (!Number.isFinite(mine)) return reply({ error: "Could not reach the room." }, 503);
  if (await countUsage("code=eq." + code + "&character_index=eq." + slot + "&created_at=gte." + since(window) + "&id=lt." + mine) > 0) {
    await fetch(SUPABASE_URL + "/rest/v1/dnd_ai_usage?id=eq." + mine, { method: "DELETE", headers: service }).catch(() => null);
    return reply(mode === "run"
      ? { error: "Another of your screens is already taking this DM turn.", busy: true }
      : { error: "One moment — Claude was just asked." }, mode === "run" ? 409 : 429);
  }

  const tokens = tokenLog(code, mode);
  try {
    // A flourish reads only the moment and scene the host's phone sent: no story load, no recap.
    if (mode === FLOURISH_MODE) {
      const flourish = await readFlourish(await fetch(CLAUDE_URL, { ...flourishRequest(ANTHROPIC_API_KEY, prompt), signal: AbortSignal.timeout(30000) }), tokens.onUsage);
      await tokens.flush();
      return reply(flourish);
    }
    if (mode === MERCHANT_MODE) {
      const said = await readMerchant(await fetch(CLAUDE_URL, { ...merchantRequest(ANTHROPIC_API_KEY, prompt), signal: AbortSignal.timeout(30000) }), tokens.onUsage);
      await tokens.flush();
      return reply(said);
    }
    // An NPC's answer reads only what the host's phone sent, like the merchant.
    if (mode === NPC_MODE) {
      const said = await readNpc(await fetch(CLAUDE_URL, { ...npcRequest(ANTHROPIC_API_KEY, prompt), signal: AbortSignal.timeout(30000) }), tokens.onUsage);
      await tokens.flush();
      return reply(said);
    }
    const story = await loadStory(code);
    // The AI DM doesn't wait for the recap: it reads the last saved one (and
    // every line since, word for word), while the refresh runs alongside and
    // is saved for the next turn.
    let recap: Recap;
    if (mode === "run") {
      recap = story.recap;
      const refreshing = currentRecap(code, story).catch(error => (console.error("recap", error), null));
      (globalThis as { EdgeRuntime?: { waitUntil(promise: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(refreshing);
    } else recap = await currentRecap(code, story);
    // A level-up reads the full sheets (dmRequest sends only the one it names).
    const party = (room.party ?? []).map((member: { name: string; role?: string; moves?: string }) => ({ name: member.name, role: member.role ?? "", ...(mode === "levelup" ? { moves: member.moves ?? "" } : {}) }));
    const scenes = story.scenes.length ? story.scenes : room.scenes ?? [];
    const actions = story.actions.length ? story.actions : room.actions ?? [];
    if (mode === "run") {
      // The AI DM reads the full sheets: what each character can do and their skills.
      const sheets = (room.party ?? []).map((member: { name: string; role?: string; moves?: string }) => ({ name: member.name, role: member.role ?? "", moves: member.moves ?? "" }));
      const response = await fetch(CLAUDE_URL, {
        ...aiDmRequest(ANTHROPIC_API_KEY, { scenes, history: story.history, actions, party: sheets, notes, prompt, table, recap }),
        signal: AbortSignal.timeout(90000)
      });
      const turn = await readAiDm(response, sheets, tokens.onUsage);
      await tokens.flush();
      return reply(turn);
    }
    const response = await fetch(CLAUDE_URL, {
      ...dmRequest(ANTHROPIC_API_KEY, mode, { scenes, history: story.history, actions, party, prompt, table, recap }),
      signal: AbortSignal.timeout(60000)
    });
    const read = { enemies: readEnemies, adventure: readAdventure, character: readCharacter, chapter: readChapter, levelup: readLevelup, riddle: readRiddle, ballad: readBallad }[mode] ?? readDmHelp;
    const answer = await read(response, tokens.onUsage);
    await tokens.flush();
    return reply(answer);
  } catch (error) {
    await tokens.flush();
    if (!(error instanceof AdviceError)) console.error(error);
    return reply({ error: error instanceof AdviceError ? error.message : "Claude could not answer. Try again." }, 502);
  }
}

// ── The server's autopilot ──
// The dnd_autopilot cron job calls here (with the Vault key) when a table has
// its autopilot on and no host screen is driving it. Each due table gets one
// step: the server takes the table's lease, reads the room as the host does,
// and when a DM turn is due (the same rule as a screen's, storyReady) takes it
// through the same caps and one-at-a-time lock as a screen's turn, then posts
// it through the host's own database functions (dnd_ap_call). The answer goes
// back at once; the steps run on after it.
const rpcService = async (fn: string, args: Record<string, unknown> = {}) => {
  const response = await fetch(SUPABASE_URL + "/rest/v1/rpc/" + fn, {
    method: "POST",
    headers: { ...service, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(20000)
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error((body && (body as { message?: string }).message) || fn + " failed (" + response.status + ")");
  return body;
};
const asHost = async (code: string, fn: string, args: Record<string, unknown> = {}) => {
  const answer = await rpcService("dnd_ap_call", { p_code: code, p_fn: fn, p_args: args });
  // Sheets as the DM typed them, read the way every screen reads them.
  return fn === "room" && (answer as Record<string, unknown> | null)?.party ? { ...(answer as Record<string, unknown>), party: tidyParty((answer as Record<string, unknown>).party) } : answer;
};

// Saves the enemies this step changed. base: the copy it read. The host's
// screen may have changed them meanwhile (a tap, a zone), so its changes and
// these are merged, and the save only lands on the copy it was merged with.
// Returns the enemies as the table now has them.
async function saveFoes(code: string, base: any[], mine: any[]): Promise<any[]> {
  for (let tries = 0; tries < 5; tries++) {
    const cloud = await asHost(code, "encounter_get") as { enemies?: any[]; updated?: number } | null;
    const merged = Array.isArray(cloud?.enemies) ? mergeEncounter(base, mine, cloud!.enemies) : mine;
    if (await asHost(code, "encounter_swap", { enemies: merged, seen: cloud?.updated ?? null }) !== false) return merged;
  }
  throw new Error("The enemies couldn't be saved.");
}

async function autopilotSweep(req: Request, reply: (body: unknown, status?: number) => Response) {
  const ok = await rpcService("dnd_ap_key_ok", { p_key: req.headers.get("x-dnd-autopilot") ?? "" }).catch(() => false);
  if (ok !== true) return reply({ error: "Not allowed." }, 401);
  const due = await rpcService("dnd_ap_due").catch(() => []) as string[];
  const codes = (Array.isArray(due) ? due : []).map(entry => typeof entry === "string" ? entry : (entry as { dnd_ap_due?: string })?.dnd_ap_due ?? "")
    .filter(code => /^[a-f0-9]{24}$/.test(code));
  const work = Promise.allSettled(codes.map(code => autopilotStep(code).catch(error => console.error("autopilot", code, error))));
  (globalThis as { EdgeRuntime?: { waitUntil(promise: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(work);
  // The rules this deploy runs: the pre-game check reads it from the sweep's
  // answers and compares it with the open tab's and the repo's.
  return reply({ tables: codes.length, rules: RULES });
}

type ApRow = { claimed?: boolean; host?: string; practice?: boolean; settings?: Record<string, unknown>; mark?: { after?: number; asked?: string[]; round?: number; down?: string[] } | null; memory?: Record<string, unknown>; log?: unknown[] };

async function autopilotStep(code: string) {
  const row = await rpcService("dnd_ap_claim", { p_code: code, p_secs: 150 }) as ApRow;
  if (!row?.claimed) return;
  const settings = row.settings ?? {};
  const memory = { ...(row.memory ?? {}) } as Record<string, unknown>;
  const lines: { at: number; text: string }[] = [];
  const log = (text: string) => { lines.unshift(logWith([], text)[0]); };
  // failed: this step broke (counted in a row; the stuck-turn alarm reads it).
  const release = (mark: unknown = null, retry: number | null = null, failed = false) =>
    rpcService("dnd_ap_release", { p_code: code, p_mark: mark, p_log: lines.length ? lines : null, p_memory: memory, p_retry_secs: retry, p_failed: failed });
  try {
    const on = typeof settings.on === "boolean" ? settings.on : row.practice === true; // unset: the app's default
    if (!on || settings.auto !== true || !/^[0-9a-f-]{36}$/.test(String(row.host ?? ""))) return await release();
    const room = await asHost(code, "room") as Record<string, any>;
    if (room.combat) {
      const fought = await fightSteps(code, String(row.host), room, settings, row.mark ?? null, memory, log);
      return await release(fought.mark ?? null, fought.retry);
    }
    const ready = storyReady({ room, mark: row.mark ?? { after: 0, asked: [] }, pace: String(settings.pace ?? "quick"), now: Date.now() });
    if (!ready.go) return await release();
    const turn = await serverTurn(code, String(row.host), room, settings, row.mark ?? null, log, "");
    if (turn === "busy") return await release(null, 25);
    log(ready.why ?? "Took a DM turn.");
    return await release(turn, null);
  } catch (error) {
    console.error("autopilot step", code, error);
    log("Couldn't take a turn: " + (error instanceof Error ? error.message : String(error)) + " Trying again in a minute.");
    // A turn whose update went out counts as taken (nothing is asked twice).
    const taken = (error as { mark?: unknown })?.mark ?? null;
    await release(taken, 60, true).catch(() => null);
  }
}

// One DM turn by the server. Returns the new mark, or "busy" when a screen
// took the turn first (the lock below lets one through).
async function serverTurn(code: string, uid: string, room: Record<string, any>, settings: Record<string, unknown>, prevMark: unknown, log: (text: string) => void, steer: string) {
  const since = (ms: number) => encodeURIComponent(new Date(Date.now() - ms).toISOString());
  const [dayCount, dmCount] = await Promise.all([
    countUsage("created_at=gte." + since(86400000)),
    countUsage("code=eq." + code + "&character_index=eq." + AI_DM)
  ]);
  if (dayCount >= DAY_LIMIT) throw new AdviceError("Claude suggestions are paused for today.");
  if (dmCount >= AI_DM_TABLE_LIMIT) throw new AdviceError("The AI DM has used this table's turns. Start a new table to keep going.");
  // The same one-at-a-time lock as a screen's turn (answerDm).
  const claim = await fetch(SUPABASE_URL + "/rest/v1/dnd_ai_usage", {
    method: "POST",
    headers: { ...service, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({ code, character_index: AI_DM, user_id: uid })
  }).then(response => response.ok ? response.json() : []).catch(() => []);
  const mine = Number(Array.isArray(claim) ? claim[0]?.id : NaN);
  if (!Number.isFinite(mine)) throw new Error("Could not reach the room.");
  if (await countUsage("code=eq." + code + "&character_index=eq." + AI_DM + "&created_at=gte." + since(20000) + "&id=lt." + mine) > 0) {
    await fetch(SUPABASE_URL + "/rest/v1/dnd_ai_usage?id=eq." + mine, { method: "DELETE", headers: service }).catch(() => null);
    return "busy";
  }

  const seen = newestActionId(room);
  const [journal, encounter, battle] = await Promise.all([
    asHost(code, "journal_get").catch(() => null) as Promise<Record<string, unknown> | null>,
    asHost(code, "encounter_get").catch(() => null) as Promise<{ enemies?: any[] } | null>,
    room.combat ? asHost(code, "map_get").catch(() => null) as Promise<Record<string, any> | null> : Promise.resolve(null)
  ]);
  let enemies: any[] = Array.isArray(encounter?.enemies) ? encounter!.enemies : [];
  // In a fight the AI DM reads the battle map too.
  const map = battle ? { tokens: cleanMap(battle), terrain: withSight(cleanTerrain(battle._terrain), room, enemies, cleanSky(journal?.sky), battle._lights) } : null;
  const table = tableText({ room, difficulty: String(settings.difficulty ?? "medium"), journal, enemies, map, mark: prevMark as { after?: number } | null });
  const tokens = tokenLog(code, "run");
  let turn;
  try {
    const story = await loadStory(code);
    const refreshing = currentRecap(code, story).catch(error => (console.error("recap", error), null));
    (globalThis as { EdgeRuntime?: { waitUntil(promise: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(refreshing);
    const sheets = (room.party ?? []).map((member: { name: string; role?: string; moves?: string }) => ({ name: member.name, role: member.role ?? "", moves: member.moves ?? "" }));
    const response = await fetch(CLAUDE_URL, {
      ...aiDmRequest(ANTHROPIC_API_KEY, {
        scenes: story.scenes.length ? story.scenes : room.scenes ?? [], history: story.history,
        actions: story.actions.length ? story.actions : room.actions ?? [], party: sheets,
        notes: String(settings.notes ?? "").slice(0, 3000), prompt: steer, table, recap: story.recap
      }),
      signal: AbortSignal.timeout(90000)
    });
    turn = await readAiDm(response, sheets, tokens.onUsage);
  } finally {
    await tokens.flush();
  }

  // From here the turn's writes go out: a failure part way still counts the
  // posts it answered as handled, so nothing is asked twice.
  const posts = turnPosts(turn, room.party ?? [], fightTurnNow(room, enemies));
  const asked: string[] = [];
  const markNow = (round = Number(room.combat?.round ?? 0)) => ({ after: seen, asked, round, down: downNow(room, enemies) });
  let posted = false;
  try {
    await asHost(code, "post_scene", { text: posts.scene });
    posted = true;
    for (const ask of posts.asks) {
      await asHost(code, "post_action", { character: ask.index, text: ask.text });
      asked.push(ask.name);
    }
    const taunt = tauntPost(journal, turn, room.scenes ?? [], room.combat ?? null);
    if (taunt) {
      await asHost(code, "post_scene", { text: taunt }).catch(() => null);
      log("🦹 Whispered to " + String(turn.taunt?.to ?? "").replace(/^The /, "") + ".");
    }
    if (posts.callOut.length) log("Call out these rolls: " + posts.callOut.join(" · "));
    if (turn.hostNote) log("Only you see this: " + turn.hostNote);
    if (turn.loot?.length) {
      const plan = lootPlan(room.party ?? [], turn.loot);
      if (plan.added.length) {
        await asHost(code, "save_party", { party: plan.party });
        for (const entry of plan.added) {
          const index = (room.party ?? []).findIndex((member: { name: string }) => member.name === entry.character);
          if (index >= 0) await asHost(code, "post_action", { character: index, text: "🎒 found " + entry.item + (entry.detail ? ": " + entry.detail : "") }).catch(() => null);
        }
        log("🎒 Loot added to sheets: " + plan.added.map((entry: { item: string; character: string }) => entry.item + " → " + entry.character.replace(/^The /, "")).join(" · ") + ".");
      }
      if (plan.full.length) log("No room on the sheet for: " + plan.full.map((entry: { item: string; character: string }) => entry.item + " (" + entry.character.replace(/^The /, "") + ")").join(", ") + ".");
    }
    const merged = journalAfter(journal, turn.journal);
    if (merged) {
      await asHost(code, "journal_save", { data: merged.journal });
      log("📜 " + merged.changes.join(" · "));
    }
    // The DM's battlemap line: enemies move, and the ground changes on a map
    // the AI drew (never the host's own). Needs migration 0052 (map_move, map_terrain).
    const mapPlan = room.combat && map && turn.battlemap ? turnMapPlan(map, enemies, turn.battlemap) : null;
    if (mapPlan) {
      if (mapPlan.terrain) await asHost(code, "map_terrain", { terrain: mapPlan.terrain }).catch(() => null);
      let moved = 0;
      const tokens = { ...map.tokens } as Record<string, [number, number]>;
      const movedIds: string[] = [];
      for (const [key, x, y] of mapPlan.moves) {
        if (!await asHost(code, "map_move", { key, x, y }).then(() => true, () => false)) continue;
        moved += 1;
        tokens[key] = [x, y];
        movedIds.push(String(key).slice(3));
      }
      // Their zones follow, as when the host moves a token: the tracker and
      // the next enemy turn see where they stand, and leaving melee draws
      // opportunity attacks.
      const zones = mapZones(tokens, room, enemies, movedIds);
      if (zones.changed) {
        enemies = await saveFoes(code, enemies, zones.enemies);
        await asHost(code, "combat_enemies", { enemies: publicEnemies(enemies) }).catch(() => null);
        for (const name of zones.left) await asHost(code, "post_scene", { text: OPPORTUNITY(name) }).catch(() => null);
      }
      log("🗺️ The DM changed the battle map" + (moved ? ": moved " + moved + (moved === 1 ? " enemy" : " enemies") : "") + (mapPlan.terrain ? (moved ? " and the ground" : ": the ground") : "") + ".");
    }
    if (turn.milestone) log("🏆 Milestone: " + turn.milestone + " A level-up is your call: ⬆️ Level up in Edit character sheets.");
    if (room.combat && turn.combat?.end) {
      await asHost(code, "combat_end");
      log("The enemies gave up: fight over.");
      return markNow(0);
    }
    if (room.combat && turn.combat?.start && turn.combat.enemies?.length) {
      // More enemies join the fight on: they roll initiative and take their places.
      const joining = newFoes(enemies, turn.combat, room.combat.round);
      if (!joining.enemies.length) {
        log("The DM sent the same enemies again: none were added.");
        return markNow();
      }
      const fight = fightJoin(enemies, joining, true);
      fight.enemies = await saveFoes(code, enemies, fight.enemies);
      await asHost(code, "combat_enemies", { enemies: publicEnemies(fight.enemies) });
      log("Joining the fight: " + fight.names.join(", ") + ".");
      return markNow();
    }
    if (turn.combat?.start && turn.combat.enemies?.length) {
      const fight = fightJoin(enemies, turn.combat, false);
      fight.enemies = freshFight(fight.enemies); // a new fight: last fight's turn stamps don't count
      fight.enemies = await saveFoes(code, enemies, fight.enemies);
      await asHost(code, "combat_set", { round: 1, turn: null, enemies: publicEnemies(fight.enemies), reset: true });
      await asHost(code, "map_reset").catch(() => null);
      // The DM's layout: walls, cover and difficult terrain, everyone placed.
      const map = await asHost(code, "map_get").catch(() => null) as { _terrain?: unknown } | null;
      const plan = map ? fightLayout(room.party ?? [], fight.enemies, turn.combat.map, map._terrain) : null;
      if (plan && await asHost(code, "map_layout", { terrain: plan.terrain, tokens: plan.tokens }).then(() => true, () => false)) log("🗺️ The DM laid out the battle map.");
      log("Fight: " + fight.names.join(", ") + ". Players, roll initiative.");
      return markNow(1);
    }
    return markNow();
  } catch (error) {
    // Only once the update reached the table do its posts count as answered;
    // otherwise the old mark stands and the turn is tried again.
    if (posted) (error as { mark?: unknown }).mark = markNow();
    throw error;
  }
}

// A fight, run by the server (the host screen's aiDmFightStep): a few steps
// at a time, reading the table again after each. Calls to-hit rolls, applies
// the damage players send, starts the first turn, moves on when a player ends
// their turn, takes each enemy's turn, settles the saves it asks for, ends
// the fight when every enemy is down, and has the DM narrate (the same turns
// a screen takes, through serverTurn). Returns the new mark, if a DM turn
// was taken, and when to look again.
type FightResult = { mark?: unknown; retry: number | null };
// How long a won fight's last frame stays up before combat ends (the TV reads
// the room every 1.5 seconds; room for one missed read).
const FINAL_FRAME_MS = 4000;
async function fightSteps(code: string, uid: string, first: Record<string, any>, settings: Record<string, unknown>, mark: any, memory: Record<string, any>, log: (text: string) => void): Promise<FightResult> {
  let room = first;
  const encounter = await asHost(code, "encounter_get").catch(() => null) as { enemies?: any[] } | null;
  let enemies: any[] = Array.isArray(encounter?.enemies) ? encounter!.enemies : [];
  let foesRead = enemies; // the table's copy these started from (saveFoes)
  const keepEnemies = async () => { enemies = foesRead = await saveFoes(code, foesRead, enemies); };
  const fight = fightMemory(memory, room);
  if (memory.fight?.tag !== fight.tag) {
    memory.fight = fight;
    memory.saves = [];
    memory.enemyRan = null;
    memory.lastTurn = null;
    memory.turnEnd = turnEndCursor(room.actions, room.combat?.turn) ?? fight.seen;
    log("Running the fight from the server.");
  }
  // What the fight has used up (Shield, reactions, legendary and lair
  // actions) and reactions still being chosen: shared with a host screen
  // that drives as a fallback, so a hand-over repeats and drops nothing.
  let used = fightUsed(memory, room);
  const setUsed = (next: Record<string, any>) => { used = next; memory.used = next; };
  setUsed(used);
  const saveEnemies = async () => {
    await keepEnemies();
    await asHost(code, "combat_enemies", { enemies: publicEnemies(enemies) }).catch(() => null);
  };
  const step = async (turn: { turn: string | null; round: number }) => {
    await asHost(code, "combat_set", { round: turn.round, turn: turn.turn, enemies: publicEnemies(enemies), reset: false });
  };
  const turnKey = () => String(room.combat?.turn ?? "") + "@" + String(room.combat?.round ?? "");
  const tell = (index: number, text: string) => asHost(code, "post_action", { character: index, text }).catch(() => null);
  // Saves an enemy (or its lair) asks of a character: each asked at the
  // table, then settled when they roll it.
  const askSaves = async (index: number, saves: any[]) => {
    for (const save of saves) {
      const fresh = await asHost(code, "room").catch(() => room) as Record<string, any>;
      await tell(index, saveAskText(save));
      memory.saves = [...(memory.saves ?? []), { ...save, index, name: room.party?.[index]?.name, asked: newestActionId(fresh), at: Date.now(), turn: turnKey() }];
    }
  };
  // An enemy's swings at a character (its turn or a legendary action): the
  // line, the hits that land, the saves, and a reaction the target may take
  // (the hits it could change wait on their answer, a minute at most).
  const strike = async (enemy: any, index: number, legendary: boolean) => {
    const round = Number(room.combat?.round ?? 1);
    // The living map: on its own turn the enemy first steps toward its target,
    // and its zone follows (leaving melee draws opportunity attacks).
    let note = "";
    let cover = 0;
    let edge = { unseen: false, blind: false }; // who sees whom in the dark or the weather
    if (!legendary) {
      const { battle, tokens, terrain } = await battlefield(code, room, enemies);
      // Morale first: a badly hurt enemy may lose its nerve and run
      // (Disengage, so no opportunity attacks); one already running that
      // starts on the map's edge escapes the fight.
      const flee = enemyFlee({ tokens, terrain }, room, enemies, enemy);
      if (flee && flee.kind !== "hold") {
        const next = flee.kind === "escape" ? nextStep(room, enemies) : null; // its place in the order, before it leaves
        enemy = flee.enemy;
        enemies = enemies.map(foe => foe.id === enemy.id ? { ...enemy, ran: round } : foe);
        const key = "en:" + enemy.id;
        if (flee.step && await asHost(code, "map_move", { key, x: flee.step.to[0], y: flee.step.to[1] }).then(() => true, () => false)) {
          enemies = mapZones({ ...tokens, [key]: flee.step.to }, room, enemies, []).enemies;
        }
        if (flee.kind === "escape" && tokens[key]) await asHost(code, "map_move", { key, x: null, y: null }).catch(() => null);
        await saveEnemies();
        await asHost(code, "post_scene", { text: flee.line }).catch(() => null);
        if (next) await step(next);
        return { line: flee.line, damage: 0, fled: true };
      }
      if (flee) {
        enemy = flee.enemy;
        enemies = enemies.map(foe => foe.id === enemy.id ? enemy : foe);
        note += " · " + flee.note;
      }
      const move = battle ? enemyMove({ tokens, terrain }, room, enemies, enemy, index) : null;
      // Walls between them give the target cover from where it ends up.
      const target = "pc:" + String(room.party?.[index]?.name ?? "");
      cover = battle ? coverOn({ tokens: move ? { ...tokens, [move.key]: move.to } : tokens, terrain }, "en:" + enemy.id, target) : 0;
      const moved = Boolean(move) && await asHost(code, "map_move", { key: move.key, x: move.to[0], y: move.to[1] }).then(() => true, () => false);
      if (moved) {
        note += " · " + move.note;
        const party = mapPiecesOf(room, enemies).filter(piece => piece.key.startsWith("pc:") && !piece.down && tokens[piece.key]).map(piece => tokens[piece.key]);
        const zone = zoneFromMap(move.to, party);
        if (zone && zone !== zoneOf(enemy)) {
          if (zoneOf(enemy) === "Melee") await asHost(code, "post_scene", { text: OPPORTUNITY(enemy.name) }).catch(() => null);
          enemy = { ...enemy, conditions: withZone(enemy.conditions, zone) };
          enemies = enemies.map(foe => foe.id === enemy.id ? enemy : foe);
        }
      }
      // After its move it has to stand beside a melee target, or see a ranged
      // one past the walls; otherwise no roll and no damage this turn.
      const at = moved ? move.to : tokens["en:" + enemy.id];
      const ranged = strikesFromAfar(enemy);
      const after = at ? { ...tokens, ["en:" + enemy.id]: at } : tokens;
      const sees = seesFrom({ tokens: after, terrain }, "en:" + enemy.id, at, target);
      edge = sightEdge({ tokens: after, terrain }, "en:" + enemy.id, target, room.party?.[index]?.moves);
      if (battle && !strikeFrom(at, tokens[target], terrain.walls ?? [], ranged, sees)) {
        enemies = enemies.map(foe => foe.id === enemy.id ? { ...foe, ran: round } : foe);
        await keepEnemies();
        const line = noStrikeLine(enemy, String(room.party?.[index]?.name ?? "").replace(/^The /, ""), ranged, sees) + note + ".";
        await tell(index, line);
        return { line, damage: 0, held: true };
      }
    }
    const run = enemyTurn({ enemy, room, index, random: undefined, legendary, cover, ...edge,
      shielded: shieldFromUsed(room, enemies, used, index), canReact: !reactionSpent(room, enemies, used, index) });
    if (!legendary) {
      enemies = enemies.map(foe => foe.id === enemy.id ? { ...foe, spent: run.spent, ran: round } : foe);
      await keepEnemies();
    }
    await tell(index, run.line + note);
    for (const hit of run.hits) room = await hurt(code, room, index, hit.amount, hit.crit, tell);
    await askSaves(index, run.saves);
    if (run.reaction) {
      await tell(index, run.reaction.line);
      setUsed(usedAsk(used, { id: run.reaction.id, name: run.reaction.name, index, hits: run.held, saves: run.heldSaves,
        at: Date.now(), round, turn: room.combat?.turn ?? null, by: "server" }));
      log(reactionWaitText(room, used));
    }
    return run;
  };
  for (let pass = 0; pass < 6; pass++) {
    if (pass) room = await asHost(code, "room") as Record<string, any>;
    if (!room.combat) return { retry: null };
    const party = room.party ?? [];
    // Saves the server asked for: settled as each is rolled.
    // Not "used": that's the fight's shared record above. Hiding it here lost
    // every reaction the server asked for (a hit waiting on Counter or Shield
    // never landed), and its lair and legendary counts, from Dec 6 to Dec 28.
    const answered: number[] = Array.isArray(memory.savesUsed) ? memory.savesUsed : [];
    const open: any[] = [];
    for (const ruling of Array.isArray(memory.saves) ? memory.saves : []) {
      const answer = saveAnswer(room, ruling, answered);
      if (!answer) {
        if (Date.now() - Number(ruling.at ?? 0) < 600000) open.push(ruling);
        continue;
      }
      answered.push(answer.id);
      const amount = answer.result === "failed" ? Number(ruling.failed) || 0 : Number(ruling.saved) || 0;
      if (amount > 0) room = await hurt(code, room, ruling.index, amount, false, tell);
      if (answer.result === "failed" && ruling.condition) await tell(ruling.index, conditionLine(ruling.condition, ruling.source));
      log(String(ruling.name).replace(/^The /, "") + (answer.result === "failed" ? " failed" : " made") + " the " + ruling.save.roll + " (" + ruling.source + ")" + (amount ? ": " + amount + " damage." : "."));
    }
    memory.saves = open;
    memory.savesUsed = answered.slice(-40);
    // Reactions the server offered: Shield turns the hits into misses (and
    // stays up until the caster's next turn), Uncanny Dodge halves them, and
    // no answer within a minute (or "take the hit") lands them as rolled.
    // A reaction a host screen asked about before handing over is settled
    // here the same way (and one asked here, there): once, by whoever runs it.
    let released = false;
    const { settle, waiting } = reactionsDue(room, used);
    for (const { ask, used: usedIt, answered: replied, outcome: out } of settle) {
      setUsed(usedSettle(used, ask, usedIt));
      for (const hit of out.hits) if (hit.amount > 0) room = await hurt(code, room, ask.index, hit.amount, hit.crit, tell);
      if (out.saves.length) released = true;
      await askSaves(ask.index, out.saves);
      log(String(party[ask.index]?.name ?? "").replace(/^The /, "") + (usedIt ? " used " + ask.name + "." : replied ? " took the hit." : " didn't answer in time: the hit lands."));
    }
    if (waiting.length) return { retry: 5 }; // the fight waits (a minute at most) on a reaction
    if (released) return { retry: 10 }; // the saves the hit carried are asked now: the fight waits on them
    if (open.some(ruling => ruling.turn === turnKey() && Date.now() - Number(ruling.at ?? 0) < 120000)) {
      return { retry: 10 }; // the fight waits (up to two minutes) on a save just asked for
    }
    // Walls on the map give an enemy cover from the attacker (fetched only
    // when there's a call to make).
    const mapNow = async () => {
      const battle = await asHost(code, "map_get").catch(() => null) as Record<string, any> | null;
      return battle ? { tokens: cleanMap(battle), terrain: cleanTerrain(battle._terrain) } : null;
    };
    let calls = attackCalls(room, enemies, fight);
    if (calls.length) calls = attackCalls(room, enemies, fight, await mapNow());
    if (calls.length) {
      for (const call of calls) {
        await asHost(code, "edit_action", { id: Number(call.action.id), text: call.text });
        log("Called it (" + call.verdict + "): " + String(call.action.name).replace(/^The /, "") + " attacks " + call.ask.enemy + " " + call.ask.detail);
      }
      continue;
    }
    let hits = hitPlans(room, enemies, fight);
    if (hits.plans.some((plan: { report?: { toHit: number | null } }) => plan.report?.toHit !== null)) hits = hitPlans(room, enemies, fight, undefined, await mapNow());
    if (hits.plans.length) {
      for (const plan of hits.plans) await asHost(code, "edit_action", { id: Number(plan.action.id), text: handledText(plan) });
      enemies = hits.enemies;
      // A boss bloodied for the first time moves to its next phase.
      const phased = phaseStep(enemies);
      enemies = phased.enemies;
      if (hits.plans.some((plan: { dismiss?: string }) => !plan.dismiss)) await saveEnemies();
      for (const plan of hits.plans) log(hitLine(plan));
      for (const line of phased.lines) {
        await asHost(code, "post_scene", { text: line });
        log(line);
      }
      continue;
    }
    // The DM paused the fight (or everyone went home mid-round): what was
    // already rolled is settled above, and nothing new starts until it's
    // picked back up.
    if (fightHeld(room)) return { retry: 20 };
    if (enemies.length && enemies.every(enemyOut)) {
      // Hold the won fight's last frame a moment, as the host's screen does,
      // so the TV sees every enemy down (finishing blow, VICTORY) before the end.
      await asHost(code, "combat_enemies", { enemies: publicEnemies(enemies) }).catch(() => null);
      await new Promise(resolve => setTimeout(resolve, FINAL_FRAME_MS));
      await asHost(code, "combat_end");
      log("Every enemy is down or fled: fight over.");
      const after = await asHost(code, "room") as Record<string, any>;
      const turn = await serverTurn(code, uid, after, settings, mark, log, FIGHT_OVER);
      return turn === "busy" ? { retry: 25 } : { mark: turn, retry: null };
    }
    if (!room.combat.turn) {
      const begin = initiativeStep(room, enemies, fight);
      if ("wait" in begin) return { retry: 10 };
      await step(begin);
      log("Initiative is in: the fight begins." + (begin.missing?.length ? " (" + begin.missing.join(", ") + " hadn't rolled.)" : ""));
      continue;
    }
    const ended = turnEnded(room, memory.turnEnd);
    if (ended) {
      memory.turnEnd = ended.newest;
      if (ended.now) {
        await step(nextStep(room, enemies));
        continue;
      }
    }
    // A boss's lair acts once a round (initiative 20), then legendary
    // actions come right after a player's turn ends.
    const lairBoss = lairDueUsed(room, enemies, used);
    if (lairBoss) {
      setUsed({ ...used, lair: { ...used.lair, [lairBoss.id]: room.combat.round } });
      const index = enemyTarget(room, String(settings.difficulty ?? "medium"));
      const lair = index === null ? null : lairTurn({ enemy: lairBoss, room, index, round: room.combat.round });
      if (lair && index !== null) {
        await tell(index, lair.line);
        await askSaves(index, lairDamage(lair, party[index], undefined));
        log(lair.line);
      }
      continue;
    }
    // The last turn seen is shared too: a driver that just took over answers
    // the turn that ended under the other one, and only once. (A reaction
    // comes back at its owner's next turn: reactionSpent works that out.)
    const now = turnKey();
    const before = used.seen ?? memory.lastTurn;
    memory.lastTurn = now;
    setUsed({ ...used, seen: now });
    const legend = legendaryDueUsed(room, enemies, before, used);
    if (legend) {
      setUsed(legend.used);
      const index = enemyTarget(room, String(settings.difficulty ?? "medium"));
      if (index !== null) {
        const run = await strike(legend.boss, index, true);
        log(run.line);
      }
      continue;
    }
    const due = narrationDue(room, enemies, mark, Number(settings.narrate ?? 3));
    if (due) {
      const turn = await serverTurn(code, uid, room, settings, mark, log, "Narrate the fight since your last update (" + due + "): what happened, how it looks now. Don't end the round or ask for attack rolls.");
      if (turn === "busy") return { retry: 25 };
      log("Narrated the fight: " + due + ".");
      return { mark: turn, retry: 5 };
    }
    const current = String(room.combat.turn);
    if (current.startsWith("en:")) {
      const enemy = enemies.find(foe => "en:" + foe.id === current);
      if (!enemy || enemy.hp <= 0 || memory.enemyRan === turnKey()) {
        await step(nextStep(room, enemies));
        continue;
      }
      memory.enemyRan = turnKey();
      if (alreadyRan(room, enemy)) continue; // a screen ran it just before handing over
      if (enemyTurnCheck(enemy, room.combat)) continue; // it already took its turn this round (a screen ran it)
      // On the battle map it goes after someone it can reach or shoot.
      const { battle, tokens, terrain } = await battlefield(code, room, enemies);
      const near = battle ? { tokens, terrain, enemies, enemy } : null;
      const index = enemyTarget(room, String(settings.difficulty ?? "medium"), Math.random(), near);
      if (index === null || !enemy.attacks?.length) {
        log(enemy.name + " holds back this turn.");
        continue;
      }
      const run = await strike(enemy, index, false);
      log(run.fled || run.held ? run.line : enemy.name + " attacks " + String(party[index].name).replace(/^The /, "") + (run.damage ? " (" + run.damage + " damage)." : "."));
      continue;
    }
    if (roundDue(room, mark)) {
      const turn = await serverTurn(code, uid, room, settings, mark, log, "Round " + room.combat.round + " begins. Narrate the round that just ended.");
      if (turn === "busy") return { retry: 25 };
      log("Round " + room.combat.round + ": narrated the last round.");
      return { mark: turn, retry: 5 };
    }
    return { retry: 10 }; // a player's turn: theirs to take
  }
  return { retry: 5 };
}

// The battle map as this fight's turn reads it: the tokens, and the terrain
// with what everyone sees on it when the table plays with weather and night
// (the sky is the journal's; without it, or switched off, nothing changes).
async function battlefield(code: string, room: Record<string, any>, enemies: any[]) {
  const [battle, journal] = await Promise.all([
    asHost(code, "map_get").catch(() => null) as Promise<Record<string, any> | null>,
    asHost(code, "journal_get").catch(() => null) as Promise<Record<string, any> | null>
  ]);
  const tokens: Record<string, [number, number]> = battle ? cleanMap(battle) : {};
  return { battle, tokens, terrain: withSight(cleanTerrain(battle?._terrain), room, enemies, cleanSky(journal?.sky), battle?._lights) as Record<string, any> };
}

// Damage to a character from an enemy (the app's adjustHp): their HP, any
// death-save failure (when the table shares resources), and the line their
// phone reads (a concentration save for the hit). Returns the room with the
// new HP.
async function hurt(code: string, room: Record<string, any>, index: number, amount: number, crit: boolean, tell: (index: number, text: string) => Promise<unknown>) {
  const member = room.party?.[index];
  const record = member && room.hp?.[member.name];
  if (!record) return room;
  const res = room.resources ? room.resources[member.name] ?? { used: {}, raging: false } : null;
  const landed = landHit(record, res, amount, crit);
  await asHost(code, "hp_adjust", { character: index, change: -amount });
  if (res && landed.res !== res) await asHost(code, "resources_set", { character: index, state: landed.res }).catch(() => null);
  for (const line of landed.lines) await tell(index, line);
  return { ...room, hp: { ...room.hp, [member.name]: landed.record }, ...(res ? { resources: { ...room.resources, [member.name]: landed.res } } : {}) };
}
