// Built-in rules reference: plain-language summaries of the spells, features,
// weapons, skills, and basic actions this party uses, so players can read how
// a move works without an AI call. Written for this app from the D&D 5th
// edition rules (2014 Player's Handbook; much of it is in the SRD 5.1, CC BY
// 4.0). Tables house-rule things: the sheet's own note is shown beside each
// rule, and the DM's ruling wins.

const spell = (level, meta, text, aliases = []) => ({ section: "spells", level, meta, text, aliases });
const attack = (meta, text, aliases = []) => ({ section: "attacks", meta, text, aliases });
const feature = (meta, text, aliases = []) => ({ section: "features", meta, text, aliases });
const skill = (ability, text, aliases = []) => ({ section: "skills", meta: "Ability check · d20 + " + ability, text, aliases });

// What a cantrip is, for the sheet and D&D basics.
export const CANTRIP_MEANING = "Cantrips are simple spells you can cast as often as you like: they never use a spell slot, and many get stronger as you level up.";

export const rules = {
  // ── Cantrips ──
  "Sacred Flame": spell(0, "Cantrip · Action · 60 ft · Dex save",
    "A creature you can see makes a Dexterity saving throw. On a fail it takes radiant damage (2d8 at levels 5–10, 3d8 from 11). Cover doesn't help it. No spell slot."),
  "Guidance": spell(0, "Cantrip · Action · Touch · Concentration (1 min)",
    "A willing creature adds 1d4 to one ability check of its choice, before or after rolling. Cast it before the check happens. No spell slot."),
  "Light": spell(0, "Cantrip · Action · Touch · 1 hour",
    "An object you touch sheds bright light for 20 feet and dim light 20 feet beyond. Useful in the dark, but it makes you easy to see. No spell slot."),

  "Thaumaturgy": spell(0, "Cantrip · Action · 30 ft · Up to 1 minute",
    "A minor wonder: your voice booms three times louder, flames flicker, the ground trembles harmlessly, doors fly open, or your eyes change. Great for intimidation and theater. No spell slot."),
  "Toll the Dead": spell(0, "Cantrip · Action · 60 ft · Wis save",
    "A dolorous bell tolls at a creature: on a failed Wisdom save it takes 2d8 necrotic, or 2d12 if it's already missing hit points. No spell slot."),
  "Spare the Dying": spell(0, "Cantrip · Action · Touch",
    "A creature at 0 hit points becomes stable, so it stops making death saves. It doesn't restore any hit points. No spell slot."),
  "Resistance": spell(0, "Cantrip · Action · Touch · Concentration (1 min)",
    "A willing creature adds 1d4 to one saving throw of its choice before the spell ends. No spell slot."),

  // ── Leveled spells ──
  "Bless": spell(1, "1st-level · Action · 30 ft · Concentration (1 min)",
    "Up to three creatures add 1d4 to their attack rolls and saving throws while it lasts. One more target for each slot above 1st."),
  "Healing Word": spell(1, "1st-level · Bonus action · 60 ft",
    "A creature you can see regains 1d4 + your spellcasting modifier hit points. Best for picking up a downed ally from a distance. If you cast a bonus-action spell, any other spell that turn must be a cantrip."),
  "Command": spell(1, "1st-level · Action · 60 ft · Wis save",
    "Speak a one-word command (approach, drop, flee, grovel, halt). On a failed Wisdom save the creature obeys on its next turn. It must understand your language; undead are immune."),
  "Detect Magic": spell(1, "1st-level · Action or 10-min ritual · Concentration (10 min)",
    "You sense magic within 30 feet and can use your action to see a faint aura and learn its school of magic. Cast as a ritual, it takes 10 minutes and no spell slot."),
  "Disguise Self": spell(1, "1st-level · Action · Self · 1 hour",
    "You change how you look, clothes and gear included. It's visual only: touch gives it away, and a suspicious creature can use its action on an Intelligence (Investigation) check against your spell save DC to see through it."),
  "Cure Wounds": spell(1, "1st-level · Action · Touch",
    "A creature you touch regains 1d8 + your spellcasting modifier hit points. Extra 1d8 for each slot above 1st."),
  "Hunter's Mark": spell(1, "1st-level · Bonus action · 90 ft · Concentration (1 hour)",
    "Mark a creature: your weapon hits on it deal an extra 1d6 damage, and you have advantage on Perception and Survival checks to find it. If it drops to 0 HP, move the mark with a bonus action."),
  "Ensnaring Strike": spell(1, "1st-level · Bonus action · Concentration (1 min) · Str save",
    "Your next weapon hit makes vines grab the target: Strength save or it's restrained and takes 1d6 piercing at the start of each of its turns. Large or bigger creatures save with advantage."),
  "Hail of Thorns": spell(1, "1st-level · Bonus action · Concentration (1 min) · Dex save",
    "Your next ranged weapon hit bursts into thorns: the target and everything within 5 feet make a Dexterity save, taking 1d10 piercing (half on a success)."),
  "Absorb Elements": spell(1, "1st-level · Reaction · Self",
    "When you take acid, cold, fire, lightning, or thunder damage, you resist it until your next turn, and your first melee hit next turn deals an extra 1d6 of that type."),
  "Burning Hands": spell(1, "1st-level · Action · 15-ft cone · Dex save",
    "Flames shoot from your fingertips: creatures in the cone take 3d6 fire on a failed Dexterity save, half on a success. +1d6 per slot above 1st."),
  "Faerie Fire": spell(1, "1st-level · Action · 60 ft (20-ft cube) · Concentration (1 min) · Dex save",
    "Creatures in the area that fail a Dexterity save glow. Attacks against them have advantage, and they can't benefit from being invisible."),
  "Guiding Bolt": spell(1, "1st-level · Action · 120 ft · Spell attack",
    "A flash of light: on a hit, 4d6 radiant damage, and the next attack roll against that target before the end of your next turn has advantage."),
  "Shield of Faith": spell(1, "1st-level · Bonus action · 60 ft · Concentration (10 min)",
    "A shimmering field gives one creature +2 AC while it lasts."),
  "Flaming Sphere": spell(2, "2nd-level · Action · 60 ft · Concentration (1 min) · Dex save",
    "A 5-foot ball of fire. A creature that ends its turn within 5 feet of it makes a Dexterity save, taking 2d6 fire (half on a success). A bonus action rolls it up to 30 feet into someone."),
  "Scorching Ray": spell(2, "2nd-level · Action · 120 ft · Spell attacks",
    "Three rays of fire, each a separate ranged spell attack (same or different targets), each dealing 2d6 fire on a hit."),
  "Hold Person": spell(2, "2nd-level · Action · 60 ft · Concentration (1 min) · Wis save",
    "A humanoid that fails a Wisdom save is paralyzed. Melee hits from within 5 feet are automatic critical hits. It repeats the save at the end of each of its turns."),
  "Spiritual Weapon": spell(2, "2nd-level · Bonus action · 60 ft · 1 min (no concentration)",
    "A floating spectral weapon appears and makes a melee spell attack: 1d8 + your spellcasting modifier force damage. On later turns, a bonus action moves it 20 feet and attacks again."),
  "Silence": spell(2, "2nd-level · Action · 120 ft · Concentration (10 min)",
    "No sound in a 20-foot-radius sphere. Creatures inside are deafened and can't cast spells that need speech. Great for stopping a shout for help, but it blocks your allies' spoken spells too."),
  "Lesser Restoration": spell(2, "2nd-level · Action · Touch",
    "End one disease or one condition on a creature you touch: blinded, deafened, paralyzed, or poisoned."),
  "Enhance Ability": spell(2, "2nd-level · Action · Touch · Concentration (1 hour)",
    "Pick one ability boon. Eagle's Splendor gives advantage on Charisma checks; Bull's Strength on Strength checks; Cat's Grace on Dexterity checks; Owl's Wisdom on Wisdom checks; Fox's Cunning on Intelligence checks; Bear's Endurance gives advantage on Constitution checks plus 2d6 temporary HP."),
  "Locate Object": spell(2, "2nd-level · Action · Self · Concentration (10 min)",
    "You sense the direction of a familiar object, or the nearest object of a kind you name, within 1,000 feet. Lead blocks it."),
  "Pass Without Trace": spell(2, "2nd-level · Action · 30-ft aura · Concentration (1 hour)",
    "You and allies within 30 feet get +10 to Dexterity (Stealth) checks and can't be tracked except by magic."),
  "Rope Trick": spell(2, "2nd-level · Action · Touch · 1 hour",
    "A rope rises into the air and opens an invisible extradimensional space at the top for up to eight Medium creatures. Nothing outside can see in. A good hiding spot or a safe place for a short rest."),
  "Fear": spell(3, "3rd-level · Action · 30-ft cone · Concentration (1 min) · Wis save",
    "Creatures in the cone make a Wisdom save or drop what they're holding and become frightened. They must use their turns to run from you, and they can repeat the save when they're out of your sight."),
  "Fireball": spell(3, "3rd-level · Action · 150 ft · Dex save",
    "A 20-foot-radius explosion: everyone inside makes a Dexterity save, taking 8d6 fire on a fail or half on a success. Allies in the blast get hit too, and it lights unattended flammable objects. Every creature takes the full roll; it isn't split."),
  "Spirit Guardians": spell(3, "3rd-level · Action · 15-ft aura · Concentration (10 min) · Wis save",
    "Spirits surround you. Enemies in the area move at half speed, and when one enters it or starts its turn there, it makes a Wisdom save, taking 3d8 radiant on a fail or half on a success. You choose who's safe."),
  "Daylight": spell(3, "3rd-level · Action · 60 ft · 1 hour",
    "A 60-foot-radius sphere of bright light (plus 60 more feet of dim light). It dispels magical darkness of 3rd level or lower that it overlaps."),
  "Revivify": spell(3, "3rd-level · Action · Touch · 300 gp of diamonds",
    "A creature that died within the last minute returns to life with 1 hit point. The diamonds are used up. It can't restore lost body parts or undo old age."),
  "Mass Healing Word": spell(3, "3rd-level · Bonus action · 60 ft",
    "Up to six creatures you can see each regain 1d4 + your spellcasting modifier hit points. Good for getting several downed allies back up."),
  "Dispel Magic": spell(3, "3rd-level · Action · 120 ft",
    "End spells on a creature, object, or magical effect. Spells of 3rd level or lower end automatically; for higher ones you roll a spellcasting ability check against DC 10 + the spell's level."),
  "Lightning Arrow": spell(3, "3rd-level · Bonus action · Concentration (1 min)",
    "Your next ranged weapon attack turns into lightning: 4d8 lightning on a hit (half on a miss), and creatures within 10 feet of the target make a Dexterity save or take 2d8 lightning."),
  "Wall of Fire": spell(4, "4th-level · Action · 120 ft · Concentration (1 min) · Dex save",
    "A wall of flame up to 60 feet long (or a 20-foot ring). Creatures in it when it appears take 5d8 fire on a failed Dexterity save, half on a success. One side burns anyone who ends a turn within 10 feet of it. It blocks sight."),
  "Guardian of Faith": spell(4, "4th-level · Action · 30 ft · 8 hours",
    "A Large spectral guardian holds a spot. The first time an enemy moves within 10 feet of it on a turn, the enemy makes a Dexterity save, taking 20 radiant (half on a success). It vanishes after dealing 60 damage."),
  "Death Ward": spell(4, "4th-level · Action · Touch · 8 hours",
    "The first time the warded creature would drop to 0 hit points, it drops to 1 instead, and the spell ends."),
  "Banishment": spell(4, "4th-level · Action · 60 ft · Concentration (1 min) · Cha save",
    "A creature that fails a Charisma save vanishes to a harmless demiplane while you concentrate, or home for good if it's from another plane and you hold it the full minute."),
  "Greater Restoration": spell(5, "5th-level · Action · Touch · 100 gp of diamond dust",
    "End one of: a level of exhaustion, a charm or petrification, a curse, an ability-score reduction, or a reduction to maximum hit points."),
  "Flame Strike": spell(5, "5th-level · Action · 60 ft · Dex save",
    "A 10-foot-radius column of divine fire: 4d6 fire + 4d6 radiant on a failed Dexterity save, half on a success."),
  "Scrying": spell(5, "5th-level · 10 minutes to cast · Concentration (10 min) · Wis save",
    "See and hear a specific creature on the same plane through an invisible sensor. The target makes a Wisdom save, which is easier for it the less you know about it. Needs a costly focus (1,000 gp)."),

  // ── Attacks and weapons ──
  "Greataxe": attack("Martial melee weapon · Two-handed, heavy · 1d12 slashing",
    "Roll d20 + attack bonus against the target's AC; on a hit, roll 1d12 + Strength modifier. Raging adds Rage damage."),
  "Longbow": attack("Martial ranged weapon · Two-handed · 150 / 600 ft · 1d8 piercing",
    "Roll d20 + attack bonus against the target's AC; on a hit, roll 1d8 + Dexterity modifier. Beyond 150 feet you have disadvantage."),
  "Shortsword": attack("Martial melee weapon · Finesse, light · 1d6 piercing",
    "Use Strength or Dexterity for the attack and damage. Light means it can be used for two-weapon fighting."),
  "Longsword": attack("Martial melee weapon · Versatile · 1d8 slashing (1d10 two-handed)",
    "Roll d20 + attack bonus against the target's AC; on a hit, 1d8 + Strength modifier one-handed, or 1d10 + Strength with both hands."),
  "Handaxe": attack("Simple melee weapon · Light, thrown (20/60 ft) · 1d6 slashing",
    "Swing it or throw it, using Strength either way. Throwing at long range (past 20 ft) has disadvantage.", ["Handaxes"]),
  "Javelin": attack("Simple melee weapon · Thrown (30/120 ft) · 1d6 piercing",
    "Usually thrown, using Strength. Throwing at long range (past 30 ft) has disadvantage. Pick it up again after the fight.", ["Javelins"]),
  "Dagger": attack("Simple melee weapon · Finesse, light, thrown (20/60 ft) · 1d4 piercing",
    "Use Strength or Dexterity. It can be thrown, and a finesse weapon in hand lets Defensive Duelist work."),
  "Archery": attack("Fighting style · Always on",
    "+2 to every attack roll you make with a ranged weapon such as a longbow. Always on; no action needed."),
  "Weapon attack": attack("Action (Attack)",
    "Roll d20 + your attack bonus against the target's Armor Class. On a hit, roll the weapon's damage. A natural 20 is a critical hit: roll the damage dice twice."),
  "Extra Attack": attack("Part of the Attack action",
    "When you take the Attack action on your turn, you attack twice instead of once. Each attack can go at a different target."),
  "Reckless Attack": attack("Barbarian · Choose on your first attack",
    "You get advantage on Strength melee attack rolls this turn, but attack rolls against you have advantage until your next turn."),
  "Great Weapon Master": attack("Feat · Heavy weapons",
    "Before attacking with a heavy weapon, you can take −5 to hit for +10 damage. When you score a critical hit or drop a creature to 0 HP with a melee weapon, you can make one melee attack as a bonus action."),
  "Savage Attacker": attack("Feat · Once per turn",
    "When you roll damage for a melee weapon attack, you can reroll the weapon's damage dice and use either total."),
  "Shield Master": attack("Feat · Shield",
    "After you take the Attack action, you can use a bonus action to shove a creature within 5 ft with your shield. Add the shield's AC bonus to Dexterity saves against effects that target only you, and on a successful save against half damage, take none (reaction)."),
  "Sharpshooter": attack("Feat · Ranged weapons",
    "Long range doesn't give you disadvantage, and your ranged attacks ignore half and three-quarters cover. You can take −5 to hit for +10 damage. Your table limits this feat, so check the note."),
  // The table's own version (the DM's, December 2026), not the book's.
  "Dread Ambusher": attack("Arcturus · Every other turn",
    "Charge a bow shot for an extra 2d8 damage. It takes a turn to charge again, so it's ready every other turn. Tick it on the Attack card before you roll."),
  "Volley of Arrows": attack("Arcturus · Action · 3 or more targets",
    "One roll to hit against 3 or more enemies, for 5d6 + 4 damage split evenly between them. Tick everyone you're shooting at on the Attack card; the DM checks the roll against each one's AC."),
  "Hunter's Kill Shot": attack("Arcturus · Bloodied targets only",
    "Finish a wounded enemy: against a target at half its hit points or less the shot always hits, for 3d8 + 7 damage. No d20 is rolled."),
  "Heavy Weapon": attack("Dum Dum · Melee",
    "Roll d20 + 6; on a hit, 1d12 + 8 damage. On the first turn of every fight you make three attacks, and each hit does less: the second 1d10 + 6, the third 1d8 + 4."),
  "Dual Wielding": attack("Dum Dum · Fighting style · Two one-handed weapons",
    "One attack with each weapon, d20 + 5 for 1d8 + 4. Send both at one enemy, or one each at two enemies.",
    ["Fighting style: Dual Wielding"]),
  "Berserk": attack("Dum Dum · Only while Bloodied · 2 turns",
    "At half your hit points or less you can go berserk: for 2 turns your attacks always hit, can jump to up to 3 targets at any range and deal +4 damage. You take 5 damage after each attack."),
  "Alert": feature("Feat",
    "+5 to initiative. You can't be surprised while you're conscious, and creatures you can't see don't gain advantage on attacks against you just because they're hidden from you."),
  "Favored Enemy": feature("Ranger (legacy) · Your chosen creature types",
    "Advantage on Wisdom (Survival) checks to track your favored enemies and on Intelligence checks to recall information about them. You also learn one language they speak."),
  "Natural Explorer": feature("Ranger (legacy) · Your favored terrain",
    "Intelligence or Wisdom checks about your favored terrain use double proficiency, if you're proficient in the skill. When you travel there for an hour or more: difficult terrain doesn't slow the group, the group can't get lost except by magic, you stay alert while foraging, tracking, or navigating, you move stealthily at a normal pace only when traveling alone, you find twice the food, and tracking tells you the creatures' exact number, size, and how long ago they passed."),
  "Primeval Awareness": { slot: 1, ...feature("Ranger (legacy) · Action · A spell slot",
    "For 1 minute per level of the slot spent, you sense whether aberrations, celestials, dragons, elementals, fey, fiends, or undead are within 1 mile (6 miles in a favored terrain). You don't learn where they are or how many.") },
  "Primal Awareness": { slot: 1, ...feature("Arcturus · Action · A spell slot",
    "Spend a spell slot to sense whether aberrations, celestials, dragons, elementals, fey, fiends, or undead are dangerously close. You don't learn where they are or how many.") },
  "Brutal Critical": attack("Barbarian · Critical hits",
    "When you score a critical hit with a melee weapon, roll one extra weapon damage die."),
  "Battle Master maneuvers": attack("Fighter · Superiority dice (5 × d10 at level 10, regain on a short rest)",
    "Spend a superiority die to add a maneuver to an attack or reaction. You know seven at level 10. Others include Disarming Attack, Pushing Attack, Riposte, Parry, Rally, and Commander's Strike. Maneuver saves use 8 + proficiency + Strength or Dexterity modifier.",
    ["superiority dice", "maneuvers", "Combat Superiority"]),
  "Trip Attack": attack("Maneuver · On a weapon hit · Str save",
    "Spend a superiority die: add it to the damage, and a Large or smaller target makes a Strength save or falls prone. Melee attacks against a prone creature have advantage."),
  "Goading Attack": attack("Maneuver · On a weapon hit · Wis save",
    "Spend a superiority die: add it to the damage, and on a failed Wisdom save the target has disadvantage attacking anyone but you until the end of your next turn."),
  "Menacing Attack": attack("Maneuver · On a weapon hit · Wis save",
    "Spend a superiority die: add it to the damage, and on a failed Wisdom save the target is frightened of you until the end of your next turn."),
  "Precision Attack": attack("Maneuver · Any weapon attack",
    "Spend a superiority die and add it to an attack roll, before or after rolling but before you know if it hits."),
  "Disarming Attack": attack("Maneuver · On a weapon hit · Str save",
    "Spend a superiority die: add it to the damage, and the target makes a Strength save or drops one item it's holding (your choice). It lands at its feet."),
  "Pushing Attack": attack("Maneuver · On a weapon hit · Str save",
    "Spend a superiority die: add it to the damage, and a Large or smaller target makes a Strength save or is pushed up to 15 feet away."),
  "Riposte": attack("Maneuver · Reaction",
    "When a creature misses you with a melee attack, use your reaction and a superiority die to make one melee attack against it, adding the die to the damage."),
  "Dueling": attack("Fighting style · One-handed melee",
    "+2 damage with a melee weapon held in one hand when you hold no other weapon (a shield is fine)."),

  // ── Features and traits ──
  "Rage": feature("Barbarian · Bonus action · 1 minute · 4 uses per long rest at level 10",
    "While raging: advantage on Strength checks and saves, +3 damage on Strength melee attacks, and resistance to bludgeoning, piercing, and slashing damage. You can't cast or concentrate on spells. It ends early if you neither attacked nor took damage since your last turn."),
  "Frenzy": feature("Berserker barbarian · While raging",
    "When you rage you can frenzy: each turn of that rage you can make one melee weapon attack as a bonus action. When the rage ends you gain a level of exhaustion."),
  "Intimidating Presence": feature("Berserker barbarian (level 10) · Action · 30 ft · Wis save",
    "Frighten a creature that can see or hear you. You can use your action on later turns to keep it frightened.",
    ["Level 10 Berserker features"]),
  "Umbral Sight": feature("Gloom Stalker ranger · Always on",
    "You have darkvision out to 60 feet. In darkness you're invisible to any creature that relies on darkvision to see you."),
  "Iron Mind": feature("Gloom Stalker ranger",
    "You're proficient in Wisdom saving throws (or Intelligence or Charisma if you already were)."),
  "Defensive Duelist": feature("Feat · Reaction",
    "When a melee attack would hit you while you hold a finesse weapon you're proficient with, add your proficiency bonus to your AC for that attack.",
    ["Ring of Dragon Champion / Defensive Duelist"]),
  "Counter": feature("Arcturus · Reaction · Ring of the Dragon Champion",
    "When a melee attack hits you, roll 1d12: on a 6 or higher the attack is negated. It uses your reaction for the round."),
  "Perceive Weakness": feature("Dum Dum · No action · Once per turn · 60 ft",
    "You sense weak points in a creature, structure, or area you can see: a cracked wall, an unstable floor, what hurts a monster. The DM gives you one clue.",
    ["Percieve Weakness", "Weakness sense"]),
  "Warding Flare": feature("Light Domain cleric · Reaction · 30 ft",
    "When a creature you can see attacks you, flash light to give that attack disadvantage. Uses equal your Wisdom modifier per long rest. From level 6 (Improved Flare) you can protect an ally the same way.",
    ["Improved Flare"]),
  "Divine Intervention": feature("Cleric (level 10) · Action",
    "Call on your god: roll d100, and if you roll 10 or lower (your cleric level) the god intervenes however the DM decides. If it works you wait 7 days to try again; if not, you can try after a long rest."),
  "Hide in Plain Sight": feature("Ranger (2014, level 10) · 1 minute to prepare",
    "Spend a minute making camouflage, then press against a solid surface such as a wall or tree: you get +10 to Dexterity (Stealth) checks until you move or take an action or reaction."),
  "Tireless": feature("Ranger (2024, level 10) · Magic action",
    "Gain temporary hit points (1d8 + Wisdom modifier) a number of times per long rest equal to your Wisdom modifier, and each short rest removes one level of exhaustion."),
  "Turn Undead": feature("Cleric · Channel Divinity · Action · 30 ft · Wis save",
    "Undead that can see or hear you make a Wisdom save or are turned for a minute: they must move away and can't take reactions. At level 10, undead of CR 1 or lower that fail are destroyed outright.",
    ["Destroy Undead"]),
  "Radiance of the Dawn": feature("Light Domain · Channel Divinity · Action · 30 ft · Con save",
    "Dispel magical darkness within 30 feet, and hostile creatures you choose within 30 feet make a Constitution save, taking 2d10 + your cleric level radiant (half on a success). Two Channel Divinity uses per short rest at this level."),
  "Potent Spellcasting": feature("Light Domain cleric (level 8) · Always on",
    "Add your Wisdom modifier to the damage of your cleric cantrips, so Sacred Flame deals 2d8 + 5."),
  "Darkvision": feature("Racial trait · 60 ft",
    "Within 60 feet you see in dim light as if bright and in darkness as if dim, in shades of gray only."),
  "Fey Ancestry": feature("Half-elf / elf trait",
    "Advantage on saves against being charmed, and magic can't put you to sleep."),
  "Mask of the Wild": feature("Wood elf trait",
    "You can try to hide even when you're only lightly obscured by foliage, heavy rain, falling snow, mist, or similar natural cover."),
  "Know Your Enemy": feature("Battle Master (level 7) · 1 minute of observing",
    "Watch or talk with a creature outside combat for a minute and the DM tells you if it's your equal, superior, or inferior in two things you pick, such as Strength, AC, or hit points."),
  "Student of War": feature("Battle Master · Proficiency",
    "Proficiency with one type of artisan's tools of your choice."),
  "Unarmored Defense": feature("Barbarian / monk · No armor",
    "With no armor on, a barbarian's AC is 10 + Dexterity modifier + Constitution modifier (a shield still helps); a monk's is 10 + Dexterity modifier + Wisdom modifier, with no shield."),
  "Danger Sense": feature("Barbarian · Always on",
    "Advantage on Dexterity saving throws against effects you can see, like traps and spells, unless you're blinded, deafened, or incapacitated."),
  "Fast Movement": feature("Barbarian (level 5) · No heavy armor",
    "+10 feet of speed while you aren't wearing heavy armor."),
  "Feral Instinct": feature("Barbarian (level 7) · Initiative",
    "Advantage on initiative rolls. If you're surprised but not incapacitated, you can act on your first turn as long as you rage before doing anything else."),
  "Mindless Rage": feature("Berserker barbarian (level 6) · While raging",
    "You can't be charmed or frightened while raging; such effects pause until the rage ends."),
  // The table's own version (the DM's, December 2026).
  "Action Surge": feature("Dum Dum · Bonus action · Twice per short rest",
    "Stack 4 more attacks onto this turn. You can't use it while you're Bloodied (at half your hit points or less)."),
  "Second Wind": feature("Fighter · Bonus action · Once per short or long rest",
    "Regain 1d10 + your fighter level in hit points."),
  "Indomitable": feature("Fighter (level 9) · Once per long rest",
    "Reroll a saving throw you failed. You must use the new roll."),

  // ── Rogue (Roan) and his homebrew Master of Shadows subclass ──
  "Sneak Attack": feature("Rogue · Once per turn · 5d6 at level 10",
    "Add the extra dice to one hit with a finesse or ranged weapon when you have advantage, or when an ally who isn't incapacitated is within 5 feet of the target and you don't have disadvantage. Critical hits double these dice too."),
  "Cunning Action": feature("Rogue · Bonus action",
    "Dash, Disengage, or Hide as a bonus action, so you can still attack with your action."),
  "Uncanny Dodge": feature("Rogue · Reaction",
    "When an attacker you can see hits you with an attack, halve that attack's damage against you."),
  "Evasion": feature("Rogue · Dexterity saves",
    "When an effect lets you make a Dexterity save to take half damage, you take none on a success and only half on a failure."),
  "Thieves' Cant": feature("Rogue",
    "A secret mix of slang, jargon, and signs that lets rogues hide messages in normal talk or leave marks only they can read."),
  "Wrist blade": attack("Roan's weapon · Finesse · 1d6 slashing",
    "A melee weapon attack using Dexterity: d20 + 9 to hit, 1d6 + 5 slashing. Sneak Attack and Contempt for the Weak can ride on it."),
  "Razor Shuriken": attack("Roan's Q · Action · 60 ft · Homebrew",
    "A ranged weapon attack, d20 + 9, for 1d6 + 5 piercing, free. With Living Shadow up, spend 1 Shadow Energy for the shadow to throw a second shuriken at the same target from its own position: a separate roll for 1d6 piercing. Either hit can carry Sneak Attack, once per turn.", ["Q", "Razor Shuriken (Q)"]),
  "Living Shadow": feature("Roan's W · Bonus action · 1 Shadow Energy · Homebrew",
    "Create a shadow double in a space you can see within 30 feet for 1 minute (AC 17, 1 HP, immune to conditions; one at a time). It moves 30 feet on your turn for free and copies Q and E. As a later bonus action, swap places with it within 60 feet for free.", ["W", "Living-shadow swap", "Shadow swap"]),
  "Shadow Slash": feature("Roan's E · Bonus action · 1 Shadow Energy · DC 17 Dex save · Homebrew",
    "Roan and his shadow slash around themselves: each enemy within 5 feet of either saves once. On a fail, 2d6 slashing and 10 feet less speed until the start of Roan's next turn; on a save, half damage. It can't carry Sneak Attack.", ["E"]),
  "Death Mark": feature("Roan's R · Bonus action · 2 Shadow Energy · Once per short rest · Homebrew",
    "Teleport next to an enemy you can see within 30 feet and mark it until the end of your next turn, leaving a return shadow where you stood (swap back as a bonus action). When the mark ends, it takes 2d6 necrotic plus half the damage you dealt it while marked (that half at most 20). No roll or save.", ["R"]),
  "Contempt for the Weak": feature("Roan's passive · Once per turn · Homebrew",
    "When Roan hits a creature at or below half its maximum HP, it takes an extra 1d6 necrotic. The DM confirms the target qualifies. It stacks with Sneak Attack."),

  // ── Bard (JPeso, College of Lore) and hill dwarf ──
  "Vicious Mockery": spell(0, "Cantrip · Action · 60 ft · Wis save",
    "You hurl a magically cutting insult at a creature that can hear you. On a failed Wisdom save it takes 2d4 psychic damage (at levels 5–10) and has disadvantage on its next attack roll before the end of its next turn. No spell slot."),
  "Friends": spell(0, "Cantrip · Action · Self · Concentration (1 min)",
    "Advantage on Charisma checks against one creature that isn't hostile to you. When the spell ends, the creature knows you used magic on it and may turn hostile. No spell slot."),
  "Minor Illusion": spell(0, "Cantrip · Action · 30 ft · 1 minute",
    "Create a sound or a still image of an object no bigger than a 5-foot cube. A creature that studies it can see through it with an Investigation check against your spell save DC. No spell slot."),
  "Prestidigitation": spell(0, "Cantrip · Action · 10 ft · Up to 1 hour",
    "Small tricks: a harmless sensory effect, light or snuff a candle, clean or soil an object, chill or warm a drink, flavor food, or make a small mark or trinket appear. No spell slot."),
  "Charm Person": spell(1, "1st-level · Action · 30 ft · Wis save · 1 hour",
    "A humanoid makes a Wisdom save (with advantage if you or your friends are fighting it). On a fail it's charmed and sees you as a friendly acquaintance until the spell ends or you or your allies harm it. Afterward it knows it was charmed."),
  "Dissonant Whispers": spell(1, "1st-level · Action · 60 ft · Wis save",
    "A creature that can hear you makes a Wisdom save. On a fail it takes 3d6 psychic and must use its reaction, if it has one, to move as far away from you as it can. On a success it takes half and doesn't move. 1d6 more per slot above 1st."),
  "Hideous Laughter": spell(1, "1st-level · Action · 30 ft · Concentration (1 min) · Wis save",
    "A creature makes a Wisdom save or falls prone, helpless with laughter: incapacitated and unable to stand. It repeats the save at the end of each of its turns and whenever it takes damage (with advantage then). Creatures with Intelligence 4 or less aren't affected.", ["Tasha's Hideous Laughter"]),
  "Suggestion": spell(2, "2nd-level · Action · 30 ft · Concentration (8 hours) · Wis save",
    "Suggest a reasonable-sounding course of action in a sentence or two. A creature that can hear and understand you makes a Wisdom save or follows it. Asking it to harm itself ends the spell."),
  "Invisibility": spell(2, "2nd-level · Action · Touch · Concentration (1 hour)",
    "A creature you touch becomes invisible until the spell ends or it attacks or casts a spell. One more creature per slot above 2nd."),
  "Calm Emotions": spell(2, "2nd-level · Action · 60 ft · Concentration (1 min) · Cha save",
    "Humanoids in a 20-foot sphere make a Charisma save (they can choose to fail). On a fail you either end charmed and frightened on them, or make them indifferent to creatures they were hostile toward, until the spell ends or they're attacked."),
  "Hypnotic Pattern": spell(3, "3rd-level · Action · 120 ft · Concentration (1 min) · Wis save",
    "A twisting pattern of colors fills a 30-foot cube. Each creature that sees it makes a Wisdom save or is charmed: incapacitated with speed 0. It ends for a creature that takes damage or that someone shakes awake with an action."),
  "Haste": spell(3, "3rd-level · Action · 30 ft · Concentration (1 min)",
    "A willing creature gets double speed, +2 AC, advantage on Dex saves, and one extra action each turn (one weapon attack, Dash, Disengage, Hide, or Use an Object). When the spell ends it can't move or act until after its next turn."),
  "Counterspell": spell(3, "3rd-level · Reaction · 60 ft",
    "When you see a creature casting a spell, interrupt it. A spell of 3rd level or lower fails. For a higher one, make a check with your spellcasting ability (DC 10 + its level); on a success it fails. Cast with a higher slot to stop higher spells outright."),
  "Aura of Vitality": spell(3, "3rd-level · Action · 30-ft aura · Concentration (1 min)",
    "Healing energy surrounds you. While it lasts, you can use a bonus action on each of your turns to heal one creature in the aura (you included) for 2d6 hit points."),
  "Greater Invisibility": spell(4, "4th-level · Action · Touch · Concentration (1 min)",
    "A creature you touch becomes invisible until the spell ends, and attacking or casting spells doesn't break it. Attacks against it have disadvantage, and its attacks have advantage."),
  "Dimension Door": spell(4, "4th-level · Action · 500 ft",
    "Teleport yourself to a spot within 500 feet that you can see, picture, or describe. You can bring one willing creature your size or smaller that's within 5 feet of you."),
  "Mass Cure Wounds": spell(5, "5th-level · Action · 60 ft",
    "Up to six creatures in a 30-foot sphere each regain 3d8 + your spellcasting modifier hit points. 1d8 more per slot above 5th."),
  "Hold Monster": spell(5, "5th-level · Action · 90 ft · Concentration (1 min) · Wis save",
    "A creature makes a Wisdom save or is paralyzed. Attacks against it have advantage, and any melee hit within 5 feet is a critical hit. It repeats the save at the end of each of its turns. Undead are immune."),
  "Rapier": attack("Martial melee weapon · Finesse · 1d8 piercing",
    "A light thrusting sword. Finesse: use Strength or Dexterity for the attack and damage rolls."),
  "Bardic Inspiration": feature("Bard · Bonus action · 60 ft · Uses = Cha modifier",
    "Give a creature that can hear you an Inspiration die (a d10 at level 10). Within 10 minutes it can add the die to one ability check, attack roll, or saving throw, after rolling but before the DM says how it went. From level 5 (Font of Inspiration) the uses come back on a short or long rest.", ["Font of Inspiration"]),
  "Cutting Words": feature("College of Lore bard · Reaction · 60 ft",
    "When a creature you can see makes an attack roll, ability check, or damage roll, spend a Bardic Inspiration use and subtract the die from its roll. Use it after the roll but before the DM says whether it worked. Creatures immune to being charmed are immune."),
  "Jack of All Trades": feature("Bard · Always on",
    "Add half your proficiency bonus (+2 at level 10) to any ability check you aren't already proficient in. Initiative is a Dexterity check, so it counts there too."),
  "Song of Rest": feature("Bard · Short rest",
    "If you or friendly creatures who hear your performance spend Hit Dice during a short rest, each of them regains an extra 1d8 hit points (at levels 9–12)."),
  "Countercharm": feature("Bard · Action · 30 ft",
    "Start a performance that lasts until the end of your next turn. You and friendly creatures within 30 feet who can hear you have advantage on saves against being frightened or charmed."),
  "Expertise": feature("Bard / rogue · Always on",
    "Double your proficiency bonus for the chosen skills. A level 10 bard has four."),
  "Magical Secrets": feature("Bard (Lore at 6, all bards at 10)",
    "Learn spells from any class's list. They count as bard spells for you, using Charisma."),
  "Dwarven Resilience": feature("Dwarf trait",
    "Advantage on saving throws against poison, and resistance to poison damage."),
  "Dwarven Toughness": feature("Hill dwarf trait",
    "Your hit point maximum goes up by 1 for every level."),
  "Stonecunning": feature("Dwarf trait",
    "When you make a History check about the origin of stonework, you count as proficient and add double your proficiency bonus."),
  "Brewer's supplies": feature("Tool proficiency",
    "Add your proficiency bonus to checks with brewing: tell a drink's origin and strength, spot poison or a doctored drink, or brew something good. The DM decides what a check reveals."),

  // ── Skills ──
  "Shadow vision": feature("Roan · Bonus action · Homebrew",
    "See (not hear) through your Living Shadow's eyes until the start of your next turn, while your own eyes are shut. It can't see through closed doors, so it can't scout behind one."),
  "Thieves' tools": feature("Tool proficiency",
    "Pick a lock or disarm a trap with a Dexterity check, adding your proficiency bonus. The DM sets the difficulty."),
  "Intimidation": skill("Charisma", "Pressure or frighten someone into talking or backing down. The DM sets the difficulty and decides how they react."),
  "Persuasion": skill("Charisma", "Convince someone honestly: ask, bargain, or reassure. The DM sets the difficulty."),
  "Deception": skill("Charisma", "Lie convincingly, keep a disguise's story straight, or mislead with words."),
  "Perception": skill("Wisdom", "Notice things: spot a hidden figure, hear footsteps, catch a signal."),
  "Investigation": skill("Intelligence", "Search and reason: find a hidden door, examine a lock, piece together clues."),
  "Athletics": skill("Strength", "Climb, jump, swim, grapple, or break free of a grab.", ["Break free"]),
  "Stealth": skill("Dexterity", "Move quietly or stay hidden. The DM compares it to the searchers' Perception."),
  "Acrobatics": skill("Dexterity", "Keep your balance, tumble past enemies, or slip out of a grab."),
  "Survival": skill("Wisdom", "Track creatures, find your way, hunt, and read the wilderness."),
  "Performance": skill("Charisma", "Act, sing, or play a part convincingly, like posing as a casino guard."),
  "Religion": skill("Intelligence", "Recall lore about gods, rites, holy symbols, cults, and the undead."),
  "Arcana": skill("Intelligence", "Recall lore about spells, magic items, symbols, planes, and magical creatures."),
  "History": skill("Intelligence", "Recall lore about past events, kingdoms, wars, noble houses, and famous people."),
  "Sleight of Hand": skill("Dexterity", "Pick a pocket, palm an object, plant something on someone, or do fine work with your hands unseen."),
  "Medicine": skill("Wisdom", "Stabilize a dying companion or diagnose an illness."),
  "Insight": skill("Wisdom", "Read a person: are they lying, nervous, or hiding something?"),
  "Nature": skill("Intelligence", "Recall what you know about plants, animals, terrain, and the weather."),

  // ── The new heroes (the New game's default characters) ──
  // Paladin
  "Divine Smite": feature("Paladin · On a melee weapon hit",
    "When you hit with a melee weapon attack, you can spend a spell slot to add radiant damage: 2d8 for a 1st-level slot, plus 1d8 for each level above that (at most 5d8). Add 1d8 more against an undead or a fiend. You decide after you know it hit."),
  "Sacred Weapon": feature("Paladin (Devotion) · Channel Divinity · Action · 1 minute",
    "Your weapon glows: add your Charisma modifier to its attack rolls for a minute, and it counts as magical. It sheds bright light 20 ft. Uses your Channel Divinity until a short rest."),
  "Aura of Protection": feature("Paladin · Always on · 10 ft",
    "While you're conscious, you and friendly creatures within 10 feet add your Charisma modifier to every saving throw."),
  "Aura of Courage": feature("Paladin · Always on · 10 ft",
    "While you're conscious, you and friendly creatures within 10 feet can't be frightened."),
  "Lay on Hands": feature("Paladin · Action · Touch · Pool per long rest",
    "You have a pool of healing equal to five times your paladin level. Touch a creature to restore any number of hit points from the pool, or spend 5 points to cure one disease or poison. No effect on undead or constructs."),
  "Divine Sense": feature("Paladin · Action · Uses = 1 + Cha modifier per long rest",
    "Until the end of your next turn you know where any celestial, fiend, or undead is within 60 feet that isn't behind total cover, and you sense consecrated or desecrated places."),
  "Protection from Evil and Good": spell(1, "1st level · Action · Touch · Concentration (10 min)",
    "Protects one creature from aberrations, celestials, elementals, fey, fiends, and undead: they attack it with disadvantage, and it can't be charmed, frightened, or possessed by them."),
  "Sanctuary": spell(1, "1st level · Bonus action · 30 ft · 1 minute",
    "A creature that tries to attack the warded target must first make a Wisdom save or pick another target. The ward ends if the protected creature attacks or casts a harmful spell."),
  "Aid": spell(2, "2nd level · Action · 30 ft · 8 hours",
    "Up to three creatures each gain 5 to their hit point maximum and current hit points for 8 hours; 5 more for each slot level above 2nd."),
  "Zone of Truth": spell(2, "2nd level · Action · 60 ft · 10 minutes · Cha save",
    "A 15-foot-radius zone where creatures that fail a Charisma save can't knowingly lie. They know they're affected and can still dodge the question."),
  "Beacon of Hope": spell(3, "3rd level · Action · 30 ft · Concentration (1 min)",
    "Any number of creatures you choose have advantage on Wisdom saves and death saves, and regain the most hit points possible from any healing."),
  // Wizard
  "Fire Bolt": spell(0, "Cantrip · Action · 120 ft · Spell attack",
    "Hurl a mote of fire: on a hit, 2d10 fire damage at levels 5–10 (3d10 from 11). Unattended flammable objects catch fire. No spell slot."),
  "Mage Hand": spell(0, "Cantrip · Action · 30 ft · 1 minute",
    "A spectral hand that can open a door, carry up to 10 pounds, or pour out a vial. It can't attack or use magic items. No spell slot."),
  "Magic Missile": spell(1, "1st level · Action · 120 ft · Always hits",
    "Three darts of force, each dealing 1d4+1, split among targets you can see as you like. One more dart for each slot level above 1st. No attack roll and no save."),
  "Shield": spell(1, "1st level · Reaction when hit · Until your next turn",
    "When an attack would hit you, gain +5 AC until the start of your next turn, which can turn that hit into a miss. Magic Missile can't hurt you meanwhile."),
  "Mage Armor": spell(1, "1st level · Action · Touch · 8 hours",
    "A creature not wearing armor has AC 13 + its Dexterity modifier for 8 hours. Usually cast once a day before setting out."),
  "Misty Step": spell(2, "2nd level · Bonus action · Self · 30 ft",
    "Teleport up to 30 feet to a spot you can see. Great for escaping a grapple or getting out of melee."),
  "Lightning Bolt": spell(3, "3rd level · Action · 100-ft line · Dex save",
    "A 100-foot by 5-foot line of lightning: each creature in it takes 8d6 lightning on a failed Dexterity save, half on a success. 1d6 more per slot level above 3rd."),
  "Polymorph": spell(4, "4th level · Action · 60 ft · Concentration (1 hour) · Wis save",
    "Turn a creature into a beast (no higher challenge rating than its level, or its own). An unwilling target makes a Wisdom save. It uses the beast's hit points; when those drop to 0 it changes back with the hit points it had."),
  "Cone of Cold": spell(5, "5th level · Action · 60-ft cone · Con save",
    "Each creature in the cone takes 8d8 cold on a failed Constitution save, half on a success. 1d8 more per slot level above 5th."),
  "Wall of Force": spell(5, "5th level · Action · 120 ft · Concentration (10 min)",
    "An invisible wall (or dome) that nothing physical passes through and almost nothing breaks. Splits a fight in two or traps a foe inside."),
  "Arcane Recovery": feature("Wizard · Once per day · Short rest",
    "On a short rest, regain spent spell slots whose levels add up to half your wizard level (rounded up), none of them 6th level or higher. At level 10 that's 5 levels of slots."),
  "Sculpt Spells": feature("Wizard (Evocation) · When you cast an evocation spell",
    "Pick up to 1 + the spell's level creatures you can see in its area: they automatically succeed on its save and take no damage from it. Fireball without burning your friends."),
  "Potent Cantrip": feature("Wizard (Evocation) · Cantrips with a save",
    "A creature that succeeds on its save against your damaging cantrip still takes half the damage."),
  "Empowered Evocation": feature("Wizard (Evocation) · Level 10",
    "Add your Intelligence modifier to one damage roll of any wizard evocation spell you cast (Fire Bolt, Fireball, Lightning Bolt, Cone of Cold)."),
  "Gnome Cunning": feature("Gnome · Always on",
    "Advantage on all Intelligence, Wisdom, and Charisma saving throws against magic."),
  // Warlock
  "Eldritch Blast": spell(0, "Cantrip · Action · 120 ft · Spell attack",
    "A beam of crackling force: 1d10 force on a hit. You fire two beams at levels 5–10 (three from 11), each with its own attack roll, at one target or several. No spell slot."),
  "Hex": spell(1, "1st level · Bonus action · 90 ft · Concentration (up to 1 hour)",
    "Curse a creature: your attacks deal an extra 1d6 necrotic to it, and it has disadvantage on checks with one ability you choose. If it drops to 0 HP, move the curse with a bonus action. Higher slots last longer."),
  "Armor of Agathys": spell(1, "1st level · Action · Self · 1 hour",
    "Gain 5 temporary hit points (5 more per slot level above 1st). While they last, any creature that hits you in melee takes that much cold damage."),
  "Hunger of Hadar": spell(3, "3rd level · Action · 150 ft · Concentration (1 min)",
    "A 20-foot sphere of freezing darkness: difficult terrain, and no one sees inside. A creature starting its turn there takes 2d6 cold; one ending its turn there makes a Dex save or takes 2d6 acid."),
  "Pact Magic": feature("Warlock · Short rest",
    "Your spell slots are all the same level (5th at level 9 and up) and come back on a short rest, so cast freely between rests. Every leveled spell is cast at that level."),
  "Agonizing Blast": feature("Warlock invocation · Always on",
    "Add your Charisma modifier to the damage of each Eldritch Blast beam that hits."),
  "Repelling Blast": feature("Warlock invocation · On an Eldritch Blast hit",
    "Each beam that hits can push the creature up to 10 feet straight away from you."),
  "Devil's Sight": feature("Warlock invocation · Always on",
    "You see normally in darkness, even magical darkness, out to 120 feet."),
  "Mask of Many Faces": feature("Warlock invocation · At will",
    "Cast Disguise Self whenever you like, without a spell slot: change how you look for an hour."),
  "Eldritch Sight": feature("Warlock invocation · At will",
    "Cast Detect Magic whenever you like, without a spell slot."),
  "Pact of the Tome": feature("Warlock pact boon",
    "Your patron's Book of Shadows gives you three extra cantrips from any class's list, always ready while you have the book."),
  "Dark One's Blessing": feature("Warlock (Fiend) · When you drop a foe",
    "When you reduce a hostile creature to 0 hit points, you gain temporary hit points equal to your Charisma modifier + warlock level."),
  "Dark One's Own Luck": feature("Warlock (Fiend) · Once per short rest",
    "When you make an ability check or a saving throw, add a d10 to it. Decide after seeing the roll but before the DM says what happens."),
  "Fiendish Resilience": feature("Warlock (Fiend) · Level 10",
    "After a short or long rest, choose a damage type (not magical or silvered weapons): you resist it until you choose another."),
  "Hellish Resistance": feature("Tiefling · Always on",
    "Resistance to fire damage: fire that hits you does half damage, from any source."),
  "Hellish Rebuke": spell(1, "1st level (tiefling: once per long rest as 2nd) · Reaction when damaged · Dex save",
    "When a creature you can see within 60 feet damages you, flames engulf it: 2d10 fire on a failed Dexterity save (3d10 as a 2nd-level spell), half on a success."),
  // Monk
  "Unarmed strike": attack("Melee · Martial Arts",
    "A punch, kick, or elbow. A monk uses Dexterity for the attack and damage and rolls the Martial Arts die (d6 at levels 5–10) for damage.", ["Unarmed strikes"]),
  "Martial Arts": feature("Monk · No armor or shield",
    "Use Dexterity for unarmed strikes and monk weapons, roll the Martial Arts die for their damage, and after the Attack action make one unarmed strike as a bonus action for free."),
  "Ki": feature("Monk · Points = monk level per short rest",
    "The pool that fuels Flurry of Blows, Patient Defense, Step of the Wind, and Stunning Strike. Every point comes back on a short or long rest. Ki save DC = 8 + proficiency + Wisdom modifier.", ["Ki points"]),
  "Flurry of Blows": feature("Monk · 1 ki · Bonus action after the Attack action",
    "Make two unarmed strikes as a bonus action. With Open Hand Technique, each hit can knock the target prone, push it, or stop its reactions."),
  "Patient Defense": feature("Monk · 1 ki · Bonus action",
    "Take the Dodge action: attacks against you have disadvantage and you make Dex saves with advantage until your next turn."),
  "Step of the Wind": feature("Monk · 1 ki · Bonus action",
    "Take the Dash or Disengage action, and your jump distance doubles for the turn."),
  "Stunning Strike": feature("Monk · 1 ki · On a melee hit",
    "The creature makes a Constitution save against your ki DC or is stunned until the end of your next turn: it can't act or move, and attacks against it have advantage."),
  "Deflect Missiles": feature("Monk · Reaction when hit by a ranged weapon",
    "Reduce the damage by 1d10 + Dex modifier + monk level. If it drops to 0 and you have a hand free, catch it, and spend 1 ki to throw it back as part of the same reaction."),
  "Slow Fall": feature("Monk · Reaction when falling",
    "Reduce falling damage by five times your monk level."),
  "Stillness of Mind": feature("Monk · Action",
    "End one effect on yourself that has you charmed or frightened."),
  "Purity of Body": feature("Monk · Always on",
    "Immune to disease and to poison: no poison damage, and you can't be poisoned."),
  "Unarmored Movement": feature("Monk · Always on",
    "Your speed rises while you wear no armor or shield (+20 ft at levels 10–13). From level 9 you can run along walls and across water on your turn."),
  "Open Hand Technique": feature("Monk (Open Hand) · On a Flurry of Blows hit",
    "Choose one: a Dex save or knocked prone, a Str save or pushed 15 feet, or it can't take reactions until your next turn."),
  "Wholeness of Body": feature("Monk (Open Hand) · Action · Once per long rest",
    "Regain hit points equal to three times your monk level (30 at level 10)."),
  // Druid
  "Druidcraft": spell(0, "Cantrip · Action · 30 ft",
    "Small nature magic: predict the weather, make a flower bloom, light or snuff a candle, or make a harmless sensory effect. No spell slot."),
  "Produce Flame": spell(0, "Cantrip · Action · 30 ft (thrown) · Spell attack",
    "A flame in your hand that lights the area; throw it for 2d8 fire at levels 5–10 (3d8 from 11) on a hit. No spell slot."),
  "Shillelagh": spell(0, "Cantrip · Bonus action · Touch · 1 minute",
    "Your club or quarterstaff becomes magical: use your spellcasting ability to hit and for damage, and its damage die becomes a d8. No spell slot."),
  "Entangle": spell(1, "1st level · Action · 90 ft · Concentration (1 min) · Str save",
    "Grasping weeds fill a 20-foot square: difficult terrain, and each creature in it makes a Strength save or is restrained. A restrained creature can use its action to try again."),
  "Goodberry": spell(1, "1st level · Action · Touch · 24 hours",
    "Ten berries: eating one (an action) restores 1 hit point and feeds a creature for a day. Handy for waking a downed friend."),
  "Moonbeam": spell(2, "2nd level · Action · 120 ft · Concentration (1 min) · Con save",
    "A 5-foot-wide beam of moonlight: a creature entering it or starting its turn there takes 2d10 radiant on a failed Con save, half on a success. Move it 60 feet as an action. 1d10 more per slot level above 2nd."),
  "Barkskin": spell(2, "2nd level · Action · Touch · Concentration (1 hour)",
    "The target's skin turns bark-hard: its AC can't be lower than 16, whatever armor it wears."),
  "Call Lightning": spell(3, "3rd level · Action · 120 ft · Concentration (10 min) · Dex save",
    "A storm cloud: call a bolt down at a spot under it (now, and as an action on later turns): 3d10 lightning in a 5-foot radius on a failed Dex save, half on a success. 1d10 more per slot level above 3rd."),
  "Freedom of Movement": spell(4, "4th level · Action · Touch · 1 hour",
    "Difficult terrain and magic can't slow or restrain the target, and it can spend 5 feet of movement to escape a grapple or nonmagical restraints."),
  "Tree Stride": spell(5, "5th level · Action · Self · Concentration (1 min)",
    "Step into a living tree and out of another of the same kind within 500 feet, once per turn, for the duration."),
  "Wild Shape": feature("Druid · Action · 2 uses per short rest",
    "Turn into a beast you've seen (challenge rating 1 or lower; flying from level 8) for up to half your druid level in hours. You use its HP and physical stats; when its HP hit 0 you change back with the rest carried over. No spellcasting while changed."),
  "Natural Recovery": feature("Druid (Land) · Once per long rest · Short rest",
    "On a short rest, recover spell slots whose levels add up to half your druid level (rounded up), none of them 6th level or higher."),
  "Land's Stride": feature("Druid (Land) · Always on",
    "Nonmagical difficult terrain costs you no extra movement, nonmagical plants don't hurt you, and you have advantage on saves against magically grown plants."),
  "Nature's Ward": feature("Druid (Land) · Level 10",
    "Elementals and fey can't charm or frighten you, and you're immune to poison and disease.")
};

