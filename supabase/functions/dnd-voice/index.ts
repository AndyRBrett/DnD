// D&D Table Live: a DM update read aloud in a natural voice (OpenAI
// text-to-speech) for the TV board and the phones' Listen button.
//
// POST { code, scene, voice } (or { code, sample: true, voice } for a voice
// preview) with the player's Supabase access token. The
// token reads the room through dnd_room_v2, which checks they are signed in
// and the table is live; only a DM update from that table is voiced (by its
// id, never text the caller sends), so this can't be used to voice anything
// else. Updates for part of the party are never voiced. Each voiced update is
// counted in dnd_voice_usage (service role) against a per-update, per-table
// and daily cap. Every clip is kept in dnd_voice_clips and served again, so an
// update is voiced once however many screens play it (and a voice preview
// once ever); only a new clip is counted or calls OpenAI. The key is this
// project's DND_OPENAI_API_KEY secret; without it the function answers 503
// and the app keeps the browser's own voices.

import { castInstructions } from "./cast.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const OPENAI_KEY = Deno.env.get("DND_OPENAI_API_KEY") ?? "";
const MODEL = Deno.env.get("DND_TTS_MODEL") ?? "gpt-4o-mini-tts";
const SPEECH_URL = "https://api.openai.com/v1/audio/speech";
export const VOICES = ["fable", "onyx", "ash", "ballad", "coral", "nova", "sage", "verse", "alloy", "echo", "shimmer"];
// New clips (a kept clip is free): one update in a few voices or after an
// edit, a table's night, and the whole app's day.
const SCENE_LIMIT = 6; // new clips of one update: a few voices, or an edit
const TABLE_LIMIT = 300;
const DAY_LIMIT = 800;
const MAX_CHARS = 3000;
const INSTRUCTIONS = "You are the narrator of a tabletop fantasy adventure, reading the Dungeon Master's latest update aloud "
  + "to the players around the table. Warm, vivid storytelling at an unhurried pace, with drama where the scene has it. "
  + "Give quoted dialogue a distinct voice for the character speaking. Read the text exactly; never add or skip words.";
const ORIGINS = (Deno.env.get("DND_ALLOWED_ORIGINS") ?? "https://andyrbrett.github.io,http://localhost:4173")
  .split(",").map(origin => origin.trim()).filter(Boolean);
const service = { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY };
// What a voice preview says (bump SAMPLE_VERSION when it changes).
const SAMPLE = "The torches gutter as the vault door groans open. \"Who dares wake the Onyx Jewel?\" a voice rasps from the dark.";
const SAMPLE_VERSION = "v1";
const CLIP_DAYS = 7;
const CLAIM_SECONDS = 90; // a claim with no audio after this was a failed attempt

