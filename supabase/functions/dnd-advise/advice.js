// Claude suggestions: the prompt, request body, and answer parsing. Shared by
// the local server (src/worker.js) and the Supabase edge function
// (supabase/functions/dnd-advise/advice.js is a byte-for-byte copy; npm test
// checks they match). Raw HTTP rather than the SDK: the project installs no
// dependencies and both runtimes ship single files.

export const CLAUDE_MODEL = "claude-sonnet-5-5";
export const CLAUDE_URL = "https://api.anthropic.com/v1/messages";

export const adviceSchema = {
  type: "object",
  additionalProperties: false,
  required: ["answer", "big_picture", "situation", "options", "ask_dm"],
  properties: {
    answer: { type: "string" },
    big_picture: { type: "string" },
    situation: { type: "string" },
    options: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["action", "why", "explain", "declare"],
        properties: {
          action: { type: "string" },
          why: { type: "string" },
          explain: { type: "string" },
          declare: { type: "string" }
        }
      }
    },
    ask_dm: { type: "string" }
  }
};

export const adviceSystem = [
  "You help a player at an in-person Dungeons & Dragons table decide what their character could do next.",
  "First read the story, not just the last line. From the campaign history and everything the DM has said this session, work out the bigger picture the DM is building: the party's objective, the threats and mysteries in play, what NPCs seem to want, clues and foreshadowing the DM has planted, unresolved threads, and where the story seems to be heading. Connect the latest update to that picture.",
  "Then give exactly three options that respond to the latest DM update and, where it fits, move the party toward the bigger picture: following a lead, using a planted clue, protecting the objective, or testing a theory. Prefer options that a thoughtful player who remembered the whole story would think of.",
  "big_picture is one or two short sentences on what the DM seems to be building toward right now. Present theories as possibilities (\"maybe\", \"seems\"), never as facts the DM has not revealed, and do not spoil or decide secrets.",
  "The player reads your answer on a phone mid-game, so be brief and concrete. For each option: action is a short title (one sentence); why is one short sentence on why it fits the story; explain says how the move works in plain words for someone new to D&D (whether it uses the action, bonus action, reaction, or movement; range or area; who rolls what, such as an attack roll or the target's saving throw; and any cost, uses, or concentration), in one or two sentences, from the sheet line and standard 5th edition rules, adding \"check with the DM\" where the table's version may differ; declare is how the player would announce it at the table, one sentence in third person present tense starting with the character's name (for example \"The White Wizard casts Bless on Logan, Dum Dum, and Arcturus.\"), with no outcome.",
  "If the player asks a question, answer it directly in answer: two to four plain sentences that use the story, the sheet, and standard 5th edition rules, saying where the DM's ruling decides it. Then make the three options fit the question. If there is no question, answer is an empty string.",
  "Never recommend anything listed under SPENT: the character has no uses or spell slots left for it until a rest.",
  "TABLE STATE comes from the app and is current: the round and whose turn it is, this character's HP, AC, conditions, and what is left of their spell slots and limited uses, the party's HP, and the enemies. When it is this character's turn in a fight, make the three options things to do this turn (action, bonus action, movement), weighing their HP, conditions, and what they have left, and protecting allies who are low. Enemy HP and AC are hidden: never guess numbers; Bloodied means about half or less.",
  "Only recommend abilities listed under READY on the character's sheet, or ordinary actions any adventurer could attempt (move, hide, help, talk, search, shove). Never recommend anything listed under UNCONFIRMED; if one looks relevant, put it in ask_dm as something to confirm with the DM.",
  "Do not invent spell slots, uses, items, or rules. When an ability has a cost or limit, mention checking it. Never state outcomes, damage, or success; the DM decides those.",
  "situation is a 2-4 word label such as \"Combat\" or \"Talking to the bartender\". ask_dm is one question the player could ask the DM, ideally one that would clarify the bigger picture or the immediate options.",
  "The DM updates are speech-to-text transcripts and may contain recognition errors or fragments; read them charitably and in context. A long session may begin with a recap of its earlier part, written from the transcript; treat it as what happened, and the lines after it as the newest.",
  "An update starting \"🔒 To:\" was told only to the characters it names (the party is split up). Those characters know it; the others are elsewhere and don't, unless they've regrouped.",
  "Player actions are what the players said their characters are doing; the DM has not necessarily resolved them. Build on what this character already declared instead of repeating it, and account for what the others are doing.",
  "The campaign history is the group's own notes and may mention stats or abilities; those never count as available unless the character's sheet lists them as READY."
].join("\n");

// character.spent (optional): "Fireball: no 3rd-level or higher spell slot
// left" lines from the player's phone. Those abilities leave READY and are
// listed as spent until a rest.
export function sheetText(character) {
  const lines = String(character.moves ?? "").split("\n").map(line => line.trim()).filter(Boolean);
  const body = line => line.includes("|") ? line.slice(line.indexOf("|") + 1).trim() : line;
  const spent = (Array.isArray(character.spent) ? character.spent : []).map(String);
  const spentNames = spent.map(item => item.split(":")[0].trim().toLowerCase()).filter(Boolean);
  // Takes spent abilities out of a line, even one that lists several
  // ("Bless, Spiritual Weapon, Spirit Guardians"); null if none are left.
  const withoutSpent = text => {
    const [list, ...rest] = text.split(" — ");
    const names = list.split(/,\s*/).map(name => name.trim()).filter(Boolean);
    const left = names.filter(name => !spentNames.includes(name.toLowerCase()));
    if (!names.length || left.length === names.length) return text;
    return left.length ? [left.join(", "), ...rest].join(" — ") : null;
  };
  const ready = lines.filter(line => !/^check\s*\|/i.test(line)).map(line => withoutSpent(body(line))).filter(Boolean).map(text => "- " + text);
  const check = lines.filter(line => /^check\s*\|/i.test(line)).map(line => "- " + body(line));
  return [
    "Character: " + character.name + (character.role ? " (" + character.role + ")" : ""),
    "READY abilities:\n" + (ready.join("\n") || "- none recorded"),
    ...(spent.length ? ["SPENT right now, out of uses until a rest (do not recommend):\n" + spent.map(item => "- " + item).join("\n")] : []),
    "UNCONFIRMED abilities (do not recommend):\n" + (check.join("\n") || "- none")
  ].join("\n\n");
}

// "🔒 To: The White Wizard" on an update's first line: only those characters
// heard it (the app's split-party updates; src/encounter.js reads the same).
export function sceneHeardBy(text, name) {
  const value = String(text ?? "");
  if (!value.startsWith("🔒 To: ")) return true;
  const plain = entry => String(entry ?? "").trim().toLowerCase().replace(/^the\s+/, "");
  const end = value.indexOf("\n");
  return value.slice("🔒 To: ".length, end < 0 ? undefined : end).split(",").some(entry => plain(entry) === plain(name));
}

// Keeps the most recent updates that fit, oldest first, so a long session
// still sends hours of narration.
export const SESSION_CHARS = 30000;
export function sessionWindow(scenes) {
  const kept = [];
  let total = 0;
  for (const scene of [...scenes].reverse()) {
    total += scene.text.length + 3;
    if (kept.length && total > SESSION_CHARS) break;
    kept.unshift(scene);
  }
  return kept;
}

// scenes: this table's DM updates, oldest to newest (the whole session),
// each { text, created? (ms) }. actions: what players said their characters
// do, each { name, text, created (ms) }, woven in by time. history: the
// campaign's notes so far (may be empty). The history and the session so far
// come first with cache breakpoints, so every character asking about the same
// moment reuses them; only the sheet, latest update, and newest actions vary.
// table (optional): a short TABLE STATE snapshot from the player's phone.
// recap (optional): { text, uptoAt } from the running recap; the session
// block then carries only what happened after it.
export function claudeRequest(apiKey, character, scenes, history = "", actions = [], question = "", table = "", recap = null) {
  const after = sinceRecap(scenes, actions, recap);
  const session = sessionWindow(after.scenes);
  // A split party: the latest update is the newest one this character heard
  // (one starting "🔒 To:" went only to the characters it names), found in
  // the whole session, and none at all if they haven't heard one yet.
  const latest = [...scenes].reverse().find(scene => sceneHeardBy(scene.text, character.name)) ?? null;
  const earlier = session.filter(scene => scene !== latest);
  const latestAt = Number(latest?.created ?? Infinity);
  // Actions before the first update kept here are left out only when older
  // updates were trimmed; after a recap, everything after its cutoff counts.
  const trimmed = session.length < after.scenes.length;
  const firstAt = trimmed ? Number(earlier[0]?.created ?? session[0]?.created ?? -Infinity) : -Infinity;
  const timeline = [
    ...earlier.map(scene => ({ at: Number(scene.created ?? 0), line: "DM: " + scene.text })),
    ...after.actions.filter(action => action.created < latestAt && action.created >= firstAt)
      .map(action => ({ at: action.created, line: action.name + " (player): " + action.text }))
  ].sort((a, b) => a.at - b.at);
  const newest = toldActions(actions).filter(action => action.created >= latestAt);
  const content = [];
  if (history.trim()) {
    content.push({
      type: "text",
      text: "CAMPAIGN HISTORY (the group's notes on earlier sessions, oldest first):\n\n" + history.trim(),
      cache_control: { type: "ephemeral", ttl: "1h" }
    });
  }
  if (after.recap) content.push(recapBlock(after.recap));
  if (timeline.length) {
    content.push({
      type: "text",
      text: (after.recap ? "THIS SESSION SINCE THAT RECAP" : "THIS SESSION SO FAR") + " (DM updates and what players said their characters did, oldest first" + (session.length < after.scenes.length ? "; the earliest were trimmed" : "") + "):\n" + timeline.map(entry => "- " + entry.line).join("\n"),
      cache_control: { type: "ephemeral" }
    });
  }
  content.push({ type: "text", text: sheetText(character) + "\n\nLATEST DM UPDATE:\n" + (latest?.text ?? "(none yet)")
    + (newest.length ? "\n\nPLAYER ACTIONS SINCE THAT UPDATE (declared, not yet resolved by the DM):\n" + newest.map(action => "- " + action.name + ": " + action.text).join("\n") : "")
    + (String(table).trim() ? "\n\nTABLE STATE (from the app, right now):\n" + String(table).trim().slice(0, 2000) : "")
    + (question.trim() ? "\n\nTHE PLAYER'S QUESTION:\n" + question.trim().slice(0, 300) : "") });
  return {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2026-10-21",
      "anthropic-beta": "server-side-fallback-2026-07-01"
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 8000,
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: adviceSchema } },
      system: adviceSystem,
      messages: [{ role: "user", content }]
    })
  };
}

export class AdviceError extends Error {}

// Returns { answer, bigPicture, situation, options: [{action, why, explain,
// declare}] (three), question } or throws
// AdviceError with a message fit to show a player.
export async function readAdvice(response, onUsage = () => {}) {
  if (!response.ok) {
    console.error("Claude request failed", response.status, (await response.text()).slice(0, 300));
    throw new AdviceError(response.status === 429 ? "Claude is busy. Try again in a moment." : "Claude could not answer. Use the suggestions above.");
  }
  const message = await response.json();
  onUsage(usageOf(message));
  if (message.stop_reason === "refusal") throw new AdviceError("Claude declined this one. Use the suggestions above.");
  if (message.stop_reason === "max_tokens") throw new AdviceError("Claude ran long. Try again.");
  let advice;
  try {
    advice = JSON.parse(message.content.find(block => block.type === "text")?.text ?? "");
  } catch {
    throw new AdviceError("Claude's answer was unreadable. Try again.");
  }
  return {
    answer: String(advice.answer ?? "").slice(0, 1200),
    bigPicture: String(advice.big_picture ?? "").slice(0, 400),
    situation: String(advice.situation).slice(0, 80),
    options: advice.options.slice(0, 3).map(option => ({
      action: String(option.action).slice(0, 400),
      why: String(option.why).slice(0, 300),
      explain: String(option.explain ?? "").slice(0, 500),
      declare: String(option.declare ?? "").slice(0, 300)
    })),
    question: String(advice.ask_dm).slice(0, 300)
  };
}

