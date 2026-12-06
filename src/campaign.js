// Starter roster and recap for the Onyx Jewel campaign. Shared by the local
// server (src/worker.js) and the hosted app (new rooms are seeded from here).
function profile(name, role, moves) {
  return { name, role, moves: moves.join("\n"), historyImported: true };
}

export const party = [
  profile("The White Wizard", "Half-Elf Light Domain cleric · Level 10 · AC 17 · spell DC 16, +8", [
    "combat | Sacred Flame — DC 16 Dex save; 2d8+4 radiant with Potent Spellcasting, nothing on a save.",
    "combat | Toll the Dead — DC 16 Wis save; 2d12+4 necrotic if the target is hurt, 2d8+4 if not; nothing on a save.",
    "combat | Fireball — Always prepared (Light Domain). Hit four musket guards for 24 at DC 16. Dex save, 8d6, half on a save; 3rd-level slot.",
    "combat | Flame Strike — Always prepared: DC 16 Dex save, 4d6 fire + 4d6 radiant; one of two 5th-level slots.",
    "combat | Radiance of the Dawn — Channel Divinity (2 per short rest): DC 16 Con save, 2d10+10 radiant to chosen enemies within 30 ft.",
    "combat | Burning Hands, Faerie Fire, Scorching Ray, Flaming Sphere — Light Domain spells, always prepared.",
    "combat | Bless, Command, Guiding Bolt, Spiritual Weapon, Spirit Guardians — Prepared. Spiritual Weapon and Guiding Bolt: +8 to hit.",
    "combat | Potent Spellcasting — Adds +4 (Wis) to cleric cantrip damage.",
    "danger | Wall of Fire — Always prepared; got the party out of the goblin horde. 4th-level slot, concentration.",
    "danger | Warding Flare — 4 per long rest (Wis +4); Improved Flare can protect an ally within 30 ft.",
    "danger | Guardian of Faith, Daylight — Light Domain spells, always prepared.",
    "danger | Silence, Dispel Magic, Death Ward — Prepared.",
    "danger | Third-eye amulet — The White Wizard carries it. Action, touching it: bring down a force field or magical barrier, or draw in a large burst of power or energy. Once per long rest (again sooner risks a backlash); where the energy goes is the DM's call (its last wearer, a warlock, became a dragon when it was pulled from his forehead).",
    "danger | Agility Ring — When the DM calls for it, a Dexterity save to dodge; the DM sets the DC and the outcome.",
    "aid | Healing Word — Bonus action, 60 ft, 1d4+4 at 1st level.",
    "aid | Cure Wounds, Lesser Restoration, Revivify, Greater Restoration — Prepared. Cure Wounds: touch, 1d8+4. Revivify and Greater Restoration need diamonds.",
    "aid | Spare the Dying — Cantrip: stabilize a dying creature you touch.",
    "aid | Guidance — Cantrip: +1d4 to one ability check.",
    "explore | Detect Magic — Prepared; used in the casino. Can be cast as a ritual.",
    "explore | Light, Thaumaturgy — Cantrips used in play.",
    "explore | Scrying — Always prepared; 10 minutes to cast.",
    "explore | Darkvision, Fey Ancestry — Half-elf traits.",
    "explore | Perception, Insight, Arcana, Religion, Medicine — Proficient: +8, +8, +4, +4, +8.",
    "social | Persuasion — +6, proficient.",
    "social | Intimidation — +2; rolled a 19 on the casino guard.",
    "any | Divine Intervention — New at Level 10: action, d100 of 10 or lower; the DM decides what happens.",
    "any | Turn Undead — Channel Divinity; at Level 10 it destroys CR 1 or lower undead that fail."
  ]),
  profile("Arcturus", "Wood Elf Gloom Stalker ranger · Level 10 · AC 17 · spell DC 14, +6", [
    "combat | Longbow — +11 to hit with Archery (+5 Dex, +4 proficiency, +2 Archery), 1d8+5 piercing, 150/600 ft. Two shots per Attack action; disadvantage if a hostile creature that can see you is within 5 ft.",
    "combat | Extra Attack — Two attacks with the Attack action.",
    "combat | Dread Ambusher — Legacy version: +2 (Wis) to initiative, +10 ft on the first combat turn, and a third shot on that turn that deals an extra 1d8.",
    "combat | Alert — Level 10 bonus feat from the DM: +5 initiative (+12 total), can't be surprised while conscious, and hidden attackers get no advantage just for being unseen.",
    "combat | Archery — Fighting style: +2 to ranged weapon attack rolls.",
    "combat | Sharpshooter — Table ruling: ignore half and three-quarters cover and no long-range disadvantage. The −5/+10 option is off.",
    "combat | Hunter’s Mark — Known. Bonus action, concentration, +1d6 on each hit; moving it is free.",
    "combat | Ensnaring Strike, Hail of Thorns — Known: a slot on your next hit to restrain (Str save) or burst thorns (Dex save, 1d10).",
    "combat | Shortsword — +9 to hit, 1d6+5 piercing (finesse). Use when an enemy is in your face.",
    "combat | Dagger — +9 to hit, 1d4+5 piercing (finesse), thrown 20/60 ft.",
    "danger | Defensive Duelist — From the Ring of the Dragon Champion: reaction when a melee attack hits while you hold a finesse weapon (not the longbow); add +4 to AC against it.",
    "danger | Absorb Elements — Known: reaction to resist acid, cold, fire, lightning, or thunder damage, and add 1d6 to your next melee hit.",
    "danger | Fear — Gloom Stalker spell: 30-ft cone, Wis save or frightened and must flee.",
    "danger | Iron Mind — Legacy Gloom Stalker: proficient in Wisdom saves (+6).",
    "aid | Cure Wounds — Known: touch, 1d8+2.",
    "explore | Umbral Sight — Darkvision to 90 ft at this table; invisible to creatures relying on darkvision to see you in darkness (not automatically hidden).",
    "explore | Hide in Plain Sight — Level 10 (legacy ranger): a minute of camouflage gives +10 Stealth while you stay still.",
    "explore | Pass Without Trace, Rope Trick — Known: +10 Stealth for the party (concentration); a hidden space for a short rest.",
    "explore | Primeval Awareness — Action, spend a spell slot: for 1 minute per slot level, sense whether aberrations, celestials, dragons, elementals, fey, fiends, or undead are within 1 mile (6 in a favored terrain). No location or count.",
    "explore | Mask of the Wild — Wood elf: try to hide when only lightly obscured by foliage, rain, snow, or mist.",
    "explore | Stealth — +9; +19 under Pass Without Trace. Moving into cover alone doesn't give advantage; hiding needs the DM's OK and normally your action.",
    "explore | Perception, Survival, Insight, History — Proficient: +6, +6, +6, +5 (passive Perception 16).",
    "social | Persuasion — +4, proficient from the Exiled Noble background.",
    "social | Disguise Self — Gloom Stalker spell: 1 action, 1 hour, no concentration, looks only. Passed as a casino guard (natural 20 on Performance).",
    "explore | Favored Enemy — Humanoids (humans and dwarves) and dragons: advantage on Survival checks to track them and on Intelligence checks to recall information about them. Speaks Dwarvish and Draconic.",
    "explore | Natural Explorer — Favored terrains: forest, Underdark, mountain. On an hour or more of travel there, difficult terrain doesn't slow the group, they can't get lost except by magic, and he stays alert while foraging, tracking, or navigating (normal-pace stealth only when alone)."
  ]),
  profile("Logan Ninefingers", "Variant Human Berserker barbarian · Level 10 · AC 16 · speed 40 · played by Derek", [
    "combat | Rage — Bonus action, 4 per long rest: advantage on Strength checks and saves, +3 damage, resistance to physical damage.",
    "combat | Greataxe — +8 to hit; 1d12+4, or 1d12+7 raging. Reach 5 ft.",
    "combat | Handaxe, Javelin — Thrown: +8 to hit, 1d6+4. Handaxe 20/60 ft (2 carried), javelin 30/120 ft (4 carried). Thrown attacks are ranged: no Rage damage, Reckless, or Brutal Critical.",
    "combat | Extra Attack — Two swings per Attack action.",
    "combat | Savage Attacker — Feat: once a turn, reroll a melee weapon's damage dice and use either total.",
    "combat | Reckless Attack — 2d20 keep the higher; enemies get advantage on you until your next turn. A prone foe gives advantage without the downside.",
    "combat | Frenzy — While frenzied, a bonus-action melee attack each turn after the first; one level of exhaustion when the rage ends.",
    "combat | Brutal Critical — Crits deal 3d12+7 while raging.",
    "combat | Intimidating Presence — 2014 rules: action, one creature within 30 ft that can see or hear you makes a DC 11 Wis save or is frightened until the end of your next turn. Extend it with your action each turn; a creature that saves is immune for 24 hours.",
    "danger | Danger Sense — Advantage on Dex saves against effects you can see.",
    "danger | Distraction — Drew the casino guards away so the party could move.",
    "explore | Feral Instinct — Advantage on initiative; if surprised, rage first and act anyway.",
    "explore | Fast Movement — Speed 40 ft without heavy armor.",
    "explore | Athletics, Perception, Survival — Proficient: +8, +5, +5 (passive Perception 15).",
    "social | Intimidation — +3, proficient.",
    "any | Unarmored Defense — AC 16 (10 + Dex 2 + Con 4).",
    "any | Mindless Rage — Can't be charmed or frightened while raging."
  ]),
  profile("Dum Dum", "Variant Human Battle Master fighter (gladiator) · Level 10 · AC 20", [
    "combat | Longsword — +8 to hit, 1d8+6 slashing one-handed (Dueling +2). Two attacks per Attack action.",
    "combat | Dueling — Fighting style: +2 damage with a one-handed melee weapon and no other weapon.",
    "combat | Extra Attack — Used in the casino: the second attack can go to a different enemy.",
    "combat | Combat Superiority — 5 superiority dice (d10) per short rest; maneuver DC 16.",
    "combat | Trip Attack — On a hit: +1d10 damage, and a Large or smaller target makes a DC 16 Strength save or falls prone.",
    "combat | Goading Attack — On a hit: +1d10, and DC 16 Wis save or the target has disadvantage attacking anyone but Dum Dum.",
    "combat | Menacing Attack — On a hit: +1d10, and DC 16 Wis save or the target is frightened of Dum Dum until Dum Dum's next turn ends.",
    "combat | Disarming Attack — On a hit: +1d10, and DC 16 Str save or the target drops an item of Dum Dum's choice.",
    "combat | Pushing Attack — On a hit: +1d10, and a Large or smaller target makes a DC 16 Str save or is pushed up to 15 ft.",
    "combat | Precision Attack — Add a superiority die to an attack roll, before or after rolling but before the DM says hit or miss.",
    "combat | Riposte — Reaction when a creature misses Dum Dum in melee: attack it, adding the superiority die to the damage.",
    "combat | Action Surge — Once per short rest: a second action, for four attacks in one turn.",
    "combat | Shield Master — Feat: shove with the shield as a bonus action after attacking; add the shield's +2 to Dex saves against effects aimed only at Dum Dum.",
    "combat | Lead the ambush — Led the party's ambush on the casino guards.",
    "aid | Second Wind — Bonus action: regain 1d10+10 HP, once per short rest.",
    "danger | Break free — Broke out of a guard's hold (and his wrist). Athletics +8.",
    "danger | Indomitable — Reroll a failed saving throw once per long rest.",
    "explore | Know Your Enemy — Watch or talk with a creature for a minute to learn how it compares to you.",
    "danger | Choker of Caution — Warns of danger like a spider-sense; the DM says when it triggers. No action, no bonus.",
    "explore | Weakness sense — No action, once per turn: Dum Dum senses weak points in a creature, structure, or area he can see within 60 ft (a cracked wall, an unstable floor). The DM gives one clue. The shadow clones were hurt by fire, lightning, and ordinary physical attacks.",
    "explore | Acrobatics, Insight — Proficient: +5, +5.",
    "social | Intimidation, Performance — Proficient: +3, +3. Gladiator crowd work.",
    "social | Speak plainly — Dum Dum's blunt, protective style got the bartender to point the way."
  ]),
  profile("Roan the Last Shadow", "Human Rogue (Master of Shadows) · Level 10 · AC 17 · shadow DC 17", [
    "combat | Wrist blade — +9 to hit, 1d6+5 slashing (finesse), 5 ft. One attack per Attack action (no Extra Attack).",
    "combat | Razor Shuriken — Q: action, +9 ranged weapon attack, 1d6+5 piercing, 60 ft, no energy. With Living Shadow up, 1 energy for the shadow's copied Q: a separate +9 roll, 1d6 piercing, measured from the shadow.",
    "combat | Sneak Attack — 5d6 once per turn on one hit with advantage, or with an active ally within 5 ft of the target (the shadow doesn't count).",
    "combat | Contempt for the Weak — Passive: once per turn, +1d6 necrotic on a hit against a creature at or below half its HP (the DM confirms). Stacks with Sneak Attack.",
    "combat | Shadow Slash — E: bonus action, 1 energy. Every enemy within 5 ft of Roan or his shadow makes a DC 17 Dex save: 2d6 slashing and −10 ft speed, half and no slow on a save. No Sneak Attack.",
    "combat | Death Mark — R: bonus action, 2 energy, once per short rest. Teleport next to an enemy within 30 ft and mark it; at the end of his next turn it takes 2d6 necrotic + half the damage Roan dealt it meanwhile (that half capped at 20).",
    "danger | Living Shadow — W: bonus action, 1 energy, a shadow within 30 ft for 1 minute (AC 17, 1 HP). Swap places with it as a bonus action within 60 ft, free.",
    "danger | Cunning Action — Bonus action: Dash, Disengage, or Hide. No energy.",
    "danger | Uncanny Dodge — Reaction: halve the damage of an attack that hits Roan from an attacker he can see.",
    "danger | Evasion — Dex saves for half damage: none on a success, half on a failure.",
    "danger | Cause a distraction — Planned the casino distraction with Logan. Ask what would draw the guards.",
    "explore | Stealth, Acrobatics, Perception, Investigation — Expertise: +13, +13, +10, +9 (passive Perception 20).",
    "explore | Sleight of Hand — +9, proficient.",
    "explore | Thieves' Cant — Rogue coded speech and signs.",
    "social | Intimidation — +5, proficient.",
    "explore | Shadow vision — Bonus action: see (not hear) through the Living Shadow until the start of his next turn, his own eyes shut meanwhile. Not through closed doors.",
    "explore | Thieves' tools — +9, proficient: locks and traps.",
    "social | Languages — Common, Dwarvish, and Thieves' Cant."
  ]),
  profile("JPeso", "Hill Dwarf College of Lore bard · Level 10 · AC 14 · spell DC 16, +8", [
    "combat | Vicious Mockery — Cantrip, 60 ft: DC 16 Wis save, 2d4 psychic and disadvantage on its next attack; nothing on a save. His favorite weapon.",
    "combat | Dissonant Whispers — 1st-level slot: DC 16 Wis save, 3d6 psychic and it flees with its reaction; half and no flee on a save.",
    "combat | Cutting Words — Reaction, 60 ft: spend a Bardic Inspiration, subtract a d10 from an enemy's attack, check, or damage roll after it rolls.",
    "combat | Hideous Laughter, Hypnotic Pattern, Hold Monster — DC 16 Wis saves, concentration: take enemies out of the fight instead of fighting them.",
    "combat | Haste, Greater Invisibility — Concentration: make an ally the dangerous one. Haste is a Magical Secret.",
    "combat | Rapier — +6 to hit, 1d8+2 piercing. One attack per Attack action; he'd much rather talk.",
    "combat | Dagger — +6 to hit, 1d4+2, thrown 20/60 ft.",
    "danger | Counterspell — Magical Secret: reaction, stop a spell being cast within 60 ft.",
    "danger | Invisibility, Dimension Door — For leaving a fight, or a bar tab, in a hurry.",
    "danger | Dwarven Resilience — Advantage on saves against poison and resistance to poison damage: nobody drinks him under the table.",
    "aid | Bardic Inspiration — Bonus action, 60 ft: an ally gets a d10 for one check, attack, or save in the next 10 minutes. 4 uses, back on a short rest.",
    "aid | Healing Word — Bonus action, 60 ft, 1d4+4.",
    "aid | Mass Cure Wounds — 5th-level slot: up to six creatures in a 30-ft sphere regain 3d8+4.",
    "aid | Aura of Vitality — Magical Secret, 3rd-level, concentration: a bonus action each turn heals one creature within 30 ft for 2d6.",
    "aid | Revivify — Magical Secret: needs 300 gp of diamonds.",
    "aid | Song of Rest — Short rest: allies who spend Hit Dice regain an extra 1d8.",
    "aid | Countercharm — Action: allies within 30 ft have advantage on saves against being frightened or charmed.",
    "social | Persuasion, Deception, Performance — Expertise: +12 each. He has talked his way into, and out of, every bar in the city.",
    "social | Insight — Expertise: +9. Knows when someone is bluffing at the table.",
    "social | Charm Person, Suggestion, Calm Emotions, Friends — Talk magic. Suggestion lasts up to 8 hours.",
    "social | Jack of All Trades — +2 to any ability check he isn't proficient in, initiative included.",
    "explore | Perception, History, Investigation, Sleight of Hand — Proficient: +5, +4, +4, +6 (passive Perception 15).",
    "explore | Minor Illusion, Prestidigitation — Cantrips. Prestidigitation chills a drink or warms it.",
    "explore | Brewer's supplies — Proficient: names any drink's origin, strength, and whether someone has doctored it.",
    "explore | Darkvision, Stonecunning — Hill dwarf traits.",
    "any | Magical Secrets — Four spells from other classes: Counterspell, Haste, Revivify, Aura of Vitality.",
    "any | Expertise — Persuasion, Deception, Performance, and Insight at double proficiency."
  ])
];

