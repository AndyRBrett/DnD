// D&D Table Live: a painted picture for a chapter of the campaign storybook
// (OpenAI image generation). OFF unless this project's DND_STORYBOOK_ART
// secret is "on" (and DND_OPENAI_API_KEY is set); while off, kept pictures
// still show and nothing new is painted.
//
// POST { code, chapter, sign, paint } with the host's Supabase access token.
// The token reads the campaign history through dnd_history, which only a
// table's host can call; only a chapter of that history is painted (by its
// number, never text the caller sends), and only when sign matches that
// chapter (chapterSign), so an unsaved edit on the host's phone is never
// shown or painted as another chapter. paint false only looks for a kept
// picture (free). Every picture is kept in dnd_story_art and served again, so
// a chapter is painted once; an edited chapter is a new picture. Each paid
// picture is counted in dnd_story_art_usage before OpenAI is called (both
// service role only, migration 0032), capped at MONTH_LIMIT in 30 days for
// the whole app; a count that can't be read or written refuses (fail closed).

import { bookChapters, artPrompt, chapterSign } from "./storybook.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const OPENAI_KEY = Deno.env.get("DND_OPENAI_API_KEY") ?? "";
const ENABLED = Deno.env.get("DND_STORYBOOK_ART") === "on" && Boolean(OPENAI_KEY);
const IMAGES_URL = "https://api.openai.com/v1/images/generations";
const MODEL = "gpt-image-1";
// New pictures in 30 days, for the whole app (a kept picture is free).
const MONTH_LIMIT = 20;
const CLAIM_SECONDS = 150; // a claim with no picture after this was a failed attempt
const ORIGINS = (Deno.env.get("DND_ALLOWED_ORIGINS") ?? "https://andyrbrett.github.io,http://localhost:4173")
  .split(",").map(origin => origin.trim()).filter(Boolean);
const service = { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY };

async function fingerprint(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].slice(0, 16).map(byte => byte.toString(16).padStart(2, "0")).join("");
}
const artUrl = (key: string) => SUPABASE_URL + "/rest/v1/dnd_story_art?key=eq." + encodeURIComponent(key);
async function readArt(key: string): Promise<{ image: string | null; created_at: string } | null | undefined> {
  const response = await fetch(artUrl(key) + "&select=image,created_at", { headers: service }).catch(() => null);
  if (!response?.ok) return undefined; // unreadable: fail closed
  const rows = await response.json().catch(() => null);
  return Array.isArray(rows) ? rows[0] ?? null : undefined;
}
async function claimArt(key: string, user: string | null): Promise<boolean> {
  const response = await fetch(SUPABASE_URL + "/rest/v1/dnd_story_art", {
    method: "POST",
    headers: { ...service, "Content-Type": "application/json", Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ key, user_id: user })
  }).catch(() => null);
  if (!response?.ok) return false;
  const rows = await response.json().catch(() => []);
  return Array.isArray(rows) && rows.length > 0;
}
const dropArt = (key: string) => fetch(artUrl(key), { method: "DELETE", headers: service }).catch(() => null);
// Paid pictures asked for in the last 30 days (the usage log, which a
// reclaimed cache row never touches); null if unreadable.
async function countMonth(): Promise<number | null> {
  const since = encodeURIComponent(new Date(Date.now() - 30 * 86400000).toISOString());
  const response = await fetch(SUPABASE_URL + "/rest/v1/dnd_story_art_usage?select=id&created_at=gte." + since, {
    headers: { ...service, Prefer: "count=exact", Range: "0-0" }
  }).catch(() => null);
  if (!response?.ok) return null;
  const total = Number((response.headers.get("content-range") ?? "").split("/")[1]);
  return Number.isFinite(total) ? total : null;
}
function tokenSubject(req: Request): string | null {
  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.sub === "string" && /^[0-9a-f-]{36}$/.test(payload.sub) ? payload.sub : null;
  } catch {
    return null;
  }
}
function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey"
  };
}

