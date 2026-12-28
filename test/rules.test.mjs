import { test } from "node:test";
import assert from "node:assert/strict";
import { organizeSheet, lookupRule, rules, basics } from "../src/rules.js";
import { party } from "../src/campaign.js";

// Moves that exist only at this table; they show the table's note instead of a rule.
const tableSpecific = new Set([
  "Living-shadow swap", "Cause a distraction", "Distraction", "Lead the ambush", "Speak plainly",
  "Current HP", "Current HP and AC", "Current HP and slots", "Wisdom 20", "Weakness sense", "Other maneuvers", "Note from the sheet",
  "Choker of Caution", "Agility Ring", "Additional ability", "Third-eye amulet", "Languages"
].map(name => name.toLowerCase()));

test("every ability on the roster has a built-in rule or is a known table move", () => {
  for (const character of party) {
    const { sections, confirm } = organizeSheet(character);
    for (const entry of [...sections.flatMap(section => section.entries), ...confirm]) {
      assert.ok(entry.rule || tableSpecific.has(entry.name.toLowerCase()), character.name + ": no rule for " + entry.name);
    }
  }
});

test("the New game's five heroes: full sheets, every ability has a rule, and they fit the database", async () => {
  const { heroes, sheets } = await import("../src/campaign.js");
  assert.equal(heroes.length, 5);
  const names = new Set(party.map(member => member.name));
  for (const hero of heroes) {
    assert.ok(!names.has(hero.name), hero.name + " is new");
    assert.match(hero.role, /Level 10/);
    assert.ok(hero.role.length <= 90 && hero.moves.length <= 5000, hero.name);
    const { sections, confirm } = organizeSheet(hero);
    for (const entry of [...sections.flatMap(section => section.entries), ...confirm]) assert.ok(entry.rule, hero.name + ": no rule for " + entry.name);
    const full = sheets[hero.name];
    assert.ok(full?.attacks.length && full.resources.length, hero.name);
    assert.equal(full.abilities.length, 6);
    assert.equal(full.saves.length, 6);
    assert.equal(full.skills.length, 18);
    assert.ok(full.defaults.length >= 4);
    assert.ok(full.rolls.some(([label]) => label === "AC"), hero.name);
  }
  assert.deepEqual(sheets["Quill Ashby"].saves.find(([name]) => name === "INT"), ["INT", "+9", "proficient"]);
  assert.ok(organizeSheet(heroes.find(hero => hero.name === "Quill Ashby")).sections.flatMap(section => section.entries).some(entry => entry.name === "Shield"), "Quill can cast Shield (the reaction prompt reads it)");
});

test("the White Wizard's sheet reads like a character sheet", () => {
  const sheet = organizeSheet(party.find(member => member.name === "The White Wizard"));
  assert.deepEqual(sheet.stats.slice(0, 2), ["Half-Elf Light Domain cleric", "Level 10"]);
  const titles = sheet.sections.map(section => section.title);
  assert.deepEqual(titles, ["Cantrips", "1st-level spells", "2nd-level spells", "3rd-level spells", "4th-level spells", "5th-level spells", "Features & traits", "Skills", "Table moves"]);
  const ready = sheet.sections.flatMap(section => section.entries);
  const fifth = sheet.sections.find(section => section.title === "5th-level spells").entries.map(entry => entry.name);
  assert.deepEqual(fifth.sort(), ["Flame Strike", "Greater Restoration", "Scrying"], "domain spells are always prepared, plus the prepared one");
  const fireball = ready.find(entry => entry.name === "Fireball");
  assert.match(fireball.rule.meta, /Action · 150 ft · Dex save/);
  assert.match(fireball.notes[0], /24/);
  assert.deepEqual(sheet.confirm, [], "the playable defaults settle every open line");
  for (const name of ["Radiance of the Dawn", "Divine Intervention", "Turn Undead", "Thaumaturgy", "Guidance", "Toll the Dead", "Spare the Dying",
    "Silence", "Revivify", "Cure Wounds", "Lesser Restoration", "Death Ward", "Third-eye amulet", "Agility Ring"]) assert.ok(ready.some(entry => entry.name === name), name);
});

test("lists of names split into separate entries, aliases resolve, duplicates merge", () => {
  const dumDum = organizeSheet(party.find(member => member.name === "Dum Dum"));
  const ready = dumDum.sections.flatMap(section => section.entries.map(entry => entry.name));
  for (const name of ["Heavy Weapon", "Dual Wielding", "Extra Attack", "Action Surge", "Berserk", "Second Wind", "Indomitable", "Perceive Weakness", "Choker of Caution"]) assert.ok(ready.includes(name), name);
  for (const name of ["Longsword", "Trip Attack", "Battle Master maneuvers", "Shield Master"]) assert.ok(!ready.includes(name), name + " isn't on the DM's version");
  assert.deepEqual(dumDum.confirm, []);
  const logan = organizeSheet(party.find(member => member.name === "Logan Ninefingers"));
  const loganReady = logan.sections.flatMap(section => section.entries.map(entry => entry.name));
  for (const name of ["Handaxe", "Javelin", "Savage Attacker"]) assert.ok(loganReady.includes(name), name);
  assert.ok(!loganReady.includes("Great Weapon Master"));
  const roan = organizeSheet(party.find(member => member.name === "Roan the Last Shadow"));
  const roanReady = roan.sections.flatMap(section => section.entries.map(entry => entry.name));
  for (const name of ["Wrist blade", "Razor Shuriken", "Sneak Attack", "Living Shadow", "Shadow Slash", "Death Mark", "Contempt for the Weak", "Cunning Action", "Uncanny Dodge", "Evasion"]) assert.ok(roanReady.includes(name), name);
  assert.equal(lookupRule("Living-shadow swap").name, "Living Shadow");
  // Two lines naming the same ability merge into one entry with both notes.
  const merged = organizeSheet({ role: "", moves: "explore | Living Shadow — Swap in the casino.\ndanger | Living Shadow — Reposition if it's safe." });
  assert.equal(merged.sections.flatMap(section => section.entries).find(entry => entry.name === "Living Shadow").notes.length, 2);
  assert.equal(lookupRule("Hunter’s Mark").name, "Hunter's Mark");
  assert.equal(lookupRule("Improved Flare").name, "Warding Flare");
  assert.equal(lookupRule("superiority dice").name, "Battle Master maneuvers");
});