export const recap = "Last time: the party reached the casino’s upper secure area by elevator and defeated four musket guards (the White Wizard’s Fireball hit for 24). A surviving guard was magically strangled before he could reveal the vault’s secrets. The jewel’s location, the vault’s wards, the killer, and the employer are still unknown. Everyone is now Level 10.";

// Full sheets for characters that have one (keyed by name). Shown on the
// Character sheet panel above the ability sections; reference only, so it
// lives in the app rather than the table's editable sheet.
export const sheets = {
  "The White Wizard": {
    // Structured attacks for the Combat tab (from the sheet above). hit: to-hit
    // bonus for an attack roll; save/dc: the target saves instead; half: half
    // damage on a successful save. ability: the modifier it uses (to hit and,
    // unless addMod is false, damage). bonus: other to-hit bonuses;
    // damageBonus: other flat damage (Dueling), shown in the damage math.
    // attackOptions: toggles that change the roll. They stay on for the
    // character (also after a reload) unless lasts says otherwise: "attack"
    // turns off after one attack (Dread Ambusher shot, a maneuver), "turn" when
    // that character's turn ends (Reckless). cast: a slot level spent once when
    // first ticked; with concentration it stays up only while Concentrating.
    // choices: which one (a maneuver), named in the hit report with its save.
    // perAction: attacks per Attack action (Extra Attack), counted on the card.
    // unconfirmed: not yet approved by the DM; the card says so.
    // ranged: a thrown or ranged attack, so melee-only options (melee: true,
    // like Raging and Reckless) and Brutal Critical don't apply.
    // concentration (on a lasting spell): casting it starts Concentrating, and
    // it stops being free once concentration ends.
    attacks: [
      { name: "Spiritual Weapon", ability: "WIS", slot: 2, lasting: true, hit: 8, damage: "1d8+4", type: "force", note: "Bonus action; no concentration. One slot when cast; it lasts a minute, and attacking with it again is free." },
      { name: "Guiding Bolt", ability: "WIS", slot: 1, upcast: "1d6", hit: 8, addMod: false, damage: "4d6", type: "radiant", note: "1st-level slot; next attack on the target has advantage." },
      { name: "Sacred Flame", ability: "WIS", save: "Dex", dc: 16, damage: "2d8+4", type: "radiant", note: "Cantrip; nothing on a save." },
      { name: "Toll the Dead · hurt target", ability: "WIS", save: "Wis", dc: 16, damage: "2d12+4", type: "necrotic", note: "Cantrip, against a target that's missing any HP (Bloodied, or hit earlier). Nothing on a save." },
      { name: "Toll the Dead · unhurt target", ability: "WIS", save: "Wis", dc: 16, damage: "2d8+4", type: "necrotic", note: "Cantrip, against a target at full HP. Nothing on a save." },
      { name: "Spirit Guardians", area: true, ability: "WIS", slot: 3, upcast: "1d8", lasting: true, concentration: true, addMod: false, save: "Wis", dc: 16, damage: "3d8", type: "radiant", half: true, note: "Concentration, 10 minutes, 15-ft aura: each enemy that starts its turn there or enters it saves. One slot when cast (you start concentrating); later rounds are free until concentration ends." },
      { name: "Fireball", area: true, ability: "WIS", slot: 3, upcast: "1d6", addMod: false, save: "Dex", dc: 16, damage: "8d6", type: "fire", half: true, note: "3rd-level slot; 20-ft radius, each creature takes the same roll." },
      { name: "Flame Strike", area: true, ability: "WIS", slot: 5, addMod: false, save: "Dex", dc: 16, damage: "4d6+4d6", type: "fire + radiant", half: true, note: "5th-level slot." },
      { name: "Radiance of the Dawn", area: true, ability: "WIS", spends: "Channel Divinity", addMod: false, save: "Con", dc: 16, damage: "2d10+10", type: "radiant", half: true, note: "Channel Divinity; enemies within 30 ft." }
    ],
    attackOptions: [],
    // Healing from the Resources card: heal is the dice (with the modifier);
    // slot/upcast as for attacks; spends a feature; self: only on yourself.
    heals: [
      { name: "Healing Word", slot: 1, upcast: "1d4", heal: "1d4+4", note: "Bonus action, 60 ft; 1d4 more for each slot level above 1st." },
      { name: "Cure Wounds", slot: 1, upcast: "1d8", heal: "1d8+4", note: "Action, touch; 1d8 more for each slot level above 1st." }
    ],
    // Limited uses: spell slots by level, and features with uses per rest
    // (covers: the sheet abilities that need it, or [name, cost] when one use
    // takes more; default is its own name).
    // per "never": not refilled by rests (potions, javelins).
    resources: [
      { name: "Spell slots", slots: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 }, per: "long" },
      { name: "Channel Divinity", max: 2, per: "short", covers: ["Radiance of the Dawn", "Turn Undead"], note: "Radiance of the Dawn or Turn Undead." },
      { name: "Warding Flare", max: 4, per: "long", note: "Reaction: impose disadvantage on an attack against you (or an ally within 30 ft)." },
      { name: "Healing potions", max: 3, per: "never", note: "2d4+2 each; drink one from Healing below. Tap a dot back when you find more." },
      { name: "Third-eye amulet", max: 1, per: "long", note: "Bring down a force field or draw in a burst of energy. Using it again before a long rest risks a backlash." }
    ],
    rolls: [["Spell attack", "+8"], ["Spell save DC", "16"], ["Sacred Flame", "2d8+4"], ["AC", "17"], ["Initiative", "+1"], ["WIS save", "+8"], ["Perception", "+8"], ["Insight", "+8"]],
    title: "The White Wizard — Light Domain Cleric",
    note: "Playable defaults from the campaign chat (2014 rules). Wisdom 18: spell save DC 16 and +8, as the casino Fireball was run.",
    identity: [
      ["Race", "Half-Elf (2014): Darkvision 60 ft, Fey Ancestry, Skill Versatility (Perception, Arcana)"],
      ["Class", "Cleric 10 (Light Domain)"],
      ["Background", "Acolyte"],
      ["Languages", "Common, Elvish, Celestial, Dwarvish, Draconic"],
      ["Role", "Divine caster, healer, battlefield control, radiant and fire damage"],
      ["Inspiration", "Gandalf the White: a tall white-robed cleric with a staff"]
    ],
    abilities: [["STR", 8, -1], ["DEX", 12, 1], ["CON", 15, 2], ["INT", 10, 0], ["WIS", 18, 4], ["CHA", 15, 2]],
    combat: [
      ["Proficiency", "+4"],
      ["AC", "17 (scale mail, Dex +1, shield)"],
      ["HP", "75 max with the cloak"],
      ["Speed", "30 ft"],
      ["Initiative", "+1"],
      ["Hit Dice", "10d8"],
      ["Passive", "Perception 18 · Insight 18 · Investigation 10"]
    ],
    saves: [["STR", "−1", ""], ["DEX", "+1", ""], ["CON", "+2", ""], ["INT", "+0", ""], ["WIS", "+8", "proficient"], ["CHA", "+6", "proficient"]],
    skills: [
      ["Acrobatics", "DEX", "+1", ""], ["Animal Handling", "WIS", "+4", ""], ["Arcana", "INT", "+4", "proficient"],
      ["Athletics", "STR", "−1", ""], ["Deception", "CHA", "+2", ""], ["History", "INT", "+0", ""],
      ["Insight", "WIS", "+8", "proficient"], ["Intimidation", "CHA", "+2", ""], ["Investigation", "INT", "+0", ""],
      ["Medicine", "WIS", "+8", "proficient"], ["Nature", "INT", "+0", ""], ["Perception", "WIS", "+8", "proficient"],
      ["Performance", "CHA", "+2", ""], ["Persuasion", "CHA", "+6", "proficient"], ["Religion", "INT", "+4", "proficient"],
      ["Sleight of Hand", "DEX", "+1", ""], ["Stealth", "DEX", "+1 (disadvantage in scale mail)", ""], ["Survival", "WIS", "+4", ""]
    ],
    spellcasting: [
      ["Ability", "Wisdom (+4)"],
      ["Save DC", "16"],
      ["Spell attack", "+8"],
      ["Slots", "1st ×4 · 2nd ×3 · 3rd ×3 · 4th ×3 · 5th ×2"],
      ["Cantrips", "Guidance, Sacred Flame, Thaumaturgy, Spare the Dying, Toll the Dead, plus Light (domain)"],
      ["Prepared", "14 cleric spells, plus 10 domain spells always prepared"],
      ["Channel Divinity", "2 per short rest: Turn Undead, Radiance of the Dawn"],
      ["Warding Flare", "4 per long rest"]
    ],
    items: [
      ["Cloak", "+2 HP (included in the 75)."],
      ["Third-eye amulet", "Action, touching it: brings down a force field or magical barrier, or draws in a large burst of power or energy. Once per long rest; again sooner risks a backlash."],
      ["Agility Ring", "When the DM calls for it, a Dexterity save to dodge; the DM sets the DC and decides the outcome. No automatic bonus or charges."],
      ["Healing potions", "3 (2d4+2 each), tracked under Resources."]
    ],
    lists: [
      ["Prepared cleric spells (14)", [
        "1st: Bless, Command, Cure Wounds, Detect Magic, Guiding Bolt, Healing Word",
        "2nd: Lesser Restoration, Silence, Spiritual Weapon",
        "3rd: Dispel Magic, Revivify, Spirit Guardians",
        "4th: Death Ward",
        "5th: Greater Restoration"
      ]],
      ["Always-prepared Light Domain spells", [
        "1st: Burning Hands, Faerie Fire",
        "2nd: Flaming Sphere, Scorching Ray",
        "3rd: Daylight, Fireball",
        "4th: Guardian of Faith, Wall of Fire",
        "5th: Flame Strike, Scrying"
      ]],
      ["Quick damage", [
        "Sacred Flame: DC 16 Dex save, 2d8+4 radiant, nothing on a save (3d8 at level 11).",
        "Toll the Dead: DC 16 Wis save, 2d12+4 necrotic if it's hurt (2d8+4 if not), nothing on a save.",
        "Guiding Bolt: +8 spell attack, 4d6 radiant, and the next attack on the target has advantage.",
        "Spiritual Weapon: +8 spell attack, 1d8+4 force (bonus action, no concentration).",
        "Spirit Guardians: DC 16 Wis save, 3d8 radiant each turn in the aura, half on a save (concentration).",
        "Fireball: DC 16 Dex save, 8d6 fire, half on a save; each creature takes the full roll.",
        "Radiance of the Dawn: DC 16 Con save, 2d10+10 radiant, half on a save.",
        "Flame Strike: DC 16 Dex save, 4d6 fire + 4d6 radiant, half on a save.",
        "Only one concentration spell at a time."
      ]]
    ],
    // Table defaults chosen where the sheet was open; the DM can change any of them.
    defaults: [
      "Sheet values are the table's playable defaults from the campaign chat.",
      "No rests since the casino fight; 3 healing potions; no other magic items.",
      "Agility Ring: no fixed bonus; the DM calls for the Dexterity save and sets the DC.",
      "Third-eye amulet: an action, touching it to a force field or magical barrier to bring it down, or to a source of power or energy to draw it in. Once per long rest; using it again before then risks a backlash (the DM's call). Where the drawn energy goes is the DM's call."
    ]
  },
  "Logan Ninefingers": {
    attacks: [
      { name: "Greataxe", ability: "STR", perAction: 2, hit: 8, damage: "1d12+4", type: "slashing", note: "Two swings per Attack action; Frenzy adds a bonus-action swing while raging. Savage Attacker: once a turn, reroll the damage dice and keep either." },
      { name: "Greataxe (Frenzy)", ability: "STR", whileRaging: true, hit: 8, damage: "1d12+4", type: "slashing", note: "Bonus action: one more greataxe swing each turn while raging with Frenzy (from the turn after the rage starts). A level of exhaustion when the rage ends." },
      { name: "Handaxe (thrown)", ability: "STR", perAction: 2, ranged: true, hit: 8, damage: "1d6+4", type: "slashing", note: "Thrown 20/60 ft (2 carried). A ranged attack: no Rage damage, Reckless, or Brutal Critical." },
      { name: "Javelin (thrown)", ability: "STR", perAction: 2, ranged: true, hit: 8, damage: "1d6+4", type: "piercing", note: "Thrown 30/120 ft; 4 carried (tracked under Resources). A ranged attack: no Rage damage, Reckless, or Brutal Critical." }
    ],
    attackOptions: [
      { name: "Raging", damage: "+3", melee: true, note: "+3 damage on melee weapon attacks using Strength.", rage: true },
      { name: "Reckless", mode: "advantage", melee: true, lasts: "turn", note: "Advantage on your attacks this turn; enemies get advantage on you until your next turn." }
    ],
    critExtraDice: 1, // Brutal Critical
    resources: [
      { name: "Rage", max: 4, per: "long", rage: true, note: "Bonus action. Lasts 1 minute (10 rounds)." },
      { name: "Javelins", max: 4, per: "never", note: "Tap one when you throw it; tap it back when you pick it up." }
    ],
    rolls: [["Greataxe", "+8"], ["Raging hit", "1d12+7"], ["AC", "16"], ["Initiative", "+2 adv."], ["STR save", "+8"], ["CON save", "+8"], ["Athletics", "+8"], ["Perception", "+5"]],
    title: "Logan Ninefingers — Berserker Barbarian",
    note: "Playable defaults from the campaign chat (2014 rules), played by Derek. Savage Attacker, not Great Weapon Master.",
    identity: [
      ["Race", "Variant Human (feat: Savage Attacker)"],
      ["Class", "Barbarian 10 (Path of the Berserker)"],
      ["Background", "Outlander"],
      ["Ability increases", "Level 4: +2 Strength · Level 8: +2 Constitution"],
      ["Role", "High-damage frontline melee and tank"],
      ["Inspiration", "The Bloody-Nine"]
    ],
    abilities: [["STR", 18, 4], ["DEX", 14, 2], ["CON", 18, 4], ["INT", 10, 0], ["WIS", 12, 1], ["CHA", 8, -1]],
    combat: [
      ["Proficiency", "+4"],
      ["AC", "16 unarmored (10 + Dex 2 + Con 4)"],
      ["HP", "115 max (fixed)"],
      ["Speed", "40 ft"],
      ["Initiative", "+2 with advantage"],
      ["Hit Dice", "10d12"],
      ["Rages", "4 per long rest"],
      ["Passive Perception", "15"]
    ],
    saves: [["STR", "+8", "proficient"], ["DEX", "+2", ""], ["CON", "+8", "proficient"], ["INT", "+0", ""], ["WIS", "+1", ""], ["CHA", "−1", ""]],
    skills: [
      ["Acrobatics", "DEX", "+2", ""], ["Animal Handling", "WIS", "+1", ""], ["Arcana", "INT", "+0", ""],
      ["Athletics", "STR", "+8", "proficient"], ["Deception", "CHA", "−1", ""], ["History", "INT", "+0", ""],
      ["Insight", "WIS", "+1", ""], ["Intimidation", "CHA", "+3", "proficient"], ["Investigation", "INT", "+0", ""],
      ["Medicine", "WIS", "+1", ""], ["Nature", "INT", "+0", ""], ["Perception", "WIS", "+5", "proficient"],
      ["Performance", "CHA", "−1", ""], ["Persuasion", "CHA", "−1", ""], ["Religion", "INT", "+0", ""],
      ["Sleight of Hand", "DEX", "+2", ""], ["Stealth", "DEX", "+2", ""], ["Survival", "WIS", "+5", "proficient"]
    ],
    items: [
      ["Greataxe", "Heavy, two-handed, 1d12 slashing."],
      ["Handaxes (2)", "Light, thrown 20/60 ft, 1d6 slashing."],
      ["Javelins (4)", "Thrown 30/120 ft, 1d6 piercing."],
      ["Explorer's pack", "No magic items equipped."]
    ],
    lists: [
      ["Attack sequences", [
        "Raging Attack action: two swings, each d20 + 8, each hit 1d12 + 7.",
        "Raging and reckless: each 2d20 keep the higher + 8; enemies get advantage on you.",
        "Savage Attacker: once a turn, reroll a hit's damage dice and keep the better total.",
        "Frenzy: from the turn after you start raging, a third swing as a bonus action.",
        "Crit (Brutal Critical): 3d12 + 7 raging.",
        "Prone enemy: advantage on melee attacks within 5 ft without needing Reckless Attack.",
        "Rage resistance halves physical damage; check whether the DM already halved it."
      ]]
    ],
    // Table defaults chosen where the sheet was open; the DM can change any of them.
    defaults: [
      "Sheet values are the table's playable defaults (Derek can change them).",
      "No exhaustion from Frenzy carried into this session.",
      "All 4 javelins and 2 handaxes on hand.",
      "No magic items."
    ]
  },
  "Dum Dum": {
    attacks: [
      { name: "Longsword", ability: "STR", perAction: 2, hit: 8, damage: "1d8+6", damageBonus: [["Dueling", 2]], type: "slashing", note: "One-handed with a shield (Dueling); two attacks per Attack action, four with Action Surge." }
    ],
    attackOptions: [
      { name: "Maneuver (+1d10)", damage: "+1d10", spends: "Superiority dice", lasts: "attack", note: "Spends a superiority die on a hit; DC 16 save. (Precision Attack adds the die to the attack roll instead: roll it in the tray.)",
        choices: [
          ["Trip Attack", "DC 16 Strength save or knocked prone (Large or smaller)"],
          ["Goading Attack", "DC 16 Wisdom save or disadvantage on attacks against anyone but Dum Dum until Dum Dum's next turn ends"],
          ["Menacing Attack", "DC 16 Wisdom save or frightened of Dum Dum until Dum Dum's next turn ends"],
          ["Disarming Attack", "DC 16 Strength save or drops an item of Dum Dum's choice"],
          ["Pushing Attack", "DC 16 Strength save or pushed up to 15 ft (Large or smaller)"],
          ["Riposte", "reaction after the target missed Dum Dum in melee"]
        ] }
    ],
    heals: [
      { name: "Second Wind", spends: "Second Wind", self: true, heal: "1d10+10", note: "Bonus action, once per short rest." }
    ],
    resources: [
      { name: "Superiority dice", max: 5, per: "short", covers: ["Combat Superiority", "Trip Attack", "Goading Attack", "Menacing Attack", "Precision Attack", "Disarming Attack", "Pushing Attack", "Riposte"], note: "d10 each; maneuver DC 16." },
      { name: "Action Surge", max: 1, per: "short", surge: true, note: "One extra action on your turn (four attacks)." },
      { name: "Second Wind", max: 1, per: "short", note: "Bonus action: regain 1d10+10 HP." },
      { name: "Indomitable", max: 1, per: "long", note: "Reroll a failed saving throw." }
    ],
    rolls: [["Longsword", "+8"], ["Damage", "1d8+6"], ["Maneuver DC", "16"], ["Superiority", "5 × d10"], ["AC", "20"], ["Initiative", "+1"], ["STR save", "+8"], ["Athletics", "+8"]],
    title: "Dum Dum the Gladiator — Battle Master Fighter",
    note: "Playable defaults from the campaign chat (2014 rules): plate and shield, longsword with Dueling, Shield Master.",
    identity: [
      ["Race", "Variant Human (feat: Shield Master)"],
      ["Class", "Fighter 10 (Battle Master; not Rune Knight)"],
      ["Background", "Gladiator (Entertainer variant)"],
      ["Tools", "Smith's tools (Student of War)"],
      ["Role", "Frontline control, melee, guard breaker"],
      ["Special", "Weakness sense: senses weak points in enemies, structures, and areas; the DM reveals a clue when asked"]
    ],
    abilities: [["STR", 18, 4], ["DEX", 12, 1], ["CON", 16, 3], ["INT", 10, 0], ["WIS", 12, 1], ["CHA", 8, -1]],
    combat: [
      ["Proficiency", "+4"],
      ["AC", "20 (plate + shield)"],
      ["HP", "94 max (fixed, Con 16)"],
      ["Speed", "30 ft"],
      ["Initiative", "+1"],
      ["Hit Dice", "10d10"],
      ["Attack", "+8 to hit · 1d8+6 (longsword, Dueling)"],
      ["Superiority dice", "5 × d10 per short rest · maneuver DC 16"]
    ],
    saves: [["STR", "+8", "proficient"], ["DEX", "+1", ""], ["CON", "+7", "proficient"], ["INT", "+0", ""], ["WIS", "+1", ""], ["CHA", "−1", ""]],
    skills: [
      ["Acrobatics", "DEX", "+5", "proficient"], ["Animal Handling", "WIS", "+1", ""], ["Arcana", "INT", "+0", ""],
      ["Athletics", "STR", "+8", "proficient"], ["Deception", "CHA", "−1", ""], ["History", "INT", "+0", ""],
      ["Insight", "WIS", "+5", "proficient"], ["Intimidation", "CHA", "+3", "proficient"], ["Investigation", "INT", "+0", ""],
      ["Medicine", "WIS", "+1", ""], ["Nature", "INT", "+0", ""], ["Perception", "WIS", "+1", ""],
      ["Performance", "CHA", "+3", "proficient"], ["Persuasion", "CHA", "−1", ""], ["Religion", "INT", "+0", ""],
      ["Sleight of Hand", "DEX", "+1", ""], ["Stealth", "DEX", "+1 (disadvantage in heavy armor)", ""], ["Survival", "WIS", "+1", ""]
    ],
    items: [["Plate armor and shield", "AC 20."], ["Longsword", "Versatile; used one-handed with the shield (Dueling)."], ["Choker of Caution", "A passive danger warning, like a spider-sense: the DM says when it triggers. No action and no bonus."]],
    lists: [
      ["Attack cheat sheet", [
        "Normal hit: d20 + 8; damage 1d8 + 6 (Strength +4, Dueling +2).",
        "Extra Attack: two attacks per Attack action; Action Surge makes it four.",
        "Trip Attack on a hit: 1d8 + 6 + 1d10, and a DC 16 Strength save or prone.",
        "Crit: 2d8 + 6, or 2d8 + 2d10 + 6 with a maneuver die.",
        "Shield Master: after the Attack action, shove with the shield as a bonus action (prone foes give advantage)."
      ]],
      ["Maneuvers (7 known)", [
        "On a hit: Trip Attack, Goading Attack, Menacing Attack, Disarming Attack, Pushing Attack.",
        "Precision Attack: add the die to an attack roll that's about to miss.",
        "Riposte: reaction attack when a creature misses Dum Dum in melee."
      ]],
      ["Encounter notes", [
        "Weakness sense on the shadow clones: fire, lightning, and ordinary physical attacks hurt them."
      ]]
    ],
    // Table defaults chosen where the sheet was open; the DM can change any of them.
    defaults: [
      "Weakness sense: no action, once per turn, on a creature, structure, or area Dum Dum can see within 60 ft. The DM gives one clue (a resistance, vulnerability, or weak point). No damage bonus by itself.",
      "Choker of Caution: the DM says when it warns; it never costs an action.",
      "Superiority dice: all 5 at the start of the session.",
      "No other magic items; the longsword is his only weapon."
    ]
  },
  "Arcturus": {
    attacks: [
      { name: "Longbow", ability: "DEX", perAction: 2, hit: 11, bonus: [["Archery", 2]], damage: "1d8+5", type: "piercing", note: "Two shots per Attack action (three on the first turn); 150/600 ft." },
      { name: "Shortsword", ability: "DEX", perAction: 2, hit: 9, damage: "1d6+5", type: "piercing", note: "Finesse; for enemies in your face (Defensive Duelist works with it)." },
      { name: "Dagger", ability: "DEX", perAction: 2, hit: 9, damage: "1d4+5", type: "piercing", note: "Finesse; can be thrown 20/60 ft." }
    ],
    attackOptions: [
      { name: "Hunter's Mark", damage: "+1d6", cast: 1, concentration: true, note: "Bonus action to cast: one 1st-level slot, then it stays up while you concentrate. Moving it to a new target is free." },
      { name: "Dread Ambusher shot", damage: "+1d8", lasts: "attack", note: "The extra first-turn attack only." }
    ],
    heals: [
      { name: "Cure Wounds", slot: 1, upcast: "1d8", heal: "1d8+2", note: "Action, touch; 1d8 more for each slot level above 1st." }
    ],
    resources: [
      { name: "Spell slots", slots: { 1: 4, 2: 3, 3: 2 }, per: "long" }
    ],
    rolls: [["Longbow", "+11"], ["Damage", "1d8+5"], ["Initiative", "+12"], ["Stealth", "+9"], ["Perception", "+6"], ["Spell DC", "14"], ["DEX save", "+9"], ["AC", "17"]],
    title: "Arcturus — The Exiled Star",
    note: "Playable defaults from the campaign chat: legacy (2014) Gloom Stalker rules and spell text, with the table's Sharpshooter ruling.",
    identity: [
      ["Ancestry", "Wood elf with a dark-elf look: Darkvision, Fey Ancestry, Trance, Fleet of Foot (35 ft), Mask of the Wild"],
      ["Class", "Ranger 10 (Gloom Stalker)"],
      ["Favored enemies", "Humanoids (humans and dwarves) at level 1 · dragons at level 6"],
      ["Favored terrains", "Forest (level 1) · Underdark (level 6) · mountain (level 10)"],
      ["Feat", "Alert (Level 10 bonus feat from the DM)"],
      ["Background", "Exiled Noble"],
      ["Languages", "Common, Elvish, Sylvan, Dwarvish and Draconic (Favored Enemy)"],
      ["Appearance", "6 ft 5 in, ash-gray skin, glowing green eyes, hooded dark battle-worn leather with subtle gold trim and earrings, longbow. Named for the orange-red star."],
      ["Personality", "Quiet, strategic, observant shadow archer and emerging leader"]
    ],
    abilities: [["STR", 10, 0], ["DEX", 20, 5], ["CON", 14, 2], ["INT", 12, 1], ["WIS", 14, 2], ["CHA", 10, 0]],
    combat: [
      ["Proficiency", "+4"],
      ["Initiative", "+12 (Dex +5, Wis +2 Dread Ambusher, Alert +5)"],
      ["Speed", "35 ft (45 ft first turn)"],
      ["HP", "84 max"],
      ["AC", "17 (studded leather, Dex +5)"],
      ["Hit Dice", "10d10"],
      ["Passive Perception", "16"]
    ],
    saves: [["STR", "+4", "proficient"], ["DEX", "+9", "proficient"], ["CON", "+2", ""], ["INT", "+1", ""], ["WIS", "+6", "Iron Mind"], ["CHA", "+0", ""]],
    // [skill, ability, bonus, status]: "proficient" or "" (untrained).
    skills: [
      ["Acrobatics", "DEX", "+5", ""],
      ["Animal Handling", "WIS", "+2", ""],
      ["Arcana", "INT", "+1", ""],
      ["Athletics", "STR", "+0", ""],
      ["Deception", "CHA", "+0", ""],
      ["History", "INT", "+5", "proficient"],
      ["Insight", "WIS", "+6", "proficient"],
      ["Intimidation", "CHA", "+0", ""],
      ["Investigation", "INT", "+1", ""],
      ["Medicine", "WIS", "+2", ""],
      ["Nature", "INT", "+1", ""],
      ["Perception", "WIS", "+6", "proficient"],
      ["Performance", "CHA", "+0", ""],
      ["Persuasion", "CHA", "+4", "proficient"],
      ["Religion", "INT", "+1", ""],
      ["Sleight of Hand", "DEX", "+5", ""],
      ["Stealth", "DEX", "+9", "proficient"],
      ["Survival", "WIS", "+6", "proficient"]
    ],
    spellcasting: [
      ["Ability", "Wisdom (+2)"], ["Save DC", "14"], ["Spell attack", "+6"], ["Slots", "1st ×4 · 2nd ×3 · 3rd ×2"],
      ["Known (6)", "Hunter's Mark, Cure Wounds, Ensnaring Strike, Absorb Elements, Hail of Thorns, Pass Without Trace"],
      ["Gloom Stalker", "Disguise Self, Rope Trick, Fear (always known)"]
    ],
    items: [
      ["Ring of the Dragon Champion", "Grants Defensive Duelist: with a finesse weapon in hand, use your reaction when a melee attack hits to add +4 to AC against it. Doesn't work with the longbow."],
      ["Gear", "Studded leather, longbow, shortsword, dagger. A shield is carried but not equipped."]
    ],
    routine: [
      "Bonus action: Hunter’s Mark (a 1st-level slot; concentration).",
      "Attack action: three longbow shots on the first turn (Dread Ambusher), each d20 + 11.",
      "Damage: shots 1 and 2 deal 1d8 + 5 + 1d6; the Dread Ambusher shot deals 2d8 + 5 + 1d6. About 43.5 if all three hit.",
      "Later turns: two shots per Attack action, each 1d8 + 5 + 1d6 while Hunter’s Mark holds.",
      "Stealth: cover alone doesn't grant advantage; hiding needs the DM's OK and normally an action, so you can't usually hide and attack with the same action."
    ],
    // Table defaults chosen where the sheet was open; the DM can change any of them.
    defaults: [
      "Favored terrains (forest, Underdark, mountain) and enemies (humanoids, dragons) are table defaults.",
      "Primeval Awareness is on the sheet: it spends a spell slot (tap the dot).",
      "No magic items besides the Ring of the Dragon Champion.",
      "Shield carried, not equipped: AC stays 17."
    ]
  },
  "Roan the Last Shadow": {
    // Shown when the Attack card stops a second action.
    turnHint: "Living Shadow is a bonus action and adds no attack of its own: the shadow throws its copied Q only alongside Roan's Razor Shuriken (Q).",
    attacks: [
      { name: "Wrist blade", ability: "DEX", hit: 9, damage: "1d6+5", type: "slashing", note: "Finesse, 5 ft. One attack per Attack action; the second blade gives no free attack." },
      { name: "Razor Shuriken (Q)", ability: "DEX", ranged: true, hit: 9, damage: "1d6+5", type: "piercing", note: "Action, 60 ft, one target; Roan's own throw costs no energy and isn't magical." },
      { name: "Shadow's copied Q", free: true, ability: "DEX", ranged: true, spends: "Shadow Energy", hit: 9, addMod: false, damage: "1d6", type: "piercing", note: "Needs Living Shadow up; same target, range measured from the shadow. A separate roll, not advantage. Magical." },
      { name: "Shadow Slash (E)", area: true, ability: "DEX", spends: "Shadow Energy", save: "Dex", dc: 17, addMod: false, damage: "2d6", type: "slashing", half: true, note: "Bonus action. Enemies within 5 ft of Roan or his shadow (each only once); a failed save also slows them 10 ft. No Sneak Attack. Magical." }
    ],
    attackOptions: [
      { name: "Sneak Attack", damage: "+5d6", lasts: "attack", note: "Once per turn, on one hit: advantage, or an active ally within 5 ft of the target and no disadvantage. The shadow isn't an ally." },
      { name: "Contempt for the Weak", damage: "+1d6", lasts: "attack", note: "Once per turn: the target is at or below half its HP (the DM confirms). Necrotic." }
    ],
    resources: [
      { name: "Shadow Energy", max: 6, per: "short", covers: ["Living Shadow", "Shadow Slash", ["Death Mark", 2]], note: "Copied Q 1 · W (Living Shadow) 1 · E (Shadow Slash) 1 · R (Death Mark) 2. Swapping and Roan's own Q are free. Tap dots for W and R." },
      { name: "Death Mark", max: 1, per: "short", note: "R: also spend 2 Shadow Energy. Send the detonation with Other damage: 2d6 necrotic + half the damage Roan dealt the target while marked (that half capped at 20)." }
    ],
    rolls: [["Wrist blade", "+9"], ["Damage", "1d6+5"], ["Sneak Attack", "5d6"], ["Shadow DC", "17"], ["AC", "17"], ["Initiative", "+5"], ["Stealth", "+13"], ["Perception", "+10"]],
    title: "Roan, the Last Shadow — Rogue (Master of Shadows)",
    note: "A custom rogue with a homebrew shadow subclass, from the campaign chat. Level 10: Constitution 16 → 18, max HP 93.",
    identity: [
      ["Species", "Human"],
      ["Class", "Rogue 10 (Master of Shadows, homebrew)"],
      ["Background", "Escaped subject of a dwarf mage's shadow experiments; trained assassin with a personal reason to hunt the mage"],
      ["Role", "Mobile damage dealer, infiltrator, priority-target assassin"],
      ["Appearance", "Dark leather armor, steel wrist blades, throwing shurikens, and a shadow that sometimes moves on its own"],
      ["Personality", "Confident, calculating, pragmatic, dry sense of humor"],
      ["Languages", "Common, Dwarvish"],
      ["Tools", "Thieves' tools (+9)"],
      ["Motto", "If you can see my shadow, you're watching the wrong one."]
    ],
    abilities: [["STR", 10, 0], ["DEX", 20, 5], ["CON", 18, 4], ["INT", 12, 1], ["WIS", 14, 2], ["CHA", 12, 1]],
    combat: [
      ["Proficiency", "+4"],
      ["AC", "17 (studded leather, Dex +5)"],
      ["HP", "93 max"],
      ["Speed", "30 ft"],
      ["Initiative", "+5"],
      ["Hit Dice", "10d8"],
      ["Passive", "Perception 20 · Investigation 19 · Insight 12"],
      ["Sneak Attack", "5d6"],
      ["Shadow Energy", "6 per short or long rest · save DC 17"]
    ],
    saves: [["STR", "+0", ""], ["DEX", "+9", "proficient"], ["CON", "+4", ""], ["INT", "+5", "proficient"], ["WIS", "+2", ""], ["CHA", "+1", ""]],
    skills: [
      ["Acrobatics", "DEX", "+13", "expertise"], ["Animal Handling", "WIS", "+2", ""], ["Arcana", "INT", "+1", ""],
      ["Athletics", "STR", "+0", ""], ["Deception", "CHA", "+1", ""], ["History", "INT", "+1", ""],
      ["Insight", "WIS", "+2", ""], ["Intimidation", "CHA", "+5", "proficient"], ["Investigation", "INT", "+9", "expertise"],
      ["Medicine", "WIS", "+2", ""], ["Nature", "INT", "+1", ""], ["Perception", "WIS", "+10", "expertise"],
      ["Performance", "CHA", "+1", ""], ["Persuasion", "CHA", "+1", ""], ["Religion", "INT", "+1", ""],
      ["Sleight of Hand", "DEX", "+9", "proficient"], ["Stealth", "DEX", "+13", "expertise"], ["Survival", "WIS", "+2", ""]
    ],
    items: [
      ["Studded leather armor", "AC 12 + Dex."],
      ["Two wrist blades", "Finesse, 1d6 slashing. Not magical unless the DM says so."],
      ["Throwing shurikens (20)", "For Q, 1d6 piercing, 60 ft; picked up after a fight."],
      ["Thieves' tools", "+9 to pick locks and disarm traps."]
    ],
    lists: [
      ["Shadow abilities (energy)", [
        "Wrist blade and Roan's own Q: free.",
        "Shadow's copied Q: 1 · W, Living Shadow: 1 · E, Shadow Slash: 1 · R, Death Mark: 2 (once per short rest).",
        "Swapping with the shadow: free (bonus action, within 60 ft). Dismissing it or losing it refunds nothing.",
        "Living Shadow: one at a time, lasts 1 minute, moves 30 ft on Roan's turn for free; it can't handle objects, flank, or make opportunity attacks, and vanishes if it ends his turn more than 60 ft away.",
        "W, E, a swap, and R each use the bonus action: only one per turn."
      ]],
      ["Turn combos", [
        "W, then double Q: summon the shadow (bonus action), throw Q and the copied Q (action). 2 energy.",
        "Double Q, then E (shadow already up): two throws, then slash around both. 2 energy.",
        "Wrist blade, then E (shadow up): melee hit, then the slash. 1 energy.",
        "R, then wrist blade: teleport and mark, then attack. 2 energy.",
        "Attack, then swap out (shadow up): free unless he adds the copied Q.",
        "Double Q, both hit: 2d6 + 5, + 5d6 Sneak Attack and + 1d6 Contempt when they apply (up to 8d6 + 5)."
      ]]
    ],
    // Table defaults chosen where the sheet was open; the DM can change any of them.
    defaults: [
      "Constitution 18 is approved: max HP 93.",
      "Shadow vision: a bonus action to see (not hear) through the Living Shadow until the start of his next turn; his own eyes are shut meanwhile. It doesn't pass closed doors.",
      "Q hits one target. Hitting several (the casino fight) was a one-time ruling.",
      "Shadow-made attacks (the copied Q, Shadow Slash, Death Mark) count as magical; his own wrist blades and shurikens don't.",
      "Languages: Common and Dwarvish (from the dwarf mage). Thieves' tools proficient (+9) and carried. 20 shurikens, picked up after a fight. No magic items.",
      "Shadow Energy stays at the recorded 3/6 until a rest."
    ]
  },
  "JPeso": {
    turnHint: "JPeso isn't a fighter: Vicious Mockery (action) plus Bardic Inspiration or Healing Word (bonus action) is a good turn, and Cutting Words is his reaction.",
    attacks: [
      { name: "Vicious Mockery", ability: "CHA", save: "Wis", dc: 16, addMod: false, damage: "2d4", type: "psychic", note: "Cantrip, 60 ft, the target must hear him. A failed save also gives it disadvantage on its next attack. Nothing on a save." },
      { name: "Dissonant Whispers", ability: "CHA", slot: 1, upcast: "1d6", save: "Wis", dc: 16, addMod: false, damage: "3d6", type: "psychic", half: true, note: "1st-level slot, 60 ft. On a fail the target uses its reaction to run from him." },
      { name: "Rapier", ability: "DEX", hit: 6, damage: "1d8+2", type: "piercing", note: "Finesse. One attack per Attack action: no Extra Attack." },
      { name: "Dagger (thrown)", ability: "DEX", ranged: true, hit: 6, damage: "1d4+2", type: "piercing", note: "Thrown 20/60 ft; two carried." }
    ],
    attackOptions: [],
    heals: [
      { name: "Healing Word", slot: 1, upcast: "1d4", heal: "1d4+4", note: "Bonus action, 60 ft; 1d4 more for each slot level above 1st." },
      { name: "Mass Cure Wounds", slot: 5, upcast: "1d8", multi: 6, heal: "3d8+4", note: "Action: up to six creatures in a 30-ft sphere each regain this. Everyone heals with one roll and one 5th-level slot; or pick one creature." },
      { name: "Aura of Vitality", heal: "2d6", note: "Bonus action, each turn while it lasts: heal one creature within 30 ft. Casting it spends one 3rd-level slot (tap it under Spell slots) and concentration for 1 minute; these heals are free." }
    ],
    resources: [
      { name: "Spell slots", slots: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 }, per: "long" },
      { name: "Bardic Inspiration", max: 4, per: "short", covers: ["Bardic Inspiration", "Cutting Words"], note: "d10. Font of Inspiration: back on a short or long rest. Cutting Words uses the same dice." },
      { name: "Healing potions", max: 2, per: "never", note: "2d4+2 each. Tap a dot back when you find more." }
    ],
    rolls: [["Spell save DC", "16"], ["Spell attack", "+8"], ["Vicious Mockery", "2d4"], ["Inspiration", "d10"], ["AC", "14"], ["Initiative", "+4"], ["Persuasion", "+12"], ["Deception", "+12"]],
    title: "JPeso — College of Lore Bard",
    note: "Built for his first game (2014 rules): standard array, Charisma raised at levels 4 and 8. A talker and a drinker, not a fighter.",
    identity: [
      ["Species", "Hill Dwarf: Darkvision 60 ft, Dwarven Resilience, Dwarven Toughness, Stonecunning; speed 25"],
      ["Class", "Bard 10 (College of Lore)"],
      ["Background", "Charlatan: the lounge singer at the Onyx Jewel casino, who knows every dealer, bartender, and debt in the building"],
      ["Languages", "Common, Dwarvish, Halfling"],
      ["Tools", "Brewer's supplies, lute, disguise kit, forgery kit"],
      ["Role", "Face, support caster, crowd control, healer; avoids melee"],
      ["Appearance", "A broad, red-bearded dwarf in a velvet waistcoat with more pockets than coins, a battered lute on his back, and a flask he swears is empty"],
      ["Personality", "Never sober, never short of a story, never seen losing a drinking contest. Owes money to half the casino, and the other half owes him favors."],
      ["Motto", "First round's on me. Second round's on whoever lost the bet."]
    ],
    abilities: [["STR", 8, -1], ["DEX", 14, 2], ["CON", 16, 3], ["INT", 10, 0], ["WIS", 13, 1], ["CHA", 18, 4]],
    combat: [
      ["Proficiency", "+4"],
      ["AC", "14 (studded leather, Dex +2)"],
      ["HP", "93 max (Dwarven Toughness)"],
      ["Speed", "25 ft (heavy armor doesn't slow him)"],
      ["Initiative", "+4 (Dex +2, Jack of All Trades +2)"],
      ["Hit Dice", "10d8"],
      ["Passive", "Perception 15 · Insight 19 · Investigation 14"],
      ["Bardic Inspiration", "d10 · 4 per short rest"]
    ],
    saves: [["STR", "−1", ""], ["DEX", "+6", "proficient"], ["CON", "+3", ""], ["INT", "+0", ""], ["WIS", "+1", ""], ["CHA", "+8", "proficient"]],
    skills: [
      ["Acrobatics", "DEX", "+4", ""], ["Animal Handling", "WIS", "+3", ""], ["Arcana", "INT", "+2", ""],
      ["Athletics", "STR", "+1", ""], ["Deception", "CHA", "+12", "expertise"], ["History", "INT", "+4", "proficient"],
      ["Insight", "WIS", "+9", "expertise"], ["Intimidation", "CHA", "+6", ""], ["Investigation", "INT", "+4", "proficient"],
      ["Medicine", "WIS", "+3", ""], ["Nature", "INT", "+2", ""], ["Perception", "WIS", "+5", "proficient"],
      ["Performance", "CHA", "+12", "expertise"], ["Persuasion", "CHA", "+12", "expertise"], ["Religion", "INT", "+2", ""],
      ["Sleight of Hand", "DEX", "+6", "proficient"], ["Stealth", "DEX", "+4", ""], ["Survival", "WIS", "+3", ""]
    ],
    spellcasting: [
      ["Ability", "Charisma (+4)"],
      ["Save DC", "16"],
      ["Spell attack", "+8"],
      ["Slots", "1st ×4 · 2nd ×3 · 3rd ×3 · 4th ×3 · 5th ×2"],
      ["Cantrips", "Vicious Mockery, Friends, Minor Illusion, Prestidigitation"],
      ["Spells known", "16 (14 bard, plus 2 more Magical Secrets from College of Lore)"],
      ["Magical Secrets", "Counterspell, Haste, Revivify, Aura of Vitality"],
      ["Bardic Inspiration", "d10, 4 per short rest; Cutting Words spends the same dice"]
    ],
    items: [
      ["Studded leather armor", "AC 12 + Dex."],
      ["Rapier and two daggers", "He owns them. He has rarely used them."],
      ["Lute (\"Old Debts\")", "His spellcasting focus. Every scratch on it is a story he'll tell you."],
      ["Bottomless-looking flask", "Dwarven stout. Not magical, however it seems. His Dwarven Resilience does the real work."],
      ["IOU ledger", "Who owes JPeso, and whom JPeso owes. The second list is longer."],
      ["Healing potions", "2 (2d4+2 each), tracked under Resources."]
    ],
    lists: [
      ["Spells known (16)", [
        "1st: Charm Person, Dissonant Whispers, Healing Word, Hideous Laughter",
        "2nd: Calm Emotions, Invisibility, Suggestion",
        "3rd: Hypnotic Pattern, Counterspell*, Haste*, Revivify*, Aura of Vitality*",
        "4th: Dimension Door, Greater Invisibility",
        "5th: Hold Monster, Mass Cure Wounds",
        "* Magical Secrets"
      ]],
      ["A good turn", [
        "Action: Vicious Mockery the biggest hitter (DC 16 Wis, 2d4 and disadvantage on its next attack).",
        "Bonus action: Bardic Inspiration to whoever goes next, or Healing Word to whoever's down.",
        "Reaction: Cutting Words when an enemy's attack would land (subtract a d10).",
        "Big fight: Hypnotic Pattern on a crowd, or Haste on Logan or Dum Dum.",
        "Only one concentration spell at a time: Haste, Hypnotic Pattern, Hold Monster, Greater Invisibility, Aura of Vitality, Suggestion, Hideous Laughter."
      ]],
      ["Out of combat", [
        "Persuasion, Deception, and Performance at +12; Insight +9.",
        "Suggestion: a reasonable request, followed for up to 8 hours on a failed Wis save.",
        "Brewer's supplies: knows a drink, its strength, and whether someone has doctored it.",
        "Song of Rest: allies spending Hit Dice on a short rest regain an extra 1d8."
      ]]
    ],
    // Table defaults chosen where the sheet was open; the DM can change any of them.
    defaults: [
      "New player, built as a level 10 bard to match the party: standard array (15, 14, 13, 12, 10, 8) with hill dwarf bonuses, Charisma +2 at level 4 and Charisma +1 / Constitution +1 at level 8.",
      "Max HP 93: d8 Hit Dice with Constitution +3, plus Dwarven Toughness.",
      "College of Lore: three extra skills (Perception, History, Investigation), Cutting Words, and two extra Magical Secrets at level 6.",
      "Full spell slots, 4 Bardic Inspiration, 2 healing potions. No magic items until the DM hands one out.",
      "How he joins (the DM's call): the casino's lounge singer, he knows the croupiers by name and might talk the house into a deal."
    ]
  }
};