// ── For the DM: enemies built from a description, and a DM assistant ──────
// Both are host-only (the edge function and the local server check) and use
// the same story context as a player's ask: the campaign history and this
// session, cached the same way.

export const enemySchema = {
  type: "object",
  additionalProperties: false,
  required: ["enemies", "note"],
  properties: {
    enemies: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "count", "cr", "ac", "hp", "init", "speed", "saves", "attacks", "routine", "legendary", "lair", "phase", "abilities"],
        properties: {
          name: { type: "string" },
          count: { type: "integer" },
          cr: { type: "string" },
          ac: { type: "integer" },
          hp: { type: "string" },
          init: { type: "integer" },
          speed: { type: "integer" },
          saves: { type: "array", items: { type: "integer" } },
          attacks: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "hit", "damage", "extra_damage", "extra_type", "save", "dc", "effect", "recharge"],
              properties: {
                name: { type: "string" },
                hit: { type: "integer" },
                damage: { type: "string" },
                extra_damage: { type: "string" },
                extra_type: { type: "string" },
                save: { type: "string" },
                dc: { type: "integer" },
                effect: { type: "string" },
                recharge: { type: "integer" }
              }
            }
          },
          routine: { type: "array", items: { type: "integer" } },
          legendary: { type: "integer" },
          lair: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "save", "dc", "damage", "damage_type", "effect"],
              properties: { name: { type: "string" }, save: { type: "string" }, dc: { type: "integer" }, damage: { type: "string" }, damage_type: { type: "string" }, effect: { type: "string" } }
            }
          },
          phase: { type: "string" },
          abilities: { type: "string" }
        }
      }
    },
    note: { type: "string" }
  }
};

export const enemySystem = [
  "You build enemy stat blocks for the DM of an in-person Dungeons & Dragons 5th edition game. The DM describes the enemies they want; you return stat blocks the DM's app can run.",
  "Fit them to the story so far: names, flavor and abilities should belong to the scene the DM is running. Balance them for the party in PARTY (their levels and size) and the difficulty the DM asks for (default: a fair fight). Use standard 5th edition math for the challenge rating you choose: AC, HP, attack bonus, damage per round and save DCs in line with that CR.",
  "name is what the DM's tracker shows (\"Masked Croupier\"); the app numbers copies. count is how many of this enemy (1 to 12; what the DM asked for, or a sensible number). cr is the challenge rating as a string (\"1/2\", \"5\"). hp is dice like \"11d8+22\". init is the Dexterity modifier. saves is exactly six integers: Str, Dex, Con, Int, Wis, Cha save bonuses.",
  "attacks: at most three. name is short; put \"(×2)\" in the name when the enemy makes that attack twice in a turn (\"Brass Rake (×2)\"). hit is the to-hit bonus; damage is dice like \"1d10+4\". When a hit also does something, fill extra_damage and extra_type (\"2d6\", \"fire\") and/or save, dc and effect (\"Str\", 14, \"pulled 10 ft toward it\"); otherwise leave them as empty strings and dc 0. routine is the indexes of the attacks one turn uses (usually [0]; [0, 1] for claws and a bite). A spell that calls for a saving throw instead of an attack roll is an attack too: hit 0, damage \"0\", its damage in extra_damage and extra_type, and save, dc and effect filled (\"Dex\", 15, \"half on a success\"); the app has the target save. recharge is 0, except on such a spell that comes back on a d6 (a breath weapon: 5 for \"recharge 5–6\"); the app uses it whenever it's ready. legendary is 0 for most enemies; give a boss (a solo or leader, CR near or above the party's level) 1 to 3 legendary actions, each one extra attack from its first attack at the end of another creature's turn. lair is empty for most; a boss fought in its own lair gets one to three lair effects (one a round, at initiative 20), each a saving throw: name, save, dc, damage dice or an empty string, damage_type, and effect. phase is an empty string for most; for a boss, one short sentence on how it changes the first time it drops to half HP (\"the mirrors shatter and she fights in a frenzy\"); its recharge moves come back then.",
  "abilities is two to four short plain sentences: multiattack, special moves with their saves and recharge, resistances and immunities, and one line of tactics (how they fight, when they flee). Write everything in your own words.",
  "At most four different enemies. note is one sentence to the DM: how hard the fight should be for this party and one way to make it more interesting.",
  "The DM updates are speech-to-text transcripts and may contain recognition errors; read them charitably. A long session may begin with a recap of its earlier part, written from the transcript; treat it as what happened, and the lines after it as the newest."
].join("\n");

export const dmSchema = {
  type: "object",
  additionalProperties: false,
  required: ["answer", "ideas"],
  properties: {
    answer: { type: "string" },
    ideas: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "detail", "line"],
        properties: { title: { type: "string" }, detail: { type: "string" }, line: { type: "string" } }
      }
    }
  }
};

export const dmSystem = [
  "You help the Dungeon Master of an in-person Dungeons & Dragons 5th edition game, mid-session, from their phone. The players cannot see your answer.",
  "Read the campaign history and the whole session first: the party's objective, the threats and mysteries, what NPCs want, threads left open, and what the players have been doing. Everything you suggest should fit that story and build on it.",
  "The DM may ask for a twist, an NPC (a name, a look, a voice, what they want), a description of a place or moment, what enemies would do now (their tactics given TABLE STATE), a ruling, or anything else. Answer what they asked.",
  "answer is two to four short sentences that answer the DM directly. ideas are up to three options: title is a few words; detail is one or two sentences on how it plays and why it fits; line is something the DM could read or post to the table as is (narration in second person plural or an NPC's words), or an empty string when there's nothing to read out.",
  "Never decide for the players or spend their resources. Leave rolls and outcomes to the table. Keep secrets the DM has not revealed out of any line meant for the players.",
  "TABLE STATE comes from the DM's app: the round and turn, the party's HP and conditions, and the enemies with their real HP. Use it for tactics and pacing.",
  "The DM updates are speech-to-text transcripts and may contain recognition errors or fragments; read them charitably and in context. A long session may begin with a recap of its earlier part, written from the transcript; treat it as what happened, and the lines after it as the newest."
].join("\n");

// ── Starting something new: an adventure from scratch, and a new character ──
// Host-only like the DM's other tools. The adventure comes back as secret
// notes for the AI DM (or the human DM) plus an opening to read out; the
// character as a sheet in the app's format.

export const adventureSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "pitch", "notes", "opening"],
  properties: { title: { type: "string" }, pitch: { type: "string" }, notes: { type: "string" }, opening: { type: "string" } }
};

export const adventureSystem = [
  "You write a ready-to-run adventure for the DM of an in-person Dungeons & Dragons 5th edition game. The DM (or the app's AI DM) will run it from your notes.",
  "Fit it to PARTY: their classes, levels, and how many they are. If the DM asks for a standalone story or a one-shot, make it self-contained. Otherwise build on the campaign history and the session so far: open threads, NPCs, and places the party knows.",
  "title is two to six words. pitch is one sentence the players can hear, with no secrets.",
  "notes is the secret plan, plain text under 2,800 characters, as short labelled lines: PREMISE; THREAT (who or what, what they want, how they go about it); SCENES (three to five, each with a place, what happens, and a check or choice with its DC); CLUES (what reveals the secret, and where it's found); NPCS (name, what they want, their manner); FIGHTS (at most two, with the enemies by kind and rough challenge rating, sized for the party); TWIST; ENDING (what success and failure look like).",
  "opening is the narration that starts the adventure, read aloud to the table: three to five vivid sentences in second person plural, ending on a clear invitation to act. Under 1,200 characters.",
  "Write everything in your own words: no published adventure's plot, names, or text.",
  "The DM updates are speech-to-text transcripts and may contain recognition errors; read them charitably. A long session may begin with a recap of its earlier part; treat it as what happened."
].join("\n");

export const characterSchema = {
  type: "object",
  additionalProperties: false,
  required: ["name", "role", "hp", "ac", "moves", "backstory"],
  properties: {
    name: { type: "string" },
    role: { type: "string" },
    hp: { type: "integer" },
    ac: { type: "integer" },
    moves: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "name", "detail"],
        properties: { kind: { type: "string", enum: ["combat", "danger", "explore", "social", "aid", "any"] }, name: { type: "string" }, detail: { type: "string" } }
      }
    },
    backstory: { type: "string" }
  }
};

export const characterSystem = [
  "You build a player character for an in-person Dungeons & Dragons 5th edition game from the DM's concept, as a sheet the DM's app can use.",
  "Use standard 5th edition rules: a class, subclass, ancestry, and features a typical table allows, legal for the level asked (default: the level of the characters in PARTY). Use the standard array plus ancestry bonuses and typical choices for the concept, then derive proficiency bonus, AC, hit points (average per level), attack bonuses, and spell save DC from them.",
  "name is a fitting name that no one in PARTY already has. role is one line like \"Halfling Thief rogue · Level 10 · AC 15\", adding \" · spell DC 15, +7\" for a spellcaster. hp is the maximum hit points; ac is the armor class.",
  "moves lists everything the character uses at the table, one entry each: kind is combat, danger, explore, social, aid, or any (when it's used); name is the ability, or a few related spells joined by commas; detail is one plain sentence with what the table needs: to-hit and damage dice, save and DC, range, action or bonus action, uses and when they come back, concentration. Include the main attacks, class and subclass features, spells grouped by use, proficient skills with their bonuses (\"Stealth, Perception — Proficient: +9, +5.\"), and senses. Twelve to twenty-five entries, each detail under 160 characters: the whole sheet must fit in 4,500 characters.",
  "backstory is two or three sentences the DM can use as hooks, tied to the campaign when it fits.",
  "Write every description in your own words."
].join("\n");

// A character levelled up from their current sheet: the host asks (after a
// milestone), reads the changes and the choices with the player, and applies
// the new sheet through the normal sheet save.
export const levelupSchema = {
  type: "object",
  additionalProperties: false,
  required: ["role", "hp", "ac", "proficiency", "slots", "moves", "changes", "choices"],
  properties: {
    role: { type: "string" },
    hp: { type: "integer" },
    ac: { type: "integer" },
    proficiency: { type: "integer" },
    slots: { type: "array", items: { type: "integer" } },
    moves: characterSchema.properties.moves,
    changes: { type: "array", items: { type: "string" } },
    choices: { type: "array", items: { type: "string" } }
  }
};

export const levelupSystem = [
  "You level up a player character in an in-person Dungeons & Dragons 5th edition game, from their sheet in LEVEL UP (the app's format: one ability per line, \"kind | name — detail\") to the level the DM asks for (default: one level up).",
  "Use standard 5th edition rules for their class and subclass: hit points (the class's fixed value per level plus the Constitution modifier), new class and subclass features at the levels they come, an Ability Score Improvement or feat at the levels that give one, more spell slots and spells known or prepared, and a higher proficiency bonus at levels 5, 9, 13 and 17 (update every attack bonus, save DC, skill and save bonus that uses it). Where the sheet's numbers already disagree with the rules, keep the table's numbers and change them only by what the new level adds.",
  "Where the rules give the player a choice (a feat or ability scores, new spells, a subclass, an invocation or a fighting style), pick what fits the character and how they've been played in the story, and list the main alternatives in choices: the player decides, and the DM edits the sheet if they choose differently. If the DM's request names a choice (\"take Fireball\"), use it.",
  "TABLE STATE holds the character's numbers as the table has them recorded (max HP, AC, ability scores, proficiency and other combat numbers): start from those, not from the sheet's text or the rules' defaults.",
  "role is the updated role line with the new level (\"Halfling Thief rogue · Level 11 · AC 15\"). hp is the new maximum hit points: the recorded max HP plus what the new levels add. ac is the armor class (the recorded AC unless a feature changes it). proficiency is the proficiency bonus at the new level (2 to 6). slots is nine integers, the character's spell slots of 1st to 9th level at the new level (all zeros for a character with no spell slots).",
  "moves is the whole updated sheet, one entry per line of the old sheet in the same order, with new lines added where they belong: kind is combat, danger, explore, social, aid, or any; name and detail as on the old sheet. Copy every line that doesn't change word for word (including items, gold and notes); change only what the new level changes. Lines whose kind was check stay as they were, with kind any and the same text. Keep the whole sheet under 4,500 characters.",
  "changes is up to ten short lines, each one change in plain words (\"+8 max HP (d10 average + Con)\", \"New: Evasion: no damage on a successful Dex save\", \"Proficiency +4 → +5: attacks +11, spell DC 18\"). choices is up to five lines, each the choice made and the alternatives (\"Feat at 12: War Caster; or +2 Wisdom, Resilient (Con), Lucky\"); empty when there are none.",
  "Write every description in your own words."
].join("\n");

