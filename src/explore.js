// 🧭 Between fights: the skill rolls worth making right now, one tap each,
// under "What is … doing?" on the Scene tab. It reads the DM's latest update
// and the sheet; no Claude call, nothing stored. Pure helpers (no DOM).
import { rollableFrom } from "./dice.js";

// Every skill in words a new player knows, with what it's for.
export const VERBS = {
  "Perception": ["👀", "Look around"], "Investigation": ["🔎", "Search closely"], "Stealth": ["🥷", "Sneak"],
  "Insight": ["🧠", "Read someone"], "Persuasion": ["🤝", "Persuade"], "Deception": ["🎭", "Bluff"],
  "Intimidation": ["😠", "Threaten"], "Performance": ["🎶", "Perform"], "Athletics": ["💪", "Climb or force"],
  "Acrobatics": ["🤸", "Balance or tumble"], "Sleight of Hand": ["🤏", "Palm or pick"], "Arcana": ["✨", "Read the magic"],
  "History": ["📜", "Recall history"], "Religion": ["🕯️", "Recall the faith"], "Nature": ["🌿", "Read nature"],
  "Survival": ["🐾", "Track"], "Medicine": ["🩺", "Check a wound"], "Animal Handling": ["🐴", "Calm an animal"]
};
// Words in the DM's update that call for a skill.
const FITS = [
  [/["“”]|\b(says?|asks?|tells?|whispers?|answers?|innkeeper|barkeep|merchant|guards?|captain|noble|priest|stranger|crowd)\b/i, ["Insight", "Persuasion", "Deception", "Intimidation"]],
  [/\b(climb|cliff|walls?|gate|barred|boulder|rope|rubble|swim|river|current)\b/i, ["Athletics", "Acrobatics"]],
  [/\b(ledge|narrow|slippery|beam|leap|gap|chasm)\b/i, ["Acrobatics"]],
  [/\b(lock(ed)?|chest|pocket|purse|key|trap(ped)?|mechanism|lever)\b/i, ["Sleight of Hand", "Investigation"]],
  [/\b(runes?|glow(s|ing)?|magic(al)?|arcane|sigils?|ritual|portal|spell|enchant\w*)\b/i, ["Arcana"]],
  [/\b(altar|temple|shrine|god(s|dess)?|holy|prayers?|undead)\b/i, ["Religion"]],
  [/\b(ruins?|statue|crest|banner|ancient|king|queen|war|mural|inscription|tomb)\b/i, ["History"]],
  [/\b(tracks?|trail|footprints?|hoofprints?|forest|swamp|wilderness|hunt)\b/i, ["Survival", "Nature"]],
  [/\b(bleeding|blood|wound(ed|s)?|sick|poison(ed)?|fever|body|corpse)\b/i, ["Medicine"]],
  [/\b(horses?|wolf|wolves|hounds?|dogs?|beasts?|bears?|owl)\b/i, ["Animal Handling"]],
  [/\b(patrol|sentry|sentries|footsteps|asleep|shadows?|quiet(ly)?|hidden|upstairs|corridor)\b/i, ["Stealth", "Perception"]],
  [/\b(desk|books?|shelves|drawers?|papers?|letters?|room|bodies|clues?)\b/i, ["Investigation"]]
];
const ALWAYS = { "Perception": 2, "Investigation": 1, "Insight": 1, "Stealth": 1 };
const bonusOf = value => Number(String(value).replace("−", "-").match(/[+-]?\d+/)?.[0]) || 0;

// The `max` best picks: what the update calls for first, then what this
// character is good at. skills: the sheet's [name, ability, value, note].
export function exploreRolls(skills, sceneText = "", max = 6) {
  const text = String(sceneText ?? "");
  const calls = new Map();
  for (const [words, names] of FITS) if (words.test(text)) for (const name of names) calls.set(name, (calls.get(name) ?? 0) + 1);
  return (Array.isArray(skills) ? skills : []).filter(([name, , value]) => VERBS[name] && rollableFrom(value))
    .map(([name, , value, note]) => ({ name, value, icon: VERBS[name][0], verb: VERBS[name][1],
      score: Math.min(2, calls.get(name) ?? 0) * 4 + (ALWAYS[name] ?? 0) * 2 + bonusOf(value) + (note ? 1 : 0) }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, max)
    .map(({ score, ...pick }) => pick);
}

// This character's own roll since the DM's last update ("Perception 19"), or
// "": one go each, then it's the DM's move. A roll the DM asked for, an attack
// and damage don't count.
export function rolledSince(actions, name, since) {
  const mine = (Array.isArray(actions) ? actions : []).filter(action => action?.name === name && Number(action.created) > (Number(since) || 0));
  for (const action of mine.reverse()) {
    const found = String(action.text ?? "").match(/^🎲 (.+?): (\d+) \(/u);
    if (found && VERBS[found[1]]) return found[1] + " " + found[2];
  }
  return "";
}