// ── New game ──
// A New game is its own story: it never reads or adds to the campaign history,
// and keeps its own HP, spell slots and journal (like a practice table). Its
// opening update marks it, on the server too (migration 0029).
export const NEW_GAME_MARK = "NEW GAME";
export const newGameOpening = NEW_GAME_MARK + ": a brand-new story. This table keeps its own characters, HP, spell slots and journal, and nothing from it touches the campaign or its history.";

// Five ready-made heroes:
// A New game (home screen) picks its party from the campaign's characters and
// these five, all Level 10 so they fit beside the party. Each has a full
// sheet (attack card, spell slots, resources) like the original party, written
// to standard 5e (2014) rules in our own words.
const SKILL_LIST = [["Acrobatics", "DEX"], ["Animal Handling", "WIS"], ["Arcana", "INT"], ["Athletics", "STR"], ["Deception", "CHA"],
  ["History", "INT"], ["Insight", "WIS"], ["Intimidation", "CHA"], ["Investigation", "INT"], ["Medicine", "WIS"], ["Nature", "INT"],
  ["Perception", "WIS"], ["Performance", "CHA"], ["Persuasion", "CHA"], ["Religion", "INT"], ["Sleight of Hand", "DEX"], ["Stealth", "DEX"], ["Survival", "WIS"]];