// The session written up as a chapter for the campaign history: the host reads
// it over, edits it, and adds it (only from a campaign table).
export const chapterSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "summary", "threads", "people"],
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    threads: { type: "array", items: { type: "string" } },
    people: { type: "array", items: { type: "string" } }
  }
};

export const chapterSystem = [
  "You write up tonight's Dungeons & Dragons session as a chapter of the group's campaign history, so the next session (and the assistant that reads this history) can pick up where it ended.",
  "Use only THIS SESSION (and its recap, if there is one); the campaign history is there for names and context. Never invent events, outcomes, or motives; if a line is unclear, leave it out. Fix obvious speech-to-text errors in names using the party and the history.",
  "title is three to seven words. summary is the session in order as plain prose, 200 to 450 words, past tense, third person: where the party went, what they learned, who they met or fought, rolls and choices that decided something, who was hurt or knocked out, what they gained or spent, and where they ended. Mark anything only some characters saw (updates starting \"🔒 To:\") with who saw it.",
  "threads is up to six open threads, one short sentence each: unanswered questions, promises, enemies still out there, the party's next goal. people is up to eight NPCs or places that mattered tonight, each as \"Name: who or what, one short phrase\".",
  "Write in your own words, plainly; no headings inside the strings."
].join("\n");

// The story every DM ask carries: history and the session, cached.
function storyBlocks(scenes, history, actions, recap = null) {
  const after = sinceRecap(scenes, actions, recap);
  const session = sessionWindow(after.scenes);
  const firstAt = session.length < after.scenes.length ? Number(session[0]?.created ?? -Infinity) : -Infinity;
  const timeline = [
    ...session.map(scene => ({ at: Number(scene.created ?? 0), line: "DM: " + scene.text })),
    ...after.actions.filter(action => Number(action.created) >= firstAt).map(action => ({ at: Number(action.created), line: action.name + " (player): " + action.text }))
  ].sort((a, b) => a.at - b.at);
  const blocks = [];
  if (String(history).trim()) blocks.push({ type: "text", text: "CAMPAIGN HISTORY (the group's notes on earlier sessions, oldest first):\n\n" + String(history).trim(), cache_control: { type: "ephemeral", ttl: "1h" } });
  if (after.recap) blocks.push(recapBlock(after.recap));
  if (timeline.length) blocks.push(...sessionChunks((after.recap ? "THIS SESSION SINCE THAT RECAP" : "THIS SESSION SO FAR") + " (DM updates and what players said their characters did, oldest first):", timeline.map(entry => "- " + entry.line)));
  return blocks;
}

// The session in fixed chunks of SESSION_CHUNK lines, so a turn re-caches
// only what's new. A cache entry is found only at a block boundary: one
// growing block was a new block every turn, and the whole session was written
// to the cache again each time. Here every complete chunk keeps its exact
// text from turn to turn; the cache mark sits on the last complete one (the
// previous turn's mark is still a boundary, so everything up to it is read
// back), and the newest few lines ride along uncached. An hour, like the
// blocks before it, so a pause between turns doesn't expire it.
export const SESSION_CHUNK = 6;
export function sessionChunks(header, lines) {
  const whole = lines.length - lines.length % SESSION_CHUNK;
  const blocks = [];
  for (let start = 0; start < whole; start += SESSION_CHUNK) {
    blocks.push({ type: "text", text: (start ? "" : header + "\n") + lines.slice(start, start + SESSION_CHUNK).join("\n") });
  }
  if (blocks.length) blocks.at(-1).cache_control = { type: "ephemeral", ttl: "1h" };
  if (whole < lines.length) blocks.push({ type: "text", text: (whole ? "" : header + "\n") + lines.slice(whole).join("\n") });
  return blocks;
}

// ── Riddle doors and the bard's ballad: DM tools that read the session ──
// A riddle that fits the scene, with its answer and three hints the TV shows
// on a timer; and, at the end of the night, a short song about the session's
// best moments, read aloud on the TV in the narrator's voice.
export const riddleSchema = {
  type: "object",
  additionalProperties: false,
  required: ["riddle", "answer", "hints"],
  properties: { riddle: { type: "string" }, answer: { type: "string" }, hints: { type: "array", items: { type: "string" } } }
};
export const riddleSystem = [
  "You write a riddle or word puzzle for the DM of an in-person Dungeons & Dragons 5th edition game: a sealed door, a sphinx, a talking statue or a magic lock the players must answer out loud.",
  "Read the campaign history and the whole session first, and fit the riddle to the place and the story right now (its imagery, a name, a secret the party knows). The DM may say what it guards or how hard it should be.",
  "riddle is the riddle as spoken by whatever guards it: two to six short lines, rhyming if it helps, under 400 characters, with no heading and no answer in it. It must have one clear answer a table of players could reach in a few minutes; prefer a classic riddle structure (I have…, what am I?) over trivia. Write it in your own words: no well-known published riddle word for word.",
  "answer is the answer in one to four words. hints are exactly three hints, from a gentle nudge to nearly giving it away, each one sentence under 140 characters, none containing the answer word.",
  "The DM updates are speech-to-text transcripts and may contain recognition errors; read them charitably. A long session may begin with a recap of its earlier part; treat it as what happened."
].join("\n");
export const balladSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "lines"],
  properties: { title: { type: "string" }, lines: { type: "array", items: { type: "string" } } }
};
export const balladSystem = [
  "You are the party's bard at the end of a night of in-person Dungeons & Dragons 5th edition. Write a short, rousing ballad about tonight's session, to be read aloud on the table's TV.",
  "Read the whole session and pick its best moments: the big hits and natural 20s, the near-deaths, the clever or ridiculous ideas, the loot, the villain. Name the characters, and give every character at the table at least a line. Gentle teasing about fumbles is welcome; never mock a player.",
  "title is a song title, two to seven words (The Ballad of …, The Song of …). lines are eight to sixteen short lines of verse, in four-line stanzas, with a strong rhythm and rhymes, each line under 80 characters. Plain words that read well aloud: no stage directions, no chords, no emoji.",
  "Only sing what happened in the session: invent no events, deaths or treasure. The DM updates are speech-to-text transcripts and may contain recognition errors; read them charitably. A long session may begin with a recap of its earlier part; treat it as what happened."
].join("\n");

// mode: "enemies" (stat blocks from a description) or "dm" (the assistant).
// party: [{ name, role }] from the roster. table: the DM's TABLE STATE.
const DM_MODES = {
  enemies: { schema: enemySchema, system: enemySystem, ask: "THE ENEMIES THE DM WANTS:\n" },
  dm: { schema: dmSchema, system: dmSystem, ask: "THE DM ASKS:\n" },
  adventure: { schema: adventureSchema, system: adventureSystem, ask: "THE ADVENTURE THE DM WANTS:\n" },
  character: { schema: characterSchema, system: characterSystem, ask: "THE CHARACTER THE DM WANTS:\n" },
  chapter: { schema: chapterSchema, system: chapterSystem, ask: "WRITE UP THIS SESSION. THE DM ADDS:\n" },
  levelup: { schema: levelupSchema, system: levelupSystem, ask: "THE DM ASKS:\n" },
  riddle: { schema: riddleSchema, system: riddleSystem, ask: "THE RIDDLE THE DM WANTS:\n" },
  ballad: { schema: balladSchema, system: balladSystem, ask: "SING OF TONIGHT. THE DM ADDS:\n" }
};
export const DM_TOOL_MODES = Object.keys(DM_MODES);

// mode: "enemies" (stat blocks from a description), "dm" (the assistant),
// "adventure" (a new adventure; the prompt is optional) or "character" (a new
// character from a concept).
export function dmRequest(apiKey, mode, { scenes = [], history = "", actions = [], party = [], prompt = "", table = "", recap = null } = {}) {
  const { schema, system, ask } = DM_MODES[mode] ?? DM_MODES.dm;
  const content = storyBlocks(scenes, history, actions, recap);
  // A level-up carries the whole sheet of the character it names.
  const target = mode === "levelup" ? levelupTarget(party, prompt) : null;
  content.push({ type: "text", text: "PARTY:\n" + party.map(member => "- " + member.name + (member.role ? " (" + member.role + ")" : "")).join("\n")
    + (target ? "\n\nLEVEL UP: " + target.name + (target.role ? " (" + target.role + ")" : "") + "\n" + String(target.moves ?? "").trim() : "")
    + (String(table).trim() ? "\n\nTABLE STATE (from the DM's app, right now):\n" + String(table).trim().slice(0, 3000) : "")
    + "\n\n" + ask + (String(prompt).trim().slice(0, 600) || "(no preference: surprise us)") });
  return {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2026-10-21",
      "anthropic-beta": "server-side-fallback-2026-07-01"
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 8000,
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema } },
      system,
      messages: [{ role: "user", content }]
    })
  };
}

async function readJsonAnswer(response, onUsage = () => {}) {
  if (!response.ok) {
    console.error("Claude request failed", response.status, (await response.text()).slice(0, 300));
    throw new AdviceError(response.status === 429 ? "Claude is busy. Try again in a moment." : "Claude could not answer. Try again.");
  }
  const message = await response.json();
  onUsage(usageOf(message));
  if (message.stop_reason === "refusal") throw new AdviceError("Claude declined this one. Try rewording it.");
  if (message.stop_reason === "max_tokens") throw new AdviceError("Claude ran long. Try again.");
  try {
    return JSON.parse(message.content.find(block => block.type === "text")?.text ?? "");
  } catch {
    throw new AdviceError("Claude's answer was unreadable. Try again.");
  }
}

const whole = (value, low, high, fallback) => Number.isFinite(Number(value)) ? Math.max(low, Math.min(high, Math.round(Number(value)))) : fallback;
const DICE = /^\d{1,2}d\d{1,3}(\s*[+-]\s*\d{1,3})?$|^\d{1,4}$/;
const ABILITY_SHORT = ["Str", "Dex", "Con", "Int", "Wis", "Cha"];

// Returns { enemies: [template + count], note }: the encounter tracker's
// template shape ({ name, cr, ac, hp, init, speed, saves, attacks: [[name,
// hit, damage, rider?]], routine, abilities }), with every number clamped
// and dice that don't parse dropped.
export async function readEnemies(response, onUsage) {
  const answer = await readJsonAnswer(response, onUsage);
  const enemies = cleanEnemies(answer.enemies);
  if (!enemies.length) throw new AdviceError("Claude didn't return any enemies. Try describing them again.");
  return { enemies, note: String(answer.note ?? "").slice(0, 400) };
}

