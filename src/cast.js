// NPC voices: who is speaking each quoted line of a DM update, and the voice
// each speaker gets. A speaker's voice comes from their name alone, so the
// same NPC sounds the same on every screen and every night, with nothing
// stored. Used by the browser's voices (app.js) and, as an identical copy at
// supabase/functions/dnd-voice/cast.js, by the natural voice, which reads the
// whole update in one clip and is told how each character sounds (no extra
// clips, so no extra cost and the same caps).

// Eight character voices. describe: for the natural voice's instructions;
// pitch and rate: for the browser's voices.
export const CAST_VOICES = [
  { id: "gravelly", describe: "a gravelly, weathered voice, slow and low", pitch: 0.7, rate: 0.9 },
  { id: "bright", describe: "a bright, quick, youthful voice", pitch: 1.3, rate: 1.08 },
  { id: "booming", describe: "a booming, commanding voice", pitch: 0.8, rate: 0.95 },
  { id: "breathy", describe: "a soft, breathy, secretive voice", pitch: 1.05, rate: 0.88 },
  { id: "reedy", describe: "a thin, reedy, nervous voice", pitch: 1.4, rate: 1.12 },
  { id: "silky", describe: "a smooth, silky, sly voice", pitch: 0.95, rate: 0.92 },
  { id: "gruff", describe: "a gruff, clipped soldier's voice", pitch: 0.85, rate: 1.05 },
  { id: "lilting", describe: "a warm, lilting, sing-song voice", pitch: 1.15, rate: 1 }
];

const VERBS = "says|said|asks|asked|growls|growled|whispers|whispered|shouts|shouted|yells|yelled|replies|replied|rasps|rasped|mutters|muttered|calls|called|snaps|snapped|hisses|hissed|laughs|laughed|booms|boomed|cries|cried|murmurs|murmured|barks|barked|sneers|sneered|purrs|purred|croaks|croaked|grumbles|grumbled|bellows|bellowed|answers|answered|adds|added|continues|continued|declares|declared|wheezes|wheezed|chuckles|chuckled|sighs|sighed|intones|intoned|warns|warned|pleads|pleaded|demands|demanded|roars|roared|sings|sang";
const PRONOUN = /^(he|she|they|it|him|her|them)$/i;
// "Name", "Two Names", "the guard", "the old woman" (a lowercase noun after an
// article, stopping before a clause: "the guard as he raises his spear").
const STOP = "(?!(?:as|and|while|then|who|whose|with|before|after|but|so|he|she|they|it|his|her|their|its|to|in|at|on|from|of|by|for|into|over|under)\\b)";
const WHO = "((?:[Tt]he|[Aa]n?) (?:" + STOP + "[a-z][\\w'’-]+ ){0,2}" + STOP + "[a-z][\\w'’-]+|(?:[A-Z][\\w'’-]+)(?: (?:of |the |de |von )?[A-Z][\\w'’-]+){0,2}|he|she|they|it)";
// After the quote: ", growls the guard" / "Mira says".
const AFTER = [new RegExp("^[,.!?…]?\\s*(?:" + VERBS + ")\\s+" + WHO), new RegExp("^[,.!?…]?\\s*" + WHO + "\\s+(?:\\w+ly\\s+)?(?:" + VERBS + ")\\b")];
// Before the quote: "Mira leans in and whispers:" / "The innkeeper:" / "Grak growls,".
const BEFORE = [new RegExp(WHO + "(?:\\s+[\\w'’-]+){0,6}?\\s+(?:" + VERBS + ")(?:\\s+[\\w'’-]+){0,3}\\s*[,:]?\\s*$"), new RegExp(WHO + "\\s*:\\s*$"),
  new RegExp("(?:" + VERBS + ")\\s+" + WHO + "\\s*[,:]?\\s*$")];
// The one doing something in a sentence ("The old woman cackles."), for a "she says".
const SUBJECT = new RegExp("^" + WHO + "\\s+[a-z]");