const signed = value => (value < 0 ? "−" : "+") + Math.abs(value);
// Ability scores, saves and the 18 skills from the scores, proficiency +4,
// and the saves and skills the character is proficient in.
function heroNumbers(scores, saveProfs, skillProfs) {
  const mod = score => Math.floor((score - 10) / 2);
  const names = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];
  const mods = Object.fromEntries(names.map((name, index) => [name, mod(scores[index])]));
  return {
    abilities: names.map((name, index) => [name, scores[index], mods[name]]),
    saves: names.map(name => [name, signed(mods[name] + (saveProfs.includes(name) ? 4 : 0)), saveProfs.includes(name) ? "proficient" : ""]),
    skills: SKILL_LIST.map(([skill, ability]) => [skill, ability, signed(mods[ability] + (skillProfs.includes(skill) ? 4 : 0)), skillProfs.includes(skill) ? "proficient" : ""])
  };
}

export const heroes = [
  profile("Seraphine Vale", "Human Oath of Devotion paladin · Level 10 · AC 20 · spell DC 15, +7", [
    "combat | Longsword — +8 to hit, 1d8+6 slashing (Str +4, Dueling +2). Two attacks per Attack action; one-handed with her shield.",
    "combat | Extra Attack — Two attacks with the Attack action.",
    "combat | Divine Smite — On a melee hit, spend a slot: 2d8 radiant with a 1st-level slot, 3d8 with a 2nd, 4d8 with a 3rd; 1d8 more against undead or fiends.",
    "combat | Sacred Weapon — Channel Divinity (1 per short rest): +3 to hit with her longsword for a minute.",
    "combat | Bless, Command — Prepared. Spell DC 15, +7.",
    "danger | Aura of Protection — She and allies within 10 ft add +3 to every saving throw while she's conscious.",
    "danger | Aura of Courage — No ally within 10 ft of her can be frightened.",
    "danger | Shield of Faith, Sanctuary — Shield of Faith: +2 AC, bonus action, concentration. Sanctuary is an oath spell, always prepared.",
    "danger | Protection from Evil and Good — Oath spell, always prepared: concentration.",
    "danger | Dispel Magic — Oath spell, always prepared.",
    "aid | Lay on Hands — A pool of 50 HP per long rest; action, touch. 5 points cure a disease or poison.",
    "aid | Cure Wounds, Lesser Restoration, Aid, Revivify — Cure Wounds: touch, 1d8+3. Lesser Restoration is an oath spell. Revivify needs a 300 gp diamond.",
    "aid | Beacon of Hope — Oath spell: advantage on Wisdom and death saves, and every heal is maxed.",
    "explore | Divine Sense — 4 per long rest: sense celestials, fiends and undead within 60 ft.",
    "explore | Athletics, Insight — Proficient: +8, +5.",
    "social | Persuasion, Intimidation — Proficient: +7, +7.",
    "social | Zone of Truth — Oath spell: DC 15 Cha save or no lying in a 15-ft radius."
  ]),
  profile("Quill Ashby", "Rock Gnome School of Evocation wizard · Level 10 · AC 14 · spell DC 17, +9", [
    "combat | Fire Bolt — +9 to hit, 2d10+5 fire (Empowered Evocation), 120 ft. Cantrip.",
    "combat | Magic Missile — Three darts of 1d4+1 force that always hit; one more dart for each slot level above 1st.",
    "combat | Fireball, Lightning Bolt — DC 17 Dex save, 8d6+5 (Empowered Evocation), half on a save; 3rd-level slot. Sculpt Spells keeps allies out of it.",
    "combat | Cone of Cold — DC 17 Con save, 8d8+5 cold in a 60-ft cone, half on a save; 5th-level slot.",
    "combat | Scorching Ray — Three rays, +9 to hit each, 2d6 fire per ray; 2nd-level slot.",
    "danger | Shield, Absorb Elements — Reactions. Shield: +5 AC until her next turn.",
    "danger | Counterspell, Dispel Magic — 3rd-level slot; Counterspell is a reaction.",
    "danger | Misty Step — Bonus action: teleport 30 ft.",
    "danger | Wall of Fire, Wall of Force, Polymorph — Concentration: one at a time.",
    "any | Sculpt Spells, Potent Cantrip, Empowered Evocation — School of Evocation features.",
    "any | Arcane Recovery — Once a day on a short rest: 5 levels of spell slots back.",
    "any | Mage Armor — Cast each morning: AC 14 for 8 hours.",
    "explore | Detect Magic, Light, Mage Hand, Prestidigitation, Minor Illusion — Detect Magic as a ritual; the rest are cantrips.",
    "explore | Darkvision, Gnome Cunning — Gnome traits: 60 ft darkvision, advantage on Int, Wis and Cha saves against magic.",
    "explore | Arcana, History, Investigation, Insight — Proficient: +9, +9, +9, +5."
  ]),
  profile("Vex Marrow", "Tiefling Fiend warlock (Pact of the Tome) · Level 10 · AC 13 · spell DC 17, +9", [
    "combat | Eldritch Blast — Two beams, +9 to hit each, 1d10+5 force (Agonizing Blast), 120 ft; Repelling Blast pushes 10 ft per hit.",
    "combat | Hex — Bonus action, concentration: +1d6 necrotic on every hit against the cursed target.",
    "combat | Fireball, Hunger of Hadar — Cast at 5th level. Fireball: DC 17 Dex save, 10d6 fire, half on a save. Hunger of Hadar: concentration.",
    "combat | Toll the Dead — Book of Shadows cantrip: DC 17 Wis save, 2d12 necrotic if the target is hurt, 2d8 if not.",
    "danger | Armor of Agathys — Cast at 5th level: 25 temp HP, and 25 cold damage to anything that hits her in melee while they last.",
    "danger | Hellish Rebuke — Tiefling, once per long rest, reaction: DC 17 Dex save, 3d10 fire, half on a save.",
    "danger | Misty Step, Dimension Door — Escapes.",
    "danger | Hold Person, Hold Monster, Banishment, Counterspell — Control, all cast at 5th level.",
    "any | Pact Magic — Two 5th-level spell slots, back on a short rest.",
    "any | Dark One's Blessing — Dropping a foe to 0 HP gives her 15 temp HP.",
    "any | Dark One's Own Luck — Once per short rest: +1d10 to a check or save.",
    "any | Fiendish Resilience, Hellish Resistance — Resists fire, plus one damage type she picks after each rest.",
    "any | Agonizing Blast, Repelling Blast, Devil's Sight, Mask of Many Faces, Eldritch Sight — Invocations.",
    "explore | Pact of the Tome, Guidance, Spare the Dying — Book of Shadows cantrips (with Toll the Dead).",
    "explore | Minor Illusion, Prestidigitation, Mage Hand, Thaumaturgy — Cantrips (Thaumaturgy from her tiefling blood).",
    "explore | Darkvision — Tiefling, 60 ft; Devil's Sight sees through magical darkness to 120 ft.",
    "explore | Arcana, Sleight of Hand — Proficient: +4, +5.",
    "social | Deception, Intimidation — Proficient: +9, +9."
  ]),
  profile("Brother Oslo", "Human Way of the Open Hand monk · Level 10 · AC 17 · ki DC 14 · speed 50", [
    "combat | Unarmed strike — +9 to hit, 1d6+5 bludgeoning (Martial Arts). Two per Attack action, plus one as a bonus action.",
    "combat | Extra Attack, Martial Arts — Two attacks with the Attack action, then a bonus-action unarmed strike for free.",
    "combat | Flurry of Blows, Stunning Strike — 1 ki each. Flurry: two bonus-action strikes. Stunning Strike: DC 14 Con save or stunned until his next turn.",
    "combat | Open Hand Technique — On a Flurry hit: prone (Dex save), pushed 15 ft (Str save), or no reactions.",
    "danger | Patient Defense, Step of the Wind — 1 ki, bonus action: Dodge, or Dash or Disengage.",
    "danger | Deflect Missiles, Slow Fall — Reactions.",
    "danger | Evasion, Stillness of Mind, Purity of Body — No damage on a made Dex save; shakes off charm and fear; immune to poison and disease.",
    "aid | Wholeness of Body — Once per long rest, action: regain 30 HP.",
    "any | Ki — 10 points, all back on a short rest. Ki DC 14.",
    "any | Unarmored Defense, Unarmored Movement — AC 17 (10 + Dex + Wis); speed 50 ft, and he runs along walls and across water.",
    "explore | Acrobatics, Stealth, Insight, Religion — Proficient: +9, +9, +6, +4."
  ]),
  profile("Mags Thornwood", "Human Circle of the Land (Forest) druid · Level 10 · AC 16 · spell DC 17, +9", [
    "combat | Produce Flame — +9 to hit, 2d8 fire, thrown 30 ft. Cantrip.",
    "combat | Moonbeam, Call Lightning — Concentration. Moonbeam: DC 17 Con save, 2d10 radiant. Call Lightning (circle spell): DC 17 Dex save, 3d10 lightning.",
    "combat | Entangle, Faerie Fire — DC 17 Str save or restrained; DC 17 Dex save or outlined (advantage to hit it).",
    "combat | Shillelagh — Bonus action: her quarterstaff hits at +9 for 1d8+5 bludgeoning.",
    "danger | Barkskin, Pass Without Trace, Freedom of Movement — Barkskin and Freedom of Movement are circle spells.",
    "danger | Polymorph, Dispel Magic — Prepared.",
    "danger | Wild Shape — 2 per short rest: a beast of CR 1 or lower (flying is fine) for up to 5 hours.",
    "aid | Healing Word, Cure Wounds, Mass Cure Wounds — Healing Word: bonus action, 1d4+5. Cure Wounds: touch, 1d8+5. Mass Cure Wounds: 3d8+5 to up to six.",
    "aid | Goodberry, Lesser Restoration — Prepared.",
    "explore | Tree Stride — Circle spell.",
    "explore | Druidcraft, Guidance, Resistance — Cantrips.",
    "any | Natural Recovery, Land's Stride, Nature's Ward — Circle of the Land features.",
    "explore | Perception, Survival, Nature, Athletics — Proficient: +9, +9, +5, +4."
  ])
];