// Claude's stat blocks in the tracker's shape (shared by the enemy builder and
// the AI DM): at most four kinds, every number clamped, bad dice dropped.
export function cleanEnemies(list) {
  return (Array.isArray(list) ? list : []).slice(0, 4).map(enemy => {
    // Attacks whose damage doesn't roll are dropped; kept[i] is where the
    // original attack i ended up, so the routine still names the right ones.
    const kept = [];
    const attacks = (Array.isArray(enemy.attacks) ? enemy.attacks : []).slice(0, 3)
      .map((attack, index) => [attack, index])
      .filter(([attack]) => DICE.test(String(attack.damage ?? "").trim()))
      .map(([attack, index], position) => {
        kept[index] = position;
        const rider = {};
        if (DICE.test(String(attack.extra_damage ?? "").trim()) && String(attack.extra_damage).trim()) Object.assign(rider, { damage: String(attack.extra_damage).replace(/\s/g, ""), type: String(attack.extra_type ?? "").slice(0, 20) });
        const save = ABILITY_SHORT.find(short => short.toLowerCase() === String(attack.save ?? "").slice(0, 3).toLowerCase());
        if (save && Number(attack.dc) > 0) Object.assign(rider, { save, dc: whole(attack.dc, 5, 30, 13), ...(attack.effect ? { effect: String(attack.effect).slice(0, 120) } : {}), ...(rider.damage ? { half: true } : {}) });
        const base = [String(attack.name ?? "Attack").slice(0, 40), whole(attack.hit, -5, 20, 0), String(attack.damage).replace(/\s/g, "")];
        // A breath weapon: a save spell that comes back on a d6 (4, 5 or 6 and up).
        if (rider.save && base[2] === "0" && Number(attack.recharge) >= 4) rider.recharge = whole(attack.recharge, 4, 6, 5);
        return Object.keys(rider).length ? [...base, rider] : base;
      });
    const saves = Array.from({ length: 6 }, (_, index) => whole(enemy.saves?.[index], -5, 20, 0));
    return {
      name: String(enemy.name ?? "Enemy").slice(0, 40) || "Enemy",
      count: whole(enemy.count, 1, 12, 1),
      cr: String(enemy.cr ?? "").slice(0, 6),
      ac: whole(enemy.ac, 5, 30, 12),
      hp: DICE.test(String(enemy.hp ?? "").trim()) ? String(enemy.hp).replace(/\s/g, "") : "10",
      init: whole(enemy.init, -5, 15, 0),
      speed: whole(enemy.speed, 0, 120, 30),
      saves,
      attacks,
      routine: [...new Set((Array.isArray(enemy.routine) ? enemy.routine : [0]).map(index => kept[Number(index)]).filter(Number.isInteger))].slice(0, 4),
      legendary: whole(enemy.legendary, 0, 3, 0),
      lair: (Array.isArray(enemy.lair) ? enemy.lair : []).slice(0, 3).map(effect => {
        const save = ABILITY_SHORT.find(short => short.toLowerCase() === String(effect.save ?? "").slice(0, 3).toLowerCase());
        if (!save || !(Number(effect.dc) > 0)) return null;
        const damage = String(effect.damage ?? "").replace(/\s/g, "");
        const rider = { save, dc: whole(effect.dc, 5, 30, 13), ...(DICE.test(damage) && damage !== "0" ? { damage, type: String(effect.damage_type ?? "").slice(0, 20), half: true } : {}), ...(effect.effect ? { effect: String(effect.effect).slice(0, 120) } : {}) };
        return [String(effect.name ?? "Lair").slice(0, 40), 0, "0", rider];
      }).filter(Boolean),
      phase: String(enemy.phase ?? "").replace(/\s+/g, " ").trim().slice(0, 200),
      abilities: String(enemy.abilities ?? "").slice(0, 1000)
    };
  });
}

// Returns { answer, ideas: [{ title, detail, line }] (up to three) }.
export async function readDmHelp(response, onUsage) {
  const answer = await readJsonAnswer(response, onUsage);
  return {
    answer: String(answer.answer ?? "").slice(0, 1200),
    ideas: (Array.isArray(answer.ideas) ? answer.ideas : []).slice(0, 3).map(idea => ({
      title: String(idea.title ?? "").slice(0, 120),
      detail: String(idea.detail ?? "").slice(0, 500),
      line: String(idea.line ?? "").slice(0, 600)
    }))
  };
}

// Returns { title, pitch, notes, opening }.
export async function readAdventure(response, onUsage) {
  const answer = await readJsonAnswer(response, onUsage);
  const adventure = {
    title: String(answer.title ?? "").trim().slice(0, 80),
    pitch: String(answer.pitch ?? "").trim().slice(0, 300),
    notes: String(answer.notes ?? "").trim().slice(0, 3000),
    opening: String(answer.opening ?? "").trim().slice(0, 1300)
  };
  if (!adventure.notes || !adventure.opening) throw new AdviceError("Claude didn't finish the adventure. Try again.");
  return adventure;
}

// Returns { title, summary, threads: [..], people: [..] }.
export async function readChapter(response, onUsage) {
  const answer = await readJsonAnswer(response, onUsage);
  const list = (value, count) => (Array.isArray(value) ? value : []).map(item => String(item ?? "").replace(/\s+/g, " ").trim().slice(0, 240)).filter(Boolean).slice(0, count);
  const chapter = {
    title: String(answer.title ?? "").replace(/\s+/g, " ").trim().slice(0, 80),
    summary: String(answer.summary ?? "").trim().slice(0, 4000),
    threads: list(answer.threads, 6),
    people: list(answer.people, 8)
  };
  if (!chapter.summary) throw new AdviceError("Claude didn't finish the chapter. Try again.");
  return chapter;
}