// Conditions (5e), in plain words. roll: how it changes your own d20 rolls,
// shown in the dice tray. The DM's ruling wins.
export const conditions = [
  { name: "Poisoned", icon: "🤢", roll: "Disadvantage on attack rolls and ability checks.",
    text: "You have disadvantage on attack rolls and ability checks. Saving throws are not affected." },
  { name: "Prone", icon: "⤵️", roll: "Disadvantage on your attack rolls.",
    text: "You can only crawl (each foot costs an extra foot) until you spend half your speed to stand up. Your attacks have disadvantage. Attacks against you have advantage from within 5 ft, disadvantage from farther away." },
  { name: "Frightened", icon: "😱", roll: "Disadvantage on attacks and checks while you can see the source.",
    text: "While you can see the source of your fear, you have disadvantage on ability checks and attack rolls, and you can't willingly move closer to it." },
  { name: "Grappled", icon: "🤼", roll: null,
    text: "Your speed is 0. It ends if the grappler is incapacitated or you're moved out of its reach. Escape by using your action: Athletics or Acrobatics against the grappler's Athletics." },
  { name: "Restrained", icon: "⛓️", roll: "Disadvantage on attack rolls and Dexterity saves.",
    text: "Your speed is 0. Your attacks have disadvantage, attacks against you have advantage, and you have disadvantage on Dexterity saving throws." },
  { name: "Blinded", icon: "🙈", roll: "Disadvantage on attack rolls; sight-based checks fail.",
    text: "You can't see and automatically fail checks that need sight. Your attacks have disadvantage; attacks against you have advantage." },
  { name: "Deafened", icon: "🔇", roll: null,
    text: "You can't hear and automatically fail checks that need hearing. Spells with a verbal part still work unless the DM rules otherwise." },
  { name: "Charmed", icon: "💞", roll: null,
    text: "You can't attack the charmer or target it with harmful abilities or spells. The charmer has advantage on checks to interact socially with you." },
  { name: "Invisible", icon: "👻", roll: "Advantage on your attack rolls.",
    text: "You can't be seen without magic or a special sense; you count as heavily obscured for hiding. Your attacks have advantage; attacks against you have disadvantage." },
  { name: "Incapacitated", icon: "💫", roll: null,
    text: "You can't take actions or reactions (you can still move unless another condition stops you). Concentration on a spell ends." },
  { name: "Stunned", icon: "⚡", roll: "You automatically fail Strength and Dexterity saves.",
    text: "Incapacitated, can't move, and can speak only falteringly. You automatically fail Strength and Dexterity saves, and attacks against you have advantage." },
  { name: "Paralyzed", icon: "🧊", roll: "You automatically fail Strength and Dexterity saves.",
    text: "Incapacitated and can't move or speak. You automatically fail Strength and Dexterity saves. Attacks against you have advantage, and any hit from within 5 ft is a critical hit." },
  { name: "Petrified", icon: "🗿", roll: "You automatically fail Strength and Dexterity saves.",
    text: "Turned to stone: incapacitated, can't move or speak, unaware of your surroundings. Attacks against you have advantage; you auto-fail Strength and Dexterity saves, resist all damage, and are immune to poison and disease (already present ones are suspended)." },
  { name: "Unconscious", icon: "💤", roll: "You automatically fail Strength and Dexterity saves.",
    text: "Incapacitated, can't move or speak, and unaware; you drop what you hold and fall prone. You auto-fail Strength and Dexterity saves. Attacks against you have advantage, and a hit from within 5 ft is a critical hit. At 0 HP, roll death saves." },
  { name: "Exhaustion", icon: "🥵", roll: "Level 1+: disadvantage on ability checks. Level 3+: also on attacks and saves.",
    text: "Comes in six levels that stack: 1 disadvantage on ability checks; 2 speed halved; 3 disadvantage on attacks and saves; 4 HP maximum halved; 5 speed 0; 6 death. A long rest with food and drink removes one level." },
  { name: "Concentrating", icon: "🧠", roll: "Taking damage: Con save, DC 10 or half the damage (whichever is higher).",
    text: "Not a condition, but worth tracking: you're holding a concentration spell. Casting another concentration spell, being incapacitated, or failing a Con save after damage ends it." }
];