// The update's parts in order: narration, and quoted speech (double quotes
// of either kind; single quotes that open after a space and close before
// punctuation or a space, so "the guard's" isn't speech).
export function castParts(text) {
  const source = String(text ?? "");
  const parts = [];
  const pattern = /["“]([^"”]+)["”]|(^|\s)['‘]([^'’]+?)['’](?=[\s.,!?;:]|$)/gu;
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    const start = match.index + (match[2] ?? "").length;
    const before = source.slice(last, start).trim();
    if (before) parts.push({ text: before, quoted: false });
    const said = (match[1] ?? match[3]).trim();
    if (said) parts.push({ text: said, quoted: true, speaker: "" });
    last = match.index + match[0].length;
  }
  const rest = source.slice(last).trim();
  if (rest) parts.push({ text: rest, quoted: false });
  // Who says each quote: from the words right after it, else right before it.
  // A pronoun ("she says") is whoever spoke last.
  let previous = "";
  parts.forEach((part, index) => {
    if (!part.quoted) return;
    const after = parts[index + 1] && !parts[index + 1].quoted ? parts[index + 1].text : "";
    const before = parts[index - 1] && !parts[index - 1].quoted ? lastSentence(parts[index - 1].text) : "";
    // Words leading into this quote ("Grak growls:") say who first; else the
    // words after it ("…," says the guard).
    let who = "";
    for (const pattern of BEFORE) { const found = before.match(pattern); if (found) { who = found[1]; break; } }
    if (!who) for (const pattern of AFTER) { const found = after.match(pattern); if (found) { who = found[1]; break; } }
    who = speakerName(who);
    const pronoun = PRONOUN.test(who) || (!who && PRONOUN.test(speakerName(found(after) ?? "")));
    if (PRONOUN.test(who)) who = speakerName(before.match(SUBJECT)?.[1] ?? "");
    if (PRONOUN.test(who)) who = "";
    // "She whispers:" or "…," she says: whoever spoke last.
    if (!who && pronoun) who = previous;
    // Back-to-back quotes with nothing between them: the same speaker going on.
    if (!who && parts[index - 1]?.quoted) who = previous;
    part.speaker = who;
    if (who) previous = who;
  });
  return parts;
}
const found = text => { for (const pattern of AFTER) { const match = text.match(pattern); if (match) return match[1]; } return null; };
const lastSentence = text => (String(text).match(/[^.!?…]*$/u)?.[0] ?? "").trim() || String(text).trim();
// "The Guard" and "the guard" are the same speaker; "a voice" is nobody in particular.
const LEADING = /^(?:then|as|when|suddenly|finally|meanwhile|but|and|so|now|here|there|still|again|at last|slowly|quietly|instead|behind|beside|outside|inside|above|below|before|after)\s+/i;
export function speakerName(who) {
  let raw = String(who ?? "").trim();
  while (LEADING.test(raw)) raw = raw.replace(LEADING, "");
  const name = raw.replace(/\s+(?:from|of|in|at|on|with|behind|near|by|beside)\s.*$/i, "").replace(/^(?:the|a|an)\s+/i, "the ").replace(/\s+/g, " ").slice(0, 40);
  if (/^the (?:voice|someone|figure|stranger|whisper)$/i.test(name) || /^(?:someone|somebody)$/i.test(name)) return "";
  return /^the /i.test(name) ? name.toLowerCase() : name;
}

// A stable number from a name (FNV-1a).
export function nameHash(name) {
  let hash = 0x811c9dc5;
  for (const char of String(name).toLowerCase()) hash = Math.imul(hash ^ char.codePointAt(0), 0x01000193) >>> 0;
  return hash;
}
export const castVoice = name => CAST_VOICES[nameHash(name) % CAST_VOICES.length];

// The characters who speak in an update, each once, in order (six at most).
export function castOf(text) {
  const names = [];
  for (const part of castParts(text)) if (part.quoted && part.speaker && !names.includes(part.speaker) && names.length < 6) names.push(part.speaker);
  return names;
}

// For the natural voice: how each named speaker in this update sounds.
// Empty when no one is named.
export function castInstructions(text) {
  const names = castOf(text);
  if (!names.length) return "";
  return "Characters who speak in this update, each with their own voice: "
    + names.map(name => name.replace(/[^\p{L}\p{N} '’-]/gu, "") + " speaks in " + castVoice(name).describe).join("; ") + ".";
}