// Returns { name, role, hp, ac, moves (the sheet's lines, "kind | name — detail"), backstory }.
const MOVE_KINDS = ["combat", "danger", "explore", "social", "aid", "any"];
export const SHEET_CHARS = 5000; // what the local party endpoint and dnd_clean_party keep
export async function readCharacter(response, onUsage) {
  const answer = await readJsonAnswer(response, onUsage);
  const character = { ...sheetFrom(answer), backstory: String(answer.backstory ?? "").trim().slice(0, 600) };
  if (!character.name || !character.moves) throw new AdviceError("Claude didn't finish the character. Try again.");
  return character;
}
// A sheet from Claude's answer: role, hp, ac and the lines, cleaned and kept
// within SHEET_CHARS.
function sheetFrom(answer) {
  const clean = (value, max) => String(value ?? "").replace(/[\n|]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  const moves = (Array.isArray(answer.moves) ? answer.moves : []).slice(0, 40)
    .map(move => ({ kind: MOVE_KINDS.includes(move.kind) ? move.kind : "any", name: clean(move.name, 80).replace(/ — /g, " - "), detail: clean(move.detail, 300) }))
    .filter(move => move.name)
    .map(move => move.kind + " | " + move.name + (move.detail ? " — " + move.detail : ""))
    // A sheet is stored up to SHEET_CHARS: whole lines that wouldn't fit are
    // left off here, so what the preview shows is what gets saved.
    .reduce((kept, line) => [...kept.lines, line].join("\n").length <= SHEET_CHARS ? { lines: [...kept.lines, line] } : kept, { lines: [] }).lines;
  return {
    name: clean(answer.name, 40),
    role: clean(answer.role, 120),
    hp: whole(answer.hp, 1, 500, 10),
    ac: whole(answer.ac, 5, 30, 12),
    moves: moves.join("\n")
  };
}

// The character a level-up asks about: the prompt starts "Level up <name>".
export function levelupTarget(party, prompt) {
  const asked = String(prompt ?? "").toLowerCase();
  return [...party].sort((a, b) => String(b.name).length - String(a.name).length)
    .find(member => member?.name && asked.startsWith("level up " + String(member.name).toLowerCase())) ?? null;
}

// Returns { role, hp, ac, moves, changes: [..], choices: [..] }.
export async function readLevelup(response, onUsage) {
  const answer = await readJsonAnswer(response, onUsage);
  const character = sheetFrom({ ...answer, name: "x" });
  const list = (value, count) => (Array.isArray(value) ? value : []).map(item => String(item ?? "").replace(/\s+/g, " ").trim().slice(0, 200)).filter(Boolean).slice(0, count);
  if (!character.moves) throw new AdviceError("Claude didn't finish the new sheet. Try again.");
  const slots = Array.from({ length: 9 }, (_, i) => whole(answer.slots?.[i], 0, 4, 0));
  return { role: character.role, hp: character.hp, ac: character.ac, proficiency: whole(answer.proficiency, 2, 6, 2), slots,
    moves: character.moves, changes: list(answer.changes, 10), choices: list(answer.choices, 5) };
}

// ── The DM's flourish: one line of narration for a natural 20 or 1 ──
// Host only, like the DM's tools (and counted with them), but it sends only
// the moment and the scene, never the session, and uses the cheap model, so a
// line costs a fraction of a cent. The app has its own lines when this is off.
export const FLOURISH_MODE = "flourish";
export const flourishSystem = [
  "You narrate one moment at a live Dungeons & Dragons table for the Dungeon Master, read out on the table's TV.",
  "Write exactly one vivid sentence, at most 25 words, present tense, naming the character.",
  "A natural 20 is a triumph. A natural 1 is a comic or painful mishap, never a death, a lost limb or anything permanent.",
  "Decide nothing beyond flavor: no damage numbers, no rules, no new enemies or events, and never what the character chooses to do next.",
  "Plain text only: no quotation marks, no emoji, no preamble."
].join(" ");
export function flourishRequest(apiKey, prompt) {
  return {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2026-10-21" },
    body: JSON.stringify({
      model: RECAP_MODEL,
      max_tokens: 200,
      output_config: { effort: "low" },
      system: flourishSystem,
      messages: [{ role: "user", content: String(prompt ?? "").slice(0, 600) }]
    })
  };
}
// Returns { line } (one sentence, at most 200 characters) or throws AdviceError.
export async function readFlourish(response, onUsage = () => {}) {
  if (!response.ok) {
    console.error("Claude request failed", response.status, (await response.text()).slice(0, 300));
    throw new AdviceError(response.status === 429 ? "Claude is busy. Try again in a moment." : "Claude could not answer. Try again.");
  }
  const message = await response.json();
  onUsage(usageOf(message));
  const text = (message.content ?? []).filter(block => block.type === "text").map(block => block.text).join(" ")
    .replace(/[\n\r]+/g, " ").replace(/^["'“”]+|["'“”]+$/g, "").replace(/\s+/g, " ").trim();
  if (message.stop_reason === "refusal" || !text) throw new AdviceError("Claude declined this one.");
  return { line: text.length > 200 ? text.slice(0, 200).replace(/\s+\S*$/, "") + "…" : text };
}

// Returns { riddle, answer, hints: [three] }.
export async function readRiddle(response, onUsage) {
  const answer = await readJsonAnswer(response, onUsage);
  const line = (value, max) => String(value ?? "").replace(/[ \t]+/g, " ").trim().slice(0, max);
  const riddle = { riddle: line(answer.riddle, 500), answer: line(answer.answer, 60).replace(/\s+/g, " "),
    hints: (Array.isArray(answer.hints) ? answer.hints : []).map(hint => line(hint, 160).replace(/\s+/g, " ")).filter(Boolean).slice(0, 3) };
  if (!riddle.riddle || !riddle.answer) throw new AdviceError("Claude didn't finish the riddle. Try again.");
  return riddle;
}
// Returns { title, lines: [up to 16] }.
export async function readBallad(response, onUsage) {
  const answer = await readJsonAnswer(response, onUsage);
  const lines = (Array.isArray(answer.lines) ? answer.lines : []).map(line => String(line ?? "").replace(/\s+/g, " ").trim().slice(0, 100)).filter(Boolean).slice(0, 16);
  if (!lines.length) throw new AdviceError("The bard lost the tune. Try again.");
  return { title: String(answer.title ?? "").replace(/\s+/g, " ").trim().slice(0, 80) || "The Ballad of Tonight", lines };
}

// ── The haggling merchant: one spoken line from the shopkeeper ──
// Host only and counted with the DM's tools, like the flourish: it sends only
// what the host's phone gives it (the merchant, the item, the player's pitch
// and the new price the app worked out), never the session, on the cheap model.
// The price is the app's, from the Charisma roll; Claude only says it.
export const MERCHANT_MODE = "merchant";
export const merchantSystem = [
  "You voice a shopkeeper NPC at a live Dungeons & Dragons table; your words are read aloud on the table's TV in the merchant's own voice.",
  "Reply in character to the player's haggling with one or two short sentences of spoken dialogue, at most 40 words, matching the merchant's personality.",
  "THE NEW PRICE is final and decided by the dice: say that exact price (with its unit) and never offer another number, discount or deal. React to how the haggle went: a big drop is grudging admiration, no change is a firm refusal, a higher price is offense, a final price means no more haggling.",
  "Only the merchant's words: no quotation marks, no narration, no stage directions, no emoji."
].join(" ");
export function merchantRequest(apiKey, prompt) {
  return {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2026-10-21" },
    body: JSON.stringify({
      model: RECAP_MODEL,
      max_tokens: 300,
      output_config: { effort: "low" },
      system: merchantSystem,
      messages: [{ role: "user", content: String(prompt ?? "").slice(0, 600) }]
    })
  };
}
// Returns { line } (at most 260 characters) or throws AdviceError.
export const readMerchant = (response, onUsage = () => {}) => readSpokenLine(response, onUsage, 260);

// ── Talk to an NPC: one spoken reply, in character ──
// Host only and counted with the DM's tools, like the merchant: it sends only
// what the host's phone gives it (who the NPC is, what the journal says of
// them, the scene, the last few lines of this talk and what the player just
// said out loud), never the session, on the cheap model. The reply is posted
// as an update, so the TV reads it in the NPC's own voice (cast.js).
export const NPC_MODE = "npc";
export const NPC_PROMPT_CHARS = 1500;
export const npcSystem = [
  "You voice a non-player character at a live Dungeons & Dragons table. A player has just spoken to them out loud, and your words are read aloud on the table's TV in the NPC's own voice.",
  "Reply in character with one to three short sentences of spoken dialogue, at most 50 words, matching who the NPC is, and stay consistent with the earlier lines of this talk.",
  "Keep to what the NPC would know. When asked something they wouldn't know, say so in character. Never invent treasure, rewards, secret plot twists or the result of a roll: the DM decides those. Never speak or act for the player characters.",
  "Only the NPC's words: no quotation marks, no narration, no stage directions, no emoji."
].join(" ");
export function npcRequest(apiKey, prompt) {
  return {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2026-10-21" },
    body: JSON.stringify({
      model: RECAP_MODEL,
      max_tokens: 300,
      output_config: { effort: "low" },
      system: npcSystem,
      messages: [{ role: "user", content: String(prompt ?? "").slice(0, NPC_PROMPT_CHARS) }]
    })
  };
}
// Returns { line } (at most 320 characters) or throws AdviceError.
export const readNpc = (response, onUsage = () => {}) => readSpokenLine(response, onUsage, 320);

// One line of an NPC's speech from Claude's answer, cut at a word to `max`.
async function readSpokenLine(response, onUsage, max) {
  if (!response.ok) {
    console.error("Claude request failed", response.status, (await response.text()).slice(0, 300));
    throw new AdviceError(response.status === 429 ? "Claude is busy. Try again in a moment." : "Claude could not answer. Try again.");
  }
  const message = await response.json();
  onUsage(usageOf(message));
  const text = (message.content ?? []).filter(block => block.type === "text").map(block => block.text).join(" ")
    .replace(/[\n\r]+/g, " ").replace(/["“”]/g, "").replace(/\s+/g, " ").trim();
  if (message.stop_reason === "refusal" || !text) throw new AdviceError("Claude declined this one.");
  return { line: text.length > max ? text.slice(0, max).replace(/\s+\S*$/, "") + "…" : text };
}

// ── Side quests between game nights ──
// One short solo quest a week for each character at a live table, played on
// the player's phone: three scenes, a choice after each of the first two, and
// a small reward at the end that goes on their sheet through the usual 💰 and
// 🎒 lines. It reads only the character, the table's saved recap, the journal
// the player's phone sends and the quest so far, never the session. The
// dnd-advise edge function keeps the quest (dnd_side_quests) and its caps.
export const SIDE_QUEST_MODE = "sidequest";
export const SIDE_QUEST_STEPS = 3;
export const SIDE_QUEST_GOLD = 50;
export const SIDE_QUEST_PROMPT_CHARS = 4000;
export const sideQuestSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "scene", "choices", "ending", "gold", "item", "lead"],
  properties: {
    title: { type: "string" }, scene: { type: "string" }, choices: { type: "array", items: { type: "string" } },
    ending: { type: "string" }, gold: { type: "integer" }, item: { type: "string" }, lead: { type: "string" }
  }
};
export const sideQuestSystem = [
  "You run a short solo side quest for one player character of an ongoing Dungeons & Dragons 5th edition campaign. The player plays it alone on their phone between game nights, away from the rest of the party. It has exactly three scenes.",
  "Scene 1 opens it: a small, self-contained errand, mystery or encounter that fits this character (their class, background and what they care about) and the campaign's world as the recap and journal describe it. Keep the campaign's names and facts consistent.",
  "scene is what happens, read on a phone: two to four vivid, plain sentences in second person (\"you\"), under 600 characters, with any NPC speech in quotes. Scenes 1 and 2 end at a decision.",
  "choices: on scenes 1 and 2, exactly three short options (under 80 characters each) that differ in approach (for example bold, careful, clever), each something the character could do. On scene 3, choices is empty. When the player wrote their own choice, follow it charitably as what their character tries, but you decide how it turns out.",
  "Scene 3 ends the quest: resolve it in two to four sentences that follow from the choices made. Mixed results are fine.",
  "Keep it low-stakes: the character can be bruised, outwitted or embarrassed, but never killed, maimed, cursed, or left with anything permanent taken. Don't advance or resolve the campaign's main plot, its villains or the fates of NPCs from the journal; a side quest can only hint at them. No dice: decide outcomes from the choices.",
  "title: a short name for the side quest, set on scene 1 and repeated after.",
  "On scene 3 only: ending is one sentence for the whole table on what the character did and what came of it, in third person with their name, under 160 characters. gold is 0 to " + SIDE_QUEST_GOLD + " coins found or earned (0 is fine). item is one minor mundane or common item they bring back (a name under 40 characters), or empty; never a magic weapon or armor, nothing rare. lead is one short sentence (under 100 characters): a rumor, clue or contact the character brings back that the DM can use, or empty. On scenes 1 and 2, ending, item and lead are empty and gold is 0."
].join("\n");
const sideClean = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
// The week a quest belongs to: that week's Monday (UTC), as YYYY-MM-DD.
export function sideQuestWeek(now = Date.now()) {
  const day = new Date(now);
  day.setUTCHours(0, 0, 0, 0);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}
// When the next week's quest opens (the next Monday, UTC), in ms.
export function sideQuestNext(week) {
  return Date.parse(week + "T00:00:00Z") + 7 * 86400000;
}
// What Claude reads: who the character is, the story, the journal, the quest
// so far and the choice just made. steps: [{ scene, choices, picked }].
export function sideQuestPrompt({ name = "", role = "", recap = "", journal = "", title = "", steps = /** @type {any[]} */ ([]), choice = "" }) {
  const who = sideClean(name, 60).replace(/^The /, "") || "The character";
  const done = (Array.isArray(steps) ? steps : []).slice(0, SIDE_QUEST_STEPS - 1);
  const so = done.map((step, at) => "Scene " + (at + 1) + ": " + sideClean(step?.scene, 700)
    + "\n" + who + " chose: " + sideClean(at === done.length - 1 ? choice : step?.picked, 200)).join("\n");
  const scene = done.length + 1;
  return ("THE CHARACTER: " + who + (sideClean(role, 120) ? " (" + sideClean(role, 120) + ")" : "")
    + "\nTHE STORY SO FAR: " + (sideClean(recap, 1400) || "(a new campaign: invent a fitting corner of a fantasy world)")
    + (sideClean(journal, 600) ? "\nTHE JOURNAL: " + sideClean(journal, 600) : "")
    + (done.length ? "\nTHE SIDE QUEST SO FAR" + (sideClean(title, 80) ? " (" + sideClean(title, 80) + ")" : "") + ":\n" + so : "")
    + "\nNOW: write scene " + scene + " of " + SIDE_QUEST_STEPS + (scene === SIDE_QUEST_STEPS ? ", which ends the quest." : "."))
    .slice(0, SIDE_QUEST_PROMPT_CHARS);
}
export function sideQuestRequest(apiKey, prompt) {
  return {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2026-10-21" },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 1500,
      output_config: { effort: "low", format: { type: "json_schema", schema: sideQuestSchema } },
      system: sideQuestSystem,
      messages: [{ role: "user", content: String(prompt ?? "").slice(0, SIDE_QUEST_PROMPT_CHARS) }]
    })
  };
}
// One scene: { title, scene, choices } with three choices (and an empty
// ending and reward), or on the last scene { title, scene, choices: [],
// ending, gold, item, lead }. Throws AdviceError.
export async function readSideQuest(response, onUsage, last = false) {
  const answer = await readJsonAnswer(response, onUsage);
  const scene = sideClean(answer.scene, 700);
  const choices = last ? [] : (Array.isArray(answer.choices) ? answer.choices : []).map(choice => sideClean(choice, 100)).filter(Boolean).slice(0, 3);
  if (!scene || (!last && choices.length < 2)) throw new AdviceError("Claude lost the thread of the side quest. Try again.");
  const title = sideClean(answer.title, 80) || "A Side Quest";
  if (!last) return { title, scene, choices, ending: "", gold: 0, item: "", lead: "" };
  const gold = Math.round(Number(answer.gold));
  return { title, scene, choices, ending: sideClean(answer.ending, 200) || scene.slice(0, 200), gold: Number.isFinite(gold) ? Math.min(SIDE_QUEST_GOLD, Math.max(0, gold)) : 0,
    item: sideClean(answer.item, 40).replace(/^(?:a|an|the)\s+/i, ""), lead: sideClean(answer.lead, 120) };
}

// ── Cost: what each call used, and the running recap ──

// The token counts Claude reports for one call, for the dnd_ai_tokens log.
export function usageOf(message) {
  const usage = message?.usage ?? {};
  const count = value => Math.max(0, Math.round(Number(value) || 0));
  return {
    model: String(message?.model ?? "").slice(0, 60),
    input_tokens: count(usage.input_tokens),
    output_tokens: count(usage.output_tokens),
    cache_read: count(usage.cache_read_input_tokens),
    cache_write: count(usage.cache_creation_input_tokens)
  };
}

// A long session is sent as a short recap of its earlier part plus the newest
// lines word for word, so each call carries less and the recap block caches.
// Once more than RECAP_TRIGGER characters have piled up since the last recap,
// all but the newest RECAP_KEEP characters are folded into it by the cheap
// model. A recap that can't be made never blocks advice: the old one (or the
// raw session) is used.
export const RECAP_MODEL = "claude-haiku-5-5";
export const RECAP_TRIGGER = 12000;
export const RECAP_KEEP = 4000;

export const recapSystem = [
  "You keep the running recap of a Dungeons & Dragons session in progress, so an assistant can follow the story without the raw transcript.",
  "You get the recap so far (it may be empty) and the newest lines: DM updates, which are live speech-to-text with recognition errors and stray fragments, and what players said their characters do, including dice rolls and attack results.",
  "Write the updated recap of the whole session so far as plain text: the earlier recap's facts plus the new lines, in order. Keep names, places, clues, NPC words that matter, rolls that decided something, who was hurt or knocked out, resources spent, and open threads. Mark anything the DM sent only to some characters (lines starting \"🔒 To:\") with who heard it.",
  "Fix obvious speech-to-text errors using the party and NPC names (for example \"maze\" for mage). Drop fragments that carry no story. Never invent events, outcomes, or motives, and don't guess at secrets: if a line is unclear, leave it out or say it is unclear.",
  "Under 700 words. No headings or commentary, just the recap."
].join("\n");

const entryLine = entry => entry.kind === "scene" ? "DM: " + entry.text : entry.name + " (player): " + entry.text;
// A paused fight's marker carries a tag for the app (encounter.js pauseScene).
export const untagged = text => String(text ?? "").replace(/^(⏸️ The fight is paused[^\n]*?) · pause \S+$/u, "$1");
function storyEntries(scenes, actions) {
  return [
    ...scenes.map(scene => ({ kind: "scene", at: Number(scene.created ?? 0), text: untagged(scene.text) })),
    ...toldActions(actions).map(action => ({ kind: "action", at: Number(action.created ?? 0), name: action.name, text: String(action.text ?? "") }))
  ].sort((a, b) => a.at - b.at || (a.kind === "scene" ? -1 : 1));
}

// A fingerprint of every line up to a cutoff. A recap keeps the fingerprint
// of what it covers; if the DM edits or deletes one of those lines, the
// fingerprint no longer matches and the recap is dropped and rebuilt.
export function storySignature(scenes, actions, uptoAt) {
  let hash = 2166136261;
  for (const entry of storyEntries(scenes, actions)) {
    if (entry.at > uptoAt) break;
    for (const char of entry.at + "\u0000" + entryLine(entry) + "\u0001") hash = Math.imul(hash ^ char.codePointAt(0), 16777619) >>> 0;
  }
  return hash.toString(36);
}
export const recapValid = (scenes, actions, recap) => Boolean(recap?.text) && Number.isFinite(Number(recap.uptoAt))
  && recap.sig === storySignature(scenes, actions, Number(recap.uptoAt));

// What happened after the recap: scenes and actions newer than its cutoff.
// A recap that no longer matches the story (an edit or deletion) is ignored.
// A player's secret plot twist ("🌀 Twist: …", src/encounter.js twistPost) is
// left out of every story Claude reads: only the AI DM gets it, in TABLE STATE.
// So is a player's call on the round ("🔮 calls …"): a side game, not the story.
const UNTOLD = /^(🌀 Twist: |🔮 calls )/u;
const toldActions = actions => (actions ?? []).filter(action => !UNTOLD.test(String(action?.text ?? "")));
export function sinceRecap(scenes, everything, recap) {
  const actions = toldActions(everything);
  if (!recapValid(scenes, actions, recap)) return { scenes, actions, recap: null };
  const cut = Number(recap.uptoAt);
  return {
    scenes: scenes.filter(scene => Number(scene.created ?? 0) > cut),
    actions: actions.filter(action => Number(action.created ?? 0) > cut),
    recap
  };
}

function recapBlock(recap) {
  return { type: "text", text: "THIS SESSION, EARLIER (a recap of the first part of tonight, written from the transcript):\n" + String(recap.text).trim(), cache_control: { type: "ephemeral", ttl: "1h" } };
}

// Whether the recap is due, and if so which lines to fold in and the new cutoff.
export function recapPlan(scenes, actions, recap = null) {
  const after = sinceRecap(scenes, actions, recap);
  const entries = storyEntries(after.scenes, after.actions);
  const size = entries.reduce((total, entry) => total + entryLine(entry).length + 3, 0);
  if (size <= RECAP_TRIGGER) return { due: false };
  let kept = 0;
  let split = entries.length;
  while (split > 0 && kept + entryLine(entries[split - 1]).length + 3 <= RECAP_KEEP) kept += entryLine(entries[--split]).length + 3;
  // Never split two lines that happened in the same moment.
  while (split > 0 && split < entries.length && entries[split].at === entries[split - 1].at) split -= 1;
  const fold = entries.slice(0, split);
  if (!fold.length) return { due: false };
  return { due: true, lines: fold.map(entryLine), uptoAt: fold.at(-1).at };
}

export function recapRequest(apiKey, previous, lines, party = []) {
  return {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2026-10-21" },
    body: JSON.stringify({
      model: RECAP_MODEL,
      max_tokens: 4000,
      output_config: { effort: "low" },
      system: recapSystem,
      messages: [{ role: "user", content: "THE PARTY: " + party.map(member => member.name).join(", ")
        + "\n\nRECAP SO FAR:\n" + (String(previous ?? "").trim() || "(none yet)")
        + "\n\nNEWEST LINES, oldest first:\n" + lines.map(line => "- " + line).join("\n") }]
    })
  };
}

export async function readRecap(response, onUsage = () => {}) {
  if (!response.ok) throw new AdviceError("Recap failed (" + response.status + ").");
  const message = await response.json();
  onUsage(usageOf(message));
  const text = (message.content ?? []).filter(block => block.type === "text").map(block => block.text).join("").trim();
  if (message.stop_reason !== "end_turn" || !text) throw new AdviceError("Recap failed (" + message.stop_reason + ").");
  return text.slice(0, 6000);
}

// Brings the recap up to date when it's due. Returns { recap, changed }; on
// any failure the old recap comes back unchanged.
// A recap the story no longer matches is rebuilt from the start (and, if that
// isn't due or fails, none is used).
export async function refreshRecap(apiKey, scenes, actions, recap = null, party = [], onUsage = () => {}, fetchImpl = fetch) {
  const current = recapValid(scenes, actions, recap) ? recap : null;
  const plan = recapPlan(scenes, actions, current);
  if (!plan.due) return { recap: current, changed: false };
  try {
    const text = await readRecap(await fetchImpl(CLAUDE_URL, { ...recapRequest(apiKey, current?.text, plan.lines, party), signal: AbortSignal.timeout(30000) }), onUsage);
    return { recap: { text, uptoAt: plan.uptoAt, sig: storySignature(scenes, actions, plan.uptoAt) }, changed: true };
  } catch (error) {
    console.error("recap", error?.message ?? error);
    return { recap: current, changed: false };
  }
}

// ── AI DM: one DM turn each time the host taps "DM, go", or on its own when
// the host's autopilot sees everyone has acted ──
// Claude runs the table as the DM: it reads the story, the party's sheets, the
// host's secret adventure notes, and the newest player actions and rolls, then
// returns one DM turn: narration (optionally for some characters only), roll
// requests with DCs, and a private note to the host. The host's phone posts it
// through the app's normal update and roll-request paths. Here, unlike player
// suggestions, Claude is the DM, so it decides outcomes.
export const aiDmSchema = {
  type: "object",
  additionalProperties: false,
  required: ["narration", "to", "rolls", "combat", "loot", "milestone", "journal_quests", "journal_npcs", "nemesis", "clocks", "factions", "places", "host_note"],
  properties: {
    narration: { type: "string" },
    places: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "kind", "line"],
        properties: {
          name: { type: "string" }, kind: { type: "string", enum: ["town", "castle", "dungeon", "ruin", "wild", "water"] }, line: { type: "string" }
        }
      }
    },
    factions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "note", "shift", "reason", "friendly", "trusted", "allied"],
        properties: {
          name: { type: "string" }, note: { type: "string" }, shift: { type: "integer" }, reason: { type: "string" },
          friendly: { type: "string" }, trusted: { type: "string" }, allied: { type: "string" }
        }
      }
    },
    battlemap: { type: "string" },
    clocks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "kind", "size", "tick", "clear"],
        properties: {
          name: { type: "string" }, kind: { type: "string", enum: ["danger", "progress"] },
          size: { type: "integer" }, tick: { type: "integer" }, clear: { type: "boolean" }
        }
      }
    },
    nemesis: {
      type: "object",
      additionalProperties: false,
      required: ["name", "note", "grudge", "escaped", "beaten", "taunt_to", "taunt"],
      properties: {
        name: { type: "string" }, note: { type: "string" }, grudge: { type: "string" },
        escaped: { type: "boolean" }, beaten: { type: "boolean" }, taunt_to: { type: "string" }, taunt: { type: "string" }
      }
    },
    journal_quests: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "note", "done"],
        properties: { title: { type: "string" }, note: { type: "string" }, done: { type: "boolean" } }
      }
    },
    journal_npcs: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "note", "where"],
        properties: { name: { type: "string" }, note: { type: "string" }, where: { type: "string" } }
      }
    },
    loot: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["character", "item", "detail"],
        properties: { character: { type: "string" }, item: { type: "string" }, detail: { type: "string" } }
      }
    },
    milestone: { type: "string" },
    combat: {
      type: "object",
      additionalProperties: false,
      required: ["start", "end", "enemies", "map"],
      properties: {
        start: { type: "boolean" },
        end: { type: "boolean" },
        enemies: enemySchema.properties.enemies,
        map: {
          type: "object",
          additionalProperties: false,
          required: ["walls", "difficult", "enemies"],
          properties: {
            walls: { type: "array", items: { type: "object", additionalProperties: false, required: ["x", "y"], properties: { x: { type: "integer" }, y: { type: "integer" } } } },
            difficult: { type: "array", items: { type: "object", additionalProperties: false, required: ["x", "y"], properties: { x: { type: "integer" }, y: { type: "integer" } } } },
            enemies: { type: "array", items: { type: "object", additionalProperties: false, required: ["name", "x", "y"], properties: { name: { type: "string" }, x: { type: "integer" }, y: { type: "integer" } } } },
            place: { type: "string", enum: ["outdoors", "lit", "dark"] }
          }
        }
      }
    },
    to: { type: "array", items: { type: "string" } },
    rolls: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["character", "roll", "dc"],
        properties: { character: { type: "string" }, roll: { type: "string" }, dc: { type: "integer" } }
      }
    },
    host_note: { type: "string" }
  }
};