// What every character can do on their turn, plus the terms that come up most.
export const basics = [
  ["Cantrip", CANTRIP_MEANING + " Sacred Flame, Light, and Thaumaturgy are cantrips."],
  ["Your turn", "Move up to your speed, take one action, and possibly one bonus action (only if a spell or feature gives you one). Between turns you get one reaction per round."],
  ["Attack", "Make one weapon attack (more with Extra Attack). Roll d20 + attack bonus against the target's AC."],
  ["Cast a Spell", "Most spells take an action; some take a bonus action or a reaction. Leveled spells use a spell slot; cantrips don't."],
  ["Dash", "Double your movement this turn."],
  ["Disengage", "Your movement doesn't provoke opportunity attacks this turn."],
  ["Dodge", "Until your next turn, attacks against you have disadvantage and you have advantage on Dexterity saves."],
  ["Help", "Give an ally advantage on their next ability check, or on their next attack against a creature within 5 feet of you."],
  ["Hide", "Make a Dexterity (Stealth) check while out of sight."],
  ["Ready", "Pick a trigger and an action (\"if the guard opens the door, I shoot\"). When the trigger happens, you use your reaction to do it."],
  ["Search", "Look for something with a Wisdom (Perception) or Intelligence (Investigation) check."],
  ["Grapple", "Instead of one attack, grab a creature: your Strength (Athletics) against its Athletics or Acrobatics. Its speed becomes 0. To escape, it repeats the contest as its action."],
  ["Shove", "Instead of one attack, push a creature 5 feet or knock it prone: Strength (Athletics) against its Athletics or Acrobatics."],
  ["Opportunity attack", "When an enemy you can reach moves out of your reach, you can use your reaction for one melee attack."],
  ["Advantage / disadvantage", "Roll two d20s and take the higher (advantage) or lower (disadvantage)."],
  ["Saving throw", "Roll d20 + the named ability modifier (+ proficiency if proficient) to resist an effect, against the caster's spell save DC."],
  ["Concentration", "You can concentrate on only one spell at a time. When you take damage, make a Constitution save (DC 10 or half the damage, whichever is higher) or lose the spell."],
  ["Bonus action", "Only available when something specific grants it, like Healing Word, Rage, or Spiritual Weapon. One per turn."],
  ["Reaction", "One per round, used off your turn, like an opportunity attack, Warding Flare, or Absorb Elements."],
  ["Critical hit", "A natural 20 on an attack always hits, and you roll the damage dice twice."],
  ["Death saves", "At 0 HP you fall unconscious. Each turn roll a d20: 10 or higher is a success, 9 or lower a failure; a natural 1 counts as two failures, and a natural 20 brings you back with 1 HP. Three successes stabilize you, three failures and you die. Taking damage at 0 HP is a failure (two from a critical hit), and damage at least your HP maximum kills outright. Any healing brings you back up."],
  ["Short and long rest", "A short rest (1 hour) lets you spend Hit Dice to heal and restores some features. A long rest (8 hours) restores HP, spell slots, most features, and half your Hit Dice."]
];