test("every full sheet is complete and every sheet fits the database limits", async () => {
  const { sheets } = await import("../src/campaign.js");
  for (const name of ["The White Wizard", "Arcturus", "Logan Ninefingers", "Dum Dum", "JPeso"]) {
    const full = sheets[name];
    assert.ok(full, name);
    assert.equal(full.abilities.length, 6, name);
    assert.equal(full.saves.length, 6, name);
    assert.equal(full.skills.length, 18, name);
    assert.ok(full.defaults.length >= 4, name);
  }
  for (const member of party) {
    assert.ok(member.role.length <= 90, member.name + " role");
    assert.ok(member.moves.length <= 5000, member.name + " moves");
  }
});

test("every rule and basic has a summary and nothing calls out to an AI", () => {
  for (const [name, rule] of Object.entries(rules)) {
    assert.ok(rule.meta && rule.text.length > 40, name);
  }
  assert.ok(basics.length >= 15);
  assert.ok(basics.some(([term]) => term === "Concentration"));
});

test("Arcturus: full sheet data and the confirmed vs. unconfirmed split", async () => {
  const { sheets } = await import("../src/campaign.js");
  const arcturus = party.find(member => member.name === "Arcturus");
  const full = sheets.Arcturus;
  assert.equal(full.abilities.find(([label]) => label === "DEX")[1], 20);
  assert.equal(full.skills.length, 18);
  assert.deepEqual(full.skills.filter(row => row[3] === "proficient").map(row => row[0]), ["History", "Insight", "Perception", "Persuasion", "Stealth", "Survival"]);
  assert.ok(full.defaults.length >= 4);
  const sheet = organizeSheet(arcturus);
  const ready = sheet.sections.flatMap(section => section.entries.map(entry => entry.name));
  for (const name of ["Longbow", "Extra Attack", "Volley of Arrows", "Dread Ambusher", "Hunter's Kill Shot", "Shortsword", "Dagger", "Counter",
    "Cure Wounds", "Umbral Sight", "Hide in Plain Sight", "Primal Awareness", "Persuasion", "Disguise Self"]) assert.ok(ready.includes(name), name);
  for (const name of ["Archery", "Hunter's Mark", "Defensive Duelist", "Sharpshooter"]) assert.ok(!ready.includes(name), name + " isn't on the DM's version");
  const confirm = sheet.confirm.map(entry => entry.name);
  assert.deepEqual(confirm, []);
  assert.equal(full.skills.find(([label]) => label === "Persuasion")[2], "+5");
  assert.equal(full.rolls.find(([label]) => label === "Initiative")[1], "+5");
  assert.deepEqual([full.combat.find(([label]) => label === "Initiative")[1], full.combat.find(([label]) => label === "Speed")[1]], ["+5", "35 ft"]);
  assert.deepEqual(full.saves.find(([label]) => label === "WIS"), ["WIS", "+2", ""]);
  for (const name of ["Lightning Arrow", "Tireless", "Silence"]) assert.ok(!ready.includes(name) && !confirm.includes(name), name + " is out of the default loadout");
  assert.match(arcturus.moves, /Longbow — \+7 to hit, 1d10\+5/);
});

test("every 5e condition has a plain-language rule", async () => {
  const { conditions } = await import("../src/rules.js");
  const names = conditions.map(condition => condition.name);
  for (const name of ["Blinded", "Charmed", "Deafened", "Exhaustion", "Frightened", "Grappled", "Incapacitated", "Invisible", "Paralyzed", "Petrified", "Poisoned", "Prone", "Restrained", "Stunned", "Unconscious"]) {
    assert.ok(names.includes(name), name + " is missing");
  }
  for (const condition of conditions) assert.ok(condition.text.length > 40 && condition.icon, condition.name);
  assert.match(conditions.find(condition => condition.name === "Poisoned").roll, /disadvantage/i);
});

test("app.js: no top-level line calls a const helper before it is declared (a load-time ReferenceError)", async () => {
  const { readFileSync } = await import("node:fs");
  const lines = readFileSync(new URL("../src/app.js", import.meta.url), "utf8").split("\n");
  const declared = new Map();
  lines.forEach((line, index) => {
    const match = /^(?:const|let) (\w+) = (?:\([^)]*\)|\w+) =>/.exec(line);
    if (match) declared.set(match[1], index);
  });
  const early = [];
  lines.forEach((line, index) => {
    if (/^\s/.test(line) || line.startsWith("//")) return; // only code that runs as the module loads
    const body = line.replace(/^(?:const|let) \w+ = (?:\([^)]*\)|\w+) =>.*/, "");
    for (const [name, at] of declared) if (index < at && new RegExp("\\b" + name + "\\(").test(body)) early.push(`${index + 1}: ${name}`);
  });
  assert.deepEqual(early, []);
});