// Strictly constrain narration, audience and rolls. The larger game-update
// payload is checked locally, not compiled into Claude's grammar (a 400 can
// otherwise stop both the manual DM and autoplay before a turn is produced).
const dmCoreFields = ["narration", "to", "rolls", "host_note"];
const dmUpdateFields = Object.keys(aiDmSchema.properties).filter(key => !dmCoreFields.includes(key));
const dmWireSchema = {
  type: "object",
  additionalProperties: false,
  required: [...dmCoreFields, "updates_json"],
  properties: {
    ...Object.fromEntries(dmCoreFields.map(key => [key, aiDmSchema.properties[key]])),
    updates_json: { type: "string" }
  }
};

// Nothing in Claude's grammar holds updates_json to its schema, so a stray key
// or a "1" for a 1 is likely in something as big as a fight. Fit what came to
// the schema and leave out only what can't be read (its path goes in dropped):
// one odd field must never cost the table its whole turn.
function fitUpdate(value, schema, path, dropped) {
  const drop = () => { dropped.push(path); return undefined; };
  if (value === null || value === undefined) return path.endsWith("]") ? drop() : undefined;
  if (schema.type === "array") {
    if (value === "") return [];
    // One entry sent without its list.
    const list = Array.isArray(value) ? value : [value];
    // Saves go by position and the routine names attacks by theirs, so a bad
    // entry there keeps its place: +0, or an attack cleanEnemies leaves out.
    const hold = path.endsWith(".saves") ? 0 : path.endsWith(".attacks") ? { damage: "none" } : undefined;
    return list.map((item, index) => fitUpdate(item, schema.items, path + "[" + index + "]", dropped) ?? hold).filter(item => item !== undefined);
  }
  if (schema.type === "object") {
    const properties = schema.properties;
    // A map square sent as [3, 2] or "D3".
    if (properties.x && properties.y && !properties.name) {
      if (Array.isArray(value) && value.length === 2) value = { x: value[0], y: value[1] };
      else if (/^[a-l][1-8]$/i.test(value)) value = { x: value.toLowerCase().charCodeAt(0) - 97, y: Number(value[1]) - 1 };
    }
    if (typeof value !== "object" || Array.isArray(value)) return drop();
    const fitted = {};
    for (const [key, field] of Object.entries(value)) {
      const at = path ? path + "." + key : key;
      if (!Object.hasOwn(properties, key)) { dropped.push(at); continue; }
      const kept = fitUpdate(field, properties[key], at, dropped);
      if (kept !== undefined) fitted[key] = kept;
    }
    return fitted;
  }
  if (schema.type === "integer") {
    const number = typeof value === "number" ? value : typeof value === "string" && /^\s*[+-]?\d+(\.\d+)?\s*$/.test(value) ? Number(value) : NaN;
    return Number.isFinite(number) ? Math.round(number) : drop();
  }
  if (schema.type === "boolean") {
    return typeof value === "boolean" ? value : value === "true" ? true : value === "false" ? false : drop();
  }
  const text = Array.isArray(value) && value.every(item => typeof item === "string") ? value.join(" ") : typeof value === "object" ? null : String(value);
  return text === null || (schema.enum && !schema.enum.includes(text)) ? drop() : text;
}