async function fingerprint(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].slice(0, 12).map(byte => byte.toString(16).padStart(2, "0")).join("");
}
function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let at = 0; at < bytes.length; at += 0x8000) binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  return btoa(binary);
}
function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let at = 0; at < binary.length; at++) bytes[at] = binary.charCodeAt(at);
  return bytes;
}
const clipUrl = (key: string) => SUPABASE_URL + "/rest/v1/dnd_voice_clips?key=eq." + encodeURIComponent(key);
async function readClip(key: string): Promise<{ audio: string | null; created_at: string } | null | undefined> {
  const response = await fetch(clipUrl(key) + "&select=audio,created_at", { headers: service }).catch(() => null);
  if (!response?.ok) return undefined; // unreadable: fail closed
  const rows = await response.json().catch(() => null);
  return Array.isArray(rows) ? rows[0] ?? null : undefined;
}
// The first request for a clip claims it (a row with no audio); true if this
// request now owns making it.
async function claimClip(key: string, code: string): Promise<boolean> {
  const response = await fetch(SUPABASE_URL + "/rest/v1/dnd_voice_clips", {
    method: "POST",
    headers: { ...service, "Content-Type": "application/json", Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ key, code })
  }).catch(() => null);
  if (!response?.ok) return false;
  const rows = await response.json().catch(() => []);
  return Array.isArray(rows) && rows.length > 0;
}
const dropClip = (key: string) => fetch(clipUrl(key), { method: "DELETE", headers: service }).catch(() => null);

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
// caption rather than its link. Nor a paused fight's hidden tag (encounter.js
// pauseScene), which the screens never show either.
export function speechText(text: string): string {
  return String(text ?? "").replace(/^(⏸️ The fight is paused[^\n]*?) · pause \S+$/u, "$1").split("\n").filter(line => !/^\s*https:\/\/\S+\s*$/.test(line)).join("\n")
    .replace(/[\u{1F300}-\u{1FAFF}\u{23E9}-\u{23FA}\u{25B6}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/[ \t]+/g, " ").trim().slice(0, MAX_CHARS);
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

  let input: { code?: unknown; scene?: unknown; voice?: unknown; sample?: unknown };
  try {
    input = await req.json();
  } catch {
    return reply({ error: "Invalid request." }, 400);
  }
  const code = typeof input.code === "string" && /^[a-f0-9]{24}$/.test(input.code) ? input.code : "";
  const sample = input.sample === true;
  const sceneId = sample ? 0 : Number(input.scene);
  const voice = VOICES.includes(input.voice as string) ? input.voice as string : VOICES[0];
  if (!code || !Number.isInteger(sceneId) || sceneId < 0 || (!sample && sceneId === 0)) return reply({ error: "Invalid request." }, 400);

  // The caller's own token: signed in, and the table is live.
  const roomResponse = await fetch(SUPABASE_URL + "/rest/v1/rpc/dnd_room_v2", {
    method: "POST",
    headers: { apikey: ANON_KEY, Authorization: req.headers.get("Authorization") ?? "", "Content-Type": "application/json" },
    body: JSON.stringify({ p_code: code })
  });
  const room = await roomResponse.json().catch(() => ({}));
  if (!roomResponse.ok) return reply({ error: room.message ?? "Could not reach the room." }, roomResponse.status === 401 ? 401 : roomResponse.status);
  let text = SAMPLE;
  let key = "sample:" + voice + ":" + SAMPLE_VERSION;
  if (!sample) {
    const scene = (room.scenes ?? []).find((entry: { id: number }) => Number(entry.id) === sceneId);
    if (!scene) return reply({ error: "That update isn't on this table any more." }, 404);
    if (String(scene.text ?? "").startsWith("🔒 To: ")) return reply({ error: "Updates for part of the party aren't read aloud." }, 403);
    text = speechText(scene.text);
    if (!text) return reply({ error: "Nothing to read." }, 400);
    key = code + ":" + sceneId + ":" + voice + ":" + await fingerprint(text);
  }
  const audio = (clip: string) => new Response(fromBase64(clip), {
    status: 200, headers: { ...cors(req), "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" }
  });

  // Already voiced (by this screen or another): play it again, free. Being
  // voiced right now by another request: wait for it rather than pay twice.
  // 503 means only "no key": the app turns the natural voice off for it. A
  // passing problem is 502 and a clip another screen is still making is 409,
  // so the app reads that one update in the browser's voice and keeps trying.
  const unavailable = () => reply({ error: "The natural voice is unavailable right now." }, 502);
  let clip = await readClip(key);
  if (clip === undefined) return unavailable();
  if (clip?.audio) return audio(clip.audio);
  if (clip && Date.now() - Date.parse(clip.created_at) > CLAIM_SECONDS * 1000) { await dropClip(key); clip = null; }
  if (clip || !await claimClip(key, sample ? "" : code)) {
    for (let wait = 0; wait < 30; wait++) {
      await new Promise(done => setTimeout(done, 1000));
      const ready = await readClip(key);
      if (ready?.audio) return audio(ready.audio);
      if (ready === null) break; // the other attempt failed and let go
    }
    return reply({ error: "Still preparing this one. Try again in a moment.", pending: true }, 409);
  }

  // A new clip. Fail closed: no paid speech unless every cap was read and
  // this clip recorded. A failure lets go of the claim so another can try.
  const since = encodeURIComponent(new Date(Date.now() - 86400000).toISOString());
  // Previews have no per-update cap: each voice's preview is made once, ever,
  // so there are at most as many as there are voices.
  const [day, table, update] = await Promise.all([
    countVoiced("created_at=gte." + since),
    countVoiced("code=eq." + code),
    sample ? Promise.resolve(0) : countVoiced("code=eq." + code + "&scene_id=eq." + sceneId)
  ]);
  const refuse = async (response: Response) => { await dropClip(key); return response; };
  if (day === null || table === null || update === null) return refuse(unavailable());
  if (day >= DAY_LIMIT) return refuse(reply({ error: "The natural voice is paused for today." }, 429));
  if (table >= TABLE_LIMIT) return refuse(reply({ error: "This table has used its natural-voice reads." }, 429));
  if (update >= SCENE_LIMIT) return refuse(reply({ error: "This update has been read aloud enough times." }, 429));
  const uid = tokenSubject(req);
  const recorded = await fetch(SUPABASE_URL + "/rest/v1/dnd_voice_usage", {
    method: "POST",
    headers: { ...service, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ code, scene_id: sceneId, voice, chars: text.length, user_id: /^[0-9a-f-]{36}$/.test(uid) ? uid : null })
  }).catch(() => null);
  if (!recorded?.ok) {
    console.error("usage write failed", recorded?.status);
    return refuse(unavailable());
  }

  try {
    const speech = await fetch(SPEECH_URL, {
      method: "POST",
      headers: { Authorization: "Bearer " + OPENAI_KEY, "Content-Type": "application/json" },
      // Each named NPC in the update gets a voice of their own (cast.js), the same
      // one every time they speak: still one clip, so no extra cost.
      body: JSON.stringify({ model: MODEL, voice, input: text, instructions: [INSTRUCTIONS, castInstructions(text)].filter(Boolean).join(" "), response_format: "mp3" }),
      signal: AbortSignal.timeout(60000)
    });
    if (!speech.ok) {
      console.error("speech failed", speech.status, (await speech.text().catch(() => "")).slice(0, 300));
      return refuse(reply({ error: "The natural voice couldn't read this one." }, 502));
    }
    const made = toBase64(new Uint8Array(await speech.arrayBuffer()));
    const saved = await fetch(clipUrl(key), {
      method: "PATCH",
      headers: { ...service, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ audio: made })
    }).catch(() => null);
    if (!saved?.ok) { console.error("clip save failed", saved?.status); await dropClip(key); }
    // Old clips go (voice previews stay): a week covers any table's life.
    fetch(SUPABASE_URL + "/rest/v1/dnd_voice_clips?key=not.like.sample:*&created_at=lt." + encodeURIComponent(new Date(Date.now() - CLIP_DAYS * 86400000).toISOString()), {
      method: "DELETE", headers: service
    }).catch(() => null);
    return audio(made);
  } catch (error) {
    console.error(error);
    return refuse(reply({ error: "The natural voice couldn't read this one." }, 502));
  }
});
