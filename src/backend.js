// Where rooms live. Two interchangeable backends with the same methods:
//  - local: the Node server in this repo (scripts/local.mjs), no login, the
//    host is whoever holds the room's host key in this browser.
//  - hosted: Supabase (the UFC app's project), email-code login like the UFC
//    app, the host is the account that started the room.
// config.js decides: the local server serves SUPABASE = null.
import { SUPABASE } from "./config.js";

export const storage = {
  get(key) { try { return localStorage.getItem(key) ?? sessionStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} },
  remove(key) { try { localStorage.removeItem(key); sessionStorage.removeItem(key); } catch {} }
};

const failure = (message, status) => Object.assign(new Error(message || "Something went wrong. Try again."), { status });

async function readJson(response) {
  const text = await response.text();
  try { return text ? JSON.parse(text) : null; } catch { return null; }
}

// Every request gives up after a while. A phone's browser can leave a request
// hanging with no answer and no error (a dropped connection, a network
// switch) until the tab is hidden and shown again; meanwhile the table stopped
// refreshing (one refresh at a time) and the AI DM stopped taking turns (one
// turn at a time). Timing out frees both to try again.
// poll: the table's refresh (every 1.5 seconds; it answers in well under a
// second). A refresh that hasn't answered in 8 seconds is dropped for a new one.
export const TIMEOUTS = { poll: 8000, read: 20000, claude: 120000, voice: 60000, art: 180000 };
export const TIMEOUT_TEXT = "The server took too long to answer. Trying again.";
export async function timedFetch(address, options = {}, ms = TIMEOUTS.read, read = readJson) {
  const controller = new AbortController();
  let timer;
  // Raced as well as aborted: a request the browser won't let go of still
  // stops holding the app up.
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(failure(TIMEOUT_TEXT, 408));
    }, ms);
  });
  const answer = (async () => {
    const response = await fetch(address, { ...options, signal: controller.signal });
    return { response, data: await read(response) };
  })();
  answer.catch(() => {}); // after a timeout, its abort error has no one listening
  try {
    return await Promise.race([answer, late]);
  } catch (error) {
    if (controller.signal.aborted) throw failure(TIMEOUT_TEXT, 408);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// A random id for this browser, so the local server can tell phones apart
// when they say who they're playing (the hosted app uses the account).
function phoneId() {
  let id = storage.get("dnd-phone");
  if (!id) {
    id = Math.random().toString(36).slice(2) + Date.now().toString(36);
    storage.set("dnd-phone", id);
  }
  return id;
}

function localBackend() {
  const hostKey = code => storage.get("host:" + code);
  // Every request says which browser it comes from, so the server can mark
  // this phone's own story lines ("mine") and let it change only those.
  async function call(path, { ms, ...options } = {}) {
    // Claude (advise) can take a while; everything else answers at once.
    const { response, data } = await timedFetch("/api/rooms" + path, { cache: "no-store", ...options, headers: { ...options.headers, "x-table-phone": phoneId() } }, /\/advise$/.test(path) ? TIMEOUTS.claude : ms ?? TIMEOUTS.read);
    if (!response.ok) throw failure(data?.error, response.status);
    return data;
  }
  const post = (code, path, payload, host = true) => call("/" + code + "/" + path, {
    method: "POST",
    headers: { "content-type": "application/json", ...(host ? { "x-table-host": hostKey(code) ?? "" } : {}) },
    body: JSON.stringify(payload)
  });
  return {
    hosted: false,
    user: () => null,
    async createRoom(party, recap) {
      // A New game sends the party it picked; other tables use the server's roster.
      if (String(recap ?? "").startsWith("NEW GAME")) {
        const { code, host } = await call("", { method: "POST", headers: { "x-table-action": "create", "x-table-fresh": "1", "content-type": "application/json" }, body: JSON.stringify({ party }) });
        storage.set("host:" + code, host);
        return code;
      }
      const practice = String(recap ?? "").startsWith("PRACTICE TABLE") ? { "x-table-practice": "1" } : {};
      const { code, host } = await call("", { method: "POST", headers: { "x-table-action": "create", ...practice } });
      storage.set("host:" + code, host);
      return code;
    },
    async room(code) {
      // The host key on a read too, so the server returns every whisper to the DM.
      const key = hostKey(code);
      const state = await call("/" + code, { ms: TIMEOUTS.poll, ...(key ? { headers: { "x-table-host": key } } : {}) });
      return { ...state, isHost: Boolean(hostKey(code)) };
    },
    // Every DM update and player action this session (the room read keeps the
    // latest 30 and 40).
    sessionLog: code => call("/" + code + "/session"),
    // Tables this browser started (it holds their host keys), newest first;
    // keys for tables that have closed are dropped.
    async myRooms() {
      const codes = [];
      try {
        for (let index = 0; index < localStorage.length; index++) {
          const match = localStorage.key(index)?.match(/^host:([a-f0-9]{24})$/);
          if (match) codes.push(match[1]);
        }
      } catch {}
      const rooms = await Promise.all(codes.map(async code => {
        try {
          const state = await call("/" + code);
          const times = state.scenes.map(scene => scene.created);
          return { code, created: Math.min(...times), active: Math.max(...times),
            practice: state.practice === true || storage.get("practice:" + code) === "1" || state.scenes[0]?.text.startsWith("PRACTICE TABLE") };
        } catch (error) {
          if (error.status === 404) storage.remove("host:" + code);
          return null;
        }
      }));
      return rooms.filter(Boolean).sort((a, b) => b.active - a.active);
    },
    postScene: (code, text, id) => post(code, "scene", { text, id }),
    saveParty: (code, party) => post(code, "party", { party }),
    async closeRoom(code) {
      await post(code, "close", {});
      storage.remove("host:" + code);
    },
    advise: (code, character, question = "", spent = [], table = "") => post(code, "advise", { character, question, spent, table }, false),
    setResources: (code, character, state) => post(code, "resources", { character, state }, false),
    journal: code => call("/" + code + "/journal"),
    saveJournal: (code, data) => post(code, "journal", { data }),
    map: code => call("/" + code + "/map"),
    moveToken: (code, key, x, y) => post(code, "map", { key, x: x ?? null, y: y ?? null }),
    resetMap: code => post(code, "map", { reset: true }),
    saveTerrain: (code, terrain) => post(code, "map", { terrain }),
    carryLight: (code, key, light) => post(code, "map", { key, light }),
    here: (code, character) => post(code, "here", { character, phone: phoneId() }, false),
    whisperSend: (code, character, text) => post(code, "whisper", { character, text }),
    moodTap: (code, kind) => post(code, "mood", { kind }, false),
    spectate: (code, name) => post(code, "spectate", { name }, false),
    cheer: (code, character, kind) => post(code, "cheer", { character, kind }, false),
    deleteScene: (code, id) => post(code, "scene", { id, delete: true }),
    // Player actions: anyone at the table posts one; the phone that posted it,
    // or the host, changes or removes it.
    postAction: (code, character, text) => post(code, "action", { character, text }, false),
    editAction: (code, id, text) => post(code, "action", { id, text }),
    deleteAction: (code, id) => post(code, "action", { id, delete: true }),
    setHp: (code, character, { hp, max, temp, ac }) => post(code, "hp", { character, hp, max, temp, ac }, false),
    adjustHp: (code, character, change) => post(code, "hp-adjust", { character, change }, false),
    combatSet: (code, combat) => post(code, "combat", combat),
    combatEnd: code => post(code, "combat", { end: true }),
    combatEnemies: (code, enemies) => post(code, "combat", { enemies, enemiesOnly: true }),
    combatPassTurn: (code, character) => post(code, "pass-turn", { character }, false),
    combatSitOut: (code, character, out) => post(code, "combat", { sitOut: { character, out: Boolean(out) } }),
    // The DM's Claude asks: "enemies" (stat blocks from a description) or "dm" (the assistant).
    dmAsk: (code, mode, prompt, table = "", notes = "") => post(code, "advise", { mode, prompt, table, notes }),
    combatInitiative: (code, character, value) => post(code, "initiative", { character, value }, false)
  };
}

function hostedBackend({ url, anonKey }) {
  // Kept apart from the UFC app's session (same origin on GitHub Pages) so
  // refreshing one never signs the other out.
  const SESSION_KEY = "dnd_sb_session";
  let session = null;
  try { session = JSON.parse(storage.get(SESSION_KEY) ?? "null"); } catch {}
  let refreshing;
  let roomVersion = 9;
  let beatPlain = false; // the database has no rules-version heartbeat yet (migration 0040)

  function save(raw) {
    session = raw ? {
      access_token: raw.access_token,
      refresh_token: raw.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + Number(raw.expires_in ?? 3600),
      email: raw.user?.email ?? session?.email ?? ""
    } : null;
    if (session) storage.set(SESSION_KEY, JSON.stringify(session));
    else storage.remove(SESSION_KEY);
  }

  async function auth(path, body) {
    const { response, data } = await timedFetch(url + "/auth/v1/" + path, {
      method: "POST",
      headers: { apikey: anonKey, "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!response.ok) throw failure(data?.msg || data?.error_description || data?.message, response.status);
    return data;
  }

  async function token() {
    if (!session) throw failure("Sign in to continue.", 401);
    if (session.expires_at > Date.now() / 1000 + 60) return session.access_token;
    refreshing ??= auth("token?grant_type=refresh_token", { refresh_token: session.refresh_token })
      .then(save)
      .catch(error => {
        // A refresh that timed out (408) says nothing about the sign-in: keep
        // it, and let the next refresh try again.
        const rejected = error.status >= 400 && error.status < 500 && error.status !== 408;
        if (rejected) save(null);
        throw failure(rejected ? "Your sign-in expired. Sign in again." : "Couldn't reach the server. Try again.", rejected ? 401 : 503);
      })
      .finally(() => { refreshing = undefined; });
    await refreshing;
    return session.access_token;
  }

  async function rpc(name, args = {}, ms = TIMEOUTS.read) {
    const { response, data } = await timedFetch(url + "/rest/v1/rpc/" + name, {
      method: "POST",
      cache: "no-store",
      headers: { apikey: anonKey, Authorization: "Bearer " + await token(), "content-type": "application/json" },
      body: JSON.stringify(args)
    }, ms);
    if (!response.ok) {
      if (response.status === 401) save(null);
      throw failure(response.status === 401 ? "Sign in to continue." : data?.message, response.status);
    }
    return data;
  }

  return {
    hosted: true,
    user: () => session && { email: session.email },
    sendCode: email => auth("otp", { email, create_user: true }),
    async verifyCode(email, code) {
      save({ ...await auth("verify", { type: "email", email, token: code }) });
    },
    async signOut() {
      const access = session?.access_token;
      save(null);
      if (access) fetch(url + "/auth/v1/logout", { method: "POST", headers: { apikey: anonKey, Authorization: "Bearer " + access } }).catch(() => {});
    },
    createRoom: (party, recap) => rpc("dnd_create_room", { p_party: party, p_recap: recap }),
    // dnd_room_v3 adds combat (supabase/migrations/0004). Until that migration
    // runs, fall back to dnd_room_v2 and combat stays unavailable.
    // Newest room function first: v9 adds the stands and chants (0049), v8 adds whispers and the mood meter (0033), v7 says whether it's a practice table or a New game (0029), v6 adds who's at the table (0015), v5 party resources (0007), v4 party HP (0006), v3
    // combat (0004). Until a migration runs, fall back to the one before.
    async room(code) {
      while (roomVersion > 2) {
        try {
          const data = await rpc("dnd_room_v" + roomVersion, { p_code: code }, TIMEOUTS.poll);
          return { ...data, hpUnavailable: roomVersion < 4 };
        } catch (error) {
          if (!/could not find the function/i.test(error.message)) throw error;
          roomVersion -= 1;
        }
      }
      return { ...await rpc("dnd_room_v2", { p_code: code }, TIMEOUTS.poll), combatUnavailable: true, hpUnavailable: true };
    },
    setHp: (code, character, { hp, max, temp, ac }) => rpc("dnd_hp_set", { p_code: code, p_character: character, p_hp: hp, p_max: max, p_temp: temp ?? 0, p_ac: ac ?? null }),
    adjustHp: (code, character, change) => rpc("dnd_hp_adjust", { p_code: code, p_character: character, p_change: change }),
    setResources: (code, character, state) => rpc("dnd_resources_set", { p_code: code, p_character: character, p_state: state }),
    // The journal (quests and NPCs). Null until supabase/migrations/0025 runs.
    async journal(code) {
      try { return await rpc("dnd_journal_get", { p_code: code }); }
      catch (error) { if (/could not find the function/i.test(error.message)) return null; throw error; }
    },
    saveJournal: (code, data) => rpc("dnd_journal_save", { p_code: code, p_data: data }),
    // The AI DM's autopilot, kept with the table (host only, migration 0034):
    // its switches, adventure notes, the last DM turn ("mark") and the lease
    // that says which screen (or the server) drives it. Null until it runs.
    async autopilotGet(code) {
      try { return await rpc("dnd_autopilot_get", { p_code: code }); }
      catch (error) { if (/could not find the function/i.test(error.message)) return null; throw error; }
    },
    autopilotSave: (code, settings) => rpc("dnd_autopilot_save", { p_code: code, p_settings: settings }),
    autopilotMark: (code, mark) => rpc("dnd_autopilot_mark", { p_code: code, p_mark: mark }),
    // The heartbeat also says which combat rules this tab runs (migration
    // 0040); before that migration, the plain heartbeat.
    async autopilotBeat(code, screen, drive, rules) {
      if (rules && !beatPlain) {
        try { return await rpc("dnd_autopilot_beat", { p_code: code, p_screen: screen, p_drive: Boolean(drive), p_rules: rules }); }
        catch (error) { if (!/could not find the function/i.test(error.message)) throw error; beatPlain = true; }
      }
      try { return await rpc("dnd_autopilot_beat", { p_code: code, p_screen: screen, p_drive: Boolean(drive) }); }
      catch (error) { if (/could not find the function/i.test(error.message)) return null; throw error; }
    },
    // What the fight has used up (Shield, reactions, legendary and lair
    // actions), shared with the server's autopilot (migration 0040). Saved
    // only while this screen drives; null before that migration.
    async autopilotUsed(code, screen, used) {
      try { return await rpc("dnd_autopilot_used", { p_code: code, p_screen: screen, p_used: used }); }
      catch (error) { if (/could not find the function/i.test(error.message)) return null; throw error; }
    },
    // The battle map. Null until supabase/migrations/0027 runs.
    async map(code) {
      try { return await rpc("dnd_map_get", { p_code: code }); }
      catch (error) { if (/could not find the function/i.test(error.message)) return null; throw error; }
    },
    moveToken: (code, key, x, y) => rpc("dnd_map_move", { p_code: code, p_key: key, p_x: x ?? null, p_y: y ?? null }),
    resetMap: code => rpc("dnd_map_reset", { p_code: code }),
    saveTerrain: (code, terrain) => rpc("dnd_map_terrain", { p_code: code, p_terrain: terrain }),
    // Who carries a light (migration 0055).
    carryLight: (code, key, light) => rpc("dnd_map_light", { p_code: code, p_key: key, p_light: light }),
    mapLayout: (code, terrain, tokens) => rpc("dnd_map_layout", { p_code: code, p_terrain: terrain, p_tokens: tokens }),
    // What this table's Claude calls and voice clips have used (host only).
    // Null until supabase/migrations/0026 runs.
    async costs(code) {
      try { return await rpc("dnd_costs", { p_code: code }); }
      catch (error) { if (/could not find the function/i.test(error.message)) return null; throw error; }
    },
    here: (code, character) => rpc("dnd_here", { p_code: code, p_character: character }),
    whisperSend: (code, character, text) => rpc("dnd_whisper_send", { p_code: code, p_character: character, p_text: text }),
    moodTap: (code, kind) => rpc("dnd_mood_tap", { p_code: code, p_kind: kind }),
    // A seat in the stands and a chant for a hero (migration 0049). Null
    // before that migration, so the stands bar hides itself.
    async spectate(code, name) {
      try { return await rpc("dnd_spectate", { p_code: code, p_name: name }); }
      catch (error) { if (/could not find the function/i.test(error.message)) return null; throw error; }
    },
    cheer: (code, character, kind) => rpc("dnd_cheer", { p_code: code, p_character: character, p_kind: kind }),
    encounterGet: code => rpc("dnd_encounter_get", { p_code: code }),
    encounterSave: (code, enemies) => rpc("dnd_encounter_save", { p_code: code, p_enemies: enemies }),
    // Saves only over the copy this phone read (seen); false when the table's
    // copy has changed since (migration 0056). Before it, saves as it always did.
    async encounterSwap(code, enemies, seen) {
      try { return await rpc("dnd_encounter_swap", { p_code: code, p_enemies: enemies, p_seen: seen }); }
      catch (error) {
        if (!/could not find the function/i.test(error.message)) throw error;
        await rpc("dnd_encounter_save", { p_code: code, p_enemies: enemies });
        return true;
      }
    },
    combatSet: (code, { round, turn, enemies, reset }) => rpc("dnd_combat_set", { p_code: code, p_round: round, p_turn: turn ?? null, p_enemies: enemies, p_reset: Boolean(reset) }),
    combatEnd: code => rpc("dnd_combat_end", { p_code: code }),
    combatEnemies: (code, enemies) => rpc("dnd_combat_enemies", { p_code: code, p_enemies: enemies }),
    deleteScene: (code, id) => rpc("dnd_delete_scene", { p_code: code, p_id: id }),
    editAction: (code, id, text) => rpc("dnd_edit_action", { p_code: code, p_id: id, p_text: text }),
    deleteAction: (code, id) => rpc("dnd_delete_action", { p_code: code, p_id: id }),
    combatInitiative: (code, character, value) => rpc("dnd_combat_initiative", { p_code: code, p_character: character, p_value: value }),
    combatPassTurn: (code, character) => rpc("dnd_combat_pass_turn", { p_code: code, p_character: character }),
    // Sit a character out of this fight, or bring them back (migration 0018).
    combatSitOut: (code, character, out) => rpc("dnd_combat_sit_out", { p_code: code, p_character: character, p_out: Boolean(out) }),
    // Who can start tables (migration 0010). Before it runs, everyone can.
    async canStartTables() {
      try {
        return await rpc("dnd_is_host");
      } catch (error) {
        if (/could not find the function/i.test(error.message)) return true;
        throw error;
      }
    },
    hostList: () => rpc("dnd_host_list"),
    addHost: email => rpc("dnd_add_host", { p_email: email }),
    removeHost: email => rpc("dnd_remove_host", { p_email: email }),
    // A post also wakes the server's autopilot when the table is due
    // (migration 0037), so the DM's turn doesn't wait for its next sweep.
    async postAction(code, character, text) {
      const out = await rpc("dnd_post_action", { p_code: code, p_character: character, p_text: text });
      rpc("dnd_ap_nudge", { p_code: code }).catch(() => {});
      return out;
    },
    myRooms: () => rpc("dnd_my_rooms"),
    postScene: (code, text, id) => rpc("dnd_post_scene", { p_code: code, p_text: text, p_id: id ?? null }),
    saveParty: (code, party) => rpc("dnd_save_party", { p_code: code, p_party: party }),
    closeRoom: code => rpc("dnd_end_table_v2", { p_code: code, p_save_history: false }),
    endTable: (code, saveHistory) => rpc("dnd_end_table_v2", { p_code: code, p_save_history: saveHistory }),
    // Keep the table open past the 3-day idle limit (host only, migration 0030).
    keepOpen: (code, keep) => rpc("dnd_room_keep", { p_code: code, p_keep: keep }),
    history: code => rpc("dnd_history", { p_code: code }),
    // Every DM update and player action this session (the room read keeps the
    // latest 30 and 40). Null until supabase/migrations/0020 runs.
    async sessionLog(code) {
      try { return await rpc("dnd_session_log", { p_code: code }); }
      catch (error) { if (/could not find the function/i.test(error.message)) return null; throw error; }
    },
    saveHistory: (code, text) => rpc("dnd_save_history", { p_code: code, p_history: text }),
    async dmAsk(code, mode, prompt, table = "", notes = "") {
      const { response, data } = await timedFetch(url + "/functions/v1/dnd-advise", {
        method: "POST",
        headers: { apikey: anonKey, Authorization: "Bearer " + await token(), "content-type": "application/json" },
        body: JSON.stringify({ code, mode, prompt, table, notes })
      }, TIMEOUTS.claude);
      if (!response.ok) throw failure(data?.error ?? data?.message, response.status);
      return data;
    },
    // A chapter's picture for the campaign storybook (the dnd-storybook-art
    // edge function, host only): { enabled, image } with image a base64 JPEG
    // or null. paint false only looks for a kept picture (free); paint true
    // paints a new one, which fails with 503 while pictures are off.
    // sign: chapterSign of the chapter the book shows (src/storybook.js).
    async storyArt(code, chapter, sign, paint = false) {
      const { response, data } = await timedFetch(url + "/functions/v1/dnd-storybook-art", {
        method: "POST",
        headers: { apikey: anonKey, Authorization: "Bearer " + await token(), "content-type": "application/json" },
        body: JSON.stringify({ code, chapter, sign, paint })
      }, TIMEOUTS.art);
      if (!response.ok) throw failure(data?.error ?? data?.message, response.status);
      return data;
    },
    // A DM update read aloud in a natural voice (the dnd-voice edge function):
    // an mp3 Blob. scene null: the voice's preview line. Fails with status
    // 503 while the server has no voice key.
    async voice(code, scene, voice) {
      const { response, data } = await timedFetch(url + "/functions/v1/dnd-voice", {
        method: "POST",
        headers: { apikey: anonKey, Authorization: "Bearer " + await token(), "content-type": "application/json" },
        body: JSON.stringify(scene === null ? { code, voice, sample: true } : { code, scene, voice })
      }, TIMEOUTS.voice, response => response.ok ? response.blob() : readJson(response));
      if (!response.ok) throw failure(data?.error ?? data?.message, response.status);
      return data;
    },
    // A side quest between game nights (dnd-advise, mode "sidequest"): step
    // "get" reads this week's quest (free), "start" opens it, "choose" plays
    // the next scene, "post" claims the finished quest for the table once for
    // all devices (won: true when this caller should post it) and "unpost"
    // gives that claim back. Returns { quest, next } (next: when next week's
    // opens).
    async sideQuest(code, character, step, choice = "", journal = "") {
      const { response, data } = await timedFetch(url + "/functions/v1/dnd-advise", {
        method: "POST",
        headers: { apikey: anonKey, Authorization: "Bearer " + await token(), "content-type": "application/json" },
        body: JSON.stringify({ code, mode: "sidequest", character, step, choice, journal })
      }, ["get", "post", "unpost"].includes(step) ? TIMEOUTS.read : TIMEOUTS.claude);
      if (!response.ok) throw failure(data?.error ?? data?.message, response.status);
      return data;
    },
    async advise(code, character, question = "", spent = [], table = "") {
      const { response, data } = await timedFetch(url + "/functions/v1/dnd-advise", {
        method: "POST",
        headers: { apikey: anonKey, Authorization: "Bearer " + await token(), "content-type": "application/json" },
        body: JSON.stringify({ code, character, question, spent, table })
      }, TIMEOUTS.claude);
      if (!response.ok) throw failure(data?.error ?? data?.message, response.status);
      return data;
    }
  };
}

export const backend = SUPABASE ? hostedBackend(SUPABASE) : localBackend();