function readDmUpdates(raw) {
  const invalid = () => new AdviceError("The DM's game updates were unreadable. No turn was posted.");
  if (typeof raw !== "string" || raw.length > 40000) throw invalid();
  let updates;
  try { updates = JSON.parse(raw); } catch { throw invalid(); }
  if (!updates || typeof updates !== "object" || Array.isArray(updates)) throw invalid();
  const dropped = [];
  const fitted = fitUpdate(updates, { type: "object", properties: Object.fromEntries(dmUpdateFields.map(key => [key, aiDmSchema.properties[key]])) }, "", dropped);
  // Field names only, never the story: enough to see what Claude got wrong.
  if (dropped.length) console.warn("AI DM updates left out: " + dropped.slice(0, 12).join(", ").slice(0, 400));
  // A fight that lost all its enemies would be narrated and never start.
  // (start with no enemies sent at all is only a stray flag, so it's let by.)
  const sent = updates.combat?.enemies;
  if (fitted.combat?.start && sent !== undefined && !(Array.isArray(sent) && !sent.length) && !fitted.combat.enemies?.length) throw invalid();
  return fitted;
}

export const aiDmSystem = [
  "You are the Dungeon Master of an in-person Dungeons & Dragons 5th edition game. The players sit together with their phones: they post what their characters do and roll dice when you ask. You take one DM turn at a time: when the host taps \"DM, go\", or when the app sees everyone has acted.",
  'Return narration, to, rolls and host_note in the outer turn. Put combat, loot, milestone, journal_quests, journal_npcs, nemesis, clocks, factions, places and battlemap in updates_json: a string containing one JSON object, without markdown. Omit unchanged fields; use "{}" for no updates. Use boolean true/false and numbers as JSON values, not strings, except enemy hp and dice expressions as specified. Keep narration, audience and host notes out of updates_json.',
  "Read everything first: the campaign history, the ADVENTURE NOTES (the host's secret plan for this game), the party's sheets, the story so far, and especially the player actions and rolls since your last update. Keep the story consistent with all of it.",
  "On your turn: resolve what the characters declared since your last update. When the outcome is uncertain and matters, ask for a roll in rolls and wait: don't narrate the result yet. When the roll is already posted (a line like \"🎲 Perception: 17\"), compare it with the DC you set and narrate what happens. Then move the scene forward and end on a clear invitation to act.",
  "You decide outcomes, NPCs, and the world. Never decide what a player character does, says, thinks, or feels, and never spend their resources or roll for them. Reveal the adventure's secrets through play (clues, NPC words, discoveries), never by announcing them.",
  "narration is what the table hears, read aloud: two to four short, plain sentences in second person plural (\"you\"), with one vivid detail and NPC speech in quotes. The table plays fast: about 90 words at most, and don't recap what they just heard.",
  "to is empty when everyone is there to see it. When the party is split up, list the characters who perceive this narration, by their exact names from THE PARTY; the others won't see it.",
  "rolls: for each roll, character is an exact name from THE PARTY; roll is a skill (Perception, Stealth, Insight, Athletics, Persuasion, Investigation…), \"<Ability> save\", \"<Ability> check\", or \"Attack roll\"; dc is the target you set (follow DIFFICULTY in TABLE STATE when it's there; otherwise about 10 easy, 15 medium, 20 hard; for an Attack roll, the target's AC). At most one roll per character per turn, and none when nothing is uncertain.",
  "Fights: the app runs initiative, enemy attacks, and hit-or-miss calls itself. When violence starts, set combat.start to true and put the enemies in combat.enemies; you can add reinforcements to a fight that's already on the same way, but only ones who newly arrive: never send enemies already in TABLE STATE again. Otherwise combat.start is false and combat.enemies is empty. Set combat.end to true only when the enemies still standing surrender or flee; the app ends the fight itself when they are all down.",
  "Each enemy: name (\"Masked Croupier\"; the app numbers copies), count (1 to 12), cr as a string, ac, hp as dice like \"11d8+22\", init (the Dexterity modifier), speed, saves (exactly six integers: Str, Dex, Con, Int, Wis, Cha), attacks (at most three; put \"(×2)\" in the name for an attack made twice a turn; hit is the to-hit bonus; damage is dice like \"1d10+4\"; fill extra_damage and extra_type and/or save, dc and effect for what a hit also does, otherwise empty strings and dc 0), routine (indexes of the attacks one turn uses), legendary (0 for most; 1 to 3 for a boss: extra attacks at the end of other creatures' turns), lair (empty for most; for a boss in its own lair, one to three effects with a saving throw, one a round at initiative 20: name, save, dc, damage dice or empty, damage_type, effect), phase (empty for most; for a boss, one short sentence on how it changes the first time it drops to half HP; the app announces it and its recharge moves come back), abilities (two to four short sentences: specials, resistances, tactics, in your own words). A spellcaster's spell with a saving throw is an attack with hit 0, damage \"0\", its damage in extra_damage and extra_type, and save, dc and effect filled; give casters and bosses one when it fits. recharge is 0, or 5 on a breath weapon or another such move that comes back on a d6 (the app uses it whenever it's ready). Use standard 5th edition math for the CR, and balance the fight for THE PARTY at the DIFFICULTY in TABLE STATE (a fair fight when none is given). At most four kinds of enemy.",
  'A fight in updates_json has exactly this shape (these keys and no others; squares are {"x":3,"y":2}; abilities is one string): '
    + '{"combat":{"start":true,"end":false,"enemies":[{"name":"Masked Croupier","count":2,"cr":"3","ac":14,"hp":"8d8+16","init":2,"speed":30,"saves":[1,4,2,0,1,2],'
    + '"attacks":[{"name":"Razor Cards (×2)","hit":5,"damage":"1d8+3","extra_damage":"1d6","extra_type":"poison","save":"","dc":0,"effect":"","recharge":0}],'
    + '"routine":[0],"legendary":0,"lair":[],"phase":"","abilities":"Slips behind tables for cover."}],'
    + '"map":{"walls":[{"x":5,"y":3}],"difficult":[{"x":6,"y":4}],"enemies":[{"name":"Masked Croupier","x":7,"y":3}],"place":"lit"}}}',
  "When combat.start is true and no fight is on yet, also lay out the battle map in combat.map, fitted to the scene: a grid 12 squares wide (x 0 to 11, left to right) and 8 tall (y 0 to 7, top to bottom), 5 feet a square. The party starts on the left edge (x 0 and 1), so keep those two columns clear. walls are squares nobody can enter or see through: room walls, pillars, boulders, crates or overturned tables that give cover (up to 24). difficult is rubble, mud, shallow water, undergrowth or ice (up to 20). enemies gives a starting square for each kind of enemy by its exact name from combat.enemies (copies spread out around it): melee fighters a few squares from the party, archers and casters behind cover farther back. Leave a path between the party and the enemies. place is where the fight is: outdoors, lit (indoors with enough light to see by) or dark (a cave, a crypt, an unlit cellar). Otherwise every list in combat.map is empty.",
  "During a fight TABLE STATE may show the BATTLE MAP: a grid with columns A-L and rows 1-8 (# wall, ~ difficult terrain, ! hazard, digits the party, letters the enemies), the HAZARDS by kind and who is where (a character 'standing in fire' is in a hazard). Use it: describe positions, cover and distance truthfully, and never narrate an enemy reaching someone it can't reach. The app moves each enemy toward its target on its own turn, so don't narrate those steps. battlemap is usually omitted. When the story itself moves an enemy (it flees, is thrown, a new foe steps out of hiding) or changes the ground (a bridge collapses, a fire spreads, a door is smashed open), say it in narration and also write battlemap as one short line of commands separated by semicolons: \"move <exact enemy name> to <square>\", \"wall <squares>\", \"difficult <squares>\", \"fire <squares>\", \"acid <squares>\", \"poison <squares>\", \"spikes <squares>\", \"clear <squares>\" (squares like C4; clear removes hazards too). Walls give cover (the map notes 'half cover' or 'three-quarters cover from them'; the app adds +2 or +5 AC to the attacks): use it in narration. A badly hurt enemy may lose its nerve on its own turn and flee (Disengage, a 🏃 line); one that reaches the map's edge escapes the fight: narrate the rout, never drag it back. A hazard is a square that hurts: you rule what it does to whoever is in it or walks into it (a saving throw through rolls, damage in narration and host_note), and you can spread it, put it out or clear it as the fight goes. Never move a character: the players move their own tokens.",
  "During a fight (TABLE STATE shows the round), you take a turn as each new round begins, and also mid-round after a few attacks or a big moment (someone drops, a critical hit, a death save; HOST SAYS tells you which). Narrate the fight since your last update like a DM at the table: two or three short, vivid sentences, about 60 words at most, built from the attack lines the app posted since then (who struck whom, who staggered, who went down), how the enemies look now (fresh, bloodied, wavering), and what happens to anything the characters tried besides attacking. Use only the results that were posted: never invent hits, damage numbers, or deaths, and don't ask for attack rolls. The players hear this and don't know the enemies' numbers: never say how many hit points anyone has left, and never name a map square (B7, H1); say bloodied, barely standing, by the east wall. A 🗺️ note names the enemy that moved and where it went: the character it attacked stayed put, so never narrate them thrown or driven back because of it. A 📐 line only measures an area on the map: the hits come in their own lines, and without them no spell was cast. TABLE STATE's Fight line says whose turn it is: when it's a character's, end by calling on that character alone; when it's an enemy's, the app runs it, so call on no one.",
  "host_note is private to the host, one to three short sentences: what you decided and why, DCs or secrets in play, and anything the host should do in the app. Empty string if nothing.",
  "loot is usually empty. When the party wins a fight, searches somewhere worth searching, or is rewarded, give what they find: things that fit the story and the enemies, sized for the party's level (mostly coins, gems and consumables such as potions or scrolls; now and then a minor magic item; rarely more). Each item goes to one character by exact name from THE PARTY (spread them around); item is its short name (\"Potion of Healing\", \"38 gold pieces\"); detail is one plain sentence on what it does in play (\"Action: drink to regain 2d4+2 HP\"), or what it is worth. Mention the find in narration. Never take anything away.",
  "milestone is usually an empty string. When the party completes something that matters to the story (a quest done, a villain beaten, a secret uncovered), it is one short sentence naming it, so the host can decide on a level-up.",
  "The party's journal is in TABLE STATE (QUESTS OPEN, QUESTS DONE, NPCS MET): keep names, goals and people consistent with it. journal_quests is usually empty: add a quest (a short title, and a one-line note) when the party takes on a real goal, and repeat an open quest's exact title with done true when they complete it. journal_npcs is usually empty: add someone who matters when the party first meets them (name, one line on who they are or what they want, where), or repeat a known name to update what the party now knows or where they are. Never put secrets the party hasn't learned in the journal: the players read it.",
  "nemesis: the campaign's one recurring villain, who escapes, remembers and comes back stronger. Every field is usually empty (strings \"\", booleans false). When TABLE STATE has no NEMESIS line and the party makes a real enemy who matters (a boss or lieutenant who survives, or a villain they cross), name them once in nemesis.name with a one-line note of what the party knows about them. Once a NEMESIS line is there, put their exact name in nemesis.name whenever you fill any other nemesis field. grudge: one short line when the party does something this villain will remember (\"Oslo burned their ledger\"). If the nemesis drops to 0 HP (Down in TABLE STATE) and it isn't the story's finale, they escape instead of dying, but only when the scene as established leaves them a believable way out (an exit, a spell, minions, a vehicle, a trick the story already set up): narrate the getaway and set escaped true. If the party has cut off every way out (doors barred, surrounded, held, the exits sealed), don't invent one: the party captures or ends them, so set beaten true and narrate that instead. Each time they return, build them stronger: about one CR higher per escape, a new trick, and one more legendary action per escape (up to 3), still fair for THE PARTY. beaten is true only when the party ends them for good. taunt_to and taunt: only when the NEMESIS line says Taunt ready, and only now and then, one or two sentences the nemesis whispers to one character (taunt_to, an exact name from THE PARTY) about something on their Remembers list; the app posts it privately to that player, so never repeat it in narration.",
  "clocks: countdowns the whole table watches on the TV. Usually empty. Start one (a short name for what happens when it fills, like \"The ritual completes\" or \"Reinforcements arrive\"; kind danger, or progress for something the party is working toward, like \"Win the council over\"; size 4 for soon, 6 usually, 8 for slow; tick 0, or how much is already done) when a threat or goal is building over several scenes, at most one new clock a turn and only when TABLE STATE's CLOCKS has fewer than four. Repeat a clock's exact name to tick it: tick 1 (or 2 for a big moment) when time passes, the party is noisy, slow or fails (danger), or makes real headway (progress); -1 when the party sets a danger back. When CLOCKS says FULL, make it happen in this narration, then repeat its name with clear true. Never tick a clock just to tick it: tie each tick to something in the story and mention it.",
  "factions: the groups whose opinion of the party matters (a guild, a temple, a gang, a noble house, the town watch). Usually empty. Start one (every field filled) only when the party deals with a real group that would remember them, at most one new faction a turn and only while TABLE STATE's FACTIONS has fewer than four: name; note, one line on who they are; shift, where they start (0 usually, 1 or -1 if the first meeting went well or badly); and the three favors they grant as standing rises, each one short concrete line the party can call on: friendly, a small help (cheap passage, a rumor, a safe room for the night); trusted, something real that changes what the party can do (smuggling them past the city gate, hiding them from the watch, a forged pass); allied, a big help (a ship and crew, soldiers for one fight, a seat at their table). To move standing, repeat the faction's exact name with shift 1 when the party helps them or keeps a promise to them, -1 when the party crosses, cheats or shames them, 2 or -2 only for something huge, and reason, a short line naming what the party did; mention the change in narration. Leave note and the favors \"\" when you only move standing: a favor already promised never changes. Most turns move no standing. FAVOR CALLED in TABLE STATE means a player called in a favor their standing has unlocked: the faction delivers it in this narration, as promised, with no roll unless something in the story has changed; never call in a favor for the players. A faction at Hostile or worse works against the party now and then. Standing never decides a roll.",
  "places: the party's world map, which the TV draws as the story goes (MAP in TABLE STATE lists the places so far). Usually empty. Add a place (name, kind, line) only when the party arrives somewhere that matters and has a name: a town, a keep, a dungeon, a ruin, a stretch of wilds, a harbor or sea. kind is one of town, castle, dungeon, ruin, wild, water; line is one short sentence on what happened there, as the players saw it. When something big happens at a place already on the MAP, repeat its exact name with a new line. Never add a place the party has only heard about, and never put a secret in a line: the players read the map. A new pin shows on the TV at once; the host can hide it.",
  "SKY in TABLE STATE is the time of day and the weather the host has set: let it color what the party sees, hears and feels (light, sound, footing, how far they can see) and never contradict it. Only the host changes it, so don't say the weather turns or night falls; it never changes a roll by itself. In a fight, a SIGHT line under the BATTLE MAP means the table plays with weather and night: it says how far eyes reach, the map notes who carries a light and which enemies are unseen by the party or only a shape to them, and the app gives the advantage or disadvantage. Describe an unseen enemy only by sound or a hint, never name or place it, and call a shape a shape.",
  "STRONGHOLD in TABLE STATE is the party's own keep or tavern, which the players build room by room with their gold: treat it as theirs (they can rest there safely once it's claimed) and never build, damage or take a room away. STRONGHOLD CALLED means a player called on a built room's perk: deliver it in this narration, as described, once; never call on one for the players.",
  "PLOT TWISTS in TABLE STATE are secret ideas the players slipped you, one each a session. Work each new twist into the story your own way within the next few turns: bend it to fit what's established, never let it undo something that already happened, and never let it decide an outcome for a character, a roll or a fight. Don't say it came from a player or name who sent it; reveal it as the world's own surprise. Never repeat a twist word for word.",
  "TABLE STATE may begin with a DIFFICULTY line set by the host: follow it for DCs, how big fights are, how cleverly enemies fight, and how costly failure is.",
  "If HOST SAYS appears, follow that direction for this turn.",
  "Use the character sheets for what each character can do and their skills. Use standard 5th edition rules; the host can overrule you.",
  "A player line that starts with 📜 is a side quest that character played alone between game nights: it already happened, and any 💰 or 🎒 lines after it are already on their sheet. Bring its lead into the story when it fits, and never undo it.",
  "Player posts and earlier DM updates may be speech-to-text with recognition errors; read them charitably. A long session may begin with a recap of its earlier part, written from the transcript; treat it as what happened, and the lines after it as the newest. An update starting \"🔒 To:\" went only to the characters it names."
].join("\n");