const norm = text => text.toLowerCase().replace(/[’']/g, "").replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9/ ]+/g, " ").replace(/\s+/g, " ").trim();
const index = new Map();
for (const [name, rule] of Object.entries(rules)) {
  for (const key of [name, ...rule.aliases]) index.set(norm(key), name);
}

export function lookupRule(name) {
  const found = index.get(norm(name));
  return found ? { name: found, ...rules[found] } : null;
}

// "Flame Strike, Scrying" → two names; "Brutal Critical and Level 10
// Berserker features" → two; "Battle Master maneuvers (Trip Attack and
// others) and superiority dice" stays one rule via its aliases.
function splitNames(label) {
  const whole = lookupRule(label);
  if (whole) return [label];
  const withoutAsides = label.replace(/\([^)]*\)/g, "");
  const parts = withoutAsides.split(/,|\band\b/).map(part => part.trim()).filter(Boolean);
  // Only a list if some piece is a known rule; otherwise it's a sentence.
  return parts.length > 1 && parts.some(part => lookupRule(part)) ? parts : [label];
}

const ordinal = level => ["1st", "2nd", "3rd"][level - 1] ?? level + "th";
const spellLevelTitle = level => level === 0 ? "Cantrips" : ordinal(level) + "-level spells";

// One line under a sheet heading, so new players know what it means.
export function sectionMeaning(title) {
  if (title === "Cantrips") return CANTRIP_MEANING;
  const level = String(title).match(/^(\d+)\w\w-level spells$/)?.[1];
  return level ? "Casting one uses a spell slot of level " + level + " or higher (unless the spell says it can be cast as a ritual: 10 minutes longer, no slot). Slots come back on a long rest." : "";
}

// Lays a character out like a sheet: stats from the role line, then Attacks,
// Spells (by level), Features & traits, Skills, Table moves, and a separate
// "Confirm with the DM first" group for check lines. Each entry carries the
// built-in rule (if known) and the table's own note from the sheet.
export function organizeSheet(character) {
  const stats = String(character.role ?? "").split("·").map(part => part.trim()).filter(Boolean);
  const ready = [];
  const confirm = [];
  for (const raw of String(character.moves ?? "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const bar = line.indexOf("|");
    const tag = bar < 0 ? "any" : line.slice(0, bar).trim().toLowerCase();
    const body = bar < 0 ? line : line.slice(bar + 1).trim();
    const dash = body.indexOf(" — ");
    let label = dash < 0 ? body : body.slice(0, dash).trim();
    let note = dash < 0 ? "" : body.slice(dash + 3).trim();
    if (dash < 0 && label.length > 40) [label, note] = ["Note from the sheet", body];
    const target = tag === "check" ? confirm : ready;
    for (const name of splitNames(label)) {
      const rule = lookupRule(name);
      const shownName = rule?.name ?? name;
      const existing = target.find(entry => entry.name === shownName);
      if (existing) {
        if (note && !existing.notes.includes(note)) existing.notes.push(note);
        continue;
      }
      target.push({ name: shownName, rule, notes: note ? [note] : [], tag });
    }
  }

  const groups = new Map();
  const add = (title, order, entry) => {
    if (!groups.has(title)) groups.set(title, { title, order, entries: [] });
    groups.get(title).entries.push(entry);
  };
  for (const entry of ready) {
    const rule = entry.rule;
    if (!rule) add("Table moves", 90, entry);
    else if (rule.section === "spells") add(spellLevelTitle(rule.level), 20 + rule.level, entry);
    else if (rule.section === "attacks") add("Attacks", 10, entry);
    else if (rule.section === "features") add("Features & traits", 40, entry);
    else add("Skills", 50, entry);
  }
  const sections = [...groups.values()].sort((a, b) => a.order - b.order);
  return { stats, sections, confirm };
}