Object.assign(sheets, {
  "Seraphine Vale": {
    attacks: [
      { name: "Longsword", ability: "STR", perAction: 2, hit: 8, damage: "1d8+6", damageBonus: [["Dueling", 2]], type: "slashing", note: "One-handed with her shield (Dueling); two attacks per Attack action." },
      { name: "Javelin (thrown)", ability: "STR", perAction: 2, ranged: true, hit: 8, damage: "1d6+4", type: "piercing", note: "Thrown 30/120 ft; three carried." }
    ],
    attackOptions: [
      { name: "Divine Smite (1st)", damage: "+2d8", spends: "slot:1", lasts: "attack", melee: true, note: "Tick it after a melee hit: spends a 1st-level slot for 2d8 radiant (1d8 more against undead or fiends)." },
      { name: "Divine Smite (2nd)", damage: "+3d8", spends: "slot:2", lasts: "attack", melee: true, note: "A 2nd-level slot: 3d8 radiant." },
      { name: "Divine Smite (3rd)", damage: "+4d8", spends: "slot:3", lasts: "attack", melee: true, note: "A 3rd-level slot: 4d8 radiant." },
      { name: "Sacred Weapon", hit: 3, note: "Channel Divinity (tap it under Resources when she starts it): +3 to hit for a minute. Untick it when it ends." }
    ],
    heals: [
      { name: "Cure Wounds", slot: 1, upcast: "1d8", heal: "1d8+3", note: "Action, touch; 1d8 more for each slot level above 1st." }
    ],
    resources: [
      { name: "Spell slots", slots: { 1: 4, 2: 3, 3: 2 }, per: "long" },
      { name: "Channel Divinity", max: 1, per: "short", note: "Sacred Weapon, or turn fiends and undead." },
      { name: "Divine Sense", max: 4, per: "long", covers: ["Divine Sense"], note: "Action: sense celestials, fiends and undead within 60 ft." },
      { name: "Lay on Hands", max: 50, pool: true, per: "long", note: "Track points remaining. Spend at least 1 to bring a downed ally back up by touch." },
      { name: "Healing potions", max: 2, per: "never", note: "2d4+2 each. Tap a dot back when you find more." }
    ],
    rolls: [["Longsword", "+8"], ["Damage", "1d8+6"], ["Spell save DC", "15"], ["Spell attack", "+7"], ["Initiative", "+0"], ["Athletics", "+8"], ["Persuasion", "+7"], ["AC", "20"]],
    title: "Seraphine Vale — Oath of Devotion Paladin",
    note: "A ready-made hero for a new game (2014 rules), Level 10 to match the party.",
    identity: [
      ["Species", "Human"],
      ["Class", "Paladin 10 (Oath of Devotion)"],
      ["Fighting style", "Dueling"],
      ["Background", "Soldier: a sergeant who took her oath on a battlefield nobody else walked off"],
      ["Languages", "Common, Celestial"],
      ["Role", "Front line and protector: the aura keeps everyone's saves up, the smites end fights"],
      ["Appearance", "Tall, close-cropped silver hair, dented plate polished every night, a sun etched on her shield"],
      ["Personality", "Calm, blunt, kind to strangers, and impossible to talk out of doing the right thing"]
    ],
    ...heroNumbers([18, 11, 15, 9, 13, 16], ["WIS", "CHA"], ["Athletics", "Insight", "Intimidation", "Persuasion"]),
    combat: [
      ["Proficiency", "+4"],
      ["AC", "20 (plate, shield)"],
      ["HP", "84 max"],
      ["Speed", "30 ft"],
      ["Initiative", "+0"],
      ["Hit Dice", "10d10"],
      ["Passive", "Perception 11 · Insight 15"]
    ],
    spellcasting: [
      ["Ability", "Charisma (+3)"], ["Save DC", "15"], ["Spell attack", "+7"],
      ["Slots", "1st ×4 · 2nd ×3 · 3rd ×2"],
      ["Prepared", "8 a day, plus the oath spells"]
    ],
    items: [
      ["Plate armor and shield", "AC 20."],
      ["Longsword and three javelins", "Her grandmother's sword; the javelins are spares."],
      ["Holy symbol", "On her shield; her spellcasting focus."],
      ["Healing potions", "2 (2d4+2 each), tracked under Resources."]
    ],
    lists: [
      ["Spells", [
        "Oath (always prepared): Protection from Evil and Good, Sanctuary, Lesser Restoration, Zone of Truth, Beacon of Hope, Dispel Magic",
        "Prepared: Bless, Command, Cure Wounds, Shield of Faith, Aid, Revivify, Find Steed, Heroism"
      ]],
      ["A good turn", [
        "Two longsword attacks; on a hit that matters, tick Divine Smite (a slot for 2d8+ radiant).",
        "Stay near the party: the aura adds +3 to everyone's saves within 10 ft.",
        "Someone down? Lay on Hands brings them up with one point, or more from the pool."
      ]]
    ],
    defaults: [
      "Ready-made for a new game: standard array plus human +1, Strength +2 at level 4, Charisma and Constitution +1 at level 8.",
      "Max HP 84: d10 Hit Dice with Constitution +2.",
      "Full spell slots, Channel Divinity, a 50-point Lay on Hands pool and 2 healing potions.",
      "No magic items until the DM hands one out."
    ]
  },
  "Quill Ashby": {
    turnHint: "Quill is fragile: Fire Bolt from range, Fireball when enemies bunch up (Sculpt Spells spares allies), and keep a slot for Shield.",
    attacks: [
      { name: "Fire Bolt", ability: "INT", hit: 9, damage: "2d10+5", type: "fire", note: "Cantrip, 120 ft. Empowered Evocation adds her Intelligence to the damage." },
      { name: "Fireball", area: true, ability: "INT", slot: 3, upcast: "1d6", save: "Dex", dc: 17, damage: "8d6+5", type: "fire", half: true, note: "3rd-level slot; 20-ft radius. Sculpt Spells: allies she picks take nothing." },
      { name: "Lightning Bolt", area: true, ability: "INT", slot: 3, upcast: "1d6", save: "Dex", dc: 17, damage: "8d6+5", type: "lightning", half: true, note: "3rd-level slot; a 100-ft line." },
      { name: "Cone of Cold", area: true, ability: "INT", slot: 5, upcast: "1d8", save: "Con", dc: 17, damage: "8d8+5", type: "cold", half: true, note: "5th-level slot; 60-ft cone." }
    ],
    attackOptions: [],
    heals: [],
    resources: [
      { name: "Spell slots", slots: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 }, per: "long" },
      { name: "Arcane Recovery", max: 1, per: "long", note: "On a short rest: 5 levels of slots back (tap the slots back)." },
      { name: "Healing potions", max: 1, per: "never", note: "2d4+2. Tap a dot back when you find more." }
    ],
    rolls: [["Spell save DC", "17"], ["Spell attack", "+9"], ["Fire Bolt", "2d10+5"], ["Initiative", "+1"], ["Arcana", "+9"], ["Investigation", "+9"], ["AC", "14"], ["INT save", "+9"]],
    title: "Quill Ashby — School of Evocation Wizard",
    note: "A ready-made hero for a new game (2014 rules), Level 10 to match the party.",
    identity: [
      ["Species", "Rock gnome: Darkvision 60 ft, Gnome Cunning, Artificer's Lore, Tinker; speed 25"],
      ["Class", "Wizard 10 (School of Evocation)"],
      ["Background", "Sage: ran a university's fireworks lab until the incident"],
      ["Languages", "Common, Gnomish, Draconic, Dwarvish"],
      ["Role", "Artillery: big area damage and the answers to other people's magic"],
      ["Appearance", "Three-foot-two, singed eyebrows, goggles on her forehead, a spellbook held shut with a belt"],
      ["Personality", "Cheerful, curious about everything, and always measuring the blast radius"]
    ],
    ...heroNumbers([8, 13, 16, 20, 12, 10], ["INT", "WIS"], ["Arcana", "History", "Investigation", "Insight"]),
    combat: [
      ["Proficiency", "+4"],
      ["AC", "14 (Mage Armor, Dex +1)"],
      ["HP", "72 max"],
      ["Speed", "25 ft"],
      ["Initiative", "+1"],
      ["Hit Dice", "10d6"],
      ["Passive", "Perception 11 · Investigation 19"]
    ],
    spellcasting: [
      ["Ability", "Intelligence (+5)"], ["Save DC", "17"], ["Spell attack", "+9"],
      ["Slots", "1st ×4 · 2nd ×3 · 3rd ×3 · 4th ×3 · 5th ×2"],
      ["Cantrips", "Fire Bolt, Light, Mage Hand, Prestidigitation, Minor Illusion"]
    ],
    items: [
      ["Spellbook", "Every spell she knows; she prepares 15 a day."],
      ["Wand-shaped focus", "Her arcane focus, carved from a lab stool."],
      ["Healing potion", "1 (2d4+2), tracked under Resources."]
    ],
    lists: [
      ["Prepared spells (15)", [
        "1st: Magic Missile, Shield, Absorb Elements, Detect Magic, Mage Armor",
        "2nd: Scorching Ray, Misty Step",
        "3rd: Fireball, Lightning Bolt, Counterspell, Dispel Magic",
        "4th: Wall of Fire, Polymorph",
        "5th: Cone of Cold, Wall of Force"
      ]],
      ["A good turn", [
        "Enemies bunched up: Fireball, sculpting allies out of it.",
        "One target: Fire Bolt (+9, 2d10+5).",
        "Keep a reaction and a slot for Shield or Counterspell."
      ]]
    ],
    defaults: [
      "Ready-made for a new game: standard array plus gnome bonuses, Intelligence and Constitution +1 at level 4, Intelligence +2 at level 8.",
      "Max HP 72: d6 Hit Dice with Constitution +3.",
      "Mage Armor is cast each morning, so her AC is 14.",
      "Full spell slots and 1 healing potion. No magic items until the DM hands one out."
    ]
  },
  "Vex Marrow": {
    turnHint: "Vex's turn is usually Eldritch Blast (two beams). Cast Hex once (bonus action) and keep blasting; her two 5th-level slots come back on a short rest.",
    attacks: [
      { name: "Eldritch Blast", ability: "CHA", perAction: 2, hit: 9, damage: "1d10+5", type: "force", note: "Cantrip, 120 ft: two beams per action, each its own attack. Agonizing Blast adds her Charisma; Repelling Blast pushes 10 ft." },
      { name: "Toll the Dead · hurt target", ability: "CHA", save: "Wis", dc: 17, addMod: false, damage: "2d12", type: "necrotic", note: "Cantrip, against a target that's missing any HP. Nothing on a save." },
      { name: "Fireball", area: true, ability: "CHA", slot: 3, upcast: "1d6", addMod: false, save: "Dex", dc: 17, damage: "8d6", type: "fire", half: true, note: "Her slots are 5th level, so it's 10d6; 20-ft radius." }
    ],
    attackOptions: [
      { name: "Hex", damage: "+1d6", cast: 1, concentration: true, note: "Bonus action to cast: one slot (5th level for her), then it stays up while she concentrates. Moving it to a new target is free." }
    ],
    heals: [],
    resources: [
      { name: "Spell slots", slots: { 5: 2 }, per: "short" },
      { name: "Dark One's Own Luck", max: 1, per: "short", covers: ["Dark One's Own Luck"], note: "+1d10 to a check or save." },
      { name: "Hellish Rebuke", max: 1, per: "long", covers: ["Hellish Rebuke"], note: "Tiefling: reaction, DC 17 Dex save, 3d10 fire." },
      { name: "Healing potions", max: 1, per: "never", note: "2d4+2. Tap a dot back when you find more." }
    ],
    rolls: [["Eldritch Blast", "+9"], ["Damage", "1d10+5"], ["Spell save DC", "17"], ["Initiative", "+1"], ["Deception", "+9"], ["Intimidation", "+9"], ["AC", "13"], ["CHA save", "+9"]],
    title: "Vex Marrow — Fiend Warlock",
    note: "A ready-made hero for a new game (2014 rules), Level 10 to match the party.",
    identity: [
      ["Species", "Tiefling: Darkvision 60 ft, Hellish Resistance, Infernal Legacy"],
      ["Class", "Warlock 10 (the Fiend, Pact of the Tome)"],
      ["Background", "Charlatan: sold fake relics until a real devil bought one"],
      ["Languages", "Common, Infernal, Abyssal"],
      ["Role", "Steady ranged damage, control spells, and a silver tongue"],
      ["Appearance", "Ash-red skin, swept-back horns ringed with silver, a book that is warm to the touch"],
      ["Personality", "Charming, sardonic, keeps every promise to the letter and no further"]
    ],
    ...heroNumbers([8, 13, 15, 11, 12, 20], ["WIS", "CHA"], ["Arcana", "Deception", "Intimidation", "Sleight of Hand"]),
    combat: [
      ["Proficiency", "+4"],
      ["AC", "13 (studded leather, Dex +1)"],
      ["HP", "73 max"],
      ["Speed", "30 ft"],
      ["Initiative", "+1"],
      ["Hit Dice", "10d8"],
      ["Passive", "Perception 11 · Insight 11"]
    ],
    spellcasting: [
      ["Ability", "Charisma (+5)"], ["Save DC", "17"], ["Spell attack", "+9"],
      ["Slots", "Two 5th-level slots, back on a short rest"],
      ["Cantrips", "Eldritch Blast, Minor Illusion, Prestidigitation, Mage Hand; Book of Shadows: Guidance, Toll the Dead, Spare the Dying; Thaumaturgy (tiefling)"]
    ],
    items: [
      ["Studded leather armor", "AC 12 + Dex."],
      ["Book of Shadows", "Her pact boon: three extra cantrips and her focus."],
      ["Healing potion", "1 (2d4+2), tracked under Resources."]
    ],
    lists: [
      ["Spells known (10)", [
        "Hex, Armor of Agathys, Hold Person, Misty Step, Fireball, Hunger of Hadar, Counterspell, Dimension Door, Banishment, Hold Monster",
        "All cast at 5th level with her pact slots."
      ]],
      ["A good turn", [
        "First turn: Hex (bonus action), then Eldritch Blast twice.",
        "After that: Eldritch Blast every turn, moving Hex when the target drops.",
        "Save the slots for Hold Monster, Banishment, or Counterspell; they're back on a short rest."
      ]]
    ],
    defaults: [
      "Ready-made for a new game: standard array plus tiefling bonuses, Charisma and Constitution +1 at level 4, Charisma +2 at level 8.",
      "Max HP 73: d8 Hit Dice with Constitution +2.",
      "Invocations: Agonizing Blast, Repelling Blast, Devil's Sight, Mask of Many Faces, Eldritch Sight.",
      "Two 5th-level slots and 1 healing potion. No magic items until the DM hands one out."
    ]
  },
  "Brother Oslo": {
    turnHint: "Oslo hits often: two unarmed strikes, then Flurry of Blows (1 ki) or a free bonus strike. Spend ki on Stunning Strike against the biggest threat.",
    attacks: [
      { name: "Unarmed strike", ability: "DEX", perAction: 2, hit: 9, damage: "1d6+5", type: "bludgeoning", note: "Martial Arts; two per Attack action." },
      { name: "Extra unarmed strike", ability: "DEX", bonusStrike: "Flurry of Blows", hit: 9, damage: "1d6+5", type: "bludgeoning", note: "After the Attack action: Martial Arts gives one more strike; Flurry of Blows (tap it below, 1 ki) gives two instead." }
    ],
    attackOptions: [],
    heals: [
      { name: "Wholeness of Body", spends: "Wholeness of Body", self: true, heal: "30", note: "Action, once per long rest." }
    ],
    resources: [
      { name: "Ki", max: 10, per: "short", covers: ["Flurry of Blows", "Stunning Strike", "Patient Defense", "Step of the Wind"], note: "Ki DC 14." },
      { name: "Wholeness of Body", max: 1, per: "long", note: "Action: regain 30 HP." },
      { name: "Healing potions", max: 1, per: "never", note: "2d4+2. Tap a dot back when you find more." }
    ],
    rolls: [["Unarmed strike", "+9"], ["Damage", "1d6+5"], ["Ki save DC", "14"], ["Initiative", "+5"], ["Acrobatics", "+9"], ["Stealth", "+9"], ["AC", "17"], ["DEX save", "+9"]],
    title: "Brother Oslo — Way of the Open Hand Monk",
    note: "A ready-made hero for a new game (2014 rules), Level 10 to match the party.",
    identity: [
      ["Species", "Human"],
      ["Class", "Monk 10 (Way of the Open Hand)"],
      ["Background", "Acolyte: raised in a mountain monastery that brews the best tea in three kingdoms"],
      ["Languages", "Common, Elvish"],
      ["Role", "Fast skirmisher: gets anywhere, stuns the dangerous one, never runs out of punches"],
      ["Appearance", "Shaved head, bare feet, patched saffron robes, a teapot on his back"],
      ["Personality", "Serene, polite to his enemies, and suspiciously good at cards"]
    ],
    ...heroNumbers([13, 20, 14, 11, 15, 9], ["STR", "DEX"], ["Acrobatics", "Stealth", "Insight", "Religion"]),
    combat: [
      ["Proficiency", "+4"],
      ["AC", "17 (Unarmored Defense: 10 + Dex + Wis)"],
      ["HP", "73 max"],
      ["Speed", "50 ft"],
      ["Initiative", "+5"],
      ["Hit Dice", "10d8"],
      ["Passive", "Perception 12 · Insight 16"],
      ["Ki", "10 points per short rest · DC 14"]
    ],
    items: [
      ["Robes and a teapot", "No armor: his AC comes from Unarmored Defense."],
      ["Ten darts", "Thrown 20/60 ft, 1d4+5 piercing."],
      ["Healing potion", "1 (2d4+2), tracked under Resources."]
    ],
    lists: [
      ["A good turn", [
        "Attack action: two unarmed strikes (+9, 1d6+5).",
        "Bonus action: one free strike, or Flurry of Blows (1 ki) for two, each able to knock prone or push.",
        "On a hit against something dangerous: Stunning Strike (1 ki, DC 14 Con)."
      ]]
    ],
    defaults: [
      "Ready-made for a new game: standard array plus human +1, Dexterity +2 at levels 4 and 8.",
      "Max HP 73: d8 Hit Dice with Constitution +2.",
      "10 ki points, back on a short rest.",
      "No magic items until the DM hands one out."
    ]
  },
  "Mags Thornwood": {
    turnHint: "Mags is the healer and controller: Moonbeam or Call Lightning (concentration) on the first turn, then move it each turn; Healing Word anyone who drops.",
    attacks: [
      { name: "Produce Flame", ability: "WIS", hit: 9, addMod: false, damage: "2d8", type: "fire", note: "Cantrip, thrown 30 ft." },
      { name: "Quarterstaff (Shillelagh)", ability: "WIS", hit: 9, damage: "1d8+5", type: "bludgeoning", note: "With Shillelagh up (a bonus action to cast); without it, +4 and 1d6." },
      { name: "Moonbeam", area: true, ability: "WIS", slot: 2, upcast: "1d10", lasting: true, concentration: true, addMod: false, save: "Con", dc: 17, damage: "2d10", type: "radiant", half: true, note: "Concentration, 1 minute: a creature entering the beam or starting its turn there saves. One slot when cast." },
      { name: "Call Lightning", area: true, ability: "WIS", slot: 3, upcast: "1d10", lasting: true, concentration: true, addMod: false, save: "Dex", dc: 17, damage: "3d10", type: "lightning", half: true, note: "Concentration, 10 minutes: a bolt as an action each turn. One slot when cast." }
    ],
    attackOptions: [],
    heals: [
      { name: "Healing Word", slot: 1, upcast: "1d4", heal: "1d4+5", note: "Bonus action, 60 ft; 1d4 more for each slot level above 1st." },
      { name: "Cure Wounds", slot: 1, upcast: "1d8", heal: "1d8+5", note: "Action, touch; 1d8 more for each slot level above 1st." },
      { name: "Mass Cure Wounds", slot: 5, upcast: "1d8", multi: 6, heal: "3d8+5", note: "Action: up to six creatures in a 30-ft sphere each regain this." }
    ],
    resources: [
      { name: "Spell slots", slots: { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 }, per: "long" },
      { name: "Wild Shape", max: 2, per: "short", covers: ["Wild Shape"], note: "A beast of CR 1 or lower for up to 5 hours." },
      { name: "Natural Recovery", max: 1, per: "long", note: "On a short rest: 5 levels of slots back (tap the slots back)." },
      { name: "Healing potions", max: 1, per: "never", note: "2d4+2. Tap a dot back when you find more." }
    ],
    rolls: [["Spell save DC", "17"], ["Spell attack", "+9"], ["Initiative", "+2"], ["Perception", "+9"], ["Survival", "+9"], ["Nature", "+5"], ["AC", "16"], ["WIS save", "+9"]],
    title: "Mags Thornwood — Circle of the Land Druid",
    note: "A ready-made hero for a new game (2014 rules), Level 10 to match the party.",
    identity: [
      ["Species", "Human"],
      ["Class", "Druid 10 (Circle of the Land, forest)"],
      ["Background", "Outlander: a hedge-witch from the deep woods who talks to crows and expects answers"],
      ["Languages", "Common, Druidic, Sylvan"],
      ["Role", "Healer and battlefield control; a bear when the party needs one"],
      ["Appearance", "Wild grey braids full of twigs, a moss-green cloak, a staff with a crow's skull on top"],
      ["Personality", "Gruff, practical, fiercely protective of the young members of any party"]
    ],
    ...heroNumbers([11, 14, 15, 13, 20, 9], ["INT", "WIS"], ["Perception", "Survival", "Nature", "Athletics"]),
    combat: [
      ["Proficiency", "+4"],
      ["AC", "16 (hide, wooden shield, Dex +2)"],
      ["HP", "73 max"],
      ["Speed", "30 ft"],
      ["Initiative", "+2"],
      ["Hit Dice", "10d8"],
      ["Passive", "Perception 19 · Insight 15"]
    ],
    spellcasting: [
      ["Ability", "Wisdom (+5)"], ["Save DC", "17"], ["Spell attack", "+9"],
      ["Slots", "1st ×4 · 2nd ×3 · 3rd ×3 · 4th ×3 · 5th ×2"],
      ["Cantrips", "Druidcraft, Produce Flame, Guidance, Shillelagh, Resistance"]
    ],
    items: [
      ["Hide armor and a wooden shield", "AC 16 with her Dexterity."],
      ["Quarterstaff", "Her druidic focus; Shillelagh makes it hit hard."],
      ["Healing potion", "1 (2d4+2), tracked under Resources."]
    ],
    lists: [
      ["Spells", [
        "Circle (always prepared): Barkskin, Spider Climb, Call Lightning, Plant Growth, Divination, Freedom of Movement, Commune with Nature, Tree Stride",
        "Prepared: Entangle, Faerie Fire, Healing Word, Cure Wounds, Goodberry, Moonbeam, Pass Without Trace, Lesser Restoration, Dispel Magic, Polymorph, Mass Cure Wounds"
      ]],
      ["A good turn", [
        "Start of a fight: Moonbeam or Call Lightning (concentration), then use it every turn.",
        "Someone at 0 HP: Healing Word (bonus action, 60 ft).",
        "Out of slots or need a tank: Wild Shape into a brown bear."
      ]]
    ],
    defaults: [
      "Ready-made for a new game: standard array plus human +1, Wisdom +2 at levels 4 and 8.",
      "Max HP 73: d8 Hit Dice with Constitution +2.",
      "Full spell slots, 2 Wild Shapes and 1 healing potion.",
      "No magic items until the DM hands one out."
    ]
  }
});