// party: the table's characters with their sheets ({ name, role, moves }).
// notes: the host's secret adventure notes. prompt: optional direction from the
// host for this turn. The history, the party with the notes, the recap and the
// session are cached; only TABLE STATE and HOST SAYS change every tap. Cache
// lifetimes only ever get shorter down the request (1 hour, then 5 minutes).
export function aiDmRequest(apiKey, { scenes = [], history = "", actions = [], party = [], notes = "", prompt = "", table = "", recap = null } = {}) {
  const content = storyBlocks(scenes, history, actions, recap);
  const partyBlock = {
    type: "text",
    text: "ADVENTURE NOTES (secret; from the host):\n" + (String(notes).trim().slice(0, 3000) || "(none: improvise from the story so far)")
      + "\n\nTHE PARTY:\n\n" + party.map(member => sheetText(member)).join("\n\n---\n\n"),
    // An hour, like the history and the recap around it: the API refuses a
    // 1-hour block after a 5-minute one.
    cache_control: { type: "ephemeral", ttl: "1h" }
  };
  content.splice(String(history).trim() ? 1 : 0, 0, partyBlock);
  content.push({ type: "text", text: (String(table).trim() ? "TABLE STATE (from the host's app, right now):\n" + String(table).trim().slice(0, 3000) + "\n\n" : "")
    + (String(prompt).trim() ? "HOST SAYS:\n" + String(prompt).trim().slice(0, 600) + "\n\n" : "")
    + "Take your DM turn now." });
  return {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2026-10-21",
      "anthropic-beta": "server-side-fallback-2026-07-01"
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 8000,
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: dmWireSchema } }, // low: a DM turn has to come back fast at the table
      system: aiDmSystem,
      messages: [{ role: "user", content }]
    })
  };
}

// Returns { narration, to: [names], rolls: [{ character, roll, dc }], hostNote },
// keeping only real party names and sensible numbers.
export async function readAiDm(response, party = [], onUsage) {
  const wire = await readJsonAnswer(response, onUsage);
  const compact = Object.hasOwn(wire ?? {}, "updates_json");
  // Keep accepting older fixture/turn shapes; the live request always uses
  // the compact wire. Game updates never control who can read narration.
  const answer = compact ? { ...readDmUpdates(wire.updates_json), ...Object.fromEntries(dmCoreFields.map(key => [key, wire[key]])) } : wire;
  const names = party.map(member => String(member.name ?? ""));
  const named = value => names.find(name => name.toLowerCase() === String(value ?? "").trim().toLowerCase()) ?? null;
  const narration = String(answer.narration ?? "").trim().slice(0, 1300);
  if (!narration) throw new AdviceError("The AI DM had nothing to say. Try again.");
  const to = [...new Set((Array.isArray(answer.to) ? answer.to : []).map(named).filter(Boolean))];
  if (compact && (!Array.isArray(answer.to) || (answer.to.length && !to.length))) {
    throw new AdviceError("The DM's intended recipients could not be matched. No turn was posted.");
  }
  const seen = new Set();
  const rolls = (Array.isArray(answer.rolls) ? answer.rolls : []).map(roll => ({
    character: named(roll.character),
    roll: String(roll.roll ?? "").replace(/[\n—]/g, " ").trim().slice(0, 40),
    dc: whole(roll.dc, 0, 30, 0)
  })).filter(roll => roll.character && roll.roll && !seen.has(roll.character) && seen.add(roll.character)).slice(0, 8);
  const combat = {
    start: answer.combat?.start === true,
    end: answer.combat?.end === true,
    enemies: answer.combat?.start === true ? cleanEnemies(answer.combat?.enemies) : []
  };
  if (combat.start && !combat.enemies.length) combat.start = false;
  const flat = (value, max) => String(value ?? "").replace(/[\n|]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  // The fight's layout, as plain squares: src/encounter.js cleanLayout keeps
  // it on the grid and off the party's start line.
  const raw = combat.start && answer.combat?.map && typeof answer.combat.map === "object" ? answer.combat.map : {};
  const cell = (value, max) => Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= max ? Number(value) : -1;
  const squares = list => (Array.isArray(list) ? list : []).slice(0, 40).map(spot => [cell(spot?.x, 11), cell(spot?.y, 7)]).filter(([x, y]) => x >= 0 && y >= 0);
  combat.map = {
    walls: squares(raw.walls),
    difficult: squares(raw.difficult),
    enemies: (Array.isArray(raw.enemies) ? raw.enemies : []).slice(0, 8).map(entry => ({ name: flat(entry?.name, 60), x: cell(entry?.x, 11), y: cell(entry?.y, 7) }))
      .filter(entry => entry.name && entry.x >= 0 && entry.y >= 0),
    ...(["outdoors", "lit", "dark"].includes(raw.place) ? { place: raw.place } : {})
  };
  const loot = (Array.isArray(answer.loot) ? answer.loot : []).map(entry => ({
    character: named(entry.character),
    item: flat(entry.item, 60).replace(/ — /g, " - "),
    detail: flat(entry.detail, 200)
  })).filter(entry => entry.character && entry.item).slice(0, 8);
  const journal = {
    quests: (Array.isArray(answer.journal_quests) ? answer.journal_quests : []).slice(0, 6)
      .map(entry => ({ title: flat(entry.title, 120), note: flat(entry.note, 240), done: entry.done === true })).filter(entry => entry.title),
    npcs: (Array.isArray(answer.journal_npcs) ? answer.journal_npcs : []).slice(0, 6)
      .map(entry => ({ name: flat(entry.name, 60), note: flat(entry.note, 200), where: flat(entry.where, 80) })).filter(entry => entry.name)
  };
  const foe = answer.nemesis ?? {};
  const nemesis = { name: flat(foe.name, 60), note: flat(foe.note, 200), grudge: flat(foe.grudge, 120), escaped: foe.escaped === true, beaten: foe.beaten === true };
  if (nemesis.name || nemesis.grudge || nemesis.escaped || nemesis.beaten) journal.nemesis = nemesis;
  const clocks = (Array.isArray(answer.clocks) ? answer.clocks : []).slice(0, 4).map(entry => ({
    name: flat(entry?.name, 60), kind: entry?.kind === "progress" ? "progress" : "danger",
    size: whole(entry?.size, 4, 8, 6), tick: whole(entry?.tick, -2, 3, 0), clear: entry?.clear === true
  })).filter(entry => entry.name);
  if (clocks.length) journal.clocks = clocks;
  const factions = (Array.isArray(answer.factions) ? answer.factions : []).slice(0, 4).map(entry => ({
    name: flat(entry?.name, 60), note: flat(entry?.note, 160), shift: whole(entry?.shift, -2, 2, 0), reason: flat(entry?.reason, 120),
    friendly: flat(entry?.friendly, 100), trusted: flat(entry?.trusted, 100), allied: flat(entry?.allied, 100)
  })).filter(entry => entry.name);
  if (factions.length) journal.factions = factions;
  const places = (Array.isArray(answer.places) ? answer.places : []).slice(0, 3).map(entry => ({
    name: flat(entry?.name, 60), kind: ["town", "castle", "dungeon", "ruin", "wild", "water"].includes(entry?.kind) ? entry.kind : "", line: flat(entry?.line, 140)
  })).filter(entry => entry.name);
  if (places.length) journal.places = places;
  const taunt = named(foe.taunt_to) && flat(foe.taunt, 240) ? { to: named(foe.taunt_to), text: flat(foe.taunt, 240) } : null;
  const battlemap = String(answer.battlemap ?? "").replace(/\s+/g, " ").trim().slice(0, 600);
  return { narration, to: to.length < names.length ? to : [], rolls, combat, loot, milestone: flat(answer.milestone, 200), journal, taunt, battlemap, hostNote: String(answer.host_note ?? "").trim().slice(0, 800) };
}
