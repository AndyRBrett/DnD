// D&D Table Live: a DM update read aloud in a natural voice (OpenAI
// text-to-speech) for the TV board and the phones' Listen button.
//
// POST { code, scene, voice } with the player's Supabase access token. The
// token reads the room through dnd_room_v2, which checks they are signed in
// and the table is live; only a DM update from that table is voiced (by its
// id, never text the caller sends), so this can't be used to voice anything
// else. Updates for part of the party are never voiced. Each voiced update is
// counted in dnd_voice_usage (service role) against a per-update, per-table
// and daily cap. The key is this project's DND_OPENAI_API_KEY secret; without
// it the function answers 503 and the app keeps the browser's own voices.

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const OPENAI_KEY = Deno.env.get("DND_OPENAI_API_KEY") ?? "";
const MODEL = Deno.env.get("DND_TTS_MODEL") ?? "gpt-4o-mini-tts";
const SPEECH_URL = "https://api.openai.com/v1/audio/speech";
export const VOICES = ["fable", "onyx", "ash", "ballad", "coral", "nova", "sage", "verse", "alloy", "echo", "shimmer"];
// Voiced clips: each update a few times (the board and some phones; each
// device keeps what it fetched), a table's night, and the whole app's day.
const SCENE_LIMIT = 12;
const TABLE_LIMIT = 300;
const DAY_LIMIT = 800;
const MAX_CHARS = 3000;
const INSTRUCTIONS = "You are the narrator of a tabletop fantasy adventure, reading the Dungeon Master's latest update aloud "
  + "to the players around the table. Warm, vivid storytelling at an unhurried pace, with drama where the scene has it. "
  + "Give quoted dialogue a distinct voice for the character speaking. Read the text exactly; never add or skip words.";
const ORIGINS = (Deno.env.get("DND_ALLOWED_ORIGINS") ?? "https://andyrbrett.github.io,http://localhost:4173")
  .split(",").map(origin => origin.trim()).filter(Boolean);
const service = { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY };

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey"
  };
}

// What's spoken: the update without its emoji, and a picture handout's
// caption rather than its link.
export function speechText(text: string): string {
  return String(text ?? "").split("\n").filter(line => !/^\s*https:\/\/\S+\s*$/.test(line)).join("\n")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/[ \t]+/g, " ").trim().slice(0, MAX_CHARS);
}

// The caps are what keep the cost bounded, so a count that can't be read
// (the migration isn't applied, the database is down) is a failure, never 0.
async function countVoiced(filter: string): Promise<number | null> {
  const response = await fetch(SUPABASE_URL + "/rest/v1/dnd_voice_usage?select=id&" + filter, {
    headers: { ...service, Prefer: "count=exact", Range: "0-0" }
  }).catch(() => null);
  if (!response?.ok) return null;
  const total = Number((response.headers.get("content-range") ?? "").split("/")[1]);
  return Number.isFinite(total) ? total : null;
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

Deno.serve(async req => {
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...cors(req), "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return reply({ error: "Method unavailable." }, 405);
  if (!OPENAI_KEY) return reply({ error: "The natural voice is off on this server." }, 503);

  let input: { code?: unknown; scene?: unknown; voice?: unknown };
  try {
    input = await req.json();
  } catch {
    return reply({ error: "Invalid request." }, 400);
  }
  const code = typeof input.code === "string" && /^[a-f0-9]{24}$/.test(input.code) ? input.code : "";
  const sceneId = Number(input.scene);
  const voice = VOICES.includes(input.voice as string) ? input.voice as string : VOICES[0];
  if (!code || !Number.isInteger(sceneId) || sceneId <= 0) return reply({ error: "Invalid request." }, 400);

  // The caller's own token: signed in, and the table is live.
  const roomResponse = await fetch(SUPABASE_URL + "/rest/v1/rpc/dnd_room_v2", {
    method: "POST",
    headers: { apikey: ANON_KEY, Authorization: req.headers.get("Authorization") ?? "", "Content-Type": "application/json" },
    body: JSON.stringify({ p_code: code })
  });
  const room = await roomResponse.json().catch(() => ({}));
  if (!roomResponse.ok) return reply({ error: room.message ?? "Could not reach the room." }, roomResponse.status === 401 ? 401 : roomResponse.status);
  const scene = (room.scenes ?? []).find((entry: { id: number }) => Number(entry.id) === sceneId);
  if (!scene) return reply({ error: "That update isn't on this table any more." }, 404);
  if (String(scene.text ?? "").startsWith("🔒 To: ")) return reply({ error: "Updates for part of the party aren't read aloud." }, 403);
  const text = speechText(scene.text);
  if (!text) return reply({ error: "Nothing to read." }, 400);

  // Fail closed: no paid speech unless every cap was read and this clip recorded.
  const unavailable = () => reply({ error: "The natural voice is unavailable right now." }, 503);
  const since = encodeURIComponent(new Date(Date.now() - 86400000).toISOString());
  const [day, table, update] = await Promise.all([
    countVoiced("created_at=gte." + since),
    countVoiced("code=eq." + code),
    countVoiced("code=eq." + code + "&scene_id=eq." + sceneId)
  ]);
  if (day === null || table === null || update === null) return unavailable();
  if (day >= DAY_LIMIT) return reply({ error: "The natural voice is paused for today." }, 429);
  if (table >= TABLE_LIMIT) return reply({ error: "This table has used its natural-voice reads." }, 429);
  if (update >= SCENE_LIMIT) return reply({ error: "This update has been read aloud enough times." }, 429);
  const uid = tokenSubject(req);
  const recorded = await fetch(SUPABASE_URL + "/rest/v1/dnd_voice_usage", {
    method: "POST",
    headers: { ...service, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ code, scene_id: sceneId, voice, chars: text.length, user_id: /^[0-9a-f-]{36}$/.test(uid) ? uid : null })
  }).catch(() => null);
  if (!recorded?.ok) {
    console.error("usage write failed", recorded?.status);
    return unavailable();
  }

  try {
    const speech = await fetch(SPEECH_URL, {
      method: "POST",
      headers: { Authorization: "Bearer " + OPENAI_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, voice, input: text, instructions: INSTRUCTIONS, response_format: "mp3" }),
      signal: AbortSignal.timeout(60000)
    });
    if (!speech.ok || !speech.body) {
      console.error("speech failed", speech.status, (await speech.text().catch(() => "")).slice(0, 300));
      return reply({ error: "The natural voice couldn't read this one." }, 502);
    }
    return new Response(speech.body, { status: 200, headers: { ...cors(req), "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" } });
  } catch (error) {
    console.error(error);
    return reply({ error: "The natural voice couldn't read this one." }, 502);
  }
});