// ── Joining mid-game ──
// A name already at the table gets the next free numeral (II, III, …): HP,
// resources and sheets are all kept by name.
export function freeName(name, party) {
  const taken = new Set((party ?? []).map(member => String(member.name).toLowerCase()));
  const numerals = ["II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
  return [name, ...numerals.map(numeral => name + " " + numeral)].find(option => !taken.has(option.toLowerCase())) ?? name;
}
// The AI DM's steer for characters who just joined: work them into the scene
// (or the fight) without deciding what they do. Fits the 600-character
// prompt cap with room for the host's own steer, which goes last.
export function arrivalSteer(newcomers, steer = "", fight = false) {
  const people = (newcomers ?? []).filter(entry => entry && entry.name).slice(0, 3);
  if (!people.length) return steer;
  const who = people.map(({ name, role, backstory }) => {
    const line = name + (role ? " (" + String(role).split("·")[0].trim().slice(0, 70) + ")" : "");
    return backstory ? line + ": " + String(backstory).replace(/\s+/g, " ").trim().slice(0, 110) : line;
  }).join("; ");
  const names = people.map(({ name }) => name.replace(/^The /, "")).join(" and ");
  const ask = fight
    ? " They join the fight now: in a sentence or two, show how they burst in, and tell them to roll initiative."
    : " Bring them into the story now: narrate their arrival in two to four vivid sentences that fit where the party is, have someone notice them, and end by giving " + names + " a moment to act.";
  const base = (people.length > 1 ? "New player characters just joined the table: " : "A new player character just joined the table: ") + who + "." + ask + " Never decide what they say or do.";
  const own = String(steer ?? "").trim();
  const room = 600 - base.length - " Also: ".length;
  return own && room > 20 ? base + " Also: " + own.slice(0, room) : base.slice(0, 600);
}