Deno.serve(async req => {
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...cors(req), "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return reply({ error: "Method unavailable." }, 405);

  let input: { code?: unknown; chapter?: unknown; sign?: unknown; paint?: unknown };
  try {
    input = await req.json();
  } catch {
    return reply({ error: "Invalid request." }, 400);
  }
  const code = typeof input.code === "string" && /^[a-f0-9]{24}$/.test(input.code) ? input.code : "";
  const index = Number(input.chapter);
  const paint = input.paint === true;
  const sign = typeof input.sign === "string" ? input.sign : "";
  if (!code || !sign || !Number.isInteger(index) || index < 0 || index > 1000) return reply({ error: "Invalid request." }, 400);

  // The caller's own token: only the table's host can read the history.
  const historyResponse = await fetch(SUPABASE_URL + "/rest/v1/rpc/dnd_history", {
    method: "POST",
    headers: { apikey: ANON_KEY, Authorization: req.headers.get("Authorization") ?? "", "Content-Type": "application/json" },
    body: JSON.stringify({ p_code: code })
  });
  const history = await historyResponse.json().catch(() => null);
  if (!historyResponse.ok) return reply({ error: history?.message ?? "Could not read the campaign history." }, historyResponse.status === 401 ? 401 : 403);
  const chapter = bookChapters(typeof history === "string" ? history : "")[index];
  if (!chapter || !chapter.story.length) return reply({ error: "That chapter isn't in the saved history. Save the history first.", enabled: ENABLED, stale: true }, 404);
  if (chapterSign(chapter) !== sign) return reply({ error: "This chapter has changed since the history was saved. Save the history first.", enabled: ENABLED, stale: true }, 409);
  const prompt = artPrompt(chapter);
  const key = await fingerprint(prompt);

  const unavailable = () => reply({ error: "Storybook pictures are unavailable right now.", enabled: ENABLED }, 502);
  let art = await readArt(key);
  if (art === undefined) return paint ? unavailable() : reply({ enabled: ENABLED, image: null });
  if (art?.image) return reply({ enabled: ENABLED, image: art.image });
  if (!paint) return reply({ enabled: ENABLED, image: null, painting: Boolean(art) });
  if (!ENABLED) return reply({ error: "Storybook pictures are off on this server.", enabled: false }, 503);

  // Being painted by another request: say so rather than pay twice.
  if (art && Date.now() - Date.parse(art.created_at) > CLAIM_SECONDS * 1000) { await dropArt(key); art = null; }
  if (art || !await claimArt(key, tokenSubject(req))) return reply({ error: "This chapter is being painted. Try again in a minute.", enabled: true, painting: true }, 409);

  // A new picture. Fail closed: nothing is painted unless the cap was read
  // and this picture counted first (a failed attempt still counts).
  const refuse = async (response: Response) => { await dropArt(key); return response; };
  const month = await countMonth();
  if (month === null) return refuse(unavailable());
  if (month >= MONTH_LIMIT) return refuse(reply({ error: "The storybook has used this month's " + MONTH_LIMIT + " pictures.", enabled: true }, 429));
  const recorded = await fetch(SUPABASE_URL + "/rest/v1/dnd_story_art_usage", {
    method: "POST",
    headers: { ...service, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ key, user_id: tokenSubject(req) })
  }).catch(() => null);
  if (!recorded?.ok) {
    console.error("usage write failed", recorded?.status);
    return refuse(unavailable());
  }

  try {
    const made = await fetch(IMAGES_URL, {
      method: "POST",
      headers: { Authorization: "Bearer " + OPENAI_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, prompt, n: 1, size: "1024x1024", quality: "low", output_format: "jpeg", output_compression: 70 }),
      signal: AbortSignal.timeout(120000)
    });
    if (!made.ok) {
      console.error("image failed", made.status, (await made.text().catch(() => "")).slice(0, 300));
      return refuse(reply({ error: "This chapter couldn't be painted.", enabled: true }, 502));
    }
    const image = (await made.json().catch(() => null))?.data?.[0]?.b64_json;
    if (typeof image !== "string" || !image) return refuse(reply({ error: "This chapter couldn't be painted.", enabled: true }, 502));
    const saved = await fetch(artUrl(key), {
      method: "PATCH",
      headers: { ...service, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ image })
    }).catch(() => null);
    // Not kept: the picture still shows this once; the empty claim runs out
    // and the chapter can be painted again later, counted again in the log.
    if (!saved?.ok) console.error("art save failed", saved?.status);
    return reply({ enabled: true, image });
  } catch (error) {
    console.error(error);
    return refuse(reply({ error: "This chapter couldn't be painted.", enabled: true }, 502));
  }
});
