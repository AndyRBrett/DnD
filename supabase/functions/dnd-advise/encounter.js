// DM encounter tracker: enemy templates and pure helpers. The live encounter
// is kept on the DM's device (localStorage), never sent to players.
import { roll, parse, critExpression } from "./dice.js";
import { lookupRule } from "./rules.js";
import { castParts } from "./cast.js";

// Standard 5e (SRD 5.1) stat lines, summarized. attacks: [name, to-hit,
// damage, rider?]. A rider is what else a hit does: extra damage, a save the
// target makes, or both ({ damage, type, save, dc, half, effect }).
// saves: saving throw bonuses in the order Str, Dex, Con, Int, Wis, Cha.
const ASSASSIN_POISON = { damage: "7d6", type: "poison", save: "Con", dc: 15, half: true };
export const templates = [
  { name: "Guard", cr: "1/8", ac: 16, hp: "2d8+2", init: 1, speed: 30, saves: [1, 1, 1, 0, 0, 0], attacks: [["Spear", 3, "1d6+1"]],
    abilities: "Chain shirt and shield. Spear can be thrown (20/60 ft)." },
  { name: "Bandit", cr: "1/8", ac: 12, hp: "2d8+2", init: 1, speed: 30, saves: [0, 1, 1, 0, 0, 0], attacks: [["Scimitar", 3, "1d6+1"], ["Light crossbow", 3, "1d8+1"]],
    abilities: "Crossbow range 80/320 ft." },
  { name: "Thug", cr: "1/2", ac: 11, hp: "5d8+10", init: 0, speed: 30, saves: [2, 0, 2, 0, 0, 0], attacks: [["Mace (×2)", 4, "1d6+2"], ["Heavy crossbow", 2, "1d10"]],
    abilities: "Multiattack: two mace attacks. Pack Tactics: advantage when an ally is within 5 ft of the target." },
  { name: "Bandit Captain", routine: [0, 1], cr: "2", ac: 15, hp: "10d8+20", init: 3, speed: 30, saves: [4, 5, 2, 2, 2, 2], attacks: [["Scimitar (×2)", 5, "1d6+3"], ["Dagger", 5, "1d4+3"]],
    abilities: "Multiattack: two scimitars and a dagger. Parry (reaction): +2 AC against one melee hit it can see." },
  { name: "Spy", cr: "1", ac: 12, hp: "6d8", init: 2, speed: 30, saves: [0, 2, 0, 1, 2, 3], attacks: [["Shortsword (×2)", 4, "1d6+2"], ["Hand crossbow", 4, "1d6+2"]],
    abilities: "Cunning Action: Dash, Disengage, or Hide as a bonus action. Sneak Attack +2d6 once per turn with advantage or an ally adjacent." },
  { name: "Veteran", cr: "3", ac: 17, hp: "9d8+18", init: 1, speed: 30, saves: [3, 1, 2, 0, 0, 0], attacks: [["Longsword (×2)", 5, "1d8+3"], ["Heavy crossbow", 3, "1d10+1"]],
    abilities: "Multiattack: two longsword attacks (plus a shortsword if drawn)." },
  { name: "Mage", cr: "6", ac: 12, hp: "9d8", init: 2, speed: 30, saves: [-1, 2, 0, 6, 4, 0], attacks: [["Dagger", 5, "1d4+2"], ["Fire Bolt (spell)", 6, "2d10"], ["Fireball (spell)", 0, "0", { damage: "8d6", type: "fire", save: "Dex", dc: 14, half: true }]],
    abilities: "Spell DC 14, +6. Mage Armor (AC 15). Spells: Misty Step, Counterspell, Fireball (8d6, Dex save), Ice Storm, Greater Invisibility, Cone of Cold (8d8, Con save)." },
  { name: "Goblin", cr: "1/4", ac: 15, hp: "2d6", init: 2, speed: 30, saves: [-1, 2, 0, 0, -1, -1], attacks: [["Scimitar", 4, "1d6+2"], ["Shortbow", 4, "1d6+2"]],
    abilities: "Nimble Escape: Disengage or Hide as a bonus action." },
  { name: "Wolf", cr: "1/4", ac: 13, hp: "2d8+2", init: 2, speed: 40, saves: [1, 2, 1, -4, 1, -2], attacks: [["Bite", 4, "2d4+2", { save: "Str", dc: 11, effect: "knocked prone" }]],
    abilities: "Bite: DC 11 Strength save or knocked prone. Pack Tactics. Keen Hearing and Smell." },
  { name: "Ogre", cr: "2", ac: 11, hp: "7d10+21", init: -1, speed: 40, saves: [4, -1, 3, -3, -2, -2], attacks: [["Greatclub", 6, "2d8+4"], ["Javelin", 6, "2d6+4"]],
    abilities: "Large. Javelin range 30/120 ft." },
  // Tougher foes for a level 10 party (challenge 5 to 8).
  { name: "Gladiator", cr: "5", ac: 16, hp: "15d8+45", init: 2, speed: 30, saves: [7, 5, 6, 0, 1, 2], attacks: [["Spear (×3)", 7, "2d6+4"], ["Shield Bash", 7, "2d4+4", { save: "Str", dc: 15, effect: "knocked prone" }]],
    abilities: "Multiattack: three melee attacks (or two ranged spear throws, 20/60 ft). Shield Bash: DC 15 Strength save or knocked prone. Parry (reaction): +3 AC against one melee hit it can see." },
  { name: "Troll", routine: [0, 1], cr: "5", ac: 15, hp: "8d10+40", init: 1, speed: 30, saves: [4, 1, 5, -2, -1, -2], attacks: [["Claw (×2)", 7, "2d6+4"], ["Bite", 7, "1d6+4"]],
    abilities: "Large. Multiattack: a bite and two claws. Regeneration: regains 10 HP at the start of its turn unless it took acid or fire damage since its last turn; it only dies at 0 HP if it doesn't regenerate. Keen Smell." },
  { name: "Hill Giant", cr: "5", ac: 13, hp: "10d12+40", init: -1, speed: 40, saves: [5, -1, 4, -3, -1, -2], attacks: [["Greatclub (×2)", 8, "3d8+5"], ["Rock", 8, "3d10+5"]],
    abilities: "Huge. Multiattack: two greatclub attacks. Rock range 60/240 ft." },
  { name: "Wraith", cr: "5", ac: 13, hp: "9d8+27", init: 3, speed: 60, saves: [-2, 3, 3, 1, 2, 2], attacks: [["Life Drain", 6, "4d8+3", { save: "Con", dc: 14, effect: "max HP drops by the damage until a long rest" }]],
    abilities: "Flies (60 ft) and moves through creatures and objects. Life Drain is necrotic: DC 14 Constitution save or the target's max HP drops by the damage until a long rest. Resists most nonmagical weapon damage; immune to necrotic and poison. Sunlight: disadvantage on attacks and Perception." },
  { name: "Oni", cr: "7", ac: 16, hp: "13d10+39", init: 0, speed: 30, saves: [4, 3, 6, 2, 4, 5], attacks: [["Glaive (×2)", 7, "2d10+4"]],
    abilities: "Large; flies 30 ft. Multiattack: two glaive attacks. Regenerates 10 HP a turn while above 0 HP. Innate spells (DC 13): darkness, invisibility, charm person, cone of cold (8d8, Con save), gaseous form, sleep. Can change shape." },
  { name: "Stone Giant", cr: "7", ac: 17, hp: "11d12+55", init: 2, speed: 40, saves: [6, 5, 8, 0, 4, -1], attacks: [["Greatclub (×2)", 9, "3d8+6"], ["Rock", 9, "4d10+6", { save: "Str", dc: 17, effect: "knocked prone" }]],
    abilities: "Huge. Multiattack: two greatclub attacks. Rock (60/240 ft): DC 17 Strength save or knocked prone. Rock Catching (reaction): DC 10 Dex save to catch a thrown rock." },
  { name: "Assassin", cr: "8", ac: 15, hp: "12d8+24", init: 3, speed: 30, saves: [0, 6, 2, 4, 0, 0], attacks: [["Shortsword (×2)", 6, "1d6+3", ASSASSIN_POISON], ["Light crossbow", 6, "1d8+3", ASSASSIN_POISON]],
    abilities: "Multiattack: two shortsword attacks. Each hit also deals 7d6 poison (DC 15 Constitution save for half). Sneak Attack +4d6 once a turn. Assassinate: advantage against anyone who hasn't acted yet, and any hit on a surprised creature is a critical. Evasion." },
  { name: "Young Green Dragon", routine: [0, 1], cr: "8", ac: 18, hp: "16d10+48", init: 1, speed: 40, saves: [4, 4, 6, 3, 4, 5], attacks: [["Claw (×2)", 7, "2d6+4"], ["Bite", 7, "2d10+4", { damage: "2d6", type: "poison" }], ["Poison Breath", 0, "0", { damage: "12d6", type: "poison", save: "Con", dc: 14, half: true, recharge: 5 }]],
    abilities: "Large; flies 80 ft, swims 40 ft. Multiattack: a bite and two claws; the bite adds 2d6 poison. Poison Breath (recharge 5–6): 30-ft cone, DC 14 Constitution save, 12d6 poison, half on a save. Amphibious. Immune to poison." },
  // More standard foes, so the DM can pick one and add a group in one tap.
  { name: "Skeleton", cr: "1/4", ac: 13, hp: "2d8+4", init: 2, speed: 30, saves: [0, 2, 2, -2, -1, -3], attacks: [["Shortsword", 4, "1d6+2"], ["Shortbow", 4, "1d6+2"]],
    abilities: "Undead. Vulnerable to bludgeoning; immune to poison. Shortbow range 80/320 ft." },
  { name: "Zombie", cr: "1/4", ac: 8, hp: "3d8+9", init: -2, speed: 20, saves: [1, -2, 3, -4, 0, -3], attacks: [["Slam", 3, "1d6+1"]],
    abilities: "Undead Fortitude: dropped to 0 by anything but radiant damage or a critical hit, it makes a Con save (DC 5 + the damage) and stays at 1 HP on a success. Immune to poison." },
  { name: "Orc", cr: "1/2", ac: 13, hp: "2d8+6", init: 1, speed: 30, saves: [3, 1, 3, -2, 0, 0], attacks: [["Greataxe", 5, "1d12+3"], ["Javelin", 5, "1d6+3"]],
    abilities: "Aggressive: bonus action to move up to its speed toward an enemy it can see. Javelin range 30/120 ft." },
  { name: "Hobgoblin", cr: "1/2", ac: 18, hp: "2d8+2", init: 1, speed: 30, saves: [1, 1, 1, 0, 0, -1], attacks: [["Longsword", 3, "1d8+1"], ["Longbow", 3, "1d8+1"]],
    abilities: "Martial Advantage: once a turn, +2d6 damage to a creature that's within 5 ft of one of its allies. Longbow range 150/600 ft." },
  { name: "Ghoul", cr: "1", ac: 12, hp: "5d8", init: 2, speed: 30, saves: [1, 2, 0, -2, 0, -2], attacks: [["Claws", 4, "2d4+2", { save: "Con", dc: 10, effect: "paralyzed for 1 minute (repeat the save at the end of each turn); elves are immune" }], ["Bite", 2, "2d6+2"]],
    abilities: "Undead. Claws: DC 10 Constitution save or paralyzed. Immune to poison and to being charmed." },
  { name: "Bugbear", cr: "1", ac: 16, hp: "5d8+5", init: 2, speed: 30, saves: [2, 2, 1, -1, 0, -1], attacks: [["Morningstar", 4, "2d8+2"], ["Javelin", 4, "1d6+2"]],
    abilities: "Surprise Attack: +2d6 damage to a surprised creature on the first round. Long-limbed: melee reach counts as 5 ft more on its turn. Sneaky (Stealth +6)." },
  { name: "Dire Wolf", cr: "1", ac: 14, hp: "5d10+10", init: 2, speed: 50, saves: [3, 2, 2, -4, 1, -2], attacks: [["Bite", 5, "2d6+3", { save: "Str", dc: 13, effect: "knocked prone" }]],
    abilities: "Large. Bite: DC 13 Strength save or knocked prone. Pack Tactics. Keen Hearing and Smell." },
  { name: "Berserker", cr: "2", ac: 13, hp: "9d8+27", init: 1, speed: 30, saves: [3, 1, 3, -1, 0, -1], attacks: [["Greataxe", 5, "1d12+3"]],
    abilities: "Reckless: at the start of its turn it can attack with advantage, but attacks against it have advantage until its next turn." },
  { name: "Priest", cr: "2", ac: 13, hp: "5d8+5", init: 0, speed: 30, saves: [0, 0, 1, 1, 3, 1], attacks: [["Mace", 2, "1d6"], ["Guiding Bolt (spell)", 5, "4d6"], ["Sacred Flame (spell)", 0, "0", { damage: "2d8", type: "radiant", save: "Dex", dc: 13 }]],
    abilities: "Spell DC 13, +5. Sacred Flame (2d8 radiant, Dex save), Spirit Guardians (3d8 radiant, Wis save for half, 15-ft aura), Cure Wounds, Lesser Restoration. Divine Eminence: +3d6 radiant on a melee hit by spending a slot." },
  { name: "Cult Fanatic", cr: "2", ac: 13, hp: "6d8+6", init: 2, speed: 30, saves: [0, 2, 1, 0, 1, 2], attacks: [["Dagger (×2)", 4, "1d4+2"], ["Inflict Wounds (spell)", 3, "3d10"]],
    abilities: "Multiattack: two dagger attacks. Spell DC 11, +3: Hold Person, Spiritual Weapon (1d8+1 force), Shield of Faith, Command. Dark Devotion: advantage on saves against being charmed or frightened." },
  { name: "Knight", cr: "3", ac: 18, hp: "8d8+16", init: 0, speed: 30, saves: [3, 0, 4, 0, 2, 2], attacks: [["Greatsword (×2)", 5, "2d6+3"], ["Heavy crossbow", 2, "1d10"]],
    abilities: "Multiattack: two greatsword attacks. Brave: advantage on saves against being frightened. Parry (reaction): +2 AC against one melee hit it can see. Leadership (1/rest): allies within 30 ft add 1d4 to attacks and saves for 1 minute." },
  { name: "Minotaur", routine: [0, 1], cr: "3", ac: 14, hp: "9d10+27", init: 0, speed: 40, saves: [4, 0, 3, -2, 3, -1], attacks: [["Greataxe", 6, "2d12+4"], ["Gore", 6, "2d8+4"]],
    abilities: "Large. Charge: moving 10 ft straight before a gore adds 2d8 piercing, and the target makes a DC 14 Strength save or is pushed 10 ft and knocked prone. Reckless. Labyrinthine Recall." },
  { name: "Owlbear", routine: [0, 1], cr: "3", ac: 13, hp: "7d10+21", init: 1, speed: 40, saves: [5, 1, 3, -4, 1, -2], attacks: [["Claws", 7, "2d8+5"], ["Beak", 7, "1d10+5"]],
    abilities: "Large. Multiattack: a beak and a claws attack. Keen Sight and Smell." },
  { name: "Werewolf", routine: [0, 1], cr: "3", ac: 12, hp: "9d8+18", init: 1, speed: 40, saves: [2, 1, 2, 0, 0, 0], attacks: [["Claws", 4, "2d4+2"], ["Bite", 4, "1d8+2", { save: "Con", dc: 12, effect: "cursed with werewolf lycanthropy" }]],
    abilities: "Hybrid form: Multiattack, a bite and a claws attack. Immune to bludgeoning, piercing and slashing from nonmagical, non-silvered weapons. Keen Hearing and Smell." },
  { name: "Wight", cr: "3", ac: 14, hp: "6d8+18", init: 2, speed: 30, saves: [2, 2, 3, 0, 1, 2], attacks: [["Longsword (×2)", 4, "1d8+2"], ["Life Drain", 4, "1d6+2", { save: "Con", dc: 13, effect: "max HP drops by the damage until a long rest" }]],
    abilities: "Undead. Multiattack: two longsword attacks, or one plus Life Drain (necrotic). Resists nonmagical weapon damage and necrotic; immune to poison. Sunlight Sensitivity." },
  { name: "Mummy", cr: "3", ac: 11, hp: "9d8+27", init: -1, speed: 20, saves: [3, -1, 2, -2, 2, 1], attacks: [["Rotting Fist", 5, "2d6+3", { damage: "3d6", type: "necrotic", save: "Con", dc: 12, effect: "cursed with mummy rot (no healing; max HP drops 3d6 every 24 hours)" }]],
    abilities: "Undead. Multiattack: Dreadful Glare (DC 11 Wis save or frightened; fail by 5+ and paralyzed) and one Rotting Fist. Vulnerable to fire; resists nonmagical weapon damage; immune to necrotic and poison." },
  { name: "Hell Hound", cr: "3", ac: 15, hp: "7d8+14", init: 1, speed: 50, saves: [3, 1, 2, -2, 1, -2], attacks: [["Bite", 5, "1d8+3", { damage: "2d6", type: "fire" }], ["Fire Breath", 0, "0", { damage: "6d6", type: "fire", save: "Dex", dc: 12, half: true, recharge: 5 }]],
    abilities: "Fire Breath (recharge 5–6): 15-ft cone, DC 12 Dexterity save, 6d6 fire, half on a save. Pack Tactics. Immune to fire." },
  { name: "Vampire Spawn", routine: [0, 1], cr: "5", ac: 15, hp: "11d8+33", init: 3, speed: 30, saves: [3, 6, 3, 0, 3, 1], attacks: [["Claws", 6, "2d4+3"], ["Bite", 6, "1d6+3", { damage: "3d6", type: "necrotic" }]],
    abilities: "Undead. Multiattack: two attacks, only one a bite (the bite needs a grappled, willing or incapacitated target; its necrotic lowers max HP). Regenerates 10 HP a turn unless hit by radiant or in sunlight. Spider Climb. Resists necrotic and nonmagical weapons." },
  { name: "Earth Elemental", cr: "5", ac: 17, hp: "12d10+60", init: -1, speed: 30, saves: [5, -1, 5, -3, 0, -3], attacks: [["Slam (×2)", 8, "2d8+5"]],
    abilities: "Large. Multiattack: two slams. Earth Glide: burrows through earth and stone. Siege Monster. Vulnerable to thunder; resists nonmagical weapon damage; immune to poison." },
  { name: "Fire Elemental", cr: "5", ac: 13, hp: "12d10+36", init: 3, speed: 50, saves: [0, 3, 3, -2, 0, -2], attacks: [["Touch (×2)", 6, "2d6+3"]],
    abilities: "Large. Multiattack: two touches (fire). A creature or flammable object it touches ignites: 1d10 fire at the start of each turn until doused. Fire Form: touching or hitting it in melee deals 1d10 fire. Immune to fire and poison; resists nonmagical weapons." },
  { name: "Flesh Golem", cr: "5", ac: 9, hp: "11d8+44", init: -1, speed: 30, saves: [4, -1, 4, -3, 0, -3], attacks: [["Slam (×2)", 7, "2d8+4"]],
    abilities: "Multiattack: two slams. Berserk below 40 HP (recharge each turn on a 6). Fire makes it flinch (disadvantage until its next turn); lightning heals it. Magic Resistance. Immune to lightning, poison and nonmagical non-adamantine weapons." },
  { name: "Chimera", routine: [0, 1, 2], cr: "6", ac: 14, hp: "12d10+48", init: 0, speed: 30, saves: [4, 0, 4, -4, 2, 0], attacks: [["Bite", 7, "2d6+4"], ["Horns", 7, "1d12+4"], ["Claws", 7, "2d6+4"], ["Fire Breath", 0, "0", { damage: "7d8", type: "fire", save: "Dex", dc: 15, half: true, recharge: 5 }]],
    abilities: "Large; flies 60 ft. Multiattack: bite, horns and claws. Fire Breath (recharge 5–6): 15-ft cone, DC 15 Dexterity save, 7d8 fire, half on a save." },
  { name: "Cyclops", cr: "6", ac: 14, hp: "12d12+60", init: 0, speed: 30, saves: [6, 0, 5, -1, 0, 0], attacks: [["Greatclub (×2)", 9, "3d8+6"], ["Rock", 9, "4d10+6"]],
    abilities: "Huge. Multiattack: two greatclub attacks. Poor Depth Perception: disadvantage on attacks against targets more than 30 ft away. Rock range 30/120 ft." },
  { name: "Frost Giant", cr: "8", ac: 15, hp: "12d12+60", init: -1, speed: 40, saves: [6, -1, 8, -1, 3, 4], attacks: [["Greataxe (×2)", 9, "3d12+6"], ["Rock", 9, "4d10+6"]],
    abilities: "Huge. Multiattack: two greataxe attacks. Rock range 60/240 ft. Immune to cold." },
  { name: "Hydra", cr: "8", ac: 15, hp: "15d12+75", init: 1, speed: 30, saves: [5, 1, 5, -4, 0, -1], attacks: [["Bite (×5)", 8, "1d10+5"]],
    abilities: "Huge; swims 30 ft. Five heads, one bite each. 25+ damage in one turn severs a head; at the end of its turn two grow back for each lost unless it took fire damage, and it heals 10 per head regrown. Dies with no heads. Extra reaction per head beyond one." },
  { name: "Fire Giant", cr: "9", ac: 18, hp: "13d12+78", init: -1, speed: 30, saves: [7, 3, 10, 0, 2, 5], attacks: [["Greatsword (×2)", 11, "6d6+7"], ["Rock", 11, "4d10+7"]],
    abilities: "Huge. Multiattack: two greatsword attacks. Rock range 60/240 ft. Immune to fire." },
  { name: "Young Red Dragon", routine: [0, 1], cr: "10", ac: 18, hp: "17d10+85", init: 0, speed: 40, saves: [6, 4, 9, 1, 4, 8], attacks: [["Claw (×2)", 10, "2d6+6"], ["Bite", 10, "2d10+6", { damage: "1d6", type: "fire" }], ["Fire Breath", 0, "0", { damage: "16d6", type: "fire", save: "Dex", dc: 17, half: true, recharge: 5 }]],
    abilities: "Large; flies 80 ft. Multiattack: a bite and two claws. Fire Breath (recharge 5–6): 30-ft cone, DC 17 Dexterity save, 16d6 fire, half on a save. Immune to fire. Blindsight 30 ft." },
  { name: "Stone Golem", cr: "10", ac: 17, hp: "17d10+85", init: -1, speed: 30, saves: [6, -1, 5, -4, 0, -5], attacks: [["Slam (×2)", 10, "3d8+6"], ["Slow", 0, "0", { save: "Wis", dc: 17, effect: "slowed for 1 minute (repeat the save at the end of each turn)", recharge: 5 }]],
    abilities: "Large. Multiattack: two slams. Slow (recharge 5–6): DC 17 Wisdom save or slowed for 1 minute. Magic Resistance. Immune to poison, psychic and nonmagical non-adamantine weapons." },
  { name: "Vampire", legendary: 3, cr: "13", ac: 16, hp: "17d8+68", init: 4, speed: 30, saves: [4, 9, 4, 3, 7, 9], attacks: [["Unarmed Strike (×2)", 9, "1d8+4"], ["Bite", 9, "1d6+4", { damage: "3d6", type: "necrotic" }]],
    abilities: "Boss. Multiattack: two attacks, only one a bite (lowers max HP; the target needs to be grappled, willing or incapacitated). Charm: DC 17 Wis save. Regenerates 20 HP a turn unless hit by radiant or in sunlight. Legendary Resistance 3/day; 3 legendary actions (move, unarmed strike, bite). Resists necrotic and nonmagical weapons." }
];

// How tough a stock enemy is for the party: from its challenge rating
// against the party's level (one of four groups in the quick-add list).
export function crValue(cr) {
  const [top, bottom] = String(cr ?? "").split("/").map(Number);
  return bottom ? top / bottom : Number.isFinite(top) ? top : null;
}
export const TIERS = ["Minions", "Soldiers", "Elites", "Bosses"];
export function enemyTier(template, partyLevel = 10) {
  const cr = crValue(template?.cr);
  if (cr === null) return null;
  const share = cr / Math.max(1, partyLevel);
  return share <= 0.1 ? "Minions" : share <= 0.35 ? "Soldiers" : share <= 0.75 ? "Elites" : "Bosses";
}

// One enemy turn: which attacks it makes, each as many times as its "(×2)"
// says. A stat block's routine names them (a dragon's claws and bite);
// otherwise it's the first attack. Returns [[attack, times], …].
export function swingCount(label) {
  return Number(String(label).match(/\([×x](\d)\)/i)?.[1] ?? 1);
}
// A spell with a saving throw instead of an attack roll: the attack's own
// damage is "0" and its rider carries the save and the damage (Fireball:
// ["Fireball", 0, "0", { save: "Dex", dc: 15, damage: "8d6", type: "fire", half: true }]).
export const isSaveSpell = attack => String(attack?.[2] ?? "").trim() === "0" && Boolean(attack?.[3]?.save);
// A move that comes back on a d6 roll ("Fire Breath (recharge 5–6)"): a
// spell-like attack whose rider says { recharge: 5 }.
export const rechargeOf = attack => isSaveSpell(attack) ? Math.max(0, Math.min(6, Math.round(Number(attack[3]?.recharge) || 0))) : 0;
// The start of an enemy's turn: each recharge move it has used rolls a d6 and
// comes back on its number or higher. If one is ready, the turn is that move
// (a dragon breathes whenever it can); otherwise the usual routine. spent is
// the indexes of the recharge moves still used up, to keep on the enemy.
// Returns { picks: [[attack, times]], spent, rolls: [{ name, die, back }], used }.
export function planTurn(enemy, d6 = () => 1 + Math.floor(Math.random() * 6)) {
  const attacks = enemy?.attacks ?? [];
  const spent = new Set((Array.isArray(enemy?.spent) ? enemy.spent : []).filter(index => rechargeOf(attacks[index])));
  const rolls = [];
  for (const index of [...spent]) {
    const die = d6();
    const back = die >= rechargeOf(attacks[index]);
    rolls.push({ name: attacks[index][0], die, back });
    if (back) spent.delete(index);
  }
  const used = attacks.findIndex((attack, index) => rechargeOf(attack) > 0 && !spent.has(index));
  if (used >= 0) {
    spent.add(used);
    return { picks: [[attacks[used], 1]], spent: [...spent], rolls, used };
  }
  return { picks: enemyRoutine(enemy), spent: [...spent], rolls, used: null };
}

// ── Reactions to an enemy's hit: what on the target's sheet could change it.
// Shield (+5 AC until their next turn) turns a hit that beat their AC by less
// than 5 into a miss; Uncanny Dodge halves the damage. Never a critical hit
// for Shield (a natural 20 always hits). ──
export const HIT_REACTIONS = [
  { name: "Shield", effect: "miss", applies: ({ total, critical, ac }) => !critical && Number.isFinite(ac) && total < ac + 5 },
  { name: "Uncanny Dodge", effect: "half", applies: () => true },
  // Arcturus's Ring of the Dragon Champion, as the DM runs it: a melee hit is
  // negated on a 1d12 roll of 6 or higher (the target's phone rolls it).
  { name: "Counter", effect: "chance", applies: ({ melee }) => melee === true }
];
export const COUNTER_DIE = "1d12";
export const COUNTER_NEEDS = 6;
// The ability names on a sheet ("combat | Shield, Magic Missile — …"), lower case.
export function sheetNames(moves) {
  return new Set(String(moves ?? "").split("\n").map(line => line.trim()).filter(line => line && !/^check\s*\|/i.test(line))
    .flatMap(line => (line.includes("|") ? line.slice(line.indexOf("|") + 1) : line).split(" — ")[0].split(/,\s*/))
    .map(name => name.trim().toLowerCase()).filter(Boolean));
}
export function hitReaction(moves, hit) {
  const names = sheetNames(moves);
  const found = HIT_REACTIONS.find(reaction => names.has(reaction.name.toLowerCase()) && reaction.applies(hit));
  return found ? { name: found.name, effect: found.effect } : null;
}
// The ask goes to the table as the target's own line; their phone offers it,
// and their answer comes back the same way for the DM's phone to settle.
// Each ask carries a short id ("· ask k3f9q") and its answer repeats it, so an
// answer settles exactly the hits it was asked about.
export const reactionAskText = (source, total, ac, reaction, id) => "⚡ Reaction? " + source + " hits (" + total + " vs AC " + ac + "): "
  + reaction.name + (reaction.effect === "miss" ? " (+5 AC) would make it miss." : reaction.effect === "chance" ? " negates it on a " + COUNTER_NEEDS + " or higher on " + COUNTER_DIE + "." : " would halve the damage.") + " · ask " + id;
const ASK_ID = /· ask ([a-z0-9]+)\s*$/u;
export function reactionAskFrom(text) {
  const value = String(text ?? "");
  const match = value.match(/^⚡ Reaction\? (.+) hits \((\d+) vs AC ([^)]+)\): (Shield|Uncanny Dodge|Counter)\b/u);
  const id = value.match(ASK_ID)?.[1];
  return match && id ? { source: match[1], total: Number(match[2]), ac: match[3], name: match[4], id } : null;
}
export const reactionUsedText = (name, id) => "⚡ uses " + name + " (reaction) · ask " + id;
export const REACTION_DECLINED = "⚡ takes the hit (no reaction)";
export const reactionDeclinedText = (id, why = "") => REACTION_DECLINED + (why ? ": " + why : "") + " · ask " + id;
export function reactionAnswer(text) {
  const value = String(text ?? "");
  const id = value.match(ASK_ID)?.[1];
  if (!id) return null;
  const used = value.match(/^⚡ uses (Shield|Uncanny Dodge|Counter) \(reaction\)/u);
  if (used) return { used: true, name: used[1], id };
  return value.startsWith(REACTION_DECLINED) ? { used: false, id } : null;
}

// The lair's effect this round: they take turns, one a round.
export const lairAction = (enemy, round) => enemy?.lair?.length ? enemy.lair[(Math.max(1, Number(round) || 1) - 1) % enemy.lair.length] : null;
// A boss's second phase starts the first time it's at half HP or less (and
// still standing).
export const phaseDue = enemy => Boolean(enemy?.phase) && !enemy.phased && enemy.hp > 0 && enemy.hp <= Math.floor((enemy.maxHp ?? 0) / 2);
export const phaseLine = enemy => "🔥 " + enemy.name + " is bloodied, and the fight changes: " + enemy.phase;
// Legendary actions come back at the start of the boss's own turn. Its
// "stamp" is the round its latest turn began in: this round once the order
// has reached it, otherwise last round. legendaryLeft compares against it.
export function legendaryStamp(order, turn, round, key) {
  const mine = order.findIndex(entry => entry.key === key);
  const now = order.findIndex(entry => entry.key === turn);
  if (mine < 0 || now < 0) return round;
  return now >= mine ? round : round - 1;
}
// Legendary actions left since the boss's last turn began: used is
// { round: the stamp they were used under, count } (or nothing yet).
export function legendaryLeft(enemy, used, round) {
  const per = Math.max(0, Math.min(3, Number(enemy?.legendary) || 0));
  if (!per || (enemy?.hp ?? 1) <= 0) return 0;
  return used?.round === round ? Math.max(0, per - (Number(used.count) || 0)) : per;
}
export function enemyRoutine(enemy) {
  const attacks = enemy?.attacks ?? [];
  const picks = (Array.isArray(enemy?.routine) && enemy.routine.length ? enemy.routine : [0]).filter(index => attacks[index]);
  return [...new Set(picks)].map(index => [attacks[index], swingCount(attacks[index][0])]);
}

// Rolls (or reads) hit points: "2d8+2" is rolled per enemy, "11" is fixed.
export function hitPoints(value, random) {
  const text = String(value).trim();
  if (/^\d+$/.test(text)) return Math.max(1, Number(text));
  const result = parse(text) && roll(text, random ? { random } : {});
  return result ? Math.max(1, result.total) : 1;
}

let counter = 0;
const newId = () => Date.now().toString(36) + "-" + (counter++).toString(36);

// Creates `count` enemies from a stat line: "Guard 1", "Guard 2"… (no number
// when there's only one).
// Names stay unique in the encounter (a second "Bandit" becomes "Bandit 2"),
// because players report hits by name.
export function createEnemies(stats, count = 1, random, existing = []) {
  const total = Math.max(1, Math.min(30, Math.floor(Number(count) || 1)));
  const taken = new Set(existing.map(enemy => enemy.name));
  const nextName = () => {
    if (total === 1 && !taken.has(stats.name)) return stats.name;
    let number = 1;
    while (taken.has(stats.name + " " + number) || (number === 1 && taken.has(stats.name))) number++;
    return stats.name + " " + number;
  };
  return Array.from({ length: total }, () => {
    const max = hitPoints(stats.hp, random);
    const name = nextName();
    taken.add(name);
    return {
      id: newId(),
      name,
      ac: Number(stats.ac) || 10,
      hp: max,
      maxHp: max,
      init: Number(stats.init) || 0,
      speed: Number(stats.speed) || 30,
      ...(Array.isArray(stats.routine) ? { routine: stats.routine.filter(Number.isInteger) } : {}),
      attacks: (stats.attacks ?? []).filter(([name]) => name).map(([name, hit, damage, rider]) =>
        rider ? [String(name), Number(hit) || 0, String(damage || ""), rider] : [String(name), Number(hit) || 0, String(damage || "")]),
      abilities: String(stats.abilities ?? ""),
      saves: normalizeSaves(stats.saves),
      // A boss's legendary actions: one attack each, at the end of another
      // creature's turn, this many per round (0 for most enemies).
      ...(Number(stats.legendary) > 0 ? { legendary: Math.min(3, Math.round(Number(stats.legendary))) } : {}),
      ...(String(stats.cr ?? "").trim() ? { cr: String(stats.cr).trim().slice(0, 6) } : {}),
      // A boss's lair: up to three effects with a saving throw, one each
      // round at initiative 20 (each like a save spell: [name, 0, "0", rider]).
      ...(Array.isArray(stats.lair) && stats.lair.some(isSaveSpell) ? { lair: stats.lair.filter(isSaveSpell).slice(0, 3) } : {}),
      // What changes when it first drops to half HP ("she shatters the mirrors").
      ...(String(stats.phase ?? "").trim() ? { phase: String(stats.phase).trim().slice(0, 200) } : {}),
      initiative: null
    };
  });
}

// ── Enemy saving throws ──
export const SAVE_ABILITIES = ["Str", "Dex", "Con", "Int", "Wis", "Cha"];
// Six bonuses (an array in Str…Cha order, or { Dex: 2, … }), missing ones +0.
export function normalizeSaves(saves) {
  if (Array.isArray(saves)) return SAVE_ABILITIES.map((_, index) => Math.round(Number(saves[index]) || 0));
  return SAVE_ABILITIES.map(ability => Math.round(Number(saves?.[ability]) || 0));
}
// "Dex +2, Con +5" ↔ the six bonuses (anything not named is +0).
export function parseSaves(text) {
  const found = {};
  for (const match of String(text ?? "").matchAll(/\b(str|dex|con|int|wis|cha)\w*\s*([+\-−]?\s*\d+)/gi)) {
    const ability = match[1][0].toUpperCase() + match[1].slice(1, 3).toLowerCase();
    found[ability] = Number(match[2].replace(/[\s]/g, "").replace("−", "-"));
  }
  return normalizeSaves(found);
}
export const formatSaves = saves => normalizeSaves(saves).map((value, index) => SAVE_ABILITIES[index] + " " + (value >= 0 ? "+" : "") + value).join(", ");
export const saveBonus = (enemy, ability) => normalizeSaves(enemy?.saves)[SAVE_ABILITIES.indexOf(ability)] ?? 0;

// An enemy's save against a player's spell: d20 + bonus against the DC.
// Damage: all of it on a failure; half (or none) on a success.
export function enemySave(enemy, { ability, dc, amount, half }, random) {
  const bonus = saveBonus(enemy, ability);
  const result = roll("d20" + (bonus >= 0 ? "+" : "") + bonus, random ? { random } : {});
  const saved = result.total >= dc;
  return { total: result.total, natural: result.natural, bonus, saved, damage: saved ? (half ? Math.floor(amount / 2) : 0) : amount };
}

export function applyHp(enemy, change) {
  const hp = Math.max(0, Math.min(enemy.maxHp, enemy.hp + change));
  return { ...enemy, hp };
}

export function status(enemy) {
  if (enemy.hp <= 0) return "down";
  if (enemy.hp <= enemy.maxHp / 2) return "bloodied";
  return "ok";
}

export function standing(enemies) {
  return enemies.filter(enemy => enemy.hp > 0).length;
}

// Rolls initiative for every enemy and returns them sorted high to low.
export function rollInitiative(enemies, random) {
  return enemies
    .map(enemy => ({ ...enemy, initiative: roll("d20" + (enemy.init >= 0 ? "+" : "") + enemy.init, random ? { random } : {}).total }))
    .sort((a, b) => b.initiative - a.initiative || b.init - a.init);
}

// ── Combat mode (shared with every phone) ──

// What players may see of an enemy: never HP, AC, or attacks.
export function publicEnemies(enemies) {
  return enemies.filter(enemy => enemy.fled !== true).map(enemy => ({
    id: enemy.id,
    name: enemy.name,
    initiative: enemy.initiative,
    status: status(enemy),
    conditions: enemy.conditions ?? [],
    // How far it sees in the dark, only when the stat block says something
    // its name doesn't: phones never get the stat block (enemyEyes).
    ...(enemyEyes(enemy) !== nameEyes(enemy) ? { eyes: enemyEyes(enemy) } : {})
  }));
}

// One initiative order from the party (their recorded rolls) and the enemies.
// Highest first; ties go to the party; anyone who hasn't rolled goes last.
// Turn keys: "pc:<index>" and "en:<id>".
// A character the DM has sat out of this fight (elsewhere in the story) is
// stored as "out" in place of an initiative: no turn, no initiative prompt.
export const SITTING_OUT = "out";
export const isSittingOut = (combat, index) => combat?.party?.[index] === SITTING_OUT;
export function sittingOut(combat, party) {
  return party.map((_, index) => index).filter(index => isSittingOut(combat, index));
}

export function combatOrder(combat, party) {
  if (!combat) return [];
  const rolls = combat.party ?? {};
  const players = party.map((character, index) => ({
    key: "pc:" + index, kind: "pc", character: index, name: character.name,
    initiative: Number.isFinite(rolls[index]) ? rolls[index] : null, status: "ok", conditions: []
  })).filter(entry => rolls[entry.character] !== SITTING_OUT);
  const foes = (combat.enemies ?? []).map(enemy => ({
    key: "en:" + enemy.id, kind: "enemy", name: enemy.name,
    initiative: Number.isFinite(enemy.initiative) ? enemy.initiative : null,
    status: enemy.status ?? "ok", conditions: enemy.conditions ?? []
  }));
  const rank = entry => entry.initiative ?? -Infinity;
  return [...players, ...foes]
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => rank(b.entry) - rank(a.entry) || (a.entry.kind === "pc" ? -1 : 0) - (b.entry.kind === "pc" ? -1 : 0) || a.index - b.index)
    .map(({ entry }) => entry);
}

// The next turn after `turn`, skipping enemies that are down. Moving past the
// end of the order starts a new round. direction -1 steps back.
export function nextTurn(order, turn, round = 1, direction = 1) {
  const live = order.filter(entry => entry.status !== "down");
  if (!live.length) return { turn: null, round };
  // Find the current turn in the full order, so a combatant who just went
  // down still marks the place to step from.
  const at = order.findIndex(entry => entry.key === turn);
  if (at < 0) return { turn: live[direction > 0 ? 0 : live.length - 1].key, round };
  let index = at;
  for (let step = 0; step < order.length; step++) {
    index += direction;
    if (index >= order.length) { index = 0; round += 1; }
    if (index < 0) {
      if (round <= 1) return { turn: live[0].key, round: 1 };
      index = order.length - 1;
      round -= 1;
    }
    if (order[index].status !== "down") return { turn: order[index].key, round };
  }
  return { turn: live[0].key, round };
}

// ── Enemy turn rules: each enemy takes its turn (its routine, or a ready
// recharge move) once a round, and only on its own turn while the fight's
// turn order is running. ran is the round it last took its turn, kept on the
// enemy's record so every screen and the server see it. Returns "" when the
// turn may run, otherwise why not (the DM can still overrule it). ──
// A new fight starts every enemy's turn stamp afresh (a survivor of the last
// fight that acted in its round 1 mustn't be skipped in this one's).
export function freshFight(list = []) {
  return list.map(enemy => {
    if (!enemy || enemy.ran === undefined) return enemy;
    const { ran, ...rest } = enemy;
    return rest;
  });
}

export function enemyTurnCheck(enemy, combat, order = []) {
  if (!enemy || !combat) return "";
  if ((Number(enemy.hp) || 0) <= 0 && enemy.hp !== undefined) return enemy.name + " is down.";
  const round = Number(combat.round) || 1;
  if (Number(enemy.ran) === round) return enemy.name + " already took its turn this round.";
  const turn = combat.turn;
  if (turn && turn !== "en:" + enemy.id) {
    const current = order.find(entry => entry.key === turn);
    if (current) return "It's " + String(current.name).replace(/^The /, "") + "'s turn, not " + enemy.name + "'s.";
  }
  return "";
}

// Whose turn it is in the fight (an entry of combatOrder), or null when
// there's no fight or the turn order hasn't started.
export function fightTurnNow(room, enemies = []) {
  const combat = room?.combat;
  if (!combat?.turn) return null;
  return combatOrder({ ...combat, enemies: publicEnemies(enemies) }, room?.party ?? []).find(entry => entry.key === combat.turn) ?? null;
}

// The names a narration might call a character by: the full name, without
// "The", and a last word of its own ("Oslo" for Brother Oslo; not "Dum").
function callNames(member, party) {
  const full = String(member?.name ?? "").trim();
  const bare = full.replace(/^The /, "");
  const words = bare.split(/\s+/);
  const last = words.at(-1);
  const others = party.filter(other => other !== member).flatMap(other => String(other.name).replace(/^The /, "").split(/\s+/));
  const lastOwn = words.length > 1 && last.length >= 4 && last !== words[0] && !others.includes(last);
  return [...new Set([full, bare, ...(lastOwn ? [last] : [])])].filter(Boolean);
}
const escapeRegex = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A fight narration that ends by calling on someone whose turn it isn't
// ("Arcturus, your bow is up… What do you do?" on Dum Dum's turn): the
// closing lines from that call on are cut, and when it's a character's turn
// they're named instead. current: whose turn it is (fightTurnNow), or null to
// leave the narration alone. Returns { narration, called } (called: the
// character wrongly called on, or "").
export function fixTurnCall(narration, party = [], current = null) {
  const text = String(narration ?? "");
  if (!current || !text) return { narration: text, called: "" };
  let cut = -1;
  let called = "";
  for (const member of party) {
    if (current.kind === "pc" && current.name === member.name) continue;
    for (const name of callNames(member, party)) {
      const call = new RegExp("(^|[.!?…][\"”’)]?\\s+)" + escapeRegex(name) + ",\\s", "g");
      for (const match of text.matchAll(call)) {
        const at = match.index + match[1].length;
        // Only a closing call: at most two sentences from it to the end.
        const after = text.slice(at).trim();
        if ((after.match(/[.!?…]+["”’)]?(\s|$)/g) ?? []).length > 2) continue;
        if (cut < 0 || at < cut) { cut = at; called = member.name; }
      }
    }
  }
  if (cut < 0) return { narration: text, called: "" };
  let kept = text.slice(0, cut).trim();
  if (current.kind === "pc") kept = (kept ? kept + " " : "") + String(current.name).replace(/^The /, "") + ", it's your turn.";
  return { narration: kept || text, called };
}

// TABLE STATE's fight line: the round, whose turn it is, and who's next, so
// the AI DM calls on the right one.
export function fightTurnLine(combat, order = []) {
  const current = order.find(entry => entry.key === combat?.turn);
  if (!current) return "Fight: round " + (combat?.round ?? 1) + ", turn order not started";
  const live = order.filter(entry => entry.status !== "down" || entry === current);
  const next = live[(live.indexOf(current) + 1) % live.length];
  return "Fight: round " + combat.round + ", " + current.name + "'s turn" + (current.kind === "enemy" ? " (an enemy: the app runs it)" : "")
    + (next && next !== current ? "; then " + next.name : "");
}

// Which turn comes after the current one (for the "you're up next" heads-up).
export function upNext(order, turn) {
  const at = order.findIndex(entry => entry.key === turn);
  if (at < 0) return null;
  for (let step = 1; step <= order.length; step++) {
    const entry = order[(at + step) % order.length];
    if (entry.status !== "down") return entry.key;
  }
  return null;
}

// ── Party hit points ──

// Max HP from a sheet's "HP" line ("75 max with the cloak · …" → 75).
export function maxHpFromSheet(text) {
  const match = String(text ?? "").match(/\d+/);
  const value = match ? Number(match[0]) : NaN;
  return value >= 1 && value <= 999 ? value : null;
}

// Same rule as the database: damage (negative) uses temp HP first; healing
// stops at max.
export function changePartyHp(record, change) {
  if (change < 0) {
    return { ...record, temp: Math.max(0, record.temp + change), hp: Math.max(0, record.hp - Math.max(0, -change - record.temp)) };
  }
  return { ...record, hp: Math.min(record.max, record.hp + change) };
}

export function partyHpStatus(record) {
  if (!record) return "unknown";
  if (record.hp <= 0) return "down";
  if (record.hp <= record.max / 2) return "bloodied";
  return "ok";
}

// The combat numbers a player needs at a glance, read from their sheet
// (combat: [[label, text]], rolls: [[label, value]]). A confirmed AC saved
// with their HP replaces the sheet's.
export function combatStats(sheet, record) {
  const combat = Object.fromEntries(sheet?.combat ?? []);
  const rolls = Object.fromEntries(sheet?.rolls ?? []);
  const first = text => String(text ?? "").match(/[+-]?\d+/)?.[0] ?? null;
  const sheetAc = first(combat.AC);
  const unsure = /\bor\b|–|-\d|\bif\b|unconfirmed|TBD|\?/i.test(combat.AC ?? "") || /\*/.test(rolls.AC ?? "");
  const passive = String(combat.Passive ?? combat["Passive Perception"] ?? "").match(/(?:Perception\s*)?(\d+)/)?.[1] ?? null;
  const dcLabel = Object.keys(rolls).find(label => /\bDC\b/.test(label));
  const stats = [
    ["AC", record?.ac ? String(record.ac) : sheetAc, !record?.ac && unsure],
    ["Initiative", rolls.Initiative ?? combat.Initiative ?? null, false],
    ["Speed", first(combat.Speed) ? first(combat.Speed) + " ft" : null, false],
    ["Passive Perc.", passive, /if/i.test(combat["Passive Perception"] ?? "")],
    [dcLabel ? dcLabel.replace(/^Spell save DC$/, "Spell DC") : "Save DC", dcLabel ? rolls[dcLabel] : null, false],
    ["Proficiency", combat.Proficiency ?? null, false]
  ];
  return stats.filter(([, value]) => value).map(([label, value, unconfirmed]) => ({ label, value: String(value).replace(/\*$/, ""), unconfirmed }));
}

// 5e concentration save after damage: DC 10 or half the damage, if higher.
export const concentrationDc = damage => Math.max(10, Math.floor(damage / 2));

// ── Attacks against the party ──

// A character's AC for the DM: the number set on the Party HP card, or the
// sheet's. An unconfirmed sheet AC ("20 plate + shield, or 18 half plate") is
// a range, low to high, shown with a "?" so nobody takes it as fact.
export function acRange(sheet, record) {
  if (record?.ac) return { low: record.ac, high: record.ac, unconfirmed: false, text: String(record.ac) };
  const stat = combatStats(sheet).find(entry => entry.label === "AC");
  const first = Number.parseInt(stat?.value ?? "", 10);
  if (!Number.isFinite(first)) return null;
  if (!stat.unconfirmed) return { low: first, high: first, unconfirmed: false, text: String(first) };
  const source = String(Object.fromEntries(sheet?.combat ?? []).AC ?? "") + " " + String(Object.fromEntries(sheet?.rolls ?? []).AC ?? "");
  const numbers = [first, ...[...source.matchAll(/\d+/g)].map(match => Number(match[0])).filter(value => value >= 10 && value <= 30)];
  const low = Math.min(...numbers);
  const high = Math.max(...numbers);
  return { low, high, unconfirmed: true, text: (low === high ? String(low) : low + "–" + high) + "?" };
}

// Did an enemy's attack hit? A natural 20 always hits (a critical); a
// natural 1 always misses; otherwise it hits if the total meets the AC. With
// an unconfirmed AC range, a total inside the range is "unsure": the DM decides.
export function attackOutcome(toHit, ac) {
  if (toHit.critical) return "crit";
  if (toHit.fumble) return "miss";
  const range = typeof ac === "object" && ac ? ac : { low: ac, high: ac };
  if (!Number.isFinite(range.low) || !Number.isFinite(range.high)) return "unknown";
  if (toHit.total >= range.high) return "hit";
  if (toHit.total < range.low) return "miss";
  return "unsure";
}

// Players tell the DM about damage they dealt through a story line in this
// exact shape, which the DM's phone reads back to offer "Apply".
// The optional detail says how ("with Greataxe, 19 to hit" or "with
// Fireball, DC 17 Dex save, half on a save").
export const hitReportText = (enemy, amount, detail = "") =>
  ("🎯 hit " + enemy + " for " + amount + " damage" + (detail ? " — " + detail : "")).slice(0, 300);
// A to-hit roll waiting for the DM's call, as at the table: "🎯 attacks
// Vault Warden — with Longsword, 23 to hit". The DM's tap appends the call
// ("· ✓ DM: hit" or "· ✗ DM: miss"), which the player's card reads to go on
// to damage or stop.
const VERDICT = / · (✓ DM: hit|✗ DM: miss)$/u;
export const attackAskText = (enemy, detail) => ("🎯 attacks " + enemy + " — " + detail).slice(0, 300);
export function parseAttackAsk(text) {
  const raw = String(text ?? "");
  const verdict = raw.match(VERDICT)?.[1];
  const match = raw.replace(VERDICT, "").match(/^🎯 attacks (.+?) — (.+)$/u);
  if (!match) return null;
  const toHit = match[2].match(/(\d+) to hit/);
  return { enemy: match[1], detail: match[2], toHit: toHit ? Number(toHit[1]) : null,
    verdict: verdict ? (verdict.startsWith("✓") ? "hit" : "miss") : null };
}
export const attackVerdictText = (text, verdict) =>
  String(text ?? "").replace(VERDICT, "") + (verdict === "hit" ? " · ✓ DM: hit" : " · ✗ DM: miss");

// A to-hit roll typed into the story box ("rolled a 25 to hit", "23 to hit,
// does it hit?") instead of rolled on the Attack card. Returns the total so
// the card can send it to the DM to call, or null for anything else.
export function parseTypedToHit(text) {
  const match = String(text ?? "").trim().match(/^(?:i\s+)?(?:rolled?\s+|got\s+)?(?:an?\s+)?(\d{1,2})\s*(?:to\s+hit|on\s+(?:the|my)\s+attack)\b[\s\S]{0,40}$/i);
  return match ? Number(match[1]) : null;
}

// The DM's phone marks a hit it applied (or dismissed) on the story line
// itself, so a second DM screen at the same table never applies it again.
// An applied hit that itself bloodied the enemy (took it past half its hit
// points) or knocked it out carries 🩸 or 💀 after the mark, which the TV reads
// to credit that hit and no other.
const HANDLED_MARK = / · ✓ DM (applied|dismissed)(?: (🩸|💀))?$/u;
export const hitHandledText = (text, how = "applied", mark = "") => String(text ?? "").replace(HANDLED_MARK, "") + " · ✓ DM " + how
  + (how === "applied" && (mark === "🩸" || mark === "💀") ? " " + mark : "");
// What one hit did to an enemy, from its hit points before and after:
// "💀" knocked it out, "🩸" took it past half, "" neither.
export function hitMark(before, after) {
  if (!before || !after) return "";
  if (before.hp > 0 && after.hp <= 0) return "💀";
  if (before.hp > before.maxHp / 2 && after.hp <= after.maxHp / 2) return "🩸";
  return "";
}
export function parseHitReport(text) {
  const handled = HANDLED_MARK.test(String(text ?? ""));
  const match = String(text ?? "").replace(HANDLED_MARK, "").match(/^🎯 hit (.+?) for (\d{1,3}) damage(?: — (.+))?$/u);
  if (!match) return null;
  const detail = match[3] ?? "";
  const toHit = detail.match(/(\d+) to hit/);
  return {
    enemy: match[1], amount: Number(match[2]), detail, handled,
    toHit: toHit ? Number(toHit[1]) : null,
    crit: /critical/i.test(detail),
    halfOnSave: /half on a save/i.test(detail),
    // "Dex save, DC 17": the enemy's save against a spell, which the DM can
    // roll in one tap. "DC 16 Strength save or knocked prone" (a maneuver):
    // the damage lands either way and the save only decides the effect.
    save: (() => {
      const found = detail.match(/\b(Str|Dex|Con|Int|Wis|Cha) save, DC (\d+)/i);
      if (found) return { ability: found[1][0].toUpperCase() + found[1].slice(1).toLowerCase(), dc: Number(found[2]) };
      const rider = detail.match(/\bDC (\d+) (Str|Dex|Con|Int|Wis|Cha)[a-z]* save(?: or ([^(),]+))?/i);
      return rider ? { ability: rider[2][0].toUpperCase() + rider[2].slice(1).toLowerCase(), dc: Number(rider[1]), rider: true, effect: rider[3]?.trim() ?? "" } : null;
    })()
  };
}

// Attacks written into an enemy's notes ("Musket +6 (2d8+2 piercing, range
// 80)", "two pincers +8 (2d8+4 slashing)") when the attack fields were left
// empty, so the DM's turn card still has an attack to tap. Up to two.
export function attacksFromNotes(text) {
  const found = [];
  const pattern = /([A-Za-z][A-Za-z' ]{1,30}?)\s*\+(\d{1,2})(?:\s*to hit)?\s*\((\d*d\d+(?:\s*[+-]\s*\d+)?)/g;
  for (const match of String(text ?? "").matchAll(pattern)) {
    const name = match[1].trim().replace(/^(?:and|or|with|a|an)\s+/i, "");
    if (!name) continue;
    found.push([name[0].toUpperCase() + name.slice(1), Number(match[2]), match[3].replace(/\s+/g, "")]);
    if (found.length === 2) break;
  }
  return found;
}

// A story line as a reader at the TV board should see it: a plain sentence
// for the attack bookkeeping ("🎯 attacks X — with Y, 18 to hit · ✓ DM: hit"),
// or null for lines nobody needs to read (a dismissed hit). kind sorts the
// look: hit, miss, call (a to-hit the DM called a hit; its damage line usually
// follows), pending (waiting for the DM), turn, or action (anything else).
export function chronicleLine(name, text) {
  const who = String(name ?? "").replace(/^The /, "");
  const raw = String(text ?? "");
  if (/^⏭️/u.test(raw)) return { kind: "turn", who, text: who + " ends their turn" };
  const ask = parseAttackAsk(raw);
  if (ask) {
    const weapon = ask.detail.match(/^with (.+?), \d+ to hit/)?.[1] ?? "";
    const how = weapon ? " with " + weapon : "";
    if (ask.verdict === "miss") return { kind: "miss", who, enemy: ask.enemy, text: who + " attacks " + ask.enemy + how + " and misses" };
    if (ask.verdict === "hit") return { kind: "call", who, enemy: ask.enemy, text: who + " hits " + ask.enemy + how };
    return { kind: "pending", who, enemy: ask.enemy, text: who + " attacks " + ask.enemy + how + "…" };
  }
  if (/ · ✓ DM dismissed$/u.test(raw)) return null;
  const hit = parseHitReport(raw);
  if (hit) {
    const weapon = hit.detail.match(/^with ([^,]+)/)?.[1] ?? "";
    // A spell with a save: the DM decides what lands (half, or none), so say
    // what was rolled, not what was dealt.
    if (hit.save && !hit.save.rider) {
      return { kind: "hit", who, enemy: hit.enemy, text: who + " casts " + (weapon || "a spell") + " on " + hit.enemy + ": " + hit.amount
        + " damage rolled, " + hit.save.ability + " save " + (hit.halfOnSave ? "for half" : "to avoid it") };
    }
    return { kind: "hit", who, enemy: hit.enemy,
      text: who + (hit.crit ? " lands a critical hit on " : " hits ") + hit.enemy + (weapon ? " with " + weapon : "") + " for " + hit.amount + " damage" };
  }
  const missed = raw.match(/^🎯 missed (.+?) with (.+?)(?: \((.+)\))?$/u);
  if (missed) return { kind: "miss", who, enemy: missed[1], text: who + " misses " + missed[1] + " with " + missed[2] + (missed[3] === "natural 1" ? " (rolled a 1)" : "") };
  return { kind: "action", who, text: raw };
}

// One of a character's attacks with the options they've switched on: the
// to-hit roll (or the save the target makes), and the damage dice, doubled
// on a critical hit.
export function buildAttack(attack, options = [], { crit = false, extraCritDice = 0 } = {}) {
  const usable = attack.hit === undefined || attack.hit === null ? [] : options; // options are for attack rolls
  const hit = (attack.hit ?? 0) + usable.reduce((sum, option) => sum + (option.hit ?? 0), 0);
  const modes = new Set(usable.map(option => option.mode)); // advantage and disadvantage cancel out
  const mode = modes.has("advantage") && !modes.has("disadvantage") ? "advantage" : modes.has("disadvantage") && !modes.has("advantage") ? "disadvantage" : "normal";
  const base = attack.damage + usable.map(option => option.damage ?? "").join("");
  // Always hits: the attack itself (Hunter's Kill Shot) or an option that's
  // on (Berserk). No d20, so no critical hit either.
  const auto = Boolean(attack.auto || usable.some(option => option.auto));
  return {
    save: attack.save ? attack.save + " save, DC " + attack.dc + (attack.half ? ", half on a save" : ", nothing on a save") : null,
    toHit: attack.save || auto ? null : "d20" + (hit >= 0 ? "+" : "") + hit,
    hitBonus: attack.save || auto ? null : hit,
    ...(auto ? { auto } : {}),
    mode,
    damage: crit ? critExpression(base, extraCritDice) : base
  };
}

// Which options go with which attack: melee-only ones (Raging) not with a
// thrown or ranged attack, and a charged shot only with the bow.
export const optionFits = (option, attack) => !(option.melee && attack.ranged) && (!option.attacks || option.attacks.includes(attack.name));
// An attack whose damage steps down on the first turn of a fight (Heavy
// Weapon: 1d12+8, then 1d10+6, then 1d8+4): that turn's Attack action has as
// many swings as steps, and the next damage goes by the hits already landed.
export function liveAttack(attack, { round = 0, landed = 0 } = {}) {
  if (!attack.steps) return attack;
  return round === 1 ? { ...attack, perAction: attack.steps.length, damage: attack.steps[landed] ?? attack.steps[0], firstTurn: true } : { ...attack, damage: attack.steps[0] };
}
// An option with a wait (a charged shot, every other turn): the round it's
// ready again, or 0 when it is now. used: { fight, round } of its last use.
export const optionReadyAt = (option, used, combat) => option.every && used && used.fight === fightTag(combat) && (combat?.round ?? 1) < used.round + option.every
  ? used.round + option.every : 0;
// An option that lasts a number of the character's turns (Berserk: this turn
// and the next): still on? started: { fight, round }.
export const optionRunning = (option, started, combat) => Boolean(option.turns && started && started.fight === fightTag(combat)
  && (combat?.round ?? 1) < started.round + option.turns);
// One damage roll shared evenly over several targets (Volley of Arrows).
export const splitDamage = (total, targets) => Math.floor(total / Math.max(1, targets));

// ── Death saves (5e): d20, 10+ succeeds; a 1 counts as two failures; a 20
// brings the character back with 1 HP. Three successes: stable. Three
// failures: dead. ──
export function deathSave(saves, natural) {
  const current = { successes: saves?.successes ?? 0, failures: saves?.failures ?? 0 };
  if (natural === 20) return { successes: 0, failures: 0, outcome: "revived" };
  const next = natural >= 10
    ? { ...current, successes: Math.min(3, current.successes + 1) }
    : { ...current, failures: Math.min(3, current.failures + (natural === 1 ? 2 : 1)) };
  return { ...next, outcome: next.failures >= 3 ? "dead" : next.successes >= 3 ? "stable" : null };
}

// ── Ability modifiers ──

// The six abilities from a sheet: score, modifier, and saving throw.
export function abilityMods(sheet) {
  const saves = Object.fromEntries((sheet?.saves ?? []).map(([ability, value, note]) => [ability, { value, proficient: Boolean(note) }]));
  return (sheet?.abilities ?? []).map(([ability, score, mod]) => {
    const save = Number.parseInt(String(saves[ability]?.value ?? "").replace("−", "-"), 10);
    return { ability, score, mod, save: Number.isFinite(save) ? save : mod, proficient: saves[ability]?.proficient ?? false };
  });
}

const signed = value => (value >= 0 ? "+" : "−") + Math.abs(value);
const proficiencyOf = sheet => Number.parseInt(Object.fromEntries(sheet?.combat ?? []).Proficiency ?? "0", 10) || 0;

// How an attack's numbers are made: "d20 + STR +4 + Prof +4 = +8" and
// "1d12 + STR +4". Options switched on are added at the end.
export function attackBreakdown(attack, sheet, options = []) {
  const mod = abilityMods(sheet).find(entry => entry.ability === attack.ability)?.mod ?? 0;
  const parts = attack.ability ? [[attack.ability, mod]] : [];
  // The DM's own numbers aren't built from the ability scores: shown as set.
  if (attack.dmSet && !attack.save) {
    const extra = options.filter(option => option.hit);
    const auto = attack.auto || options.some(option => option.auto);
    const total = (attack.hit ?? 0) + extra.reduce((sum, option) => sum + option.hit, 0);
    return {
      hit: auto ? "always hits, no d20" : "d20 " + signed(attack.hit) + extra.map(option => " + " + option.name + " " + signed(option.hit)).join("") + (extra.length ? " = " + signed(total) : "") + " (set by the DM)",
      dc: null,
      damage: [attack.damage, ...options.filter(option => option.damage).map(option => option.name.replace(/ \(.*\)$/, "") + " " + option.damage)].join(" + ")
    };
  }
  if (attack.save) {
    return {
      hit: null,
      dc: "DC " + attack.dc + " = 8 + " + (attack.ability ?? "") + " " + signed(mod) + " + Prof " + signed(proficiencyOf(sheet)),
      damage: attack.damage + (attack.addMod === false || !attack.ability ? "" : " (includes " + attack.ability + " " + signed(mod) + ")")
    };
  }
  parts.push(["Prof", proficiencyOf(sheet)], ...(attack.bonus ?? []));
  const extraHit = options.filter(option => option.hit);
  const total = parts.reduce((sum, [, value]) => sum + value, 0) + extraHit.reduce((sum, option) => sum + option.hit, 0);
  const dice = attack.damage.match(/^\d*d\d+(?:\+\d*d\d+)*/)?.[0] ?? attack.damage;
  const flat = attack.damage.slice(dice.length);
  const damageParts = [dice];
  if (attack.addMod !== false && attack.ability) damageParts.push(attack.ability + " " + signed(mod));
  else if (flat) damageParts.push(flat.replace(/^\+/, "+"));
  for (const [name, value] of attack.damageBonus ?? []) damageParts.push(name + " " + signed(value));
  for (const option of options.filter(option => option.damage)) damageParts.push(option.name.replace(/ \(.*\)$/, "") + " " + option.damage);
  return {
    hit: "d20 + " + [...parts, ...extraHit.map(option => [option.name, option.hit])].map(([name, value]) => name + " " + signed(value)).join(" + ") + " = " + signed(total),
    dc: null,
    damage: damageParts.join(" + ")
  };
}

// ── Limited resources: spell slots and per-rest features ──
// State: { used: { "slot:3": 1, "Rage": 2, … }, raging: false }.
// Spell slots: a leveled spell uses a slot of its level or higher; cantrips
// are free; all slots come back on a long rest.

export const slotKey = level => "slot:" + level;

// Hit Dice from the sheet's combat line ("10d10"), healing d10 + Con each.
export const HIT_DICE = "Hit Dice";
export function hitDice(sheet) {
  const found = String(Object.fromEntries(sheet?.combat ?? [])[HIT_DICE] ?? "").match(/(\d+)\s*d\s*(\d+)/i);
  if (!found) return null;
  const con = abilityMods(sheet).find(entry => entry.ability === "CON")?.mod ?? 0;
  return { max: Number(found[1]), die: Number(found[2]), con, roll: "1d" + found[2] + (con ? (con > 0 ? "+" : "") + con : "") };
}

export function resourceMax(sheet, key) {
  if (key === HIT_DICE) return hitDice(sheet)?.max ?? 0;
  for (const resource of sheet?.resources ?? []) {
    if (resource.slots && key.startsWith("slot:")) return resource.slots[key.slice(5)] ?? 0;
    if (resource.name === key) return resource.max;
  }
  return 0;
}

export const resourceLeft = (sheet, state, key) => Math.max(0, resourceMax(sheet, key) - (state?.used?.[key] ?? 0));

export function spendResource(sheet, state, key, amount = 1) {
  const used = { ...(state?.used ?? {}) };
  used[key] = Math.max(0, Math.min(resourceMax(sheet, key), (used[key] ?? 0) + amount));
  return { ...state, used };
}

// A short rest refills "per short rest" features; a long rest refills
// everything (spell slots too) and gives back half your Hit Dice (at least
// one). Either ends a rage: it lasts a minute at most.
export function rest(sheet, state, kind) {
  const used = { ...(state?.used ?? {}) };
  const dice = hitDice(sheet);
  if (kind === "long" && dice && used[HIT_DICE]) {
    used[HIT_DICE] = Math.max(0, used[HIT_DICE] - Math.max(1, Math.floor(dice.max / 2)));
    if (!used[HIT_DICE]) delete used[HIT_DICE];
  }
  for (const resource of sheet?.resources ?? []) {
    if (resource.per === "never") continue; // potions, javelins: only the DM gives more
    if (kind !== "long" && resource.per !== "short") continue;
    if (resource.slots) for (const level of Object.keys(resource.slots)) delete used[slotKey(level)];
    else delete used[resource.name];
  }
  return { ...state, used, raging: false };
}

// The slot levels a spell can be cast with right now (its own level or higher, with a slot left).
export function castableLevels(attack, sheet, state) {
  if (!attack?.slot) return [];
  const slots = (sheet?.resources ?? []).find(resource => resource.slots)?.slots ?? {};
  return Object.keys(slots).map(Number).filter(level => level >= attack.slot && resourceLeft(sheet, state, slotKey(level)) > 0);
}

// Casting at a higher level: extra damage dice per level above the spell's own.
export function upcastAttack(attack, level) {
  const extra = attack?.upcast && level > attack.slot ? level - attack.slot : 0;
  if (!extra) return attack;
  const [, count, sides] = attack.upcast.match(/(\d*)d(\d+)/);
  return { ...attack, damage: attack.damage.replace(/^(\d*)d(\d+)/, (_, base, baseSides) =>
    baseSides === sides ? (Number(base || 1) + extra * Number(count || 1)) + "d" + sides : _ + "+" + extra * Number(count || 1) + "d" + sides) };
}

// The sheet abilities a character can't use right now, as "Name: why" lines:
// leveled spells with no slot of that level or higher left, and features
// whose uses are spent (resource.covers lists which abilities need them).
const ORDINALS = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th", 6: "6th", 7: "7th", 8: "8th", 9: "9th" };
export function moveNames(character) {
  return String(character?.moves ?? "").split("\n")
    .filter(line => line.trim() && !/^check\s*\|/i.test(line))
    .flatMap(line => (line.includes("|") ? line.slice(line.indexOf("|") + 1) : line).split(" — ")[0].split(/,\s*/))
    .map(name => name.trim()).filter(Boolean);
}
export function spentAbilities(character, sheet, state) {
  const spent = new Map();
  const slots = (sheet?.resources ?? []).find(resource => resource.slots)?.slots;
  if (slots) {
    for (const name of moveNames(character)) {
      const rule = lookupRule(name);
      // A leveled spell, or a feature that spends a slot (Primeval Awareness: slot 1).
      const needs = rule?.section === "spells" ? rule.level : rule?.slot;
      if (!(needs > 0)) continue;
      const open = Object.keys(slots).map(Number).some(level => level >= needs && resourceLeft(sheet, state, slotKey(level)) > 0);
      if (!open) spent.set(name, name + ": no " + ORDINALS[needs] + "-level or higher spell slot left");
    }
  }
  // covers: the abilities a resource pays for; an entry can be [name, cost]
  // when one use takes more than one (Death Mark: 2 Shadow Energy).
  for (const resource of sheet?.resources ?? []) {
    if (resource.slots) continue;
    const left = resourceLeft(sheet, state, resource.name);
    const back = resource.per === "never" ? "until the DM gives more" : "until a " + (resource.per === "short" ? "short or long" : "long") + " rest";
    for (const cover of resource.covers ?? [resource.name]) {
      const [name, cost = 1] = Array.isArray(cover) ? cover : [cover];
      if (left >= cost) continue;
      spent.set(name, name + ": " + (left ? "needs " + cost + " " + resource.name + ", " + left + " left" : "no " + resource.name + " left") + " " + back);
    }
  }
  return [...spent.values()];
}

// The DM's encounter after loading the copy saved with the table. A change on
// this device that the table hasn't confirmed ("dirty", or a save still
// waiting to go) always wins; otherwise the table's copy is the newest (it may
// come from the DM's other device). Clocks are never compared: a phone's clock
// can be minutes off the server's.
// Returns "keep" (nothing to do), "push" (save this device's copy) or "cloud".
export function pickEncounter({ cloud, local, dirty, pending, savedHere }) {
  if (pending) return "keep";
  if (dirty) return "push";
  if (cloud && Array.isArray(cloud.enemies)) {
    return JSON.stringify(cloud.enemies) === JSON.stringify(local ?? []) ? "keep" : "cloud";
  }
  return savedHere ? "push" : "keep";
}
// Two drivers change the same enemies: a host screen (a tap, a zone that
// follows a token) and the server's autopilot (a player's damage, a turn
// taken). Each keeps the copy it last read (base), and what it changed since
// is laid over the table's copy as it is now, so neither puts back what the
// other did. Dec 28: the host's phone saved zones over hits the server had
// just applied, and five players' damage came undone.
// base: the copy this side started from; mine: that copy with its changes;
// theirs: the table's copy now. HP moves by the difference, conditions by
// what was added or removed, everything else goes to whichever side changed
// it (this one when both did). An enemy either side removed stays removed.
export function mergeEncounter(base, mine, theirs) {
  if (!Array.isArray(theirs)) return mine ?? [];
  if (!Array.isArray(base)) return mine ?? [];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const by = list => new Map((list ?? []).map(enemy => [String(enemy.id), enemy]));
  const [was, now] = [by(base), by(mine)];
  const kept = theirs.filter(enemy => !was.has(String(enemy.id)) || now.has(String(enemy.id))).map(enemy => {
    const before = was.get(String(enemy.id));
    const after = now.get(String(enemy.id));
    if (!before || !after || same(before, after)) return enemy;
    const next = { ...enemy };
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (same(before[key], after[key])) continue;
      if (after[key] === undefined) delete next[key];
      else next[key] = after[key];
    }
    const maxHp = Number(next.maxHp) || 0;
    if (!same(before.hp, after.hp)) next.hp = Math.max(0, Math.min(maxHp || Infinity, (Number(enemy.hp) || 0) + (Number(after.hp) || 0) - (Number(before.hp) || 0)));
    if (!same(before.conditions, after.conditions)) {
      const [had, has] = [before.conditions ?? [], after.conditions ?? []];
      const tags = (enemy.conditions ?? []).filter(tag => has.includes(tag) || !had.includes(tag));
      const all = [...tags, ...has.filter(tag => !had.includes(tag) && !tags.includes(tag))];
      next.conditions = zoneOf(before) === zoneOf(after) ? all : withZone(all, zoneOf(after));
    }
    // A turn taken this round, on either side, was taken; what it used up
    // goes with it.
    if ((Number(enemy.ran) || 0) > (Number(after.ran) || 0) && !same(before.ran, enemy.ran)) {
      next.ran = enemy.ran;
      next.spent = enemy.spent;
    }
    if (enemy.phased) next.phased = true;
    return next;
  });
  const there = by(theirs);
  return [...kept, ...(mine ?? []).filter(enemy => !was.has(String(enemy.id)) && !there.has(String(enemy.id)))];
}

// What a rider adds to a hit, in words: "+7d6 poison (DC 15 Con save for
// half)" or "DC 11 Str save or knocked prone".
export function riderText(rider) {
  if (!rider) return "";
  const save = rider.save ? "DC " + rider.dc + " " + rider.save + " save" : "";
  if (rider.damage) return "+" + rider.damage + " " + (rider.type ?? "") + (save ? " (" + save + (rider.half ? " for half" : " or none") + ")" : "");
  return save + (rider.effect ? " or " + rider.effect : "");
}

// ── Roll requests outside combat ─────────────────────────────────────────
// The DM asks a character for a roll; it rides in the story as that
// character's line ("🎲 DM asks: Dexterity check, DC 12"), so it works on
// both backends with no new table. The player's phone answers it with one
// tap ("🎲 Dexterity check (DC 12): 17 …").
export const SKILLS = [
  ["Acrobatics", "DEX"], ["Animal Handling", "WIS"], ["Arcana", "INT"], ["Athletics", "STR"], ["Deception", "CHA"],
  ["History", "INT"], ["Insight", "WIS"], ["Intimidation", "CHA"], ["Investigation", "INT"], ["Medicine", "WIS"],
  ["Nature", "INT"], ["Perception", "WIS"], ["Performance", "CHA"], ["Persuasion", "CHA"], ["Religion", "INT"],
  ["Sleight of Hand", "DEX"], ["Stealth", "DEX"], ["Survival", "WIS"]
];
export const ABILITY_FULL = { STR: "Strength", DEX: "Dexterity", CON: "Constitution", INT: "Intelligence", WIS: "Wisdom", CHA: "Charisma" };
const ASK = /^🎲 DM asks: (.+?)(?:, (DC|AC) (\d+))?(?: — (.+))?$/u;

// roll: a skill name, "Dexterity check", "Wisdom save", or "Attack roll".
export function rollAskText(roll, target = null, note = "") {
  const goal = target?.value ? ", " + (target.kind === "AC" ? "AC" : "DC") + " " + Number(target.value) : "";
  return "🎲 DM asks: " + roll + goal + (note ? " — " + String(note).trim() : "");
}
// Reads the DM tool's wording ("Strength save", "Dexterity check", "Insight")
// and the ways a DM types it by hand: "Strength saving throw", "Str save",
// "Wisdom (Insight) check", "Insight check", so the phone fills in the bonus.
const abilityNamed = word => Object.entries(ABILITY_FULL)
  .find(([short, full]) => full.toLowerCase() === word.toLowerCase() || short.toLowerCase() === word.toLowerCase())?.[0] ?? null;
const skillNamed = name => SKILLS.find(([skill]) => skill.toLowerCase() === String(name).trim().toLowerCase()) ?? null;
export function parseRollAsk(text) {
  const match = String(text ?? "").match(ASK);
  if (!match) return null;
  const roll = match[1].trim();
  const target = match[2] ? { kind: match[2], value: Number(match[3]) } : null;
  const note = match[4] ?? "";
  if (/^attack roll$/i.test(roll)) return { roll, kind: "attack", ability: null, target, note };
  const save = roll.match(/^(\w+) sav(?:e|ing throw)$/i);
  if (save && abilityNamed(save[1])) return { roll, kind: "save", ability: abilityNamed(save[1]), target, note };
  // "Wisdom (Insight) check", "Insight check", "Sleight of Hand check", or just "Insight".
  const paren = roll.match(/^\w+ \(([^)]+)\)(?: check)?$/i);
  const skill = skillNamed(paren?.[1] ?? roll.replace(/ check$/i, ""));
  if (skill) return { roll, kind: "skill", skill: skill[0], ability: skill[1], target, note };
  const check = roll.match(/^(\w+)(?: check)?$/i);
  if (check && abilityNamed(check[1])) return { roll, kind: "check", ability: abilityNamed(check[1]), target, note };
  return { roll, kind: "skill", ability: null, target, note };
}
// A posted roll's own label and total ("🎲 Wisdom save (DC 14): 21 (d20: 19 +
// 2)" is { name: "Wisdom save", target: 14, total: 21 }), or null.
export function postedRoll(text) {
  const match = String(text ?? "").match(/^🎲 (?!DM asks)(.+?)(?: \((?:(DC|AC) (\d+)|[^()]*)\))?(?: · [^:]+)?: (-?\d+)(?!\d)/u);
  return match ? { name: match[1].trim(), target: match[3] ? Number(match[3]) : null, total: Number(match[4]) } : null;
}
// Whether a posted roll answers a request. The request's own button writes its
// label with the DC; a player who rolled it from a skill chip or the dice tray
// ("🎲 Perception: 14", or a plain "🎲 Saving throw" while a save is owed)
// answered it just as well. Dec 28: a save rolled that way didn't count, and
// the fight waited on a player who had rolled it.
export function answersRollAsk(text, ask) {
  if (!ask) return false;
  if (String(text ?? "").startsWith("🎲 " + rollAskLabel(ask))) return true;
  if (ask.kind === "attack") return false;
  const rolled = postedRoll(text);
  if (!rolled || (rolled.target !== null && rolled.target !== ask.target?.value)) return false;
  if (ask.kind === "save" && /^saving throw$/i.test(rolled.name)) return true;
  const what = parseRollAsk("🎲 DM asks: " + rolled.name);
  if (!what || what.kind !== ask.kind) return false;
  return what.kind === "skill" ? (what.skill ?? what.roll).toLowerCase() === (ask.skill ?? ask.roll).toLowerCase() : what.ability === ask.ability;
}
// A rider's saving throw the autopilot asked a character for (an enemy's hit
// that also says "DC 13 Con save"): "saved" or "failed" once their roll
// is posted after the ask (the dice tray marks it against the DC), else null.
// name is the character's full name; after is the last action id before the
// ask; used holds the ids of rolls that already settled another rider (two
// poisoned stabs need two saves). Returns { result, id } or null.
export function riderSaveAnswer(actions, name, ask, after, used = []) {
  const wanted = { ...(parseRollAsk("🎲 DM asks: " + ask.roll) ?? {}), ...ask };
  const taken = new Set((used ?? []).map(Number));
  const answer = (actions ?? []).filter(action => action.name === name && Number(action.id) > Number(after) && !taken.has(Number(action.id)) && answersRollAsk(action.text, wanted))
    .sort((x, y) => Number(x.id) - Number(y.id))[0];
  if (!answer) return null;
  const total = postedRoll(answer.text)?.total;
  if (!Number.isFinite(total)) return null;
  return { result: total >= ask.target.value ? "saved" : "failed", id: Number(answer.id) };
}
// Whether rage's resistance (bludgeoning, piercing, slashing) likely covers an
// enemy attack, from its name: a weapon or claw yes; a spell or an energy
// attack (Fire Bolt, Life Drain, Frost Breath) no. The autopilot halves a hit
// on a raging character only when this says yes.
export function rageResists(label) {
  return !/\b(fire|flame|burn|frost|cold|ice|lightning|shock|shocking|thunder|acid|poison|venom|necrotic|radiant|psychic|force|drain|breath|blast|ray|touch|spell|bolt of)\b/i.test(String(label ?? ""));
}
// The roll's label on the answer line, and whether it beat the DC or AC.
export const rollAskLabel = ask => ask.roll + (ask.target ? " (" + ask.target.kind + " " + ask.target.value + ")" : "");
export function rollAskVerdict(ask, total) {
  if (!ask?.target) return "";
  return total >= ask.target.value ? " · ✓ meets " + ask.target.kind + " " + ask.target.value : " · ✗ under " + ask.target.kind + " " + ask.target.value;
}
// A group request's results: for each character asked (with this exact
// line), their first answer after it, its total and whether it beat the DC.
// actions: the story's player lines ({ id, character, text }), oldest first.
// request (optional): { after, who } for one request: only ask lines after
// that story id, for those characters, count, so an identical earlier request
// (or another group) doesn't mix in. An attack roll's answer names the weapon
// ("🎲 Attack roll (AC 15) · Greataxe: 18").
export function rollAskResults(actions, askText, request = null) {
  const ask = parseRollAsk(askText);
  if (!ask) return [];
  const head = "🎲 " + rollAskLabel(ask);
  const after = Number(request?.after ?? -Infinity);
  const who = Array.isArray(request?.who) ? new Set(request.who.map(Number)) : null;
  const results = new Map();
  for (const action of actions ?? []) {
    const text = String(action.text ?? "");
    if (text === askText) {
      if (Number(action.id) > after && (!who || who.has(Number(action.character)))) results.set(action.character, { character: action.character, answered: false });
      continue;
    }
    const entry = results.get(action.character);
    if (!entry || entry.answered || !text.startsWith(head)) continue;
    const rest = text.slice(head.length);
    if (!rest.startsWith(":") && !rest.startsWith(" · ")) continue; // another roll that starts the same way
    const total = Number(rest.slice(rest.indexOf(":") + 1).match(/-?\d+/)?.[0]);
    Object.assign(entry, { answered: true, total: Number.isFinite(total) ? total : null,
      pass: /✓ meets/u.test(text) ? true : /✗ under/u.test(text) ? false : null });
  }
  return [...results.values()];
}
// A character's bonus for an ask, from the full sheet: a skill, a check
// (ability modifier), or a save. null when the sheet doesn't say.
export function rollAskBonus(ask, sheet) {
  if (!ask || !sheet) return null;
  const mods = abilityMods(sheet);
  if (ask.kind === "save") return mods.find(entry => entry.ability === ask.ability)?.save ?? null;
  if (ask.kind === "check") return mods.find(entry => entry.ability === ask.ability)?.mod ?? null;
  if (ask.kind === "skill") {
    const skill = (sheet.skills ?? []).find(([name]) => name.toLowerCase() === (ask.skill ?? ask.roll).toLowerCase());
    const bonus = skill ? Number.parseInt(String(skill[2]).replace("−", "-"), 10) : NaN;
    if (Number.isFinite(bonus)) return bonus;
    return ask.ability ? mods.find(entry => entry.ability === ask.ability)?.mod ?? null : null;
  }
  return null;
}

// ── TV board ─────────────────────────────────────────────────────────────
// The DM's post in screen-sized passages, read like captions: paragraphs,
// with a long one split at sentence ends so no passage runs off the screen.
export function scenePassages(text, max = 320) {
  const passages = [];
  for (const paragraph of String(text ?? "").split(/\n\s*\n|\n/).map(part => part.trim()).filter(Boolean)) {
    if (paragraph.length <= max) { passages.push(paragraph); continue; }
    let current = "";
    const sentences = (paragraph.match(/[^.!?]+[.!?]+["'”’)]*\s*|[^.!?]+$/g) ?? [paragraph])
      // A sentence longer than a passage breaks between words.
      .flatMap(sentence => sentence.length <= max ? [sentence] : sentence.match(new RegExp(".{1," + max + "}(\\s|$)", "g")) ?? [sentence]);
    for (const sentence of sentences) {
      if (current && (current + sentence).length > max) { passages.push(current.trim()); current = ""; }
      current += sentence;
    }
    if (current.trim()) passages.push(current.trim());
  }
  return passages.length ? passages : [""];
}
// "Previously on…": a recap the host posts to open a night, from the last
// chapter of the campaign history (its title and summary, without the lists
// of threads and people), or the history's last paragraphs when it has no
// chapters. Trimmed at a sentence end so the TV and the voice read it whole.
export const PREVIOUSLY = "🎬 Previously on…";
export function previouslyOn(history, max = 700) {
  const text = String(history ?? "").replace(/\r/g, "").trim();
  if (!text) return "";
  const chapters = text.split(/^(?=## )/m).map(part => part.trim()).filter(part => part.startsWith("## "));
  let title = "";
  let body = "";
  if (chapters.length) {
    const [heading, ...rest] = chapters.at(-1).split("\n");
    title = heading.replace(/^##\s*/, "").split(/\s+[—–-]\s+/).slice(1).join(" — ").trim();
    body = rest.join("\n").split(/\n\s*\n/).map(part => part.trim())
      .filter(part => part && !/^(open threads|people and places)\s*:/i.test(part) && !/^[-*] /.test(part)).join(" ");
  } else {
    const paragraphs = text.split(/\n\s*\n/).map(part => part.trim()).filter(part => part && !part.startsWith("#"));
    body = "";
    for (const paragraph of paragraphs.reverse()) {
      if (body && (paragraph.length + body.length) > max) break;
      body = body ? paragraph + " " + body : paragraph;
    }
  }
  body = body.replace(/\s+/g, " ").trim();
  if (body.length > max) {
    const cut = body.slice(0, max);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
    body = end > max / 3 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "…";
  }
  if (!body) return "";
  return PREVIOUSLY + (title ? " " + title : "") + "\n\n" + body;
}
// A posted recap: its title (may be empty) and the story, or null.
export function previouslyParts(text) {
  const raw = String(text ?? "");
  if (!raw.startsWith(PREVIOUSLY)) return null;
  const [first, ...rest] = raw.split("\n");
  return { title: first.slice(PREVIOUSLY.length).trim(), body: rest.join("\n").trim() };
}

// One story line as a moment on the board: what a spectator wants to see
// ("Roan · Dexterity check · 24 ✓"), not the bookkeeping behind it.
export function boardMoment(name, text) {
  const who = String(name ?? "").replace(/^The /, "");
  const raw = String(text ?? "");
  const ask = raw.match(/^🎲 DM asks: (.+?)(?:, (DC|AC) (\d+))?(?: — (.+))?$/u);
  if (ask) return { kind: "ask", who, text: ask[1] + (ask[2] ? " · " + ask[2] + " " + ask[3] : ""), note: ask[4] ?? "" };
  const roll = raw.match(/^🎲 (.+?): (\d+) \((.*?)\)(?: · (✓|✗) (?:meets|under) (DC|AC) (\d+))?$/u);
  if (roll) {
    const label = roll[1].replace(/ \((?:DC|AC) \d+\)/, "").replace(/ \(d\d+[^)]*\)$/, "").replace(/^Attack roll · /, "");
    return { kind: "roll", who, text: label, total: Number(roll[2]), natural: /d20: 20\b/.test(roll[3]) ? 20 : /d20: 1\b/.test(roll[3]) ? 1 : null,
      verdict: roll[4] === "✓" ? "success" : roll[4] === "✗" ? "fail" : null };
  }
  const heal = raw.match(/^💚 (?:regains (\d+) HP|heals (.+?) for (\d+) HP) \((.+)\)$/u);
  if (heal) return { kind: "heal", who, text: heal[1] ? "regains " + heal[1] + " HP" : "heals " + heal[2].replace(/^The /, "") + " for " + heal[3] + " HP", note: heal[4] };
  if (isCampPost(raw)) return { kind: "status", who, text: campDeed(raw) };
  if (/^(😤|✨|⚡|🧠|🥵|is |has |🛌|💤)/u.test(raw) || /^is no longer /.test(raw)) return { kind: "status", who, text: raw.replace(/\s*[\p{Extended_Pictographic}\u{FE0F}]+\s*$/u, "") };
  return chronicleLine(name, text);
}

// ── Split-party scenes ───────────────────────────────────────────────────
// A DM update for part of the party starts with "🔒 To: The White Wizard"
// (names comma-separated) on its own line. It needs no new storage, reads
// plainly in the campaign history and to Claude, and each phone shows the
// newest update meant for its character (or for everyone) as its scene.
export const AUDIENCE_PREFIX = "🔒 To: ";
const plainName = name => String(name ?? "").trim().toLowerCase().replace(/^the\s+/, "");
export function sceneAudience(text) {
  const value = String(text ?? "");
  if (!value.startsWith(AUDIENCE_PREFIX)) return null;
  const end = value.indexOf("\n");
  const names = value.slice(AUDIENCE_PREFIX.length, end < 0 ? undefined : end).split(",").map(name => name.trim()).filter(Boolean);
  return names.length ? { names, body: end < 0 ? "" : value.slice(end + 1).trim() } : null;
}
export function addressScene(text, names) {
  const body = String(sceneAudience(text)?.body ?? text).trim();
  return names?.length ? AUDIENCE_PREFIX + names.join(", ") + "\n" + body : body;
}
export const sceneIsFor = (scene, name) => {
  const audience = sceneAudience(scene?.text);
  return !audience || audience.names.some(entry => plainName(entry) === plainName(name));
};
// The newest scene this character should see; null if none yet.
export function sceneFor(scenes, name) {
  for (let index = (scenes ?? []).length - 1; index >= 0; index--) if (sceneIsFor(scenes[index], name)) return scenes[index];
  return null;
}

// ── Speech fixes: names the browser's speech-to-text keeps mishearing ──
// Applied on the DM's phone to each update before it's posted. Whole words
// or phrases only, any case, longest first, in one pass (so "white maze"
// becomes "White Wizard", not "white mage"); "maze's" becomes "mage's".
export const DEFAULT_CORRECTIONS = [
  ["white maze", "White Wizard"],
  ["white may", "White Wizard"],
  ["dumb dumb", "Dum Dum"],
  ["dumdum", "Dum Dum"],
  ["jay peso", "JPeso"],
  ["j peso", "JPeso"],
  ["terrace", "Arcturus"],
  ["maze", "mage"]
];
// "heard → meant" lines (→, ->, or =), one per line, as the DM edits them.
export function parseCorrections(text) {
  return String(text ?? "").split("\n").map(line => line.split(/\s*(?:→|->|=)\s*/))
    .filter(parts => parts.length === 2 && parts[0].trim() && parts[1].trim())
    .map(([heard, meant]) => [heard.trim(), meant.trim()]);
}
export const formatCorrections = list => list.map(([heard, meant]) => heard + " → " + meant).join("\n");
export function correctTranscript(text, corrections = DEFAULT_CORRECTIONS) {
  const pairs = corrections.filter(([heard, meant]) => String(heard).trim() && String(meant).trim())
    .map(([heard, meant]) => [String(heard).trim().toLowerCase().replace(/\s+/g, " "), String(meant).trim()])
    .sort((a, b) => b[0].length - a[0].length);
  if (!pairs.length) return String(text ?? "");
  const meant = new Map(pairs);
  const escape = phrase => phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
  const pattern = new RegExp("(?<![\\p{L}\\p{N}'])(?:" + pairs.map(([heard]) => escape(heard)).join("|") + ")(?![\\p{L}\\p{N}])", "giu");
  return String(text ?? "").replace(pattern, match => meant.get(match.toLowerCase().replace(/\s+/g, " ")) ?? match);
}

// Claude's text for the table, tidied: a missing space after a sentence
// ("door.Practice") is put back, and a runaway tail of one- or two-word
// sentences ("Go.Enjoy.End.Done.Fine.Okay.") is cut off.
export function tidyModelText(text) {
  const spaced = String(text ?? "").replace(/([a-z\)\]])\.(?=[A-Z])/g, "$1. ").trim();
  const sentences = spaced.match(/[^.!?]+[.!?]+["”']?\s*|[^.!?]+$/g) ?? [];
  const short = sentence => sentence.trim().split(/\s+/).length <= 2;
  for (let start = 0; start < sentences.length; start++) {
    let run = 0;
    while (start + run < sentences.length && short(sentences[start + run])) run += 1;
    if (run >= 4) return sentences.slice(0, start).join("").trim();
    start += run;
  }
  return spaced;
}

// AI DM autopilot pace (out of a fight). Quick is the default: the DM
// answers as soon as the rolls it asked for are in, or once a few posts have
// come in, after a short beat. Patient waits for everyone at the table.
export const AI_DM_PACES = {
  quick: { others: 30000, beat: 1500, rollWait: 120000, posts: 3, rollsFirst: true },
  normal: { others: 60000, beat: 6000, rollWait: 180000, posts: 4, rollsFirst: true },
  patient: { others: 90000, beat: 12000, rollWait: 180000, posts: Infinity, rollsFirst: false }
};
// What the autopilot does now. owed: rolls still owed, each { who, label, age }
// (ms since it was asked); fresh: new posts since the last DM turn, each
// { name, roll, age } (roll: it answers a roll request); asked: who the last
// DM turn asked to roll; present: who's at the table.
// Returns { go: true, why } or { go: false, wait } (a line for the card).
export function aiDmReady({ fresh = [], owed = [], asked = [], present = [], pace = "quick" }) {
  const p = AI_DM_PACES[pace] ?? AI_DM_PACES.quick;
  const short = name => String(name).replace(/^The /, "");
  if (!fresh.length) {
    return { go: false, wait: owed.length ? "waiting for " + owed.map(o => short(o.who) + "'s " + o.label).join(", ") + "." : "waiting for the players to act." };
  }
  // A roll still owed holds the turn, unless that player has rolled since
  // the request (a roll typed under another name still answers it). A roll
  // posted before the request (while Claude was writing it) doesn't count.
  const rolledSince = o => fresh.some(post => post.roll && post.name === o.who && !(Number(post.id) <= Number(o.id)));
  const holding = owed.filter(o => o.age < p.rollWait && !rolledSince(o));
  const rolled = new Set(fresh.filter(post => post.roll).map(post => post.name));
  if (holding.length) return { go: false, wait: "waiting for " + holding.map(o => short(o.who) + "'s " + o.label).join(", ") + "." };
  const newest = Math.min(...fresh.map(post => post.age));
  const oldest = Math.max(...fresh.map(post => post.age));
  const settle = why => newest >= p.beat ? { go: true, why } : { go: false, wait: why.replace(/:.*/, "") + ": answering in a moment." };
  // The rolls it asked for are all in: answer them now.
  if (p.rollsFirst && asked.length && asked.every(name => rolled.has(name))) return settle("The rolls are in: took a DM turn.");
  const acted = new Set(fresh.map(post => post.name));
  const quiet = present.filter(name => !acted.has(name));
  if (!quiet.length) return settle("Everyone had acted: took a DM turn.");
  // "I sneak past" and the Stealth roll that goes with it are one move, not two.
  const both = [...acted].filter(name => rolled.has(name) && fresh.some(post => !post.roll && post.name === name)).length;
  if (fresh.length - both >= p.posts) return settle((fresh.length - both) + " new posts: took a DM turn.");
  if (oldest >= p.others) return settle("Waited long enough: took a DM turn.");
  return { go: false, wait: "waiting for " + quiet.map(short).join(", ") + " to act (or " + Math.ceil((p.others - oldest) / 1000) + "s)." };
}

// AI DM difficulty, set by the host per table. The line goes at the top of
// TABLE STATE on every AI DM turn, so it takes effect at once and explains
// itself to Claude.
export const AI_DM_DIFFICULTIES = {
  easy: "DIFFICULTY: Easy. Set most DCs 8 to 12. Build fights below a fair fight for the party (fewer or weaker enemies). Enemies fight plainly, spread their attacks, and flee or surrender once bloodied. Be generous with clues and second chances; a failed roll costs little.",
  medium: "DIFFICULTY: Medium. Set most DCs 10 to 15. Build fair fights for the party. Enemies fight sensibly. A failed roll has a real but modest cost.",
  hard: "DIFFICULTY: Hard. Set most DCs 13 to 18. Build hard fights for the party (more enemies, reinforcements, terrain that favours them). Enemies use tactics: focus the wounded and spellcasters, use cover, and break concentration. Resources run short and failures carry real consequences. Stay fair: every challenge can be overcome, and never kill a character outright without death saves."
};
// Which standing character an enemy attacks on the autopilot. targets:
// [{ hp, max }]. Easy goes after someone not yet bloodied when it can; Hard
// focuses the most wounded; Medium picks at random. random: 0 to 1.
export function enemyTargetIndex(targets, difficulty = "medium", random = Math.random()) {
  if (!targets.length) return -1;
  const ratio = target => target.max > 0 ? target.hp / target.max : 1;
  if (difficulty === "hard") return targets.reduce((best, target, index) => ratio(target) < ratio(targets[best]) ? index : best, 0);
  let pool = targets.map((_, index) => index);
  if (difficulty === "easy") {
    const healthy = pool.filter(index => ratio(targets[index]) > 0.5);
    if (healthy.length) pool = healthy;
  }
  return pool[Math.min(pool.length - 1, Math.floor(random * pool.length))];
}

// Fight narration (AI DM autopilot): what has happened since the DM last
// spoke. actions: [{ name, text }] posted since then. attacks counts resolved
// attacks either way (a character's hit or miss, each roll of an enemy's Run
// turn, or an enemy's hit as "🩸 takes N damage"); crits and death saves are
// big moments.
export function fightBeats(actions = []) {
  const beats = { attacks: 0, crits: 0, deathSaves: 0 };
  // An enemy's Run turn posts a summary ("⚔️ Ogre attacks Roan (Club): 24
  // (crit), 9 misses · 17 damage") under its target, then "🩸 takes N damage"
  // when the damage lands: the summary counts each roll, so that target's
  // damage line isn't counted again.
  const summarized = new Set();
  for (const { name, text } of actions) {
    const swing = String(text ?? "").match(/^⚔️ .+? attacks .+?\): (.+?)(?: · |$)/u);
    if (!swing) continue;
    summarized.add(name);
    const rolls = swing[1].split(", ");
    beats.attacks += rolls.length;
    beats.crits += rolls.filter(roll => /\(crit\)/.test(roll)).length;
  }
  for (const { name, text } of actions) {
    const raw = String(text ?? "");
    if (/^⚔️ /u.test(raw)) continue;
    if (/^🩸 takes \d+ damage$/u.test(raw)) { if (!summarized.has(name)) beats.attacks++; continue; }
    if (/^💀 death save/u.test(raw)) { beats.deathSaves++; continue; }
    const line = chronicleLine(name, raw);
    if (line?.kind === "hit" || line?.kind === "miss") {
      beats.attacks++;
      if (/critical hit/.test(line.text)) beats.crits++;
    }
  }
  return beats;
}
// Whether the DM narrates now, mid-round, and why ("" for not yet). every:
// attacks between narrations (0: only at big moments and new rounds).
// newlyDown: who has dropped to 0 HP since the DM last spoke.
export function fightNarrationDue({ beats, every = 3, newlyDown = [] }) {
  if (newlyDown.length) return newlyDown.map(name => String(name).replace(/^The /, "")).join(" and ") + (newlyDown.length > 1 ? " are" : " is") + " down";
  if (!beats.attacks && !beats.deathSaves) return "";
  if (beats.crits) return "a critical hit";
  if (beats.deathSaves) return "a death save";
  if (every > 0 && beats.attacks >= every) return beats.attacks + " attacks since the last update";
  return "";
}

// Read aloud with voices: a DM update split into the narrator's lines and
// quoted speech (an NPC talking), in order. Double quotes of either kind, and
// single quotes that open after a space and close before punctuation or a
// space (so "the guard's" isn't speech).
export function splitSpeech(text) {
  const parts = [];
  // (No lookbehind: older iPhone Safari can't parse one.)
  const pattern = /["“]([^"”]+)["”]|(^|\s)['‘]([^'’]+?)['’](?=[\s.,!?;:]|$)/gu;
  let last = 0;
  for (const match of String(text ?? "").matchAll(pattern)) {
    const start = match.index + (match[2] ?? "").length;
    const before = String(text).slice(last, start).trim();
    if (before) parts.push({ text: before, quoted: false });
    const said = (match[1] ?? match[3]).trim();
    if (said) parts.push({ text: said, quoted: true });
    last = match.index + match[0].length;
  }
  const rest = String(text ?? "").slice(last).trim();
  if (rest) parts.push({ text: rest, quoted: false });
  return parts;
}

// ── The host's cost card: an estimate in dollars from the token log ──
// Per million tokens: input, output, cache read, cache write (an hour's
// lifetime, which the app uses for nearly every cached block). The natural
// voice is about 1.5 cents a minute, about a thousand characters.
export const PRICES = {
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 4 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.2 }
};
export const VOICE_PER_THOUSAND_CHARS = 0.015;
const COST_LABELS = { run: "AI DM turns", advice: "Ask Claude", question: "Questions to Claude", recap: "Running recap", enemies: "Enemy builder", dm: "DM assistant", adventure: "New adventure", character: "New character", chapter: "Tonight's chapter" };
// costs: { claude: [{ mode, model, calls, input, output, cacheRead, cacheWrite }], voice: { clips, chars } }.
// Returns { rows: [{ label, calls, dollars }], total } (biggest first).
export function costEstimate(costs) {
  const byLabel = new Map();
  for (const row of Array.isArray(costs?.claude) ? costs.claude : []) {
    const price = PRICES[row.model] ?? PRICES["claude-sonnet-5-5"];
    const dollars = (Number(row.input) * price.input + Number(row.output) * price.output + Number(row.cacheRead) * price.cacheRead + Number(row.cacheWrite) * price.cacheWrite) / 1e6;
    const label = COST_LABELS[row.mode] ?? row.mode;
    const entry = byLabel.get(label) ?? { label, calls: 0, dollars: 0 };
    entry.calls += Number(row.calls) || 0;
    entry.dollars += Number.isFinite(dollars) ? dollars : 0;
    byLabel.set(label, entry);
  }
  const clips = Number(costs?.voice?.clips) || 0;
  if (clips) byLabel.set("Natural voice", { label: "Natural voice", calls: clips, dollars: (Number(costs.voice.chars) || 0) / 1000 * VOICE_PER_THOUSAND_CHARS });
  const rows = [...byLabel.values()].sort((a, b) => b.dollars - a.dollars);
  return { rows, total: rows.reduce((sum, row) => sum + row.dollars, 0) };
}
export const dollars = value => value < 0.01 && value > 0 ? "<$0.01" : "$" + value.toFixed(2);

// ── Effect timers: a spell or feature lasting a set number of rounds ──
// When a concentration spell or Rage starts in a fight, the caster's phone
// posts "⏳ Bless (concentration): 10 rounds from round 3 · fight k3x9"; every
// phone and the TV count it down from the round. The fight tag (the first
// enemy's id) keeps an earlier fight's timers out of this one. A timer ends
// early when its caster loses concentration (concentration ones) or ends the
// rage (Rage), and a new concentration effect replaces the caster's old one.
export function effectRounds(text, fallback = 10) {
  const value = String(text ?? "");
  const hours = value.match(/(\d+)\s*hours?/i);
  const minutes = value.match(/(\d+)\s*min(?:ute)?s?/i);
  const rounds = value.match(/(\d+)\s*rounds?/i);
  if (rounds) return Math.min(999, Number(rounds[1]));
  if (minutes) return Math.min(999, Number(minutes[1]) * 10);
  if (hours) return 999;
  return fallback;
}
export const fightTag = combat => String(combat?.enemies?.[0]?.id ?? "").slice(0, 12);
// ── Pausing a fight: stop mid-fight and pick it up another night ────────
// The DM's Pause posts a marker to the story ("⏸️ The fight is paused in
// round 3. …"), tagged with the fight, round and turn it holds. While the
// newest marker holds this very turn, no driver (a host screen or the server)
// runs anything, and the phones and the TV say so. Picking it up posts the
// other marker with where everyone stands. A fight that moved on some other
// way (Next turn, a new fight) isn't held by an old marker. No database
// change and no Claude call.
export const FIGHT_PAUSED = "⏸️ The fight is paused";
export const FIGHT_RESUMED = "▶️ Back to the fight!";
const PAUSE_TAG = / · pause (\S+)$/u;
const pauseKey = combat => (fightTag(combat) || "fight") + "/" + (Number(combat?.round) || 1) + "/" + String(combat?.turn ?? "").replace(/\s+/g, "_");
const pauseName = name => String(name ?? "").replace(/^The /, "");
export const pauseScene = (combat, upName = "") => FIGHT_PAUSED + " in round " + (Number(combat?.round) || 1) + "."
  + (upName ? " " + pauseName(upName) + " is up when you're back." : "") + " · pause " + pauseKey(combat);
// The story, the TV and the voice show the marker without its tag.
export const pauseShown = text => String(text ?? "").startsWith(FIGHT_PAUSED) ? String(text).replace(PAUSE_TAG, "") : String(text ?? "");
export function pausedFight(room) {
  if (!room?.combat) return false;
  for (const scene of [...(room.scenes ?? [])].reverse()) {
    const text = String(scene?.text ?? "");
    if (text.startsWith(FIGHT_RESUMED)) return false;
    if (text.startsWith(FIGHT_PAUSED)) return text.match(PAUSE_TAG)?.[1] === pauseKey(room.combat);
  }
  return false;
}
// A fight left mid-round without a Pause (everyone went home): two quiet
// hours after its last blow, it's held the same way, so opening the app next
// week doesn't send the enemies at a table still finding its chairs. Talking
// doesn't start it again; the DM picking it up does, and so does anyone
// playing on (an attack, a turn ended). Only this fight's own posts count:
// a new fight after a quiet week starts as usual (fightEnd, migration 0054).
export const FIGHT_QUIET = 2 * 3600000;
const ROOM_POSTS = 40; // the newest player posts a room read carries
const FIGHT_POST = /^(?:⚔️ |🎯 |⏭️ )/u;
export function fightLeftOff(room, now = Date.now()) {
  if (!room?.combat?.turn) return false;
  const since = Number(room.fightEnd) || 0;
  // A table that chats a lot before the DM is ready pushes the last blows out
  // of the room's newest posts. Past round 1, with the quiet gap still showing
  // in the DM's updates, the fight was going before it: it stays held.
  const hidden = Number(room.combat.round) > 1 && (room.actions ?? []).length >= ROOM_POSTS;
  const posts = [
    ...(room.scenes ?? []).map(scene => ({ at: Number(scene?.created) || 0, picked: String(scene?.text ?? "").startsWith(FIGHT_RESUMED) })),
    ...(room.actions ?? []).map(action => ({ at: Number(action?.created) || 0, act: true, blow: FIGHT_POST.test(String(action?.text ?? "")) && Number(action.id) > since }))
  ].filter(post => post.at > 0).sort((a, b) => b.at - a.at);
  let later = now;
  for (let i = 0; i < posts.length; i++) {
    if (later - posts[i].at > FIGHT_QUIET) return posts.slice(i).some(post => post.blow) || (hidden && !posts.slice(i).some(post => post.act));
    if (posts[i].blow || posts[i].picked) return false;
    later = posts[i].at;
  }
  return false;
}
// "paused" (the DM's Pause), "left" (everyone went home) or "" (play on).
export const fightHeld = (room, now = Date.now()) => pausedFight(room) ? "paused" : fightLeftOff(room, now) ? "left" : "";
// "▶️ Back to the fight! Round 3, and Arcturus is up." with how everyone
// stands. Enemies only as the players know them (never a number); the party's
// HP is on every phone already. `story` is the last thing that was told.
export function resumeScene({ combat, up = "", party = [], hp = {}, story = "" } = {}) {
  const lines = [FIGHT_RESUMED + " Round " + (Number(combat?.round) || 1) + (up ? ", and " + pauseName(up) + " is up." : ".")];
  const told = String(story ?? "").replace(/\s+/g, " ").trim().replace(/^last time: */i, "");
  if (told) lines.push("Where we were: " + told);
  const looks = { bloodied: "bloodied", down: "down" };
  const extras = list => (list ?? []).filter(tag => tag && !/^📍 /u.test(tag)).slice(0, 3).join(", "); // the map shows where
  const foes = (combat?.enemies ?? []).slice(0, 12).map(enemy => {
    const more = enemy.status === "down" ? "" : extras(enemy.conditions);
    return enemy.name + ": " + (looks[enemy.status] ?? "still fresh") + (more ? ", " + more : "");
  });
  if (foes.length) lines.push("Enemies\n" + foes.map(line => "• " + line).join("\n"));
  const heroes = party.flatMap((member, index) => {
    const record = hp?.[member?.name];
    if (!record || isSittingOut(combat, index)) return [];
    return [pauseName(member.name) + ": " + (record.hp <= 0 ? "down" : record.hp + " of " + record.max + " HP")];
  });
  if (heroes.length) lines.push("Party\n" + heroes.map(line => "• " + line).join("\n"));
  return lines.join("\n\n").slice(0, 1400);
}
// Turn boundaries in the story, read the same way by every driver (a host
// screen or the server), so one that takes over mid-fight neither repeats a
// turn nor loses one.
const TURN_DONE = "⏭️ ends their turn";
// Whether an enemy's turn already ran: its attack line is the newest story
// line once the lines that follow from it (damage, saves, conditions) are
// passed, with no turn ended, attack asked or other enemy's attack since.
export function enemyTurnTaken(actions, name) {
  const newest = [...(actions ?? [])].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 30);
  for (const action of newest) {
    const text = String(action.text ?? "");
    if (text.startsWith("⚔️ " + name + " attacks ") || text.startsWith("⚔️ " + name + " unleashes ")) return true;
    if (text === TURN_DONE || text.startsWith("⚔️ ") || text.startsWith("🎯 ")) return false;
  }
  return false;
}
// Where a driver taking over a fight starts reading turn ends: the newest
// boundary that isn't the current player's own (another character's end of
// turn, or an enemy's attack), so an end of turn the current player sent
// just before the takeover still moves the fight on. null when there's none.
export function turnEndCursor(actions, turn) {
  const ids = (actions ?? []).filter(action => {
    const text = String(action.text ?? "");
    return (text === TURN_DONE && turn !== "pc:" + action.character) || text.startsWith("⚔️ ");
  }).map(action => Number(action.id) || 0);
  return ids.length ? Math.max(...ids) : null;
}
export const effectLine = (name, rounds, round, fight, concentration = false) =>
  "⏳ " + String(name).slice(0, 60) + (concentration ? " (concentration)" : "") + ": " + rounds + " rounds from round " + round + " · fight " + fight;
const EFFECT = /^⏳ (.+?)( \(concentration\))?: (\d+) rounds from round (\d+) · fight (\S+)$/u;
// The story lines a timer depends on (kept on each phone beyond the latest
// 40 the room read returns).
export const effectStoryLine = text => /^(⏳ |🧠 loses concentration|is no longer (concentrating|Concentrating)|😤 ends the rage)/u.test(String(text ?? ""));
export function parseEffect(text) {
  const match = String(text ?? "").match(EFFECT);
  return match ? { name: match[1], concentration: Boolean(match[2]), rounds: Number(match[3]), from: Number(match[4]), fight: match[5] } : null;
}
// actions: the story lines, oldest first ({ name, text }). fightIds: every
// enemy id this phone has seen in the current fight (the tag is the first
// enemy when the timer started; removing that enemy or rerolling initiative
// mustn't orphan it). Returns the timers still running this fight:
// [{ who, name, concentration, left }] (left: rounds remaining, counting this one).
export function activeEffects(actions, combat, fightIds = []) {
  const ids = new Set([...(combat?.enemies ?? []).map(enemy => String(enemy.id ?? "").slice(0, 12)), ...fightIds].filter(Boolean));
  const round = Number(combat?.round) || 0;
  if (!ids.size || !round) return [];
  let running = [];
  for (const action of actions ?? []) {
    const text = String(action.text ?? "");
    const effect = parseEffect(text);
    if (effect && ids.has(effect.fight)) {
      if (effect.concentration) running = running.filter(entry => !(entry.who === action.name && entry.concentration));
      running = running.filter(entry => !(entry.who === action.name && entry.name === effect.name));
      running.push({ who: action.name, ...effect });
    } else if (/^🧠 loses concentration|^is no longer (concentrating|Concentrating)/u.test(text)) {
      running = running.filter(entry => !(entry.who === action.name && entry.concentration));
    } else if (/^😤 ends the rage/u.test(text)) {
      running = running.filter(entry => !(entry.who === action.name && entry.name === "Rage"));
    }
  }
  return running.map(entry => ({ who: entry.who, name: entry.name, concentration: entry.concentration, left: entry.from + entry.rounds - round }))
    .filter(entry => entry.left > 0 && entry.left <= 999);
}

// ── The table journal: open quests and the NPCs the party has met ──
// Shared by every phone (the host saves it), kept from session to session
// like party HP. Shape: { quests: [{ id, title, note, done }], npcs: [{ id,
// name, note, where }] }, capped so it always fits the store.
export const JOURNAL_QUESTS = 30;
export const JOURNAL_NPCS = 40;
const journalText = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const journalId = value => /^[a-z0-9]{1,16}$/.test(String(value ?? "")) ? String(value) : Math.random().toString(36).slice(2, 10);
export function cleanJournal(data) {
  const quests = (Array.isArray(data?.quests) ? data.quests : [])
    .map(quest => ({ id: journalId(quest?.id), title: journalText(quest?.title, 120), note: journalText(quest?.note, 240), done: quest?.done === true }))
    .filter(quest => quest.title).slice(-JOURNAL_QUESTS);
  const npcs = (Array.isArray(data?.npcs) ? data.npcs : [])
    .map(npc => ({ id: journalId(npc?.id), name: journalText(npc?.name, 60), note: journalText(npc?.note, 200), where: journalText(npc?.where, 80) }))
    .filter(npc => npc.name).slice(-JOURNAL_NPCS);
  const nemesis = cleanNemesis(data?.nemesis);
  const clocks = cleanClocks(data?.clocks);
  const factions = cleanFactions(data?.factions);
  const places = cleanPlaces(data?.places);
  const stronghold = cleanStronghold(data?.stronghold);
  const hall = cleanHall(data?.hall);
  const picture = cleanPicture(data?.sky);
  const sky = cleanSky(data?.sky) || picture ? { ...cleanSky(data?.sky), ...(picture ? { place: picture } : {}) } : null;
  return { quests, npcs, ...(sky ? { sky } : {}), ...(nemesis ? { nemesis } : {}), ...(clocks.length ? { clocks } : {}), ...(factions.length ? { factions } : {}), ...(places.length ? { places } : {}), ...(stronghold ? { stronghold } : {}), ...(hall ? { hall } : {}) };
}
// ── Sky over the table: the time of day and the weather, set by the host
// from the journal and kept under `sky`: { time, weather }. The TV paints it
// (a tint for the hour, rain, snow, fog, wind or a storm drifting over the
// board) and TABLE STATE's SKY line has the AI DM color its narration with
// it. The AI DM reads it but never changes it; it adds no Claude call. ──
export const SKY_TIMES = [
  { id: "dawn", icon: "🌅", name: "Dawn", feel: "first light, long shadows, cold air" },
  { id: "day", icon: "☀️", name: "Day", feel: "full daylight" },
  { id: "dusk", icon: "🌇", name: "Dusk", feel: "fading light, lamps being lit" },
  { id: "night", icon: "🌙", name: "Night", feel: "dark: torches and moonlight, hard to see far" }
];
export const SKY_WEATHER = [
  { id: "clear", icon: "✨", name: "Clear", feel: "clear skies" },
  { id: "rain", icon: "🌧️", name: "Rain", feel: "steady rain, wet ground, muffled sound" },
  { id: "storm", icon: "⛈️", name: "Storm", feel: "a thunderstorm: lashing rain, thunder, lightning" },
  { id: "fog", icon: "🌫️", name: "Fog", feel: "thick fog: shapes loom close, sound carries oddly" },
  { id: "snow", icon: "❄️", name: "Snow", feel: "falling snow, bitter cold, tracks show" },
  { id: "wind", icon: "🌬️", name: "Wind", feel: "a howling wind: flapping cloaks, guttering flames" }
];
const skyTime = id => SKY_TIMES.find(entry => entry.id === id) ?? null;
const skyWeather = id => SKY_WEATHER.find(entry => entry.id === id) ?? null;
export function cleanSky(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const time = skyTime(data.time)?.id ?? null;
  const weather = skyWeather(data.weather)?.id ?? null;
  if (!time && !weather) return null;
  return { time: time ?? "day", weather: weather ?? "clear", ...(data.sight === true ? { sight: true } : {}) };
}
// The picture behind the story, when the host picked one (sky.place): a place
// in src/backdrops.js, or "off". Without it the picture follows the story.
export const cleanPicture = sky => /^[a-z]{2,12}$/.test(String(sky?.place ?? "")) ? String(sky.place) : null;
// "🌙 Night · 🌧️ Rain", for the journal card and the TV.
export function skyLabel(sky) {
  const clean = cleanSky(sky);
  if (!clean) return "";
  const time = skyTime(clean.time), weather = skyWeather(clean.weather);
  return time.icon + " " + time.name + " · " + weather.icon + " " + weather.name;
}
export function skyLines(journal) {
  const clean = cleanSky(journal?.sky);
  if (!clean) return "";
  return "SKY (set by the host; color your narration with it, never change it): " + skyTime(clean.time).name.toLowerCase() + ", " + skyTime(clean.time).feel + "; " + skyWeather(clean.weather).feel + ".";
}

// ── Hall of Heroes: lifetime badges across game nights. Each time the host
// posts tonight's awards, the host's phone adds the night to every hero's
// lifetime tally, kept in the journal under `hall`: { night, last, heroes:
// { name: { nights, dealt, healed, taken, nat20, nat1, crits, mvp, fan,
// badges } } }, plus the session log's totals at the last induction (`log`,
// `seen`), so a table reused another night adds only what's new. Posting the
// awards again the same night swaps that night's numbers (`last`, `prev`)
// rather than adding them twice. A badge, once earned,
// stays. The TV flashes a new badge and the journal card lists the hall. It
// adds no Claude call, and the AI DM never reads it. ──
export const HALL_STATS = ["nights", "dealt", "healed", "taken", "nat20", "nat1", "crits", "mvp", "fan"];
// A session log's running totals, kept to count only what's new.
const HALL_LOG_STATS = ["dealt", "healed", "taken", "nat20", "nat1", "crits", "acts"];
export const HALL_BADGES = [
  { id: "veteran", icon: "🎖️", name: "Veteran", stat: "nights", at: 5, why: "5 game nights" },
  { id: "legend", icon: "🏛️", name: "Legend of the Table", stat: "nights", at: 15, why: "15 game nights" },
  { id: "fortune", icon: "🍀", name: "Fortune's Favorite", stat: "nat20", at: 10, why: "10 natural 20s" },
  { id: "gremlin", icon: "💀", name: "Dice Gremlin", stat: "nat1", at: 10, why: "10 natural 1s" },
  { id: "cuts", icon: "⚔️", name: "Thousand Cuts", stat: "dealt", at: 1000, why: "1,000 damage dealt" },
  { id: "lifesaver", icon: "🩹", name: "Lifesaver", stat: "healed", at: 250, why: "250 HP healed" },
  { id: "unbreakable", icon: "🛡️", name: "Unbreakable", stat: "taken", at: 500, why: "500 damage taken" },
  { id: "crits", icon: "🎯", name: "Crit Collector", stat: "crits", at: 15, why: "15 critical hits" },
  { id: "mvp", icon: "🌟", name: "Three-Time MVP", stat: "mvp", at: 3, why: "3 MVP awards" },
  { id: "darling", icon: "⭐", name: "Crowd Darling", stat: "fan", at: 3, why: "3 Fan Favorite awards" }
];
export const HALL_MAX = 16;
const hallNum = value => Math.max(0, Math.min(1e6, Math.trunc(Number(value) || 0)));
const hallKey = name => String(name ?? "").replace(/^The /, "").trim().toLowerCase();
const hallBadge = id => HALL_BADGES.find(badge => badge.id === id) ?? null;
function hallRow(row, badges = true) {
  const out = Object.fromEntries(HALL_STATS.map(stat => [stat, hallNum(row?.[stat])]));
  if (badges) out.badges = [...new Set((Array.isArray(row?.badges) ? row.badges : []).filter(hallBadge))];
  return out;
}
const hallLogRow = row => Object.fromEntries(HALL_LOG_STATS.map(stat => [stat, hallNum(row?.[stat])]));
const hallStatsOf = (map, heroes, kind = "add") => {
  const out = {};
  for (const [raw, row] of Object.entries(map && typeof map === "object" && !Array.isArray(map) ? map : {})) {
    const name = journalText(raw, 60);
    if (name && !out[name] && (heroes ? heroes[name] : Object.keys(out).length < HALL_MAX)) out[name] = kind === "log" ? hallLogRow(row) : hallRow(row, kind === "hero");
  }
  return out;
};
export function cleanHall(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const heroes = hallStatsOf(data.heroes, null, "hero");
  if (!Object.keys(heroes).length) return null;
  const night = journalText(data.night, 40);
  const log = journalText(data.log, 40);
  return {
    ...(night ? { night, last: hallStatsOf(data.last, heroes), prev: hallStatsOf(data.prev, heroes, "log") } : {}),
    ...(log ? { log, seen: hallStatsOf(data.seen, heroes, "log") } : {}),
    heroes
  };
}
// Adds one night to the hall. `rows` are sessionStats rows for the whole
// session log `log` (a table's log isn't split by date, so a table reused on
// another night still holds the earlier nights), and `seen` keeps the log's
// totals at the last induction, so only what's new since then is added.
// Posting again the same night undoes that night first (`last`, `prev`). A
// log that's new, or shorter than `seen` for a hero, counts from zero.
// `awards` ({ title, name }) are the awards posted tonight. Returns the new
// hall and the badges earned just now.
export function inductHall(hall, rows = [], awards = [], night = "", log = "") {
  const clean = cleanHall(hall);
  const heroes = clean?.heroes ?? {};
  const key = journalText(night, 40);
  const logKey = journalText(log, 40);
  let base = clean?.log && clean.log === logKey ? { ...(clean.seen ?? {}) } : {};
  if (key && clean?.night === key) {
    for (const [name, add] of Object.entries(clean.last ?? {})) {
      for (const stat of HALL_STATS) heroes[name][stat] = Math.max(0, heroes[name][stat] - add[stat]);
    }
    if (clean.log === logKey) base = { ...(clean.prev ?? {}) };
  }
  const won = (title, name) => (Array.isArray(awards) ? awards : [])
    .filter(award => String(award?.title ?? "").replace(/^\S+\s+(?=\S)/u, "") === title && hallKey(award?.name) === hallKey(name)).length;
  const last = {};
  const seen = { ...base };
  const earned = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const name = journalText(row?.name, 60);
    if (!name) continue;
    const at = Object.keys(heroes).find(known => hallKey(known) === hallKey(name)) ?? name;
    const now = { dealt: hallNum(row.dealt), healed: hallNum(row.healed), taken: hallNum(row.taken), nat20: hallNum(row.nat20), nat1: hallNum(row.nat1), crits: hallNum(row.crits), acts: hallNum(row.rolls) + hallNum(row.votes) };
    const was = Object.entries(base).find(([known]) => hallKey(known) === hallKey(name))?.[1];
    const from = was && !Object.keys(now).some(stat => now[stat] < hallNum(was[stat])) ? was : {};
    const delta = stat => Math.max(0, now[stat] - hallNum(from[stat]));
    const played = ["dealt", "taken", "healed", "acts"].some(stat => delta(stat) > 0);
    const add = { nights: played ? 1 : 0, dealt: delta("dealt"), healed: delta("healed"), taken: delta("taken"), nat20: delta("nat20"), nat1: delta("nat1"), crits: delta("crits"), mvp: won("MVP", name), fan: won("Fan Favorite", name) };
    if (!heroes[at] && !HALL_STATS.some(stat => add[stat])) continue;
    if (!heroes[at]) {
      if (Object.keys(heroes).length >= HALL_MAX) continue;
      heroes[at] = hallRow({});
    }
    seen[at] = { ...now };
    for (const stat of HALL_STATS) heroes[at][stat] += add[stat];
    last[at] = add;
    for (const badge of HALL_BADGES) {
      if (!heroes[at].badges.includes(badge.id) && heroes[at][badge.stat] >= badge.at) {
        heroes[at].badges.push(badge.id);
        earned.push({ name: at, badge });
      }
    }
  }
  const prev = Object.fromEntries(Object.entries(base).filter(([name]) => heroes[name]));
  return { hall: cleanHall({ night: key, last, prev, log: logKey, seen, heroes }), earned };
}
// The hall for the journal card: most badges first, then most nights.
export function hallLines(hall) {
  const clean = cleanHall(hall);
  if (!clean) return [];
  return Object.entries(clean.heroes)
    .map(([name, row]) => ({ name, row, badges: row.badges.map(hallBadge).filter(Boolean) }))
    .sort((a, b) => b.badges.length - a.badges.length || b.row.nights - a.row.nights)
    .map(({ name, row, badges }) => ({
      name: name.replace(/^The /, ""),
      text: row.nights + (row.nights === 1 ? " night" : " nights") + " · " + row.nat20 + " nat 20s · " + row.dealt + " dealt" + (row.mvp ? " · " + row.mvp + "× MVP" : ""),
      badges: badges.map(badge => ({ icon: badge.icon, name: badge.name, why: badge.why }))
    }));
}
// Every badge in the hall as "name|id", for the TV to spot a new one.
export const hallBadgeKeys = hall => Object.entries(cleanHall(hall)?.heroes ?? {}).flatMap(([name, row]) => row.badges.map(id => name + "|" + id));
export const hallBadgeById = hallBadge;
// ── Clocks: countdowns the whole table watches on the TV ("The ritual
// completes" 3 of 6). A danger clock fills toward something bad happening;
// a progress clock fills toward something the party wants. The AI DM starts
// them and ticks them on its own turns (no extra Claude call); the host can
// add, tick and clear them. Kept in the journal: { id, name, size (4, 6 or
// 8), filled, kind ("danger" | "progress") }, at most CLOCKS_MAX. ──
export const CLOCKS_MAX = 4;
export const CLOCK_SIZES = [4, 6, 8];
export function cleanClock(data) {
  const name = journalText(data?.name, 60);
  if (!name) return null;
  const asked = Math.trunc(Number(data?.size) || 6);
  const size = CLOCK_SIZES.includes(asked) ? asked : CLOCK_SIZES.reduce((best, each) => Math.abs(each - asked) < Math.abs(best - asked) ? each : best, 6);
  const filled = Math.max(0, Math.min(size, Math.trunc(Number(data?.filled) || 0)));
  return { id: journalId(data?.id), name, size, filled, kind: data?.kind === "progress" ? "progress" : "danger" };
}
export function cleanClocks(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).map(cleanClock).filter(clock => {
    if (!clock) return false;
    const key = journalText(clock.name, 200).toLowerCase().replace(/^the\s+/, "");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(-CLOCKS_MAX);
}
export const clockFull = clock => Boolean(clock) && clock.filled >= clock.size;
// What a DM turn's clocks do: [{ name, size, kind, tick, clear }]. A new name
// starts a clock (only while there's room); a known name ticks by tick (−2 to
// +3 a turn) or, with clear, comes off. Returns { clocks, changes }.
export function mergeClocks(current, turn = []) {
  let clocks = cleanClocks(current).map(clock => ({ ...clock }));
  const changes = [];
  for (const entry of (Array.isArray(turn) ? turn : []).slice(0, CLOCKS_MAX)) {
    const name = journalText(entry?.name, 60);
    if (!name) continue;
    const tick = Math.max(-2, Math.min(3, Math.trunc(Number(entry?.tick) || 0)));
    const at = clocks.findIndex(clock => sameName(clock.name, name));
    if (at < 0) {
      if (entry?.clear === true || clocks.length >= CLOCKS_MAX) continue;
      const clock = cleanClock({ name, size: entry?.size, kind: entry?.kind, filled: Math.max(0, tick) });
      clocks.push(clock);
      changes.push("New clock: " + clock.name + " (" + clock.filled + "/" + clock.size + ")");
      continue;
    }
    const clock = clocks[at];
    if (entry?.clear === true) {
      clocks = clocks.filter((_, index) => index !== at);
      changes.push("Clock cleared: " + clock.name);
      continue;
    }
    const filled = Math.max(0, Math.min(clock.size, clock.filled + tick));
    if (filled === clock.filled) continue;
    clock.filled = filled;
    changes.push(clock.name + ": " + filled + "/" + clock.size + (clockFull(clock) ? (clock.kind === "progress" ? " (done!)" : " (it happens!)") : ""));
  }
  return { clocks: cleanClocks(clocks), changes };
}
// The clocks as the AI DM reads them in TABLE STATE.
export function clockLines(journal) {
  const clocks = cleanClocks(journal?.clocks);
  if (!clocks.length) return "";
  return "CLOCKS (the table sees these on the TV):\n" + clocks.map(clock => "- " + clock.name + " [" + clock.kind + "]: " + clock.filled + "/" + clock.size
    + (clockFull(clock) ? (clock.kind === "progress" ? " FULL: the party gets it now; narrate it, then clear it" : " FULL: it happens now; narrate it, then clear it") : "")).join("\n");
}
// A clock as a pie the TV and the journal draw: segments filled of size.
export const clockLabel = clock => (clock.kind === "progress" ? "✨ " : "⏳ ") + clock.name + " " + clock.filled + "/" + clock.size;

// ── Faction standing: the groups the party deals with (a guild, a temple, a
// gang, the town watch) remember them. Standing runs from −3 (sworn enemies)
// to +3 (allied), and each step up unlocks a favor the faction promised when
// the party met them: Friendly a small help, Trusted something real (the
// dockworkers smuggle the party past the city gate), Allied a big one. A
// player calls a favor in from the journal card with a story post
// ("🤝 Calls in a favor from …"), once a session per favor, and the AI DM
// makes it happen. The AI DM starts factions and moves standing on its own
// turns (no extra Claude call); the host can add, nudge and remove them.
// Kept in the journal: { id, name, note, standing, perks: { friendly,
// trusted, allied } }, at most FACTIONS_MAX. ──
export const FACTIONS_MAX = 4;
export const STANDING_MIN = -3;
export const STANDING_MAX = 3;
const STANDING_WORDS = { "-3": "Sworn enemies", "-2": "Hostile", "-1": "Wary", "0": "Neutral", "1": "Friendly", "2": "Trusted", "3": "Allied" };
export const FAVOR_TIERS = ["friendly", "trusted", "allied"]; // unlocked at standing 1, 2 and 3
const TIER_WORD = { friendly: "Friendly", trusted: "Trusted", allied: "Allied" };
const clampStanding = value => Math.max(STANDING_MIN, Math.min(STANDING_MAX, Math.trunc(Number(value) || 0)));
export const standingWord = standing => STANDING_WORDS[String(clampStanding(standing))];
export const tierWord = tier => TIER_WORD[tier] ?? "";
export function cleanFaction(data) {
  const name = journalText(data?.name, 60);
  if (!name) return null;
  const perks = Object.fromEntries(FAVOR_TIERS.map(tier => [tier, journalText(data?.perks?.[tier], 100)]));
  return { id: journalId(data?.id), name, note: journalText(data?.note, 160), standing: clampStanding(data?.standing), perks };
}
export function cleanFactions(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).map(cleanFaction).filter(faction => {
    if (!faction) return false;
    const key = journalText(faction.name, 200).toLowerCase().replace(/^the\s+/, "");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(-FACTIONS_MAX);
}
// The favors a faction grants the party at its standing now: [{ tier, text }].
export const unlockedFavors = faction => FAVOR_TIERS.map((tier, index) => ({ tier, text: faction?.perks?.[tier] ?? "", at: index + 1 }))
  .filter(favor => favor.text && clampStanding(faction?.standing) >= favor.at).map(({ tier, text }) => ({ tier, text }));
// What a DM turn's factions do: [{ name, note, shift, reason, friendly,
// trusted, allied }]. A new name starts a faction at its shift (only while
// there's room); a known name moves by shift (−2 to +2 a turn) and gets any
// favor it had no words for yet (a favor already promised stays as it was).
// Returns { factions, changes }.
export function mergeFactions(current, turn = []) {
  const factions = cleanFactions(current).map(faction => ({ ...faction, perks: { ...faction.perks } }));
  const changes = [];
  for (const entry of (Array.isArray(turn) ? turn : []).slice(0, FACTIONS_MAX)) {
    const name = journalText(entry?.name, 60);
    if (!name) continue;
    const shift = Math.max(-2, Math.min(2, Math.trunc(Number(entry?.shift) || 0)));
    const reason = journalText(entry?.reason, 120);
    const offered = Object.fromEntries(FAVOR_TIERS.map(tier => [tier, journalText(entry?.[tier] ?? entry?.perks?.[tier], 100)]));
    let faction = factions.find(each => sameName(each.name, name));
    if (!faction) {
      if (factions.length >= FACTIONS_MAX) continue;
      faction = cleanFaction({ name, note: entry?.note, standing: shift, perks: offered });
      factions.push(faction);
      changes.push("New faction: " + faction.name + " (" + standingWord(faction.standing) + ")");
      continue;
    }
    const note = journalText(entry?.note, 160);
    if (note && note !== faction.note) faction.note = note;
    for (const tier of FAVOR_TIERS) if (!faction.perks[tier] && offered[tier]) faction.perks[tier] = offered[tier];
    const before = faction.standing;
    const after = clampStanding(before + shift);
    if (after === before) continue;
    faction.standing = after;
    const opened = unlockedFavors(faction).filter(favor => !unlockedFavors({ ...faction, standing: before }).some(old => old.tier === favor.tier));
    changes.push(faction.name + ": " + standingWord(before) + " → " + standingWord(after) + (reason ? " (" + reason + ")" : "")
      + (opened.length ? ". Unlocked: " + opened.map(favor => favor.text).join("; ") : ""));
  }
  return { factions: cleanFactions(factions), changes };
}
// The factions as the AI DM reads them in TABLE STATE.
export function factionLines(journal) {
  const factions = cleanFactions(journal?.factions);
  if (!factions.length) return "";
  return "FACTIONS (standing −3 to +3; the players see this in the journal):\n" + factions.map(faction => {
    const open = unlockedFavors(faction);
    const next = FAVOR_TIERS.find((tier, index) => faction.standing < index + 1 && faction.perks[tier]);
    return "- " + faction.name + ": " + standingWord(faction.standing) + " (" + signed(faction.standing) + ")" + (faction.note ? ", " + faction.note : "")
      + (open.length ? ". Favors the party can call in: " + open.map(favor => tierWord(favor.tier) + ": " + favor.text).join("; ") : "")
      + (next ? ". At " + tierWord(next) + ": " + faction.perks[next] : "")
      + (faction.standing <= -2 ? ". They work against the party." : "");
  }).join("\n");
}
// A faction's standing as the journal and the TV show it.
export const factionLabel = faction => "🤝 " + faction.name + " · " + standingWord(faction.standing);

// Calling in a favor: a story post under the character who calls it. One call
// a session for each favor (by faction and tier), whoever makes it.
export const FAVOR_MARK = "🤝 Calls in a favor from ";
export const favorPost = (faction, tier) => FAVOR_MARK + journalText(faction?.name, 60) + " (" + tierWord(tier) + "): " + journalText(faction?.perks?.[tier], 100);
const FAVOR_POST = /^🤝 Calls in a favor from (.{1,60}?) \((Friendly|Trusted|Allied)\): (.{1,100})$/u;
export function parseFavor(text) {
  const found = String(text ?? "").match(FAVOR_POST);
  return found ? { faction: found[1], tier: found[2].toLowerCase(), text: found[3] } : null;
}
// The favors called this session, the first call per favor counts, oldest first.
export function sessionFavors(actions = [], names = []) {
  const counted = new Map();
  for (const action of [...(Array.isArray(actions) ? actions : [])].sort((a, b) => Number(a.id) - Number(b.id))) {
    const favor = parseFavor(action?.text);
    if (!favor) continue;
    const who = names.length ? names.find(name => sameName(name, action.name)) : action.name;
    const key = journalText(favor.faction, 200).toLowerCase().replace(/^the\s+/, "") + "|" + favor.tier;
    if (!who || counted.has(key)) continue;
    counted.set(key, { ...favor, id: action.id, name: who, created: Number(action.created) || 0 });
  }
  return [...counted.values()];
}
export const favorUsed = (actions, faction, tier, names = []) => sessionFavors(actions, names).some(favor => sameName(favor.faction, faction) && favor.tier === tier);
// TABLE STATE's favor lines: a favor the AI DM hasn't read yet is due now
// (only if the journal still has it unlocked); ones it already read are spent.
// "Read" goes by the last DM turn's action boundary (its mark's `after`), so
// a favor called while a turn was in flight is still due on the next one;
// with no mark, by the newest DM update's time.
export function favorLines(actions = [], scenes = [], journal = null, names = [], after = null) {
  const favors = sessionFavors(actions, names);
  if (!favors.length) return "";
  const factions = cleanFactions(journal?.factions);
  const open = favor => {
    const faction = factions.find(each => sameName(each.name, favor.faction));
    return Boolean(faction) && unlockedFavors(faction).some(each => each.tier === favor.tier);
  };
  const lastAt = Math.max(0, ...(Array.isArray(scenes) ? scenes : []).map(scene => Number(scene?.created) || 0));
  const read = Number(after) > 0 ? favor => Number(favor.id) <= Number(after) : favor => favor.created <= lastAt;
  const fresh = favors.filter(favor => !read(favor) && open(favor));
  const older = favors.filter(read);
  return [
    ...fresh.map(favor => "FAVOR CALLED: " + favor.name + " calls in " + favor.faction + "'s " + tierWord(favor.tier) + " favor (" + favor.text + "). The faction delivers it in this narration."),
    ...(older.length ? ["FAVORS ALREADY CALLED THIS SESSION: " + older.map(favor => favor.faction + " (" + tierWord(favor.tier) + ")").join("; ")] : [])
  ].join("\n");
}

// ── World map: the places the party has been, as pins on a hand-drawn map
// the TV fills in as the story goes. A pin is { id, name, kind, line, shown }:
// kind picks its icon, line is one sentence on what happened there, and shown
// says whether the TV shows it yet. The AI DM adds a place when the party
// arrives somewhere that matters (never one it only heard of), shown on the
// TV at once (Dec 13: hidden pins never reached a table the AI DM ran); the
// host can hide any of them.
// The host can also add pins, take suggestions from where the journal's NPCs
// were met, hide and remove them. At most PLACES_MAX, in the order the party
// first went there, so every pin keeps its spot as the map fills in. ──
export const PLACES_MAX = 12;
export const PLACE_KINDS = ["town", "castle", "dungeon", "ruin", "wild", "water"];
const PLACE_ICONS = { town: "🏘️", castle: "🏰", dungeon: "🕳️", ruin: "🏚️", wild: "🌲", water: "⚓" };
const PLACE_WORDS = { town: "Town", castle: "Keep", dungeon: "Dungeon", ruin: "Ruin", wild: "Wilds", water: "Waters" };
export const placeIcon = kind => PLACE_ICONS[kind] ?? PLACE_ICONS.wild;
export const placeWord = kind => PLACE_WORDS[kind] ?? PLACE_WORDS.wild;
const placeKind = value => PLACE_KINDS.includes(String(value ?? "").toLowerCase()) ? String(value).toLowerCase() : "";
// A best guess at a place's kind from its name, for suggestions and pins
// added without one.
export function guessPlaceKind(name) {
  const text = String(name ?? "").toLowerCase();
  if (/\b(castle|keep|fort|fortress|citadel|tower|palace|manor|hall|stronghold)\b/.test(text)) return "castle";
  if (/\b(dungeon|crypt|cave|caves|cavern|mine|mines|tomb|lair|catacombs?|sewers?|vault|pit|underdark|barrow)\b/.test(text)) return "dungeon";
  if (/\b(ruins?|ruined|abandoned|fallen)\b/.test(text)) return "ruin";
  if (/\b(harbor|harbour|port|docks?|lake|sea|river|bay|coast|ship|isle|island|shore|wharf)\b/.test(text)) return "water";
  if (/\b(town|village|city|inn|tavern|market|hamlet|street|square|temple|shop|guild|crossing|gate)\b/.test(text)) return "town";
  return "wild";
}
export function cleanPlace(data) {
  const name = journalText(data?.name, 60);
  if (!name) return null;
  return { id: journalId(data?.id), name, kind: placeKind(data?.kind) || guessPlaceKind(name), line: journalText(data?.line, 140), shown: data?.shown === true };
}
export function cleanPlaces(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).map(cleanPlace).filter(place => {
    if (!place) return false;
    const key = journalText(place.name, 200).toLowerCase().replace(/^the\s+/, "");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, PLACES_MAX);
}
// What a DM turn's places do: [{ name, kind, line }]. A new name becomes a
// shown pin unless the entry says shown: false (only while there's room); a known name gets the turn's line,
// the newest thing that happened there. A pin the host revealed or hid stays
// that way. Returns { places, changes }.
export function mergePlaces(current, turn = []) {
  const places = cleanPlaces(current).map(place => ({ ...place }));
  const changes = [];
  for (const entry of (Array.isArray(turn) ? turn : []).slice(0, 3)) {
    const name = journalText(entry?.name, 60);
    if (!name) continue;
    const line = journalText(entry?.line, 140);
    const found = places.find(place => sameName(place.name, name));
    if (!found) {
      if (places.length >= PLACES_MAX) continue;
      places.push(cleanPlace({ name, kind: entry?.kind, line, shown: entry?.shown !== false }));
      changes.push("New place for the map: " + name + (entry?.shown === false ? " (show it on the TV from the journal)" : ""));
      continue;
    }
    if (line && line !== found.line) {
      found.line = line;
      changes.push("On the map: " + found.name + ", " + line);
    }
  }
  return { places: cleanPlaces(places), changes };
}
// Pins the host might add: where the journal's NPCs were met, when no pin has
// that name yet. [{ name, kind, line }], only as many as there's room for.
export function suggestPlaces(journal) {
  const places = cleanPlaces(journal?.places);
  const out = [];
  for (const npc of Array.isArray(journal?.npcs) ? journal.npcs : []) {
    const where = journalText(npc?.where, 60);
    if (!where || places.some(place => sameName(place.name, where)) || out.some(place => sameName(place.name, where))) continue;
    out.push({ name: where, kind: guessPlaceKind(where), line: "Where you met " + journalText(npc?.name, 60) });
  }
  return out.slice(0, Math.max(0, PLACES_MAX - places.length));
}
// Where each pin sits on the map, in percent (x 8–92 across, y 12–84 down).
// A pin's spot comes from its name, nudged clear of the pins before it, so
// adding a place never moves the ones already drawn.
export function placeLayout(places) {
  const hash = text => { let value = 2166136261; for (const char of String(text)) value = Math.imul(value ^ char.codePointAt(0), 16777619) >>> 0; return value; };
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const out = [];
  for (const place of cleanPlaces(places)) {
    const seed = hash(journalText(place.name, 200).toLowerCase());
    let x = 10 + seed % 81;
    let y = 14 + (seed >>> 8) % 69;
    for (let tries = 0; tries < 40 && out.some(other => Math.hypot(other.x - x, (other.y - y) * 0.6) < 13); tries++) {
      const angle = tries * 2.4;
      x = clamp(x + Math.cos(angle) * (6 + tries), 8, 92);
      y = clamp(y + Math.sin(angle) * (6 + tries), 12, 84);
    }
    out.push({ ...place, x: Math.round(x), y: Math.round(y) });
  }
  return out;
}
// The map as the AI DM reads it in TABLE STATE (one short block).
export function placeLines(journal) {
  const places = cleanPlaces(journal?.places);
  if (!places.length) return "";
  return ("MAP (places the party has been, first visit first):\n" + places.map(place => "- " + place.name + " (" + place.kind + ")" + (place.line ? ": " + place.line : "")).join("\n")).slice(0, 600);
}

// ── Party stronghold: a keep or a tavern the party owns, bought and built up
// room by room with gold the players pool in its chest. Each room unlocks a
// perk: some are always on (a safe place to rest), others a player calls on
// from the journal once a session ("🏰 Calls on the stronghold: Barracks"),
// which wakes the AI DM to deliver it, like a faction's favor. A player gives
// gold with a story line ("🏰 gives 50 gp to the stronghold") that the host's
// phone applies like any inventory request: off their sheet, into the chest.
// The host names it, picks keep or tavern, and builds rooms the chest can pay
// for (claiming it comes first). The AI DM reads it in TABLE STATE; nothing
// here asks Claude for anything. Kept in the journal: { id, name, kind, chest,
// built: [room ids], upto (the newest gift already in the chest) }. ──
export const STRONGHOLD_KINDS = ["keep", "tavern"];
export const STRONGHOLD_ROOMS = {
  keep: [
    { id: "claim", name: "Claim the keep", cost: 200, perk: "Walls and a gate of your own: the party can rest here safely." },
    { id: "barracks", name: "Barracks", cost: 150, perk: "Two hired guards come along for one fight.", use: true },
    { id: "forge", name: "Forge", cost: 150, perk: "The smith mends and sharpens the party's gear before a dangerous job.", use: true },
    { id: "library", name: "Library", cost: 200, perk: "The DM gives a straight answer to one question about a place, a creature or a person.", use: true },
    { id: "watchtower", name: "Watchtower", cost: 250, perk: "Lookouts: nothing catches the party by surprise near home, and word of trouble comes early." },
    { id: "hall", name: "Great hall", cost: 300, perk: "A feast: someone the party invites comes to the table to talk.", use: true }
  ],
  tavern: [
    { id: "claim", name: "Buy the tavern", cost: 200, perk: "Rooms and a hearth of your own: the party can rest here safely." },
    { id: "common", name: "Common room", cost: 100, perk: "The regulars pass on one useful rumor.", use: true },
    { id: "kitchen", name: "Kitchen", cost: 150, perk: "A hearty send-off: the party sets out fed, rested and in good spirits.", use: true },
    { id: "cellar", name: "Smugglers' cellar", cost: 150, perk: "Something hard to find turns up, at a fair price.", use: true },
    { id: "stage", name: "Stage", cost: 200, perk: "Bards bring news, and someone the party wants to meet turns up.", use: true },
    { id: "rooms", name: "Guest rooms", cost: 250, perk: "Travelers talk: word of trouble reaches the party before it arrives." }
  ]
};
export const STRONGHOLD_CHEST_MAX = 99999;
const strongholdKind = value => STRONGHOLD_KINDS.includes(value) ? value : "keep";
export const strongholdIcon = kind => strongholdKind(kind) === "tavern" ? "🍺" : "🏰";
export function cleanStronghold(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const kind = strongholdKind(data.kind);
  const rooms = STRONGHOLD_ROOMS[kind];
  const built = rooms.map(room => room.id).filter(id => Array.isArray(data.built) && data.built.includes(id));
  // Nothing is built before the claim.
  const fair = built.includes("claim") ? built : [];
  return {
    id: journalId(data.id),
    name: journalText(data.name, 40) || (kind === "tavern" ? "The Tavern" : "The Keep"),
    kind,
    chest: Math.max(0, Math.min(STRONGHOLD_CHEST_MAX, Math.trunc(Number(data.chest) || 0))),
    built: fair,
    upto: Math.max(0, Math.trunc(Number(data.upto) || 0))
  };
}
// Every room with where it stands: built, open to build now (claimed first,
// and the chest can pay), or still too dear.
export function strongholdRooms(stronghold) {
  const hold = cleanStronghold(stronghold);
  if (!hold) return [];
  const claimed = hold.built.includes("claim");
  return STRONGHOLD_ROOMS[hold.kind].map(room => {
    const built = hold.built.includes(room.id);
    const allowed = !built && (room.id === "claim" ? !claimed : claimed);
    return { ...room, built, allowed, affordable: allowed && hold.chest >= room.cost };
  });
}
// Builds one room: { stronghold, error }.
export function buildRoom(stronghold, id) {
  const hold = cleanStronghold(stronghold);
  const room = strongholdRooms(hold).find(each => each.id === id);
  if (!hold || !room) return { stronghold: hold, error: "No such room." };
  if (room.built) return { stronghold: hold, error: room.name + " is already built." };
  if (!room.allowed) return { stronghold: hold, error: "Claim it first." };
  if (!room.affordable) return { stronghold: hold, error: room.name + " costs " + room.cost + " gp; the chest has " + hold.chest + " gp." };
  return { stronghold: { ...hold, chest: hold.chest - room.cost, built: [...hold.built, room.id] }, error: "" };
}
// Gifts the host's phone applied to sheets, into the chest once each:
// [{ id, gold }] with ids after the stronghold's upto.
export function addToChest(stronghold, gifts = []) {
  const hold = cleanStronghold(stronghold);
  if (!hold) return null;
  const fresh = (Array.isArray(gifts) ? gifts : []).filter(gift => Number(gift?.id) > hold.upto && Number(gift?.gold) > 0);
  if (!fresh.length) return hold;
  return { ...hold, chest: Math.min(STRONGHOLD_CHEST_MAX, hold.chest + fresh.reduce((sum, gift) => sum + Math.trunc(Number(gift.gold)), 0)),
    upto: Math.max(hold.upto, ...fresh.map(gift => Number(gift.id))) };
}
export const strongholdGift = gold => "🏰 gives " + Math.max(1, Math.trunc(Number(gold) || 0)) + " gp to the stronghold";
// The TV's line: "🏰 Ravenhold · 3 of 6 rooms · 120 gp in the chest".
export function strongholdLabel(stronghold) {
  const hold = cleanStronghold(stronghold);
  if (!hold) return "";
  const rooms = STRONGHOLD_ROOMS[hold.kind];
  return strongholdIcon(hold.kind) + " " + hold.name + " · " + (hold.built.includes("claim") ? hold.built.length + " of " + rooms.length + " rooms" : "not claimed yet")
    + " · " + hold.chest + " gp in the chest";
}
// The stronghold as the AI DM reads it in TABLE STATE.
export function strongholdLines(journal) {
  const hold = cleanStronghold(journal?.stronghold);
  if (!hold) return "";
  const rooms = strongholdRooms(hold);
  const built = rooms.filter(room => room.built);
  const next = rooms.find(room => room.allowed);
  return "STRONGHOLD (the party's own " + hold.kind + ", " + hold.name + "; the players build it with gold, never you): "
    + (hold.built.includes("claim") ? "built: " + built.map(room => room.name + " (" + room.perk + (room.use ? " Once a session, when a player calls on it." : "") + ")").join("; ") : "not claimed yet")
    + (next ? ". Next: " + next.name + " for " + next.cost + " gp" : "") + ". Chest: " + hold.chest + " gp.";
}
// Calling on a room's perk: a story post, once a session per room.
export const STRONGHOLD_MARK = "🏰 Calls on the stronghold: ";
export const strongholdPost = room => STRONGHOLD_MARK + journalText(room?.name, 40) + ": " + journalText(room?.perk, 120);
const STRONGHOLD_POST = /^🏰 Calls on the stronghold: (.{1,40}?): (.{1,120})$/u;
export function parseStrongholdUse(text) {
  const found = String(text ?? "").match(STRONGHOLD_POST);
  return found ? { room: found[1], perk: found[2] } : null;
}
export function sessionStrongholdUses(actions = [], names = []) {
  const counted = new Map();
  for (const action of [...(Array.isArray(actions) ? actions : [])].sort((a, b) => Number(a.id) - Number(b.id))) {
    const use = parseStrongholdUse(action?.text);
    if (!use) continue;
    const who = names.length ? names.find(name => sameName(name, action.name)) : action.name;
    const key = journalText(use.room, 200).toLowerCase();
    if (!who || counted.has(key)) continue;
    counted.set(key, { ...use, id: action.id, name: who, created: Number(action.created) || 0 });
  }
  return [...counted.values()];
}
export const strongholdUsed = (actions, roomName, names = []) => sessionStrongholdUses(actions, names).some(use => sameName(use.room, roomName));
// TABLE STATE's lines for calls on the stronghold, read like favors: one the
// AI DM hasn't read yet is due now (only while that room is built).
export function strongholdUseLines(actions = [], scenes = [], journal = null, names = [], after = null) {
  const uses = sessionStrongholdUses(actions, names);
  if (!uses.length) return "";
  const built = strongholdRooms(journal?.stronghold).filter(room => room.built && room.use);
  const open = use => built.some(room => sameName(room.name, use.room));
  const lastAt = Math.max(0, ...(Array.isArray(scenes) ? scenes : []).map(scene => Number(scene?.created) || 0));
  const read = Number(after) > 0 ? use => Number(use.id) <= Number(after) : use => use.created <= lastAt;
  const fresh = uses.filter(use => !read(use) && open(use));
  const older = uses.filter(read);
  return [
    ...fresh.map(use => "STRONGHOLD CALLED: " + use.name + " calls on the stronghold's " + use.room + " (" + use.perk + "). Deliver it in this narration."),
    ...(older.length ? ["STRONGHOLD ALREADY USED THIS SESSION: " + older.map(use => use.room).join("; ")] : [])
  ].join("\n");
}

// ── Plot twists: once a session, each player may slip the AI DM one secret
// twist from their phone ("🌀 Twist: the innkeeper is the cult's spy"). It's
// a story post the app hides from the story, the TV and every other prompt;
// only the AI DM reads it, in TABLE STATE, and works it into the story its
// own way. The first twist per character per session counts. No Claude call
// of its own and no database change. ──
export const TWIST_MARK = "🌀 Twist: ";
export const TWIST_CHARS = 160;
export const isTwistPost = text => String(text ?? "").startsWith(TWIST_MARK);
export const twistPost = text => TWIST_MARK + journalText(text, TWIST_CHARS);
// The twists that count this session: the first per character, oldest first.
// actions: the session's posts ({ id, name, text, created }).
export function sessionTwists(actions = [], names = []) {
  const counted = new Map();
  for (const action of [...(Array.isArray(actions) ? actions : [])].sort((a, b) => Number(a.id) - Number(b.id))) {
    if (!isTwistPost(action?.text)) continue;
    const who = names.length ? names.find(name => sameName(name, action.name)) : action.name;
    if (!who || counted.has(who)) continue;
    const text = journalText(String(action.text).slice(TWIST_MARK.length), TWIST_CHARS);
    if (text) counted.set(who, { id: action.id, name: who, text, created: Number(action.created) || 0 });
  }
  return [...counted.values()];
}
export const twistUsed = (actions, name, names = []) => sessionTwists(actions, names).some(twist => sameName(twist.name, name));
// TABLE STATE's twist lines: twists posted since the last DM update are new
// (work them in now or soon); older ones were already given.
export function twistLines(actions = [], scenes = [], names = []) {
  const twists = sessionTwists(actions, names);
  if (!twists.length) return "";
  const lastAt = Math.max(0, ...(Array.isArray(scenes) ? scenes : []).map(scene => Number(scene?.created) || 0));
  const fresh = twists.filter(twist => twist.created > lastAt);
  const older = twists.filter(twist => twist.created <= lastAt);
  return [
    ...(fresh.length ? ["PLOT TWISTS (secret, new; only you see these):", ...fresh.map(twist => "- from " + twist.name + "'s player: " + twist.text)] : []),
    ...(older.length ? ["PLOT TWISTS ALREADY GIVEN (keep them true once used): " + older.map(twist => twist.text).join("; ")] : [])
  ].join("\n");
}
// ── The nemesis: one recurring villain who escapes, remembers what the party
// did to them, whispers taunts and comes back stronger. Kept in the journal
// (players read it, so it holds only what the party knows): { name, note,
// grudges: [what the party did to them, newest last], escapes, beaten }.
// The AI DM names them, adds grudges and escapes; no extra Claude call. ──
export const NEMESIS_GRUDGES = 6;
export const NEMESIS_MARK = "🦹 ";
export function cleanNemesis(data) {
  const name = journalText(data?.name, 60);
  if (!name) return null;
  const grudges = (Array.isArray(data?.grudges) ? data.grudges : []).map(line => journalText(line, 120)).filter(Boolean).slice(-NEMESIS_GRUDGES);
  const escapes = Math.max(0, Math.min(9, Math.trunc(Number(data?.escapes) || 0)));
  return { name, note: journalText(data?.note, 200), grudges, escapes, beaten: data?.beaten === true };
}
// What a DM turn's nemesis fields do to the journal's nemesis. Returns
// { nemesis, changes }. A new name replaces a nemesis only once the old one
// is beaten (or there is none); an escape counts once per turn; beaten is
// final until the host retires them.
export function mergeNemesis(current, turn) {
  const now = cleanNemesis(current);
  const name = journalText(turn?.name, 60);
  const changes = [];
  if (!now && !name) return { nemesis: null, changes };
  let next = now ? { ...now, grudges: [...now.grudges] } : null;
  if (name && (!next || (next.beaten && !sameName(next.name, name)))) {
    next = { name, note: journalText(turn?.note, 200), grudges: [], escapes: 0, beaten: false };
    changes.push("New nemesis: " + name);
  } else if (name && next && !sameName(next.name, name)) {
    return { nemesis: next, changes };   // someone else named: the standing nemesis stays
  }
  if (!next) return { nemesis: null, changes };
  const note = journalText(turn?.note, 200);
  if (note && note !== next.note && !changes.length) { next.note = note; changes.push("Updated: " + next.name); }
  const grudge = journalText(turn?.grudge, 120);
  if (grudge && !next.grudges.some(line => line.toLowerCase() === grudge.toLowerCase())) {
    next.grudges = [...next.grudges, grudge].slice(-NEMESIS_GRUDGES);
    changes.push(next.name + " remembers: " + grudge);
  }
  if (turn?.escaped === true && turn?.beaten !== true && !next.beaten) { next.escapes = Math.min(9, next.escapes + 1); changes.push(next.name + " escaped (" + next.escapes + (next.escapes === 1 ? " time" : " times") + ")"); }
  if (turn?.beaten === true && !next.beaten) { next.beaten = true; changes.push(next.name + " is beaten for good"); }
  return { nemesis: cleanNemesis(next), changes };
}
// A taunt is ready when the nemesis is at large, no fight is on, and none of
// the table's latest updates is already one of their whispers.
export function nemesisTauntReady(journal, scenes = [], combat = null) {
  const nemesis = cleanNemesis(journal?.nemesis);
  if (!nemesis || nemesis.beaten || combat) return false;
  return !(Array.isArray(scenes) ? scenes : []).some(scene => String(sceneAudience(scene?.text)?.body ?? scene?.text ?? "").startsWith(NEMESIS_MARK));
}
// The whisper as posted: only the named character sees it.
export function nemesisTauntScene(nemesis, to, text) {
  const who = cleanNemesis(nemesis);
  const line = journalText(text, 240).replace(/^["“]|["”]$/g, "");
  if (!who || !to || !line) return "";
  return addressScene(NEMESIS_MARK + who.name + " whispers: “" + line + "”", [to]);
}
// The nemesis as the AI DM reads it in TABLE STATE.
export function nemesisLines(journal, tauntReady = false) {
  const nemesis = cleanNemesis(journal?.nemesis);
  if (!nemesis) return "";
  if (nemesis.beaten) return "NEMESIS: " + nemesis.name + " (beaten for good; pick no new nemesis until the story makes one).";
  return ["NEMESIS: " + nemesis.name + (nemesis.note ? ": " + nemesis.note : ""),
    "Escaped " + nemesis.escapes + (nemesis.escapes === 1 ? " time" : " times") + (nemesis.grudges.length ? ". Remembers: " + nemesis.grudges.join("; ") : "") + ".",
    tauntReady ? "Taunt ready: you may whisper one taunt this turn." : "No taunt this turn."].join("\n");
}
const sameName = (a, b) => journalText(a, 200).toLowerCase().replace(/^the\s+/, "") === journalText(b, 200).toLowerCase().replace(/^the\s+/, "");
// The AI DM's changes: a quest it names is added, or marked done (matched by
// name). Returns { journal, changed, changes: ["New quest: …", "Updated: …"] }:
// changed is true whenever anything differs (a note or place too); nothing is
// removed.
export function mergeJournal(journal, { quests = [], npcs = [], nemesis = null, clocks = [], factions = [], places = [] } = {}) {
  const before = JSON.stringify(cleanJournal(journal));
  const next = cleanJournal(journal);
  const changes = [];
  for (const entry of Array.isArray(quests) ? quests : []) {
    const title = journalText(entry?.title, 120);
    if (!title) continue;
    const found = next.quests.find(quest => sameName(quest.title, title));
    if (!found) {
      next.quests.push({ id: journalId(), title, note: journalText(entry?.note, 240), done: entry?.done === true });
      changes.push((entry?.done === true ? "Quest done: " : "New quest: ") + title);
    } else if (entry?.done === true && !found.done) {
      found.done = true;
      changes.push("Quest done: " + found.title);
    } else if (journalText(entry?.note, 240) && journalText(entry?.note, 240) !== found.note) {
      found.note = journalText(entry.note, 240);
      changes.push("Updated quest: " + found.title);
    }
  }
  for (const entry of Array.isArray(npcs) ? npcs : []) {
    const name = journalText(entry?.name, 60);
    if (!name) continue;
    const found = next.npcs.find(npc => sameName(npc.name, name));
    if (!found) {
      next.npcs.push({ id: journalId(), name, note: journalText(entry?.note, 200), where: journalText(entry?.where, 80) });
      changes.push("New NPC: " + name);
    } else {
      const note = journalText(entry?.note, 200) || found.note;
      const where = journalText(entry?.where, 80) || found.where;
      if (note !== found.note || where !== found.where) {
        Object.assign(found, { note, where });
        changes.push("Updated: " + found.name);
      }
    }
  }
  if (nemesis) {
    const after = mergeNemesis(next.nemesis, nemesis);
    if (after.nemesis) next.nemesis = after.nemesis;
    changes.push(...after.changes);
  }
  if (Array.isArray(clocks) && clocks.length) {
    const after = mergeClocks(next.clocks, clocks);
    next.clocks = after.clocks;
    changes.push(...after.changes);
  }
  if (Array.isArray(factions) && factions.length) {
    const after = mergeFactions(next.factions, factions);
    next.factions = after.factions;
    changes.push(...after.changes);
  }
  if (Array.isArray(places) && places.length) {
    const after = mergePlaces(next.places, places);
    next.places = after.places;
    changes.push(...after.changes);
  }
  const merged = cleanJournal(next);
  return { journal: merged, changed: JSON.stringify(merged) !== before, changes };
}
// The journal as Claude reads it (in the AI DM's table state), within max characters.
export function journalLines(journal, max = 1400, tauntReady = false) {
  const { quests, npcs } = cleanJournal(journal);
  const open = quests.filter(quest => !quest.done);
  const lines = [
    ...(skyLines(journal) ? [skyLines(journal)] : []),
    ...(nemesisLines(journal, tauntReady) ? nemesisLines(journal, tauntReady).split("\n") : []),
    ...(clockLines(journal) ? clockLines(journal).split("\n") : []),
    ...(factionLines(journal) ? factionLines(journal).split("\n") : []),
    ...(strongholdLines(journal) ? [strongholdLines(journal)] : []),
    ...(open.length ? ["QUESTS OPEN:", ...open.map(quest => "- " + quest.title + (quest.note ? ": " + quest.note : ""))] : []),
    ...(quests.some(quest => quest.done) ? ["QUESTS DONE: " + quests.filter(quest => quest.done).map(quest => quest.title).join("; ")] : []),
    ...(npcs.length ? ["NPCS MET:", ...npcs.map(npc => "- " + npc.name + (npc.note ? ": " + npc.note : "") + (npc.where ? " (" + npc.where + ")" : ""))] : []),
    ...(placeLines(journal) ? placeLines(journal).split("\n") : [])
  ];
  let text = "";
  for (const line of lines) {
    if ((text + line + "\n").length > max) break;
    text += line + "\n";
  }
  return text.trim();
}

// Read-aloud voices, best first. Browsers ship robotic voices alongside good
// ones: Edge's "Online (Natural)" and other neural voices, Apple's Premium,
// Enhanced and Siri voices, then Google's. English only; the local language
// variant (en-US, en-GB…) breaks ties, then the browser's default.
export function voiceScore(voice, lang = "en-US") {
  const name = String(voice?.name ?? "");
  if (!/^en/i.test(voice?.lang ?? "")) return -1;
  let score = 0;
  if (/natural|neural/i.test(name)) score += 100;
  else if (/premium/i.test(name)) score += 90;
  else if (/enhanced|siri/i.test(name)) score += 80;
  else if (/online/i.test(name)) score += 70;
  else if (/^google/i.test(name)) score += 50;
  // Novelty and old robotic voices (Apple's sound-effect voices, the Eloquence
  // set, eSpeak) never lead, whatever else they match.
  if (/compact|espeak|eloquence|novelty|whisper|zarvox|bells|bubbles|cellos|trinoids|organ|bad news|good news|jester|superstar|boing|albert|bahh|wobble|fred|junior|kathy|ralph|princess|hysterical|deranged|grandma|grandpa|eddy|flo\b|reed|rocko|sandy|shelley/i.test(name)) score -= 60;
  // Apple's and Windows' ordinary voices that still sound human.
  else if (score < 50 && /^(?:microsoft )?(samantha|daniel|karen|moira|tessa|serena|ava|allison|susan|tom|nicky|aaron|alex|rishi|zira|aria|jenny|guy|libby|sonia|ryan|hazel|mark)\b/i.test(name)) score += 30;
  if (String(voice.lang).toLowerCase() === String(lang).toLowerCase()) score += 5;
  if (voice.localService === false) score += 2; // cloud voices are the newer, smoother ones
  if (voice.default) score += 1;
  return score;
}
export function rankVoices(voices, lang = "en-US") {
  return [...(voices ?? [])].map(voice => [voice, voiceScore(voice, lang)]).filter(([, score]) => score >= 0)
    .sort((a, b) => b[1] - a[1] || String(a[0].name).localeCompare(String(b[0].name))).map(([voice]) => voice);
}

// Action pop-ups: the moments worth a card on everyone's phone, read from a
// story line the app posted for a character (a potion, healing, an item, a
// rage, a feature, a condition, a death save, a critical hit, a natural 20
// or 1). Returns { text, tone } (tone: "up", "item", "power", "down",
// "status", "gold") or null for everything else (plain attacks, rolls,
// turn ends, what a player typed).
export function actionPop(name, text) {
  const who = String(name ?? "").trim();
  const raw = String(text ?? "").trim();
  if (!who || !raw) return null;
  let match;
  if ((match = raw.match(/^💚 regains (\d+) HP \((.+)\)$/u))) {
    const potion = /potion|elixir|draught|tonic/i.test(match[2]);
    return { text: (potion ? "🧪 " + who + " drinks " + match[2] + ": +" : "💚 " + who + " regains ") + match[1] + " HP" + (potion ? "" : " (" + match[2] + ")"), tone: "up" };
  }
  if ((match = raw.match(/^💚 heals (.+?) for (\d+) HP \((.+)\)$/u))) return { text: "💚 " + who + " heals " + match[1] + " for " + match[2] + " HP (" + match[3] + ")", tone: "up" };
  if ((match = campShown(raw).match(/^🎒 uses (.+)$/u))) return { text: (/potion|elixir|draught|tonic/i.test(match[1]) ? "🧪 " : "🎒 ") + who + " uses " + match[1], tone: "item" };
  if ((match = raw.match(/^🎒 gives (.+?) to (.+)$/u))) return { text: "🤝 " + who + " gives " + match[1] + " to " + match[2], tone: "item" };
  if ((match = raw.match(/^🎒 found (.+?)(?::.*)?$/u))) return { text: "🎁 " + who + " found " + match[1], tone: "gold" };
  if ((match = raw.match(/^💰 buys (.+)$/u))) return { text: "💰 " + who + " buys " + match[1], tone: "gold" };
  if ((match = raw.match(/^🏰 gives (\d+) gp to the stronghold$/u))) return { text: "🏰 " + who + " puts " + match[1] + " gp in the stronghold's chest", tone: "gold" };
  if ((match = raw.match(/^🏰 Calls on the stronghold: (.+?): /u))) return { text: "🏰 " + who + " calls on the " + match[1], tone: "gold" };
  if (parseCampPost(raw)) return { text: "🏕️ " + who + " " + campDeed(raw), tone: "gold" };
  if ((match = raw.match(/^🍺 wins (\d+) gp at (.+?)(?: · game \S+)?$/u))) return { text: "🍺 " + who + " wins " + match[1] + " gp at " + match[2] + "!", tone: "gold" };
  if (/^😤 starts raging/u.test(raw)) return { text: "😤 " + who + " flies into a rage!", tone: "power" };
  if (/^😤 ends the rage/u.test(raw)) return { text: "😮‍💨 " + who + "'s rage ends", tone: "status" };
  if (/^⚡ uses Action Surge/u.test(raw)) return { text: "⚡ " + who + " surges: one more action!", tone: "power" };
  if ((match = raw.match(/^✨ uses (.+?)(?: \(.*\))?$/u))) return { text: "✨ " + who + " uses " + match[1], tone: "power" };
  if (/^🧠 loses concentration/u.test(raw)) return { text: "🧠 " + who + " loses concentration: the spell ends", tone: "down" };
  if (/^🧠 keeps concentrating/u.test(raw)) return { text: "🧠 " + who + " holds the spell", tone: "status" };
  if ((match = raw.match(/^💀 death save (\d+): (.+)$/u))) return { text: "💀 " + who + " death save: " + match[1] + " · " + match[2], tone: Number(match[1]) >= 10 ? "status" : "down" };
  if (/^🛌 takes a long rest/u.test(raw)) return { text: "🛌 " + who + " takes a long rest", tone: "up" };
  if ((match = raw.match(/^is no longer (.+?)\s*$/u))) return { text: "✅ " + who + " is no longer " + match[1], tone: "up" };
  if ((match = raw.match(/^is ([A-Z][A-Za-z]+)\b/u))) return { text: "⚠️ " + who + " is " + match[1], tone: "status" };
  const moment = boardMoment(name, raw);
  if (moment?.kind === "hit" && / lands a critical hit /.test(moment.text)) return { text: "💥 " + who + moment.text.slice(moment.who.length) + "!", tone: "power" };
  if (moment?.kind === "roll" && moment.natural === 20) return { text: "🌟 Natural 20! " + who + " · " + moment.text, tone: "gold" };
  if (moment?.kind === "roll" && moment.natural === 1) return { text: "🙈 Natural 1… " + who + " · " + moment.text, tone: "down" };
  return null;
}

// Fight pop-ups: who changed between Healthy, Bloodied and Down since the
// last snapshot. before/after: { combat, hp } (combat.enemies carry a public
// status; hp is the party's records by name). Only while a fight is on, and
// only for someone in both snapshots, so joining or a new fight never fires.
// Returns [{ key, who, kind: "enemy"|"pc", from, to, text, tone }], where
// tone is "down", "bloodied" or "up".
export function statusChanges(before, after, party = []) {
  if (!before?.combat || !after?.combat) return [];
  const changes = [];
  const was = new Map((before.combat.enemies ?? []).map(enemy => [enemy.id, enemy.status]));
  const enemies = after.combat.enemies ?? [];
  const left = enemies.filter(enemy => enemy.status !== "down").length;
  for (const enemy of enemies) {
    const from = was.get(enemy.id);
    const to = enemy.status;
    if (!from || from === to) continue;
    const text = to === "down" ? "💀 " + enemy.name + (left ? " falls!" : " falls: that's the last of them!")
      : to === "bloodied" ? "🩸 " + enemy.name + (from === "down" ? " is back up, Bloodied" : " is Bloodied")
      : "⚠️ " + enemy.name + (from === "down" ? " is back up!" : " looks Healthy again");
    changes.push({ key: "en:" + enemy.id, who: enemy.name, kind: "enemy", from, to, text, tone: to === "down" ? "down" : to === "bloodied" ? "bloodied" : "up" });
  }
  for (const name of party) {
    const old = before.hp?.[name];
    const now = after.hp?.[name];
    if (!old || !now) continue;
    const from = partyHpStatus(old);
    const to = partyHpStatus(now);
    if (from === to) continue;
    const short = name.replace(/^The /, "the ");
    const text = to === "down" ? "💀 " + name + " is down! Death saves on their turn"
      : to === "bloodied" ? (from === "down" ? "💚 " + name + " is back up, Bloodied" : "🩸 " + name + " is Bloodied")
      : "💚 " + name + (from === "down" ? " is back on their feet" : " is Healthy again");
    changes.push({ key: "pc:" + name, who: short, kind: "pc", from, to, text, tone: to === "down" ? "down" : to === "bloodied" && from !== "down" ? "bloodied" : "up" });
  }
  return changes;
}

// Speech in short pieces: Chrome stops reading an utterance after about 15
// seconds, so a long update is cut into sentences (a very long sentence at a
// comma or space), each under max characters, keeping who's speaking.
export function speechChunks(text, max = 180) {
  const chunks = [];
  // Quoted lines carry who says them (cast.js), so each NPC keeps a voice.
  for (const part of castParts(text)) {
    const chunk = piece => part.quoted ? { text: piece, quoted: true, speaker: part.speaker } : { text: piece, quoted: false };
    let piece = "";
    for (const sentence of part.text.match(/[^.!?…]+[.!?…]+["'”’)]*\s*|[^.!?…]+$/gu) ?? [part.text]) {
      let rest = sentence.trim();
      while (rest.length > max) {
        const cut = Math.max(rest.lastIndexOf(", ", max), rest.lastIndexOf(" ", max));
        const at = cut > max / 3 ? cut + 1 : max;
        if (piece) { chunks.push(chunk(piece)); piece = ""; }
        chunks.push(chunk(rest.slice(0, at).trim()));
        rest = rest.slice(at).trim();
      }
      if (!rest) continue;
      if (piece && piece.length + 1 + rest.length > max) { chunks.push(chunk(piece)); piece = rest; }
      else piece = piece ? piece + " " + rest : rest;
    }
    if (piece) chunks.push(chunk(piece));
  }
  return chunks;
}

// Spotlight (AI DM): who at the table has done little lately. posts: the
// newest player posts, oldest first, each { name, declared } (declared: the
// character tried something, as opposed to the app's own roll and damage
// lines). Only says something once there's enough to go on.
export function spotlightLine(present = [], posts = [], window = 15) {
  const recent = posts.filter(post => post.declared).slice(-window);
  if (recent.length < 6 || present.length < 2) return "";
  const counts = new Map(present.map(name => [name, 0]));
  for (const post of recent) if (counts.has(post.name)) counts.set(post.name, counts.get(post.name) + 1);
  const quiet = [...counts].filter(([, count]) => count <= 1).map(([name]) => name);
  if (!quiet.length || quiet.length === present.length) return "";
  return "SPOTLIGHT: " + quiet.join(" and ") + (quiet.length > 1 ? " have" : " has") + " done little lately. When it fits the story, give "
    + "them a hook, a question, or a moment that suits their sheet, without pushing anyone aside.";
}

// The TV board's mood: a tint for the scene, from the words of the latest
// update (a fight is always "combat"). Checked in this order, so the first
// kind of place mentioned wins.
const MOODS = [
  ["cold", /\b(ice|icy|frost\w*|frozen|snow\w*|cold|chill\w*|mirror\w*|glass|crystal\w*|moonlit|pale)\b/i],
  ["fire", /\b(fire|flame\w*|blaze|burning|ember\w*|forge|lava|inferno|smoke)\b/i],
  ["warm", /\b(tavern|inn|hearth|feast|candle\w*|lantern\w*|casino|market|festival|torch\w*)\b/i],
  ["wild", /\b(forest|woods?|grove|jungle|meadow|swamp|marsh|vines?|garden)\b/i],
  ["sea", /\b(sea|ocean|ship|harbou?r|dock\w*|waves?|river|lake|tide|storm)\b/i],
  ["dark", /\b(cave\w*|tunnel\w*|crypt\w*|tomb\w*|dungeon\w*|sewer\w*|shadow\w*|darkness|catacomb\w*|undead)\b/i]
];
export function sceneMood(text, combat = false) {
  if (combat) return "combat";
  return MOODS.find(([, words]) => words.test(String(text ?? "")))?.[0] ?? "calm";
}

// Tonight's stats from the story lines: per character, damage dealt (their
// hits), damage taken, hits, crits, d20s rolled (checks, saves, attack rolls
// shared from the dice tray, death saves) with natural 20s and 1s. Then a few
// awards, each to one character, for the table to cheer.
const d20Label = label => /\b(save|check|initiative|attack|to hit)\b|\((DC|AC) \d+\)/i.test(label)
  || SKILLS.some(([skill]) => new RegExp("^" + skill + "\\b", "i").test(String(label).trim()));
export function sessionStats(actions = [], names = []) {
  const stats = new Map(names.map(name => [name, { name, dealt: 0, taken: 0, hits: 0, crits: 0, d20: [], nat20: 0, nat1: 0, healed: 0, biggest: 0, votes: 0 }]));
  // Inspiration votes ("⭐ Vote: Mira · vote 41"): the newest ballot per voter
  // per vote counts for the one voted for (never for yourself).
  const ballots = new Map();
  for (const { name, text } of actions) {
    const entry = stats.get(name);
    if (!entry) continue;
    const raw = String(text ?? "");
    const ballot = raw.match(/^⭐ Vote: (.+) · vote (\S+)$/u);
    if (ballot) { ballots.set(ballot[2] + "\u0001" + name, ballot[1]); continue; }
    const hit = raw.match(/^🎯 hit .+? for (\d+) damage/u);
    // The attack card marks a crit ", critical"; typed hit reports say "critical hit".
    if (hit) { entry.dealt += Number(hit[1]); entry.hits++; entry.biggest = Math.max(entry.biggest, Number(hit[1])); if (/\bcritical\b/i.test(raw)) entry.crits++; continue; }
    // Healing someone else ("💚 heals Logan for 7 HP (Cure Wounds)"); a character's own regain isn't medic work.
    const healed = raw.match(/^💚 heals .+? for (\d+) HP/u);
    if (healed) { entry.healed += Number(healed[1]); continue; }
    const hurt = raw.match(/^🩸 takes (\d+)(?: more)? damage/u);
    if (hurt) { entry.taken += Number(hurt[1]); continue; }
    // A d20 from the app's dice ("(d20: 15 + 10)"), a death save, or one rolled
    // on real dice ("(table dice: 15 + 10)"), which says only the die's face: it
    // counts when the roll is a d20 roll (a skill, save, check, attack or initiative).
    const table = raw.match(/^🎲 (.+?): -?\d+ \(table dice: (\d+)/u);
    const natural = raw.match(/^🎲 .*?\(d20: (\d+)/u)?.[1] ?? raw.match(/^💀 death save (\d+)/u)?.[1]
      ?? (table && d20Label(table[1]) && Number(table[2]) <= 20 ? table[2] : undefined);
    if (natural) {
      const value = Number(natural);
      entry.d20.push(value);
      if (value === 20) entry.nat20++;
      if (value === 1) entry.nat1++;
    }
  }
  for (const [key, target] of ballots) {
    const voter = key.split("\u0001")[1];
    const entry = [...stats.values()].find(row => String(row.name).replace(/^The /, "").trim().toLowerCase().toLowerCase() === String(target).replace(/^The /, "").trim().toLowerCase());
    if (entry && entry.name !== voter) entry.votes++;
  }
  const rows = [...stats.values()].map(entry => ({ ...entry, rolls: entry.d20.length, average: entry.d20.length ? Math.round(entry.d20.reduce((a, b) => a + b, 0) / entry.d20.length * 10) / 10 : null }));
  const best = (score, minimum = 1) => {
    // Highest score; on a tie, the first in party order (the sort is stable).
    return rows.filter(row => score(row) >= minimum).sort((a, b) => score(b) - score(a))[0] ?? null;
  };
  const short = name => String(name).replace(/^The /, "");
  // Most valuable player: damage dealt and healing done count in full, damage
  // soaked for the party counts half, and the dice's best moments add a bonus.
  const mvp = row => row.dealt + row.healed + Math.round(row.taken / 2) + 5 * row.crits + 5 * row.nat20;
  const mvpWhy = row => [row.dealt && row.dealt + " dealt", row.healed && row.healed + " healed", row.taken && row.taken + " taken", row.nat20 && row.nat20 + " nat 20" + (row.nat20 > 1 ? "s" : "")].filter(Boolean).join(", ");
  // Worst luck: the lowest d20 average over three or more rolls, if it's below the die's 10.5.
  const unlucky = rows.filter(row => row.rolls >= 3 && row.average < 10.5).sort((a, b) => a.average - b.average)[0] ?? null;
  const awards = [
    ["🌟 MVP", best(mvp), mvpWhy],
    ["⚔️ Heavy Hitter", best(row => row.dealt), row => row.dealt + " damage dealt"],
    ["💥 Biggest Hit", best(row => row.biggest), row => row.biggest + " damage in one blow"],
    ["🍀 Lucky Dice", best(row => row.nat20), row => row.nat20 + " natural 20" + (row.nat20 > 1 ? "s" : "")],
    ["🎯 Crit Machine", best(row => row.crits), row => row.crits + " critical hit" + (row.crits > 1 ? "s" : "")],
    ["🛡️ Iron Wall", best(row => row.taken), row => row.taken + " damage taken"],
    ["🔥 Hot Hand", best(row => row.rolls >= 3 ? row.average : 0, 1), row => "averaged " + row.average + " on the d20"],
    ["🩹 Field Medic", best(row => row.healed), row => row.healed + " HP healed"],
    ["⭐ Fan Favorite", best(row => row.votes), row => row.votes + " Inspiration vote" + (row.votes > 1 ? "s" : "")],
    ["💀 Cursed Dice", best(row => row.nat1), row => row.nat1 + " natural 1" + (row.nat1 > 1 ? "s" : "")],
    ["😬 Worst Luck", unlucky, row => "averaged " + row.average + " on the d20"]
  ].filter(([, winner]) => winner).map(([title, winner, why]) => ({ title, name: winner.name, text: title + ": " + short(winner.name) + " (" + why(winner) + ")" }));
  return { rows: rows.map(({ d20, ...row }) => row), awards };
}

// ── Inventory and gold, kept on the character's sheet as lines the app
// already understands: "any | 🎒 Potion of Healing — Action: drink…" for an
// item and "any | 💰 Gold — 38 gp" for coins. Players ask with a story line
// ("🎒 uses Potion of Healing", "💰 buys Rope for 1 gp"); the host's phone
// applies it to the sheets. ──
const ITEM_LINE = /^any \| 🎒 (.+?)(?: — (.*))?$/u;
// The gold line also carries the newest request already applied to this
// character ("· #123"), saved with the change itself, so a request is applied
// once even from two of the host's devices or after a reload.
const GOLD_LINE = /^any \| 💰 Gold — (\d+) gp(?: · #(\d+))?$/u;
export const SHEET_LIMIT = 5000; // what the local party endpoint and dnd_clean_party keep
const sheetLines = moves => String(moves ?? "").split("\n").map(line => line.trim()).filter(Boolean);
export function readInventory(moves) {
  const lines = sheetLines(moves);
  const goldLine = lines.map(line => line.match(GOLD_LINE)).find(Boolean);
  const gold = Number(goldLine?.[1] ?? 0);
  const items = lines.map(line => line.match(ITEM_LINE)).filter(Boolean).map(match => ({ name: match[1].trim(), detail: (match[2] ?? "").trim() }));
  return { gold, items, upto: Number(goldLine?.[2] ?? 0) };
}
const cleanItem = text => String(text ?? "").replace(/[\n|]/g, " ").replace(/ — /g, " - ").replace(/\s+/g, " ").trim().slice(0, 60);
export function setGold(moves, gold, upto = readInventory(moves).upto) {
  const lines = sheetLines(moves).filter(line => !GOLD_LINE.test(line));
  const amount = Math.max(0, Math.min(999999, Math.round(Number(gold) || 0)));
  const mark = Math.max(0, Math.round(Number(upto) || 0));
  return [...lines, ...(amount || mark ? ["any | 💰 Gold — " + amount + " gp" + (mark ? " · #" + mark : "")] : [])].join("\n");
}
export function addItem(moves, name, detail = "") {
  const item = cleanItem(name);
  if (!item) return String(moves ?? "");
  const about = String(detail ?? "").replace(/[\n|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
  return [...sheetLines(moves), "any | 🎒 " + item + (about ? " — " + about : "")].join("\n");
}
// Removes one item by name (any case); returns null when it isn't there.
export function takeItem(moves, name) {
  const lines = sheetLines(moves);
  const at = lines.findIndex(line => line.match(ITEM_LINE)?.[1].trim().toLowerCase() === cleanItem(name).toLowerCase());
  if (at < 0) return null;
  return { moves: lines.filter((_, index) => index !== at).join("\n"), detail: (lines[at].match(ITEM_LINE)[2] ?? "").trim() };
}
// Coins from loot ("38 gold pieces", "120 gp") go to gold, not the item list.
export const coinAmount = item => Number(String(item ?? "").match(/^(\d[\d,]*)\s*(?:gp|gold(?: pieces?| coins?)?)$/i)?.[1].replace(/,/g, "") ?? 0);
// A player's inventory request, from their story line.
// ── Side quests between game nights: the one line a finished quest posts
// under the character ("📜 Side quest (The Drowned Bell): Roan … Lead: …
// 🎁 25 gp + Tarnished Compass"), at most 300 characters. The 🎁 part is an
// inventory request like 💰 and 🎒 lines, so the host's phone puts it on the
// sheet once. The AI DM reads the rest (and the autopilot doesn't count it as
// acting at the table).
export const SIDE_QUEST_MARK = "📜 ";
export const SIDE_QUEST_GOLD_MAX = 50;
export function sideQuestLine(title, outcome) {
  const clean = (value, max) => String(value ?? "").replace(/🎁/gu, "").replace(/\s+/g, " ").trim().slice(0, max);
  const cut = (text, room) => text.length <= room ? text : text.slice(0, Math.max(0, room - 1)).replace(/\s+\S*$/, "") + "…";
  const gold = Math.min(SIDE_QUEST_GOLD_MAX, Math.max(0, Math.round(Number(outcome?.gold) || 0)));
  const item = clean(outcome?.item, 40).replace(/ \+ /g, " and ");
  const reward = [gold ? gold + " gp" : "", item].filter(Boolean).join(" + ");
  const head = SIDE_QUEST_MARK + "Side quest" + (clean(title, 50) ? " (" + clean(title, 50) + ")" : "") + ": ";
  const tail = reward ? " 🎁 " + reward : "";
  const room = 300 - head.length - tail.length;
  const ending = clean(outcome?.ending, 300) || "Back from a side quest.";
  const lead = clean(outcome?.lead, 240);
  const body = lead && ending.length + lead.length + 7 <= room ? ending + " Lead: " + lead : cut(ending, room);
  return head + body + tail;
}
// The 🎁 part read back: { gold, item }.
export function sideQuestReward(text) {
  let gold = 0;
  let item = "";
  for (const part of String(text ?? "").split(" + ")) {
    const coins = part.trim().match(/^(\d+) gp$/);
    if (coins) gold = Math.min(SIDE_QUEST_GOLD_MAX, Number(coins[1]));
    else if (!item && part.trim()) item = part.trim().slice(0, 40);
  }
  return { gold, item };
}
export function inventoryRequest(text) {
  const raw = String(text ?? "");
  let match;
  if ((match = raw.match(/^🎒 uses (.+)$/u))) return { kind: "use", item: match[1].replace(TRAINING_TAG, "").trim() };
  if ((match = raw.match(/^🎒 drops (.+)$/u))) return { kind: "drop", item: match[1].trim() };
  if ((match = raw.match(/^🎒 gives (.+) to (.+)$/u))) return { kind: "give", item: match[1].trim(), to: match[2].trim() };
  if ((match = raw.match(/^💰 buys (.+) for (\d+) gp$/u))) return { kind: "buy", item: match[1].trim(), gold: Number(match[2]) };
  if ((match = raw.match(/^💰 sells (.+) for (\d+) gp$/u))) return { kind: "sell", item: match[1].trim(), gold: Number(match[2]) };
  if ((match = raw.match(/^💰 (pays|gets) (\d+) gp$/u))) return { kind: match[1] === "pays" ? "pay" : "get", gold: Number(match[2]) };
  if ((match = raw.match(/^📜 .* 🎁 (.+)$/u))) return { kind: "sidequest", ...sideQuestReward(match[1]) };
  if ((match = raw.match(/^🏰 gives (\d+) gp to the stronghold$/u))) return { kind: "stronghold", gold: Number(match[1]) };
  // A tavern game's last call (gamenight.js tavernSettle).
  // An evening at camp that changes the sheet (campPost below).
  const camp = parseCampPost(raw);
  if (camp?.act === "train") return { kind: "camp", act: "train", skill: camp.skill, camp: camp.camp };
  if (camp?.act === "shop") return { kind: "camp", act: "shop", items: camp.items, camp: camp.camp };
  if ((match = raw.match(/^🍺 (wins|loses) (\d+) gp at (.+?)(?: · game (\S+))?$/u))) return { kind: "wager", gold: (match[1] === "wins" ? 1 : -1) * Number(match[2]), game: match[3].trim(), ...(match[4] ? { round: match[4] } : {}) };
  return null;
}
// A tavern game's gold line that repeats one already posted for the same
// character and game (two screens called last call at once): the earlier
// line pays, this one doesn't. `actions` is the story [{ id, name, text }].
export function wagerRepeat(actions, action) {
  const request = inventoryRequest(action?.text);
  if (request?.kind !== "wager" || !request.round) return false;
  return (actions ?? []).some(other => Number(other.id) < Number(action.id) && other.name === action.name
    && inventoryRequest(other.text)?.kind === "wager" && inventoryRequest(other.text).round === request.round);
}
// Applies one request from `who` (a party member's name) to the party's
// sheets: [{ name, role, moves }]. Returns { party, note } with a note for the
// host's log, or { party: null, note } when it can't be done (no such item,
// not enough gold).
// With `id` (the request's story line id), a request this character's sheet
// has already recorded is skipped (`skipped`), and the result records it; a
// refused one is recorded too (`refused`), so it isn't tried again. A change
// that would push a sheet past SHEET_LIMIT is refused, leaving gold and items
// as they were.
export function applyInventory(party, who, request, id = 0) {
  const me0 = party.find(member => member.name === who);
  if (!me0 || !request) return { party: null, note: "" };
  if (id && readInventory(me0.moves).upto >= id) return { party: null, note: "", skipped: true };
  const result = changeInventory(party, who, request);
  const mark = moves => id ? setGold(moves, readInventory(moves).gold, id) : moves;
  if (result.party && result.party.some(member => String(member.moves ?? "").length > SHEET_LIMIT)) {
    result.party = null;
    result.note = String(who).replace(/^The /, "") + ": a sheet is full, so that didn't go through.";
  }
  if (result.party) return { party: result.party.map(member => member.name === who ? { ...member, moves: mark(member.moves) } : member), note: result.note };
  return { party: id ? party.map(member => member.name === who ? { ...member, moves: mark(member.moves) } : { ...member }) : null, note: result.note, refused: true };
}
function changeInventory(party, who, request) {
  const next = party.map(member => ({ ...member }));
  const me = next.find(member => member.name === who);
  const short = name => String(name).replace(/^The /, "");
  const gold = readInventory(me.moves).gold;
  if (request.kind === "use" || request.kind === "drop") {
    const taken = takeItem(me.moves, request.item);
    if (!taken) return { party: null, note: short(who) + " has no " + request.item + "." };
    me.moves = taken.moves;
    return { party: next, note: short(who) + (request.kind === "use" ? " used " : " dropped ") + request.item + "." };
  }
  if (request.kind === "give") {
    const to = next.find(member => member.name.toLowerCase() === request.to.toLowerCase() || short(member.name).toLowerCase() === request.to.toLowerCase());
    const taken = takeItem(me.moves, request.item);
    if (!to || to === me || !taken) return { party: null, note: short(who) + " couldn't give " + request.item + "." };
    me.moves = taken.moves;
    to.moves = addItem(to.moves, request.item, taken.detail);
    return { party: next, note: short(who) + " gave " + request.item + " to " + short(to.name) + "." };
  }
  if (request.kind === "wager") {
    // A lost bet takes what's left when the stake was spent since.
    const change = request.gold >= 0 ? request.gold : -Math.min(gold, -request.gold);
    me.moves = setGold(me.moves, gold + change);
    return { party: next, note: short(who) + (change >= 0 ? " won " + change : " lost " + -change) + " gp at " + request.game + "." };
  }
  if (request.kind === "camp") {
    if (request.act === "train") {
      if (!request.skill) return { party: next, note: "" };
      if (trainedSkills(me.moves).some(skill => skill.toLowerCase() === request.skill.toLowerCase())) return { party: null, note: short(who) + " already has a training die for " + request.skill + "." };
      me.moves = addItem(me.moves, TRAINING_ITEM + request.skill, "Add 1d4 to one " + request.skill + " roll, then it's used up.");
      return { party: next, note: short(who) + " trained " + request.skill + "." };
    }
    // The prices are the trader's own, whatever the post says.
    const goods = (request.items ?? []).map(name => CAMP_GOODS.find(good => sameName(good.name, name)));
    if (!goods.length) return { party: next, note: "" };
    const cost = goods.reduce((sum, good) => sum + (good?.gold ?? 0), 0);
    if (goods.some(good => !good)) return { party: null, note: short(who) + " asked the trader for something not on the cart." };
    if (cost > gold) return { party: null, note: short(who) + " can't afford " + joinWords(goods.map(good => good.name)) + " (" + cost + " gp, has " + gold + ")." };
    me.moves = goods.reduce((moves, good) => addItem(moves, good.name, good.detail), setGold(me.moves, gold - cost));
    return { party: next, note: short(who) + " bought " + joinWords(goods.map(good => good.name)) + " for " + cost + " gp." };
  }
  if (request.kind === "sidequest") {
    me.moves = setGold(me.moves, gold + request.gold);
    if (request.item) me.moves = addItem(me.moves, request.item);
    return { party: next, note: short(who) + " brought back " + [request.gold ? request.gold + " gp" : "", request.item].filter(Boolean).join(" and ") + " from a side quest." };
  }
  if (request.kind === "buy") {
    if (request.gold > gold) return { party: null, note: short(who) + " can't afford " + request.item + " (" + request.gold + " gp, has " + gold + ")." };
    me.moves = addItem(setGold(me.moves, gold - request.gold), request.item);
    return { party: next, note: short(who) + " bought " + request.item + " for " + request.gold + " gp." };
  }
  if (request.kind === "sell") {
    const taken = takeItem(me.moves, request.item);
    if (!taken) return { party: null, note: short(who) + " has no " + request.item + " to sell." };
    me.moves = setGold(taken.moves, gold + request.gold);
    return { party: next, note: short(who) + " sold " + request.item + " for " + request.gold + " gp." };
  }
  if (request.kind === "stronghold") {
    if (request.gold < 1) return { party: null, note: "" };
    if (request.gold > gold) return { party: null, note: short(who) + " doesn't have " + request.gold + " gp for the stronghold." };
    me.moves = setGold(me.moves, gold - request.gold);
    return { party: next, note: short(who) + " put " + request.gold + " gp in the stronghold's chest." };
  }
  if (request.kind === "pay") {
    if (request.gold > gold) return { party: null, note: short(who) + " doesn't have " + request.gold + " gp." };
    me.moves = setGold(me.moves, gold - request.gold);
    return { party: next, note: short(who) + " paid " + request.gold + " gp." };
  }
  me.moves = setGold(me.moves, gold + request.gold);
  return { party: next, note: short(who) + " got " + request.gold + " gp." };
}

// ── Camp between sessions ────────────────────────────────────────────────
// At the end of a night the host makes camp ("🏕️ Camp: The Old Mill. Two
// evenings by the fire: spend them on your phone."), and until the next game
// every character has CAMP_EVENINGS evenings to spend from their phone: rest
// (a long rest and a few temporary HP), train (a one-use +1d4 for one skill),
// buy from a passing trader, or chase a rumor from the journal with a skill
// roll. Each evening is one story post tagged with the camp's update id, and
// the first two per character count. The TV shows the camp and what everyone
// is doing, so next time opens on it. When the host breaks camp ("🌅 Camp
// breaks at …"), the AI DM reads what everyone did and which rumors to pay
// off (campLines, in TABLE STATE). The host's phone puts training and
// purchases on the sheets like any inventory request. No Claude call of its
// own and no database change; the AI DM takes no turn for these posts. ──
export const CAMP_OPEN = "🏕️ Camp: ";
const CAMP_REST = ". Two evenings by the fire: spend them on your phone.";
export const CAMP_BREAK = "🌅 Camp breaks at ";
export const CAMP_MARK = "🏕️ At camp: ";
export const CAMP_EVENINGS = 2;
export const TRAINING_ITEM = "Training die: ";
export const CAMP_BUY_MAX = 4;
// The trader's cart: ordinary adventuring gear at the free rules' prices.
export const CAMP_GOODS = [
  { name: "Potion of Healing", gold: 50, detail: "Action: drink it or give it to someone next to you. 2d4+2 HP back." },
  { name: "Healer's Kit", gold: 5, detail: "Ten uses: steady someone at 0 HP without a roll." },
  { name: "Lantern", gold: 5, detail: "Bright light 30 ft, dim light 30 ft more. Rain doesn't put it out." },
  { name: "Bundle of Torches", gold: 1, detail: "Ten torches: bright light 20 ft, dim light 20 ft more, an hour each." },
  { name: "Rope", gold: 1, detail: "50 ft of hemp rope." },
  { name: "Antitoxin", gold: 50, detail: "Advantage on saves against poison for 1 hour." },
  { name: "Holy Water", gold: 25, detail: "Throw it 20 ft: 2d6 radiant damage to a fiend or an undead." },
  { name: "Flask of Oil", gold: 1, detail: "Splash it on something and it burns: 5 more fire damage." },
  { name: "Caltrops", gold: 1, detail: "Cover a 5-ft square: whoever walks in makes a DC 15 Dexterity save or stops, with 1 damage." },
  { name: "Crowbar", gold: 2, detail: "Advantage on Strength checks where leverage helps." }
];
// The healing potion is always there; the rest of the cart changes by camp.
export function campGoods(camp) {
  const [first, ...rest] = CAMP_GOODS;
  const start = Math.abs(Math.trunc(Number(camp) || 0)) % rest.length;
  return [first, ...[0, 1, 2, 3, 4].map(step => rest[(start + step * 2) % rest.length])];
}
// How a character goes after a rumor, each with its own skill.
export const CAMP_ASKS = [
  { skill: "Persuasion", ability: "CHA", label: "Make friends" },
  { skill: "Investigation", ability: "INT", label: "Follow the paper" },
  { skill: "Perception", ability: "WIS", label: "Listen in" }
];
export const RUMOR_WORDS = { solid: "a solid lead", half: "half the story", shaky: "hard to say if it's true" };
export const rumorGrade = total => Number(total) >= 15 ? "solid" : Number(total) >= 10 ? "half" : "shaky";
const joinWords = list => list.length > 1 ? list.slice(0, -1).join(", ") + " and " + list.at(-1) : list[0] ?? "";
const campWord = (value, max) => journalText(value, max).replace(/[()·]/g, " ").replace(/\s+/g, " ").replace(/[.\s]+$/, "").trim();
export const campScene = place => CAMP_OPEN + (campWord(place, 40) || "by the roadside") + CAMP_REST;
export function parseCampScene(text) {
  const raw = String(text ?? "");
  if (!raw.startsWith(CAMP_OPEN) || !raw.endsWith(CAMP_REST)) return null;
  const place = raw.slice(CAMP_OPEN.length, -CAMP_REST.length).trim();
  return place ? { place } : null;
}
// What there is to ask about, from the journal: open quests, the nemesis,
// factions and places the table can see, then whatever people are saying.
export function campRumors(journal) {
  const topics = [
    ...(cleanJournal(journal).quests ?? []).filter(quest => !quest.done).slice(-3).map(quest => quest.title),
    ...(journal?.nemesis?.name && !journal.nemesis.beaten ? [journal.nemesis.name] : []),
    ...cleanFactions(journal?.factions).slice(0, 1).map(faction => faction.name),
    ...cleanPlaces(journal?.places).filter(place => place.shown).slice(-1).map(place => place.name)
  ].map(topic => campWord(topic, 60)).filter(Boolean);
  return [...topics.filter((topic, index) => topics.findIndex(other => sameName(other, topic)) === index).slice(0, 5), "the road ahead"];
}
export function campPost(act, camp, detail = {}) {
  const tag = " · camp " + String(camp ?? "");
  if (act === "rest") return CAMP_MARK + "sleeps deep" + (detail.temp ? " (" + detail.temp + " temporary HP)" : "") + tag;
  if (act === "train") return CAMP_MARK + "trains " + campWord(detail.skill, 40) + tag;
  if (act === "shop") {
    const goods = (detail.items ?? []).map(name => CAMP_GOODS.find(good => sameName(good.name, name))).filter(Boolean).slice(0, CAMP_BUY_MAX);
    return CAMP_MARK + "buys " + goods.map(good => good.name).join(", ") + " for " + goods.reduce((sum, good) => sum + good.gold, 0) + " gp" + tag;
  }
  return CAMP_MARK + "chases a rumor about " + (campWord(detail.topic, 60) || "the road ahead") + " (" + detail.skill + " " + Math.round(Number(detail.total) || 0) + ": " + RUMOR_WORDS[rumorGrade(detail.total)] + ")" + tag;
}
export function parseCampPost(text) {
  const raw = String(text ?? "");
  if (!raw.startsWith(CAMP_MARK)) return null;
  const found = raw.slice(CAMP_MARK.length).match(/^(.+) · camp (\S+)$/u);
  if (!found) return null;
  const [, deed, camp] = found;
  let match;
  if ((match = deed.match(/^sleeps deep(?: \((\d+) temporary HP\))?$/))) return { act: "rest", camp, temp: Number(match[1] ?? 0) };
  if ((match = deed.match(/^trains (.{1,40})$/u))) return { act: "train", camp, skill: match[1].trim() };
  if ((match = deed.match(/^buys (.+) for (\d+) gp$/u))) return { act: "shop", camp, items: match[1].split(", ").slice(0, CAMP_BUY_MAX), gold: Number(match[2]) };
  if ((match = deed.match(/^chases a rumor about (.+) \((\w[\w ]*) (-?\d+): .+\)$/u))) return { act: "rumor", camp, topic: match[1], skill: match[2], total: Number(match[3]), grade: rumorGrade(match[3]) };
  return null;
}
export const isCampPost = text => String(text ?? "").startsWith(CAMP_MARK);
// The story and the TV show an evening without its tag.
export const campShown = text => isCampPost(text) ? String(text).replace(/ · camp \S+$/u, "") : parseTrainingUse(text) ? String(text).replace(TRAINING_TAG, "") : String(text ?? "");
// A training die spent ("🎒 uses Training die: Stealth · use k3x9"): each device
// tags its use, so when two tap at once only the first gets the d4.
const TRAINING_TAG = / · use [a-z0-9]{4,8}$/;
export const trainingUse = (skill, tag) => "🎒 uses " + TRAINING_ITEM + skill + " · use " + tag;
export function parseTrainingUse(text) {
  const found = String(text ?? "").match(/^🎒 uses Training die: (.+?)(?: · use ([a-z0-9]{4,8}))?$/u);
  return found ? { skill: found[1].trim(), tag: found[2] ?? "" } : null;
}
// The use that spent a character's die: the first after `upto` (the newest
// request on the sheet that still showed the die), or null.
export const trainingSpender = (actions, name, skill, upto = 0) => [...(actions ?? [])].sort((a, b) => Number(a.id) - Number(b.id))
  .filter(action => Number(action.id) > upto && sameName(action.name, name)).map(action => parseTrainingUse(action.text)).find(use => use && sameName(use.skill, skill)) ?? null;
// "sleeps deep", "trains Stealth", "buys Rope for 1 gp", "chases a rumor about …".
export const campDeed = text => campShown(text).slice(CAMP_MARK.length).replace(/ \((?:\d+ temporary HP)\)$/, "").replace(/ \(\w[\w ]* -?\d+: (.+)\)$/u, ": $1");
// The camp in play: the newest camp update and whether it was broken since.
// Returns null or { camp, place, open, broke (the scene), heroes: [{ name,
// evenings: [{ id, act, …, text }], left }] }, in party order.
export function campNow(scenes, actions, names = []) {
  const list = scenes ?? [];
  let at = -1;
  for (let i = list.length - 1; i >= 0; i--) if (parseCampScene(list[i].text)) { at = i; break; }
  if (at < 0) return null;
  const camp = String(list[at].id);
  const broke = list.slice(at + 1).find(scene => String(scene.text).startsWith(CAMP_BREAK)) ?? null;
  const posts = [...(actions ?? [])].filter(action => isCampPost(action.text)).sort((a, b) => Number(a.id) - Number(b.id));
  const heroes = names.map(name => {
    const evenings = posts.filter(action => sameName(action.name, name)).map(action => ({ id: action.id, text: campDeed(action.text), ...(parseCampPost(action.text) ?? {}) }))
      .filter(evening => evening.act && evening.camp === camp).slice(0, CAMP_EVENINGS);
    return { name, evenings, left: CAMP_EVENINGS - evenings.length };
  });
  return { camp, place: parseCampScene(list[at].text).place, created: Number(list[at].created) || 0, open: !broke, broke, heroes };
}
// An evening past a character's two for the same camp (two devices tapped at
// once): the host's phone changes nothing for it.
export function campExtra(actions, action) {
  const post = parseCampPost(action?.text);
  if (!post) return false;
  return (actions ?? []).filter(other => Number(other.id) < Number(action.id) && sameName(other.name, action.name) && parseCampPost(other.text)?.camp === post.camp).length >= CAMP_EVENINGS;
}
// Gold a character can still spend: the sheet's, less what they bought at
// camp that the host's phone hasn't taken off it yet.
export function campGold(moves, evenings = []) {
  const { gold, upto } = readInventory(moves);
  return Math.max(0, gold - evenings.filter(evening => evening.act === "shop" && Number(evening.id) > upto).reduce((sum, evening) => sum + campPrice(evening.items), 0));
}
export const campPrice = items => (items ?? []).reduce((sum, name) => sum + (CAMP_GOODS.find(good => sameName(good.name, name))?.gold ?? 0), 0);
export const trainedSkills = moves => readInventory(moves).items.filter(item => item.name.startsWith(TRAINING_ITEM)).map(item => item.name.slice(TRAINING_ITEM.length).trim()).filter(Boolean);
const campPast = evening => evening.act === "rest" ? "slept deep" : evening.act === "train" ? "trained " + evening.skill
  : evening.act === "shop" ? "bought " + joinWords(evening.items) : "chased a rumor about " + evening.topic;
export function campBreakScene(now) {
  const who = hero => String(hero.name).replace(/^The /, "");
  const heroes = now?.heroes ?? [];
  const idle = heroes.filter(hero => !hero.evenings.length).map(who);
  return CAMP_BREAK + (now?.place ?? "the roadside") + ". " + [...heroes.filter(hero => hero.evenings.length).map(hero => who(hero) + " " + joinWords(hero.evenings.map(campPast)) + "."),
    ...(idle.length ? [joinWords(idle) + " kept watch by the fire."] : [])].join(" ");
}
const plainScene = text => /^[\p{L}"“'(]/u.test(String(text ?? "")) && !/^Previously on/i.test(String(text ?? ""));
// TABLE STATE's lines: while camp is open the story stays by the fire; once
// it breaks, the next narration opens on it and pays the rumors off.
export function campLines(scenes = [], actions = [], names = []) {
  const now = campNow(scenes, actions, names);
  if (!now) return "";
  if (now.open) return "CAMP: the party is camped at " + now.place + " between game nights, spending quiet evenings. Keep any narration to the campfire: no travel, no fight, no new danger until the host breaks camp.";
  if ((scenes ?? []).some(scene => Number(scene.id) > Number(now.broke.id) && plainScene(scene.text))) return "";
  const rumors = now.heroes.flatMap(hero => hero.evenings.filter(evening => evening.act === "rumor").map(evening => ({ hero: hero.name, ...evening })));
  const pays = { solid: "SOLID: tell them one new, true, useful fact they can act on", half: "HALF: tell them one true fact with something important missing", shaky: "SHAKY: tell them a tale that may well be wrong, and never say which" };
  return ["CAMP JUST BROKE: this narration opens a new game night. Start at the camp at " + now.place + " in the morning, touch on what each character did (" + now.heroes.map(hero => hero.name + ": " + (hero.evenings.length ? hero.evenings.map(campPast).join(", ") : "kept watch")).join("; ") + "), then set the story moving.",
    ...rumors.map(rumor => "CAMP RUMOR for " + rumor.hero + " about " + rumor.topic + ", " + pays[rumor.grade] + ".")].join("\n").slice(0, 1200);
}

// ── Positions in a fight (theater of the mind): an enemy is in Melee unless
// a "📍 Near" or "📍 Far" tag says otherwise (kept with its conditions, so
// every phone, the TV and Claude see it). ──
export const ZONES = ["Melee", "Near", "Far"];
export const zoneOf = enemy => (enemy?.conditions ?? []).find(tag => /^📍 /u.test(tag))?.slice(3) ?? "Melee";
export function withZone(conditions, zone) {
  const rest = (conditions ?? []).filter(tag => !/^📍 /u.test(tag));
  return zone && zone !== "Melee" ? [...rest, "📍 " + zone] : rest;
}
// "↩️ Guard 2 pulls back out of melee — opportunity attacks!" → "Guard 2".
export const OPPORTUNITY = name => "↩️ " + name + " pulls back out of melee — opportunity attacks!";
export const opportunityFrom = text => String(text ?? "").match(/^↩️ (.+) pulls back out of melee/u)?.[1] ?? null;
// A picture handout: "🖼️ caption" and an https link on the next line.
export function handout(text) {
  const match = String(text ?? "").match(/^🖼️ ?(.*)\n(https:\/\/\S+)\s*$/u);
  return match ? { caption: match[1].trim(), url: match[2] } : null;
}

// ── Level-up: the character's level from their role line, and the new sheet
// with nothing the player owns lost. Claude is asked to copy every line, but
// any 🎒 item or 💰 gold line of the old sheet it left out is put back, and
// the sheet stays within what's stored (whole lines dropped from the end of
// the abilities, never the belongings). ──
export const roleLevel = role => Number(String(role ?? "").match(/\bLevel (\d{1,2})\b/i)?.[1]) || null;
export function levelupSheet(oldMoves, newMoves, max = 5000) {
  const lines = text => String(text ?? "").split("\n").map(line => line.trim()).filter(Boolean);
  const owned = line => /[🎒💰]/u.test(line);
  const fresh = lines(newMoves);
  const kept = lines(oldMoves).filter(line => owned(line) && !fresh.includes(line));
  const abilities = fresh.filter(line => !owned(line));
  const belongings = [...fresh.filter(owned), ...kept];
  while (abilities.length && [...abilities, ...belongings].join("\n").length > max) abilities.pop();
  return [...abilities, ...belongings].join("\n");
}
// What the host's phone asks for; the server finds the sheet by the name after
// "Level up " (levelupTarget in src/advice.js).
export const levelupPrompt = (name, level, wishes = "") => ("Level up " + name + " to level " + level + "." + (String(wishes).trim() ? " " + String(wishes).trim() : "")).slice(0, 600);

// ── The battle map: a 12 × 8 grid of 5-ft squares. tokens: { "pc:<name>":
// [x, y], "en:<enemy id>": [x, y] }. Distance is the 5e default: every
// square, diagonal or not, is 5 ft. ──
export const MAP_COLS = 12;
export const MAP_ROWS = 8;
export const mapFeet = (a, b) => 5 * Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
export function cleanMap(raw) {
  const tokens = {};
  for (const [key, spot] of Object.entries(raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {})) {
    if (!/^(pc|en):.{1,60}$/.test(key) || !Array.isArray(spot)) continue;
    const [x, y] = spot.map(Number);
    if (Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < MAP_COLS && y >= 0 && y < MAP_ROWS) tokens[key] = [x, y];
  }
  return tokens;
}
export const tokenAt = (tokens, x, y) => Object.keys(tokens).find(key => tokens[key][0] === x && tokens[key][1] === y) ?? null;
// An enemy's zone from the map: Melee within 5 ft of a character, Near within
// 30 ft, Far beyond; null when no character is on the map.
export function zoneFromMap(spot, partySpots) {
  if (!spot || !partySpots.length) return null;
  const nearest = Math.min(...partySpots.map(other => mapFeet(spot, other)));
  return nearest <= 5 ? "Melee" : nearest <= 30 ? "Near" : "Far";
}
// The nearest free square to (x, y), searching outward; null if the map is full.
export function freeSquare(tokens, x, y) {
  for (let ring = 0; ring < Math.max(MAP_COLS, MAP_ROWS); ring++) {
    for (let dy = -ring; dy <= ring; dy++) for (let dx = -ring; dx <= ring; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < MAP_COLS && ny >= 0 && ny < MAP_ROWS && !tokenAt(tokens, nx, ny)) return [nx, ny];
    }
  }
  return null;
}
// "Place everyone": the party along the left, enemies by their zone (Melee
// next to the party, Near mid-map, Far at the back). Only tokens not on the
// map yet move. Returns [[key, x, y]] in order.
export function mapSetup(tokens, partyKeys, enemyZones) {
  const placed = { ...tokens };
  const moves = [];
  // Down the column from the middle out, then the nearest free square.
  const rows = Array.from({ length: MAP_ROWS }, (_, i) => Math.floor(MAP_ROWS / 2) - 1 + (i % 2 ? (i + 1) / 2 : -i / 2));
  const put = (key, x) => {
    if (placed[key]) return;
    const row = rows.find(y => y >= 0 && y < MAP_ROWS && !tokenAt(placed, x, y));
    const spot = row !== undefined ? [x, row] : freeSquare(placed, x, Math.floor(MAP_ROWS / 2) - 1);
    if (!spot) return;
    placed[key] = spot;
    moves.push([key, ...spot]);
  };
  for (const key of partyKeys) put(key, 1);
  const column = { Melee: 2, Near: 6, Far: 10 };
  for (const [key, zone] of enemyZones) put(key, column[zone] ?? 3);
  return moves;
}

// ── Conditions on an enemy's attack (5e) ──
// A character's conditions as the story tells them: "is Prone ⤵️", "is no
// longer Prone", "has Exhaustion level 2" lines under their name, replayed
// in order. names: the condition names the app knows.
export function storyConditions(actions = [], name, names = []) {
  const held = new Set();
  for (const action of [...actions].filter(action => action.name === name).sort((a, b) => Number(a.id) - Number(b.id))) {
    const text = String(action.text ?? "");
    const off = text.match(/^is no longer (\w+)/u);
    const on = !off && text.match(/^is (\w+)\b/u);
    const said = String(off?.[1] ?? on?.[1] ?? "").toLowerCase();
    const known = names.find(entry => entry.toLowerCase() === said);
    if (!known) continue;
    if (off) held.delete(known); else held.add(known);
  }
  return held;
}
// Advantage or disadvantage on an enemy's attack roll from conditions on
// either side; both cancel out. melee: the enemy is within 5 ft (a Prone
// target is easier up close, harder from afar). A hit from within 5 ft on a
// Paralyzed or Unconscious target (a character at 0 HP is unconscious) is a
// critical hit. Returns { mode, why: [reasons], autoCrit }.
// unseen: the target can't see the attacker in the dark or the weather;
// blind: the attacker can't see the target (unseenEdge).
export function enemyAttackMode({ attacker = [], target = [], melee = true, targetDown = false, unseen = false, blind = false } = {}) {
  const has = (list, name) => [...list].includes(name);
  const advantage = [];
  const disadvantage = [];
  for (const name of ["Poisoned", "Blinded", "Restrained", "Prone"]) if (has(attacker, name)) disadvantage.push("it is " + name);
  if (has(attacker, "Invisible")) advantage.push("it is Invisible");
  for (const name of ["Blinded", "Restrained", "Stunned", "Paralyzed", "Petrified", "Unconscious"]) if (has(target, name)) advantage.push("the target is " + name);
  if (targetDown && !has(target, "Unconscious")) advantage.push("the target is down (unconscious)");
  if (has(target, "Prone")) (melee ? advantage : disadvantage).push("the target is Prone" + (melee ? "" : " and it attacks from afar"));
  if (has(target, "Invisible")) disadvantage.push("the target is Invisible");
  if (unseen) advantage.push("the target can't see it");
  if (blind) disadvantage.push("it can't see the target");
  const mode = advantage.length && !disadvantage.length ? "advantage" : disadvantage.length && !advantage.length ? "disadvantage" : "normal";
  const autoCrit = melee && (targetDown || has(target, "Paralyzed") || has(target, "Unconscious"));
  return { mode, why: [...advantage.map(reason => "advantage: " + reason), ...disadvantage.map(reason => "disadvantage: " + reason)], autoCrit };
}
// Damage to a character (5e): returns what it does at 0 HP. Damage left over
// after dropping to 0 that equals or beats max HP kills outright; damage
// while already at 0 is a death-save failure (two for a critical hit), and
// instant death if it equals or beats max HP.
// Temporary HP soak damage first, so only what gets through counts.
export function damageAtZero(record, amount, crit = false) {
  if (!record || amount <= 0) return { dead: false, failures: 0 };
  const through = amount - (record.temp ?? 0);
  if (record.hp <= 0) return through > 0 ? { dead: through >= record.max, failures: crit ? 2 : 1 } : { dead: false, failures: 0 };
  const overflow = through - record.hp;
  return { dead: overflow > 0 && overflow >= record.max, failures: 0 };
}
// Evasion (rogue, monk): against a Dexterity save for half damage, nothing on
// a success and half on a failure. Returns the [failed, saved] amounts.
export function saveDamage(amount, rider, moves = "") {
  const evasion = rider?.save === "Dex" && rider?.half && sheetNames(moves).has("evasion");
  const failed = evasion ? Math.floor(amount / 2) : amount;
  const saved = evasion ? 0 : rider?.half ? Math.floor(amount / 2) : 0;
  return { failed, saved, evasion };
}

// ── Encounter difficulty (5e Dungeon Master's Guide): each enemy's XP by
// challenge rating, multiplied for how many there are (more foes hit
// harder than their XP alone), against the party's thresholds. ──
export const XP_BY_CR = { "0": 10, "1/8": 25, "1/4": 50, "1/2": 100, "1": 200, "2": 450, "3": 700, "4": 1100, "5": 1800, "6": 2300, "7": 2900, "8": 3900,
  "9": 5000, "10": 5900, "11": 7200, "12": 8400, "13": 10000, "14": 11500, "15": 13000, "16": 15000, "17": 18000, "18": 20000, "19": 22000, "20": 25000,
  "21": 33000, "22": 41000, "23": 50000, "24": 62000, "25": 75000, "26": 90000, "27": 105000, "28": 120000, "29": 135000, "30": 155000 };
// Per character, by level: [easy, medium, hard, deadly].
export const XP_THRESHOLDS = [null, [25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100],
  [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400],
  [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700]];
const MULTIPLIERS = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
export function xpMultiplier(count, partySize) {
  let step = count <= 1 ? 1 : count === 2 ? 2 : count <= 6 ? 3 : count <= 10 ? 4 : count <= 14 ? 5 : 6;
  if (partySize < 3) step += 1;
  else if (partySize >= 6) step -= 1;
  return MULTIPLIERS[Math.max(0, Math.min(MULTIPLIERS.length - 1, step))];
}
// enemies: [{ cr, hp }] (those down don't count); levels: the party's levels.
// Returns { rating: "Trivial" | "Easy" | "Medium" | "Hard" | "Deadly",
// xp, adjusted, thresholds: [easy, medium, hard, deadly], unrated } or
// null when there's nothing to rate.
export function encounterDifficulty(enemies, levels) {
  const standing = enemies.filter(enemy => (enemy.hp ?? 1) > 0);
  const rated = standing.filter(enemy => XP_BY_CR[String(enemy.cr ?? "").trim()] !== undefined);
  const party = levels.map(level => Math.max(1, Math.min(20, Math.round(Number(level) || 1))));
  if (!rated.length || !party.length) return null;
  const xp = rated.reduce((sum, enemy) => sum + XP_BY_CR[String(enemy.cr).trim()], 0);
  const adjusted = Math.round(xp * xpMultiplier(rated.length, party.length));
  const thresholds = [0, 1, 2, 3].map(step => party.reduce((sum, level) => sum + XP_THRESHOLDS[level][step], 0));
  const rating = adjusted >= thresholds[3] ? "Deadly" : adjusted >= thresholds[2] ? "Hard" : adjusted >= thresholds[1] ? "Medium" : adjusted >= thresholds[0] ? "Easy" : "Trivial";
  return { rating, xp, adjusted, thresholds, unrated: standing.length - rated.length };
}

// ── The map's terrain, movement and areas ──
// terrain: { image: an https link under the grid, walls: [[x, y]], difficult: [[x, y]] }.
export function cleanTerrain(raw) {
  const value = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const squares = list => (Array.isArray(list) ? list : []).map(spot => Array.isArray(spot) ? spot.map(Number) : [])
    .filter(([x, y]) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < MAP_COLS && y >= 0 && y < MAP_ROWS)
    .filter((spot, index, all) => all.findIndex(other => other[0] === spot[0] && other[1] === spot[1]) === index).slice(0, MAP_COLS * MAP_ROWS);
  const image = /^https:\/\/\S{1,490}$/.test(String(value.image ?? "")) ? String(value.image) : "";
  return { image, walls: squares(value.walls), difficult: squares(value.difficult), hazards: cleanHazards(value.hazards), fog: value.fog === true, ai: value.ai === true, ...(fightPlace(value.place) ? { place: fightPlace(value.place) } : {}) };
}
// Hazards on the battle map: [[x, y, kind]], one per square, at most
// HAZARDS_MAX. The AI DM or the host puts them down (fire spreading, a pool
// of acid); the AI DM rules what they do to whoever stands in one, and
// enemies never stop on one.
export const HAZARD_KINDS = ["fire", "acid", "poison", "spikes"];
export const HAZARDS_MAX = 24;
export const hazardIcon = kind => ({ fire: "🔥", acid: "🧪", poison: "☠️", spikes: "📌" })[kind] ?? "⚠️";
export function cleanHazards(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).map(spot => Array.isArray(spot) ? [Number(spot[0]), Number(spot[1]), String(spot[2] ?? "")] : [])
    .filter(([x, y, kind]) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < MAP_COLS && y >= 0 && y < MAP_ROWS && HAZARD_KINDS.includes(kind))
    .filter(([x, y]) => !seen.has(spotKey(x, y)) && seen.add(spotKey(x, y))).slice(0, HAZARDS_MAX);
}
export const hazardAt = (hazards, x, y) => (hazards ?? []).find(spot => spot[0] === x && spot[1] === y)?.[2] ?? "";

// ── AI-built battle maps: when the AI DM starts a fight it lays out the room
// (walls and cover, difficult terrain) and says where each kind of enemy
// starts. The party's start line (the two left columns) stays open. ──
export const LAYOUT_WALLS = 24;
export const LAYOUT_DIFFICULT = 20;
const layoutName = name => String(name ?? "").replace(/\s+\d+$/, "").trim().toLowerCase();
// layout: { walls: [{x, y}], difficult: [{x, y}], enemies: [{name, x, y}] }
// (the DM's answer) → { walls: [[x, y]], difficult: [[x, y]], spots: [{name, x, y}] }.
export function cleanLayout(raw) {
  const value = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const pairs = list => (Array.isArray(list) ? list : []).map(spot => Array.isArray(spot) ? spot : [spot?.x, spot?.y]);
  const terrain = cleanTerrain({ walls: pairs(value.walls), difficult: pairs(value.difficult) });
  const open = ([x]) => x > 1;
  const walls = terrain.walls.filter(open).slice(0, LAYOUT_WALLS);
  const wall = new Set(walls.map(([x, y]) => x + "," + y));
  const difficult = terrain.difficult.filter(open).filter(([x, y]) => !wall.has(x + "," + y)).slice(0, LAYOUT_DIFFICULT);
  const spots = (Array.isArray(value.enemies) ? value.enemies : []).map(entry => ({
    name: String(entry?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60), x: Number(entry?.x), y: Number(entry?.y)
  })).filter(spot => spot.name && Number.isInteger(spot.x) && Number.isInteger(spot.y) && spot.x > 1 && spot.x < MAP_COLS && spot.y >= 0 && spot.y < MAP_ROWS && !wall.has(spot.x + "," + spot.y)).slice(0, 8);
  return { walls, difficult, spots, ...(["outdoors", "lit", "dark"].includes(value.place) ? { place: value.place } : {}) };
}
export const layoutEmpty = layout => !layout || (!layout.walls?.length && !layout.difficult?.length && !layout.spots?.length);
// The terrain a new fight uses: the DM's layout, over an empty map or one the
// DM drew before, never over a layout the host painted (null keeps theirs).
// The picture under the grid and the fog setting stay as they are.
export function layoutTerrain(current, layout) {
  const now = cleanTerrain(current);
  // Where the fight is (outdoors, lit, dark: see mapSight) is the DM's to say
  // for each new fight, on any layout.
  const place = layout?.place === undefined ? now.place : fightPlace(layout.place);
  const moved = (place || "") !== (now.place || "") ? cleanTerrain({ ...now, place }) : null;
  if (!layout || (!layout.walls?.length && !layout.difficult?.length)) return moved;
  if ((now.walls.length || now.difficult.length) && !now.ai) return moved;
  return cleanTerrain({ image: now.image, fog: now.fog, walls: layout.walls, difficult: layout.difficult, ai: true, place });
}
// Where everyone starts: the party down the left (as Place everyone does),
// each enemy at the square the DM picked for its kind (copies spread to the
// nearest free squares), any others by zone. Walls are never stood in.
// foes: [{ key, name, zone }]. Returns [[key, x, y]].
export function layoutMoves(walls, layout, partyKeys, foes) {
  const placed = Object.fromEntries((walls ?? []).map((spot, i) => ["wall:" + i, spot]));
  const moves = [];
  for (const [key, x, y] of mapSetup(placed, partyKeys, [])) { placed[key] = [x, y]; moves.push([key, x, y]); }
  const rest = [];
  for (const foe of foes) {
    const spot = (layout?.spots ?? []).find(entry => layoutName(entry.name) === layoutName(foe.name));
    const square = spot ? freeSquare(placed, spot.x, spot.y) : null;
    if (square) { placed[foe.key] = square; moves.push([foe.key, ...square]); }
    else rest.push([foe.key, foe.zone ?? "Melee"]);
  }
  for (const [key, x, y] of mapSetup(placed, [], rest)) { placed[key] = [x, y]; moves.push([key, x, y]); }
  return moves;
}
// ── Fog of war: what the party can see. A square is in sight when a straight
// line from a character's square (centre to centre) reaches it without
// passing through a wall or squeezing between two walls that touch at a
// corner. Walls themselves can be seen; what's behind them can't. ──
export function lineOfSight(from, to, walls) {
  const wall = walls instanceof Set ? walls : new Set(walls.map(([x, y]) => spotKey(x, y)));
  const [x0, y0] = from, [x1, y1] = to;
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 8;
  let [cx, cy] = from;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    // Math.round on the halfway point would favour one side: a hair off centre decides.
    const nx = Math.round(x0 + (x1 - x0) * t + 1e-9), ny = Math.round(y0 + (y1 - y0) * t + 1e-9);
    if (nx === cx && ny === cy) continue;
    if (nx === x1 && ny === y1) {
      if (nx !== cx && ny !== cy && wall.has(spotKey(nx, cy)) && wall.has(spotKey(cx, ny))) return false;
      return true;
    }
    if (wall.has(spotKey(nx, ny))) return false;
    if (nx !== cx && ny !== cy && wall.has(spotKey(nx, cy)) && wall.has(spotKey(cx, ny))) return false;
    cx = nx; cy = ny;
  }
  return !(x1 !== cx && y1 !== cy && wall.has(spotKey(x1, cy)) && wall.has(spotKey(cx, y1)));
}
// Every square any of the eyes (characters' squares) can see, as "x,y" keys.
export function visibleSquares(eyes, walls = []) {
  const wall = new Set(walls.map(([x, y]) => spotKey(x, y)));
  const seen = new Set();
  for (let y = 0; y < MAP_ROWS; y++) for (let x = 0; x < MAP_COLS; x++) {
    if (eyes.some(eye => lineOfSight(eye, [x, y], wall))) seen.add(spotKey(x, y));
  }
  return seen;
}
const spotKey = (x, y) => x + "," + y;
// ── Weather and night on the battle map ─────────────────────────────────
// Opt-in: the host ticks it under the sky in the journal (sky.sight). The
// hour and the weather then decide what everyone sees in a fight outdoors: a
// fight indoors is as lit or as dark as its place (terrain.place). Nothing
// here is stored but the place and who carries a light. No Claude call.
//   night, or somewhere dark: past the light, eyes without darkvision see
//     little (moonlight outdoors helps); darkvision sees to its range, and
//     past 30 ft only shapes;
//   dusk and dawn: past 30 ft only shapes, unless lit or in darkvision;
//   fog: clear to 10 ft, shapes to 20; storm and snow: 30 and 40;
//   rain and storms put out torches (a lantern or a Light spell stays lit).
// What someone sees of a square is 0 (nothing), 1 (a shape) or 2 (clearly).
// Anyone right beside them they always at least make out.
export const MAP_PLACES = [
  { id: "", icon: "🌳", name: "Outdoors", note: "The hour and the weather count." },
  { id: "lit", icon: "🕯️", name: "Indoors, lit", note: "Everyone sees as usual." },
  { id: "dark", icon: "🕳️", name: "Dark: a cave, a crypt", note: "Bring a light or darkvision." }
];
export const fightPlace = value => value === "lit" || value === "dark" ? value : "";
// Feet of bright light, and how far its dim light reaches (5e).
export const LIGHTS = {
  torch: { name: "Torch", icon: "🔥", bright: 20, dim: 40, flame: true },
  lantern: { name: "Lantern", icon: "🏮", bright: 30, dim: 60, flame: false },
  spell: { name: "Light spell", icon: "✨", bright: 20, dim: 40, flame: false }
};
export const LIGHTS_MAX = 12;
export function cleanLights(raw) {
  const value = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return Object.fromEntries(Object.entries(value).filter(([key, light]) => /^pc:.{1,60}$/.test(key) && typeof light === "string" && Object.hasOwn(LIGHTS, light)).slice(0, LIGHTS_MAX));
}
// Darkvision in feet from what's written on a sheet, a role or a stat block
// (0: none). A line about casting the Darkvision spell doesn't count, but a
// people known for it does ("Hill Dwarf Cleric").
const DARK_PEOPLES = /\b(half-?elf|elf|elven|eladrin|drow|dwarf|dwarven|duergar|gnome|tiefling|half-?orc|orc|goblin|hobgoblin|bugbear|kobold|aasimar|tabaxi|shadar-kai)\b/i;
export function darkvisionOf(text, role = "") {
  let best = 0;
  for (const line of String(text ?? "").split("\n")) {
    if (/devil's sight/i.test(line)) best = Math.max(best, 120);
    if (!/darkvision/i.test(line) || /\bno darkvision/i.test(line) || /\b(spell slot|level spell|you touch|creature you)\b/i.test(line)) continue;
    const feet = [...line.matchAll(/darkvision[^\n|]{0,40}?(\d{2,3})\s*(?:-| )?\s*(?:ft|feet|foot)/gi), ...line.matchAll(/(\d{2,3})\s*(?:-| )?\s*(?:ft|feet|foot)\.?\s*(?:of )?darkvision/gi)].map(match => Number(match[1]));
    best = Math.max(best, ...(feet.length ? feet : [60]));
  }
  return best || (DARK_PEOPLES.test(String(role ?? "")) ? 60 : 0);
}
// Human folk see no better in the dark than the party's humans, so in the
// dark they bring torches (and show themselves). Anything else that lurks
// sees in it, 60 ft unless its stat block says how far.
const TORCH_FOLK = /\b(bandit|guard|cultist|thug|mage|knight|noble|soldier|pirate|veteran|scout|spy|assassin|acolyte|priest|human|captain|commoner|mercenary|gladiator|berserker|raider|brigand|outlaw|smuggler|enforcer|sellsword|croupier|villager|sailor|hunter|watchman|marauder)s?\b/i;
const NOT_FOLK = /\b(skeletal|skeleton|zombie|undead|ghoul|ghost|spectral|vampire|orc|goblin|elf|drow|dwarf|gnoll|kobold|demon|devil|shadow|spider|golem)\b/i;
export const torchFolk = enemy => TORCH_FOLK.test(String(enemy?.name ?? "")) && !NOT_FOLK.test(String(enemy?.name ?? ""));
// Feet an enemy sees in the dark: its stat block's darkvision, or what the DM's
// screen published for it, or a guess from its name (people none, others 60).
const nameEyes = enemy => torchFolk(enemy) ? 0 : 60;
export const enemyEyes = enemy => darkvisionOf(enemy?.abilities) || (Number.isFinite(enemy?.eyes) ? Math.max(0, Math.min(300, enemy.eyes)) : nameEyes(enemy));
// What the hour, the weather and the place do to sight in this fight, or
// null when nothing does (not switched on, a lit room, a clear day).
// eyes: { token key: feet of darkvision }, lights: { token key: LIGHTS id }.
export function mapSight({ sky = null, place = "", lights = {}, eyes = {} } = {}) {
  const now = cleanSky(sky);
  const where = fightPlace(place);
  if (!now?.sight || where === "lit") return null;
  const out = !where;
  const weather = out ? now.weather : "clear";
  const dark = where === "dark" ? "pitch" : now.time === "night" ? "night" : now.time === "day" ? "" : "dusk";
  const caps = { fog: [10, 20], storm: [30, 40], snow: [30, 40] }[weather] ?? null;
  if (!dark && !caps) return null;
  return { dark, caps, doused: weather === "rain" || weather === "storm", weather, time: out ? now.time : "", place: where, eyes, lights };
}
// The lights burning right now: rain puts out open flames.
export const litTokens = sight => Object.fromEntries(Object.entries(sight?.lights ?? {}).filter(([, light]) => LIGHTS[light] && !(sight.doused && LIGHTS[light].flame)));
// The light on each square from the lights on the map: lightAt(square) is 2
// (bright), 1 (dim) or 0, never through a wall.
export function lightOn({ tokens = {}, terrain = {} } = {}) {
  const wall = new Set((terrain.walls ?? []).map(([x, y]) => spotKey(x, y)));
  const lit = Object.entries(litTokens(terrain.sight)).filter(([key]) => tokens[key]);
  const known = new Map();
  const reach = (light, from, to) => {
    const feet = mapFeet(from, to);
    const { bright, dim } = LIGHTS[light];
    return feet > dim || !(feet === 0 || lineOfSight(from, to, wall)) ? 0 : feet <= bright ? 2 : 1;
  };
  const lightAt = to => {
    const at = spotKey(...to);
    if (!known.has(at)) known.set(at, Math.max(0, ...lit.map(([key, light]) => reach(light, tokens[key], to))));
    return known.get(at);
  };
  return { lightAt, reach };
}
// How well the token `key` standing at `from` sees the square `to`: 0, 1 or
// 2, by light and weather alone (the caller checks walls). 2 for everything
// when the map has no sight rules.
export function sightFn({ tokens = {}, terrain = {} } = {}) {
  const sight = terrain?.sight;
  if (!sight) return () => 2;
  const { lightAt, reach } = lightOn({ tokens, terrain });
  return (key, from, to) => {
    const feet = mapFeet(from, to);
    if (feet === 0) return 2;
    const weather = !sight.caps ? 2 : feet <= sight.caps[0] ? 2 : feet <= sight.caps[1] ? 1 : 0;
    if (!weather) return 0;
    if (!sight.dark) return weather;
    const own = sight.lights?.[key];
    const light = Math.max(lightAt(to), own && !(sight.doused && LIGHTS[own]?.flame) ? reach(own, from, to) : 0);
    const eyes = Number(sight.eyes?.[key]) || 0;
    let seen;
    if (light === 2) seen = 2;
    else if (sight.dark === "dusk") seen = light || feet <= Math.max(30, eyes) ? 2 : 1;
    else if (light === 1) seen = feet <= Math.max(30, eyes) ? 2 : 1;
    // Devil's Sight and the like (over 100 ft) see in the dark as by day.
    else if (eyes && feet <= eyes) seen = feet <= 30 || eyes > 100 ? 2 : 1;
    else if (sight.dark === "night") seen = feet <= 10 ? 2 : feet <= 20 ? 1 : 0;
    else seen = feet <= 5 ? 1 : 0;
    return Math.min(weather, seen);
  };
}
// Whether the attacker and the target see each other: a target that can't
// see who strikes gives advantage, an attacker that can't see its target has
// disadvantage (5e; both cancel out). Walls are the caller's.
export function unseenEdge({ tokens = {}, terrain = {} } = {}, attacker, target) {
  if (!terrain?.sight || !tokens[attacker] || !tokens[target]) return { unseen: false, blind: false };
  const look = sightFn({ tokens, terrain });
  return { unseen: look(target, tokens[target], tokens[attacker]) === 0, blind: look(attacker, tokens[attacker], tokens[target]) === 0 };
}
// In plain words, for the phones, the TV and the AI DM.
export function sightLabel(sight) {
  if (!sight) return "";
  if (sight.place === "dark") return "🕳️ In the dark";
  const time = skyTime(sight.time), weather = skyWeather(sight.weather);
  return [time && sight.dark ? time.icon + " " + time.name : "", weather && weather.id !== "clear" ? weather.icon + " " + weather.name : ""].filter(Boolean).join(" · ");
}
export function sightNotes(sight) {
  if (!sight) return [];
  return [
    sight.caps ? { fog: "Nobody sees past 20 ft.", storm: "Nobody sees past 40 ft.", snow: "Nobody sees past 40 ft." }[sight.weather] : "",
    sight.dark === "pitch" ? "Without darkvision or a light you see nothing." : sight.dark === "night" ? "Without darkvision or a light you see 20 ft." : sight.dark === "dusk" ? "Past 30 ft you only see shapes." : "",
    sight.doused ? "The rain has put the torches out." : ""
  ].filter(Boolean);
}
export const sightText = sight => (sightLabel(sight).replace(/[^\p{L} ·,]/gu, "").replace(/ · /g, ", ").replace(/\s+/g, " ").trim() + ". " + sightNotes(sight).join(" ")).trim();
// Where a creature can get to this turn from start with feet of movement:
// each square is 5 ft (diagonals too), difficult terrain costs double, walls
// and blocked squares (enemies' spaces) can't be entered or passed through.
// Returns a Map "x,y" → feet spent. occupied squares can be passed but not
// ended in, so they're left out of the result.
export function reachable(start, feet, { walls = [], difficult = [], blocked = [], occupied = [] } = {}) {
  const wall = new Set([...walls, ...blocked].map(([x, y]) => spotKey(x, y)));
  const slow = new Set(difficult.map(([x, y]) => spotKey(x, y)));
  const taken = new Set(occupied.map(([x, y]) => spotKey(x, y)));
  const best = new Map([[spotKey(...start), 0]]);
  const queue = [[...start, 0]];
  while (queue.length) {
    queue.sort((a, b) => a[2] - b[2]);
    const [x, y, spent] = queue.shift();
    if (spent > (best.get(spotKey(x, y)) ?? Infinity)) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= MAP_COLS || ny >= MAP_ROWS || wall.has(spotKey(nx, ny))) continue;
      const cost = spent + (slow.has(spotKey(nx, ny)) ? 10 : 5);
      if (cost > feet || cost >= (best.get(spotKey(nx, ny)) ?? Infinity)) continue;
      best.set(spotKey(nx, ny), cost);
      queue.push([nx, ny, cost]);
    }
  }
  best.delete(spotKey(...start));
  for (const key of taken) best.delete(key);
  return best;
}
// ── The living battle map: the AI DM reads the grid, enemies move on their
// turns, and the AI DM can move enemies or change the ground mid-fight. No
// Claude call of its own: it rides on the DM turns and enemy turns. ──
// Squares as the table says them: columns A–L left to right, rows 1–8 top
// to bottom ("C4").
export const squareName = ([x, y]) => String.fromCharCode(65 + x) + (y + 1);
export function parseSquare(text) {
  const match = String(text ?? "").trim().toUpperCase().match(/^([A-L])\s*([1-8])$/);
  return match ? [match[1].charCodeAt(0) - 65, Number(match[2]) - 1] : null;
}
// An enemy that fights from afar: its usual attack is a bow, a thrown
// weapon, a ray or a spell (it keeps its distance instead of closing in).
const RANGED = /(bow|sling|dart|javelin|rock|shot|\bray|bolt|blast|spit|hurl|throw|missile|beam|spell|eldritch)/i;
// Whether an attack from an enemy beside its target is a melee one: a bow is
// still a bow up close, while a javelin in hand is a stab.
export const meleeAttack = label => /javelin/i.test(String(label ?? "")) || !RANGED.test(String(label ?? ""));
export function enemyRanged(enemy) {
  const first = enemyRoutine(enemy)[0]?.[0];
  if (!first) return false;
  const [label, hit, , rider] = first;
  return RANGED.test(String(label)) || (Number(hit) === 0 && Boolean(rider?.save));
}
// Walking distance (feet) from every square to goal, around walls, through
// difficult terrain at double cost.
function pathFeet(goal, walls, difficult) {
  const map = reachable(goal, 9999, { walls, difficult });
  map.set(spotKey(...goal), 0);
  return map;
}
// Where an enemy moves on its turn toward its target: a melee enemy to a
// square next to the target (or as close as its speed allows), a ranged one
// only until it can see the target, ideally 15 ft or more away. It can't pass
// a character's square, can pass its allies' but not stop on them. Returns
// { to: [x, y], feet } or null when it stays put.
export function enemyStep({ tokens = {}, terrain = {}, key, target, speed = 30, ranged = false } = {}) {
  const start = tokens[key];
  const goal = tokens[target];
  if (!start || !goal) return null;
  const walls = terrain.walls ?? [];
  const difficult = terrain.difficult ?? [];
  const pcs = Object.entries(tokens).filter(([other]) => other.startsWith("pc:")).map(([, spot]) => spot);
  const allies = Object.entries(tokens).filter(([other]) => other !== key && other.startsWith("en:")).map(([, spot]) => spot);
  const hazards = cleanHazards(terrain.hazards).map(([x, y]) => [x, y]);
  const options = reachable(start, Math.max(0, Number(speed) || 30), { walls, difficult, blocked: pcs, occupied: [...allies, ...hazards] });
  const wall = new Set(walls.map(([x, y]) => spotKey(x, y)));
  const squares = [...options].map(([at, feet]) => ({ spot: at.split(",").map(Number), feet }));
  if (ranged) {
    const look = sightFn({ tokens, terrain });
    const sees = spot => lineOfSight(spot, goal, wall) && look(key, spot, goal) > 0;
    const good = spot => sees(spot) && mapFeet(spot, goal) >= 15;
    if (good(start)) return null;
    const pick = squares.filter(entry => good(entry.spot)).sort((a, b) => a.feet - b.feet)[0]
      ?? squares.filter(entry => sees(entry.spot) && mapFeet(entry.spot, goal) > 5).sort((a, b) => a.feet - b.feet)[0];
    if (pick) return { to: pick.spot, feet: pick.feet };
    // No clear shot this turn (a wall in the way): work around it toward the
    // target, so a later turn finds one.
  } else {
    if (mapFeet(start, goal) <= 5) return null;
    const next = squares.filter(entry => mapFeet(entry.spot, goal) <= 5).sort((a, b) => a.feet - b.feet)[0];
    if (next) return { to: next.spot, feet: next.feet };
  }
  // Can't get there this turn: as far along the way as it can go.
  const away = pathFeet(goal, walls, difficult);
  const here = away.get(spotKey(...start)) ?? Infinity;
  const closer = squares.map(entry => ({ ...entry, left: away.get(spotKey(...entry.spot)) ?? Infinity }))
    .filter(entry => entry.left < here).sort((a, b) => a.left - b.left || a.feet - b.feet)[0];
  return closer ? { to: closer.spot, feet: closer.feet } : null;
}
// Whether an enemy can strike this target on this turn: after its step (see
// enemyStep), a melee enemy stands beside them and a ranged one has a clear
// shot. Picks targets the enemy can actually reach (Dec 15: no more walking
// past one hero to swing at another across the room).
export function canStrike({ tokens = {}, terrain = {}, key, target, speed = 30, ranged = false } = {}) {
  const start = tokens[key];
  const goal = tokens[target];
  if (!start || !goal) return false;
  const step = enemyStep({ tokens, terrain, key, target, speed, ranged });
  const spot = step?.to ?? start;
  if (!ranged) return mapFeet(spot, goal) <= 5;
  const wall = new Set((terrain.walls ?? []).map(([x, y]) => spotKey(x, y)));
  return lineOfSight(spot, goal, wall) && sightFn({ tokens, terrain })(key, spot, goal) > 0;
}
// Cover from walls (5e's grid rule): lines from the attacker's best corner
// to each corner of the target's square; 1–2 blocked is half cover (+2 AC),
// 3–4 three-quarters (+5). Only walls give cover here. from/to: [x, y].
export function coverBonus(from, to, walls = []) {
  if (!from || !to || (from[0] === to[0] && from[1] === to[1])) return 0;
  const wall = walls instanceof Set ? walls : new Set(walls.map(([x, y]) => spotKey(x, y)));
  if (!wall.size) return 0;
  const inset = [[0.02, 0.02], [0.98, 0.02], [0.02, 0.98], [0.98, 0.98]];
  const blocked = (a, b) => {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 20);
    for (let i = 1; i < steps; i++) {
      const x = Math.floor(a[0] + (b[0] - a[0]) * i / steps), y = Math.floor(a[1] + (b[1] - a[1]) * i / steps);
      if ((x === from[0] && y === from[1]) || (x === to[0] && y === to[1])) continue;
      if (wall.has(spotKey(x, y))) return true;
    }
    return false;
  };
  const best = Math.min(...inset.map(([ax, ay]) => {
    const a = [from[0] + ax, from[1] + ay];
    return inset.filter(([bx, by]) => blocked(a, [to[0] + bx, to[1] + by])).length;
  }));
  return best >= 3 ? 5 : best >= 1 ? 2 : 0;
}
export const coverWord = bonus => bonus >= 5 ? "three-quarters cover" : bonus >= 2 ? "half cover" : "";

// Morale: an enemy (not a boss, not a mindless thing) that's badly hurt, or
// bloodied with half its side down, makes one Wisdom save (DC 10). On a
// failure it flees: it Disengages (no opportunity attacks) and runs from the
// party, and if a fleeing enemy starts its turn on the map's edge (or there
// is no map) it escapes the fight. Kept on the enemy: morale ("held" or
// "broke"), and FLEEING / FLED in its conditions; a fled enemy is out.
export const FLEEING = "🏃 Fleeing";
export const FLED = "🏃 Fled";
export const MORALE_DC = 10;
const MINDLESS = /(skeleton|zombie|ghoul|wight|mummy|lich|golem|construct|animated|ooze|jelly|pudding|elemental|swarm|undead|homunculus|shield guardian)/i;
export const isFleeing = enemy => (enemy?.conditions ?? []).includes(FLEEING);
export const enemyOut = enemy => (enemy?.hp ?? 0) <= 0 || enemy?.fled === true;
export const onMapEdge = ([x, y]) => x === 0 || y === 0 || x === MAP_COLS - 1 || y === MAP_ROWS - 1;
export function moraleDue(enemy, enemies = []) {
  if (!enemy || enemy.morale || enemy.fled || (enemy.hp ?? 0) <= 0) return false;
  if (Number(enemy.legendary) > 0 || enemy.lair?.length || MINDLESS.test(String(enemy.name ?? ""))) return false;
  const max = Number(enemy.maxHp) || 0;
  if (max <= 0) return false;
  if (enemy.hp <= max / 4) return true;
  const side = (enemies ?? []).filter(other => other.id !== enemy.id);
  return enemy.hp <= max / 2 && side.length > 0 && side.filter(enemyOut).length * 2 >= side.length + 1;
}
export function moraleCheck(enemy, random) {
  const save = enemySave(enemy, { ability: "Wis", dc: MORALE_DC, amount: 0, half: false }, random);
  return { broke: !save.saved, total: save.total };
}
// Where a fleeing enemy runs: the square it can reach that's farthest from
// the nearest standing character, the map's edge first, never a hazard.
export function fleeStep({ tokens = {}, terrain = {}, key, speed = 30 } = {}) {
  const start = tokens[key];
  if (!start) return null;
  const pcs = Object.entries(tokens).filter(([other]) => other.startsWith("pc:")).map(([, spot]) => spot);
  const allies = Object.entries(tokens).filter(([other]) => other !== key && other.startsWith("en:")).map(([, spot]) => spot);
  const hazards = cleanHazards(terrain.hazards).map(([x, y]) => [x, y]);
  const options = reachable(start, Math.max(0, Number(speed) || 30), { walls: terrain.walls ?? [], difficult: terrain.difficult ?? [], blocked: pcs, occupied: [...allies, ...hazards] });
  const away = spot => pcs.length ? Math.min(...pcs.map(pc => mapFeet(spot, pc))) : 0;
  const score = spot => away(spot) + (onMapEdge(spot) ? 15 : 0);
  const now = score(start);
  const pick = [...options].map(([at, feet]) => ({ spot: at.split(",").map(Number), feet }))
    .map(entry => ({ ...entry, score: score(entry.spot) })).filter(entry => entry.score > now)
    .sort((a, b) => b.score - a.score || a.feet - b.feet)[0];
  return pick ? { to: pick.spot, feet: pick.feet } : null;
}
// The map as the AI DM reads it in TABLE STATE: a small grid (# wall, ~
// difficult, digits the party, letters the enemies) and who is where, with
// each enemy's distance to the nearest character and whether it can see them.
// pieces: [{ key, name, down }]. "" when nobody is on the map.
export function mapLines({ tokens = {}, terrain = {}, pieces = [] } = {}) {
  const shown = pieces.filter(piece => tokens[piece.key]);
  if (!shown.length) return "";
  const wall = new Set((terrain.walls ?? []).map(([x, y]) => spotKey(x, y)));
  const slow = new Set((terrain.difficult ?? []).map(([x, y]) => spotKey(x, y)));
  const hazards = cleanHazards(terrain.hazards);
  const marks = new Map();
  let pc = 0, en = 0;
  for (const piece of shown) {
    const mark = piece.key.startsWith("pc:") ? String(++pc % 10) : String.fromCharCode(97 + (en++ % 26));
    marks.set(piece.key, mark);
  }
  const at = new Map(shown.map(piece => [spotKey(...tokens[piece.key]), marks.get(piece.key)]));
  const rows = ["   " + Array.from({ length: MAP_COLS }, (_, x) => String.fromCharCode(65 + x)).join("")];
  for (let y = 0; y < MAP_ROWS; y++) {
    let line = String(y + 1).padStart(2) + " ";
    for (let x = 0; x < MAP_COLS; x++) line += at.get(spotKey(x, y)) ?? (wall.has(spotKey(x, y)) ? "#" : hazardAt(hazards, x, y) ? "!" : slow.has(spotKey(x, y)) ? "~" : ".");
    rows.push(line);
  }
  const party = shown.filter(piece => piece.key.startsWith("pc:") && !piece.down);
  const look = sightFn({ tokens, terrain });
  const lights = terrain.sight ? litTokens(terrain.sight) : {};
  const who = shown.map(piece => {
    const spot = tokens[piece.key];
    const hazard = hazardAt(hazards, spot[0], spot[1]);
    let line = marks.get(piece.key) + " " + piece.name + " " + squareName(spot) + (piece.down ? " (down)" : "") + (hazard ? " (standing in " + hazard + ")" : "") + (lights[piece.key] && !piece.down ? " (carries a " + LIGHTS[lights[piece.key]].name.toLowerCase() + ")" : "");
    if (piece.key.startsWith("en:") && !piece.down && party.length) {
      const near = party.map(other => ({ other, feet: mapFeet(spot, tokens[other.key]) })).sort((a, b) => a.feet - b.feet)[0];
      const sees = lineOfSight(spot, tokens[near.other.key], wall);
      const cover = sees ? coverWord(coverBonus(tokens[near.other.key], spot, wall)) : "";
      line += ": " + near.feet + " ft from " + String(near.other.name).replace(/^The /, "") + (sees ? "" : ", no line of sight") + (cover ? ", " + cover + " from them" : "");
      if (terrain.sight) {
        const tier = Math.max(0, ...party.map(other => lineOfSight(tokens[other.key], spot, wall) ? look(other.key, tokens[other.key], spot) : 0));
        if (tier < 2) line += tier ? ", only a shape to the party" : ", unseen by the party";
        if (!party.some(other => lineOfSight(spot, tokens[other.key], wall) && look(piece.key, spot, tokens[other.key]) > 0)) line += ", can't see any of them";
      }
    }
    return line;
  });
  const kinds = HAZARD_KINDS.map(kind => [kind, hazards.filter(spot => spot[2] === kind)]).filter(([, spots]) => spots.length);
  const hazardLine = kinds.length ? ["HAZARDS: " + kinds.map(([kind, spots]) => kind + " " + spots.map(squareName).join(" ")).join("; ")] : [];
  return ["BATTLE MAP (5-ft squares; columns A-L, rows 1-8; # wall, ~ difficult, ! hazard; digits the party, letters enemies):", ...rows, ...hazardLine, ...(terrain.sight ? ["SIGHT: " + sightText(terrain.sight)] : []), ...who].join("\n");
}
// The AI DM's map changes, one short line in its updates: "move Goblin 1 to
// C4; wall F2 F3; difficult D5; clear E4". Anything it can't read is left
// out. Returns { moves: [{ name, to }], walls, difficult, clear }.
export function readMapChanges(text) {
  const out = { moves: [], walls: [], difficult: [], clear: [], hazards: [] };
  for (const part of String(text ?? "").split(/[;\n]/).slice(0, 20)) {
    const line = part.trim();
    const move = line.match(/^move\s+(.{1,60}?)\s+to\s+([A-La-l]\s*[1-8])$/i);
    if (move) {
      const to = parseSquare(move[2]);
      if (to && out.moves.length < 8) out.moves.push({ name: move[1].trim(), to });
      continue;
    }
    const hazard = line.match(/^(fire|acid|poison|spikes)\s+(.+)$/i);
    if (hazard) {
      for (const word of hazard[2].split(/[\s,]+/)) {
        const spot = parseSquare(word);
        if (spot && out.hazards.length < 12) out.hazards.push([...spot, hazard[1].toLowerCase()]);
      }
      continue;
    }
    const paint = line.match(/^(wall|walls|difficult|clear)\s+(.+)$/i);
    if (!paint) continue;
    const kind = paint[1].toLowerCase().startsWith("wall") ? "walls" : paint[1].toLowerCase();
    for (const word of paint[2].split(/[\s,]+/)) {
      const spot = parseSquare(word);
      if (spot && out[kind].length < 12) out[kind].push(spot);
    }
  }
  return out;
}
export const mapChangesEmpty = changes => !changes || (!changes.moves?.length && !changes.walls?.length && !changes.difficult?.length && !changes.clear?.length && !changes.hazards?.length);
// What the DM's changes do on this map: enemy moves only (never a character,
// never into a wall or onto someone), and new ground only over an empty map or
// one the AI drew (never a layout the host painted). Squares with someone on
// them never become walls. enemies: [{ id, name }] standing in the fight.
// Returns { moves: [[key, x, y]], terrain: next terrain or null }.
export function mapChangePlan({ tokens = {}, terrain = {}, enemies = [] } = {}, changes) {
  const now = cleanTerrain(terrain);
  const placed = { ...tokens };
  const moves = [];
  const wallAt = (x, y, list) => list.some(spot => spot[0] === x && spot[1] === y);
  let next = null;
  const clear = changes?.clear ?? [];
  const keep = list => list.filter(([x, y]) => !wallAt(x, y, clear));
  const paint = changes && (changes.walls?.length || changes.difficult?.length || clear.length);
  let ground = { walls: now.walls, difficult: now.difficult, ai: now.ai };
  if (paint && (now.ai || (!now.walls.length && !now.difficult.length))) {
    const free = ([x, y]) => !tokenAt(placed, x, y);
    const walls = [...keep(now.walls), ...(changes.walls ?? []).filter(free)];
    const difficult = [...keep(now.difficult).filter(([x, y]) => !wallAt(x, y, walls)), ...(changes.difficult ?? []).filter(([x, y]) => !wallAt(x, y, walls))];
    ground = { walls, difficult, ai: true };
  }
  // Hazards come and go on any map (fire spreads through the host's room
  // too), never on a wall; a new one on a square replaces the old.
  const fresh = (changes?.hazards ?? []).filter(([x, y]) => !wallAt(x, y, ground.walls));
  const hazards = [...keep(now.hazards).filter(([x, y]) => !wallAt(x, y, ground.walls) && !fresh.some(spot => spot[0] === x && spot[1] === y)), ...fresh];
  next = cleanTerrain({ ...now, ...ground, hazards });
  if (JSON.stringify(next) === JSON.stringify(now)) next = null;
  const walls = (next ?? now).walls;
  for (const { name, to } of changes?.moves ?? []) {
    const foe = enemies.find(enemy => String(enemy.name).toLowerCase() === String(name).toLowerCase())
      ?? enemies.find(enemy => layoutName(enemy.name) === layoutName(name) && !moves.some(([key]) => key === "en:" + enemy.id));
    if (!foe || !placed["en:" + foe.id] || wallAt(to[0], to[1], walls) || tokenAt(placed, to[0], to[1])) continue;
    placed["en:" + foe.id] = to;
    moves.push(["en:" + foe.id, to[0], to[1]]);
  }
  return { moves, terrain: next };
}
// Areas of effect on the grid, measured from square centres: a radius
// around a point (Fireball), a cone from the caster towards a square (as
// wide as it is long: 53°), or a 5-ft-wide line.
export const AREAS = [
  { id: "r10", label: "10-ft radius", shape: "radius", feet: 10 },
  { id: "r15", label: "15-ft radius (Spirit Guardians)", shape: "radius", feet: 15 },
  { id: "r20", label: "20-ft radius (Fireball)", shape: "radius", feet: 20 },
  { id: "c15", label: "15-ft cone (Burning Hands)", shape: "cone", feet: 15 },
  { id: "c30", label: "30-ft cone (a breath weapon)", shape: "cone", feet: 30 },
  { id: "c60", label: "60-ft cone (Cone of Cold)", shape: "cone", feet: 60 },
  { id: "l60", label: "60-ft line", shape: "line", feet: 60 },
  { id: "l100", label: "100-ft line (Lightning Bolt)", shape: "line", feet: 100 }
];
export function areaSquares(area, origin, target) {
  const cells = [];
  const reach = area.feet / 5;
  for (let y = 0; y < MAP_ROWS; y++) for (let x = 0; x < MAP_COLS; x++) {
    if (area.shape === "radius") {
      if (Math.hypot(x - target[0], y - target[1]) <= reach) cells.push([x, y]);
      continue;
    }
    const [ox, oy] = origin;
    const dir = [target[0] - ox, target[1] - oy];
    const length = Math.hypot(...dir);
    const rel = [x - ox, y - oy];
    if (!length || (!rel[0] && !rel[1])) continue;
    const along = (rel[0] * dir[0] + rel[1] * dir[1]) / length;
    if (area.shape === "cone") {
      const distance = Math.hypot(...rel);
      if (distance <= reach + 0.25 && along > 0 && along / distance >= Math.cos(Math.atan(0.5)) - 1e-9) cells.push([x, y]);
    } else {
      const across = Math.abs(rel[0] * dir[1] - rel[1] * dir[0]) / length;
      if (along > 0 && along <= reach + 0.25 && across <= 0.5) cells.push([x, y]);
    }
  }
  return cells;
}

// ── Shield lasts until the start of the caster's next turn ──
// mark: { round, turn } when it was cast (the turn key then). Up while the
// fight hasn't reached the caster's next turn: later this round if their
// turn comes after the one it was cast in, otherwise next round.
export function shieldUp(mark, order, turn, round, casterKey) {
  if (!mark) return false;
  const at = key => order.findIndex(entry => entry.key === key);
  const cast = at(mark.turn);
  const mine = at(casterKey);
  const now = at(turn);
  if (mine < 0) return round === mark.round; // not in the order: this round only
  const endRound = mine > cast ? mark.round : mark.round + 1;
  if (round < mark.round) return false;
  return round < endRound || (round === endRound && now < mine);
}

// ── A level-up's numbers for a built-in sheet ──
// The app's own sheets (src/campaign.js) carry the attack bonuses, save DCs
// and spell slots the Combat tab uses. A level-up keeps the new proficiency
// bonus and slots as one line on the character's saved sheet ("any | ⚙️
// Level numbers — Proficiency +5; Slots 4/3/3/3/2/1"), and every phone puts
// them on the built-in sheet: attack bonuses, save DCs and "Spell attack" /
// "Spell save DC" move with proficiency, and the slots are replaced.
const NUMBERS_LINE = /^any \| ⚙️ Level numbers — (.*)$/mu;
export function readNumbers(moves) {
  const line = String(moves ?? "").match(NUMBERS_LINE)?.[1];
  if (!line) return null;
  const proficiency = Number(line.match(/Proficiency \+?(\d+)/)?.[1]);
  const slots = line.match(/Slots ([\d/]+)/)?.[1]?.split("/").map(Number).filter(Number.isFinite) ?? null;
  return { ...(proficiency >= 2 && proficiency <= 6 ? { proficiency } : {}), ...(slots?.length ? { slots: slots.slice(0, 9) } : {}) };
}
export function numbersLine({ proficiency, slots }) {
  const kept = (slots ?? []).slice(0, 9);
  while (kept.length && !kept[kept.length - 1]) kept.pop(); // no trailing empty levels
  const parts = [proficiency ? "Proficiency +" + proficiency : "", kept.length ? "Slots " + kept.join("/") : ""].filter(Boolean);
  return parts.length ? "any | ⚙️ Level numbers — " + parts.join("; ") : "";
}
export function withNumbersLine(moves, numbers) {
  const lines = String(moves ?? "").split("\n").filter(line => !NUMBERS_LINE.test(line.trim()));
  const line = numbersLine(numbers);
  return [...lines, ...(line ? [line] : [])].join("\n");
}
export function sheetWithNumbers(base, numbers) {
  if (!base || !numbers) return base;
  const baseProficiency = Number.parseInt(Object.fromEntries(base.combat ?? []).Proficiency ?? "", 10);
  const delta = numbers.proficiency && Number.isFinite(baseProficiency) ? numbers.proficiency - baseProficiency : 0;
  const bump = value => (Number.parseInt(value, 10) + delta >= 0 ? "+" : "") + (Number.parseInt(value, 10) + delta);
  return {
    ...base,
    attacks: (base.attacks ?? []).map(attack => attack.dmSet ? attack : ({ ...attack,
      ...(Number.isFinite(attack.hit) ? { hit: attack.hit + delta } : {}),
      ...(Number.isFinite(attack.dc) ? { dc: attack.dc + delta } : {}) })),
    combat: (base.combat ?? []).map(([label, value]) => label === "Proficiency" && delta ? [label, "+" + numbers.proficiency] : [label, value]),
    rolls: (base.rolls ?? []).map(([label, value]) => delta && label === "Spell attack" ? [label, bump(value)]
      : delta && label === "Spell save DC" ? [label, String(Number.parseInt(value, 10) + delta)] : [label, value]),
    resources: (base.resources ?? []).map(resource => resource.slots && numbers.slots
      ? { ...resource, slots: Object.fromEntries(numbers.slots.map((count, i) => [i + 1, count]).filter(([, count]) => count > 0)) } : resource)
  };
}

// ── The DM's edits to a saved sheet, on the built-in sheet ──
// "Edit character sheets" changes a character's text (role and abilities).
// The Attack card, the healing buttons, the AC and the quick numbers come
// from the built-in sheet, so an edit there used to change what a player
// read and not what the app rolled. These put the edited numbers on top.

// One way to write a line, however it was typed on a phone: "Combat | Volley
// of Arrows -- +6 to hit" reads as "combat | Volley of Arrows — +6 to hit",
// which every reader of a sheet (names, rules, suggestions, loot) expects.
export function tidyMoves(moves) {
  return String(moves ?? "").split("\n").map(line => {
    const bar = line.indexOf("|");
    const tag = bar < 0 ? "" : line.slice(0, bar).trim();
    const known = /^(combat|danger|aid|explore|social|any|check)$/i.test(tag);
    const body = known ? line.slice(bar + 1).trim() : line;
    const dash = body.indexOf(" — ");
    const typed = body.match(/\s*--+\s*/);
    const fixed = typed && typed.index > 0 && (dash < 0 || typed.index < dash)
      ? body.slice(0, typed.index) + " — " + body.slice(typed.index + typed[0].length) : body;
    return known ? tag.toLowerCase() + " | " + fixed : fixed;
  }).join("\n");
}
export const tidyParty = party => Array.isArray(party) ? party.map(member => ({ ...member, moves: tidyMoves(member?.moves) })) : party;

const roleAc = role => Number(String(role ?? "").match(/\bAC (\d+)\b/)?.[1]) || null;
const lineKey = name => String(name).toLowerCase().replace(/[‘’ʼ]/g, "'").replace(/^fighting style:\s*/, "").replace(/\s*\(.*?\)/g, "").trim();
// The numbers on the line that names an ability: every "+7 to hit" and every
// damage or healing roll, in order.
function lineNumbers(moves, name) {
  for (const line of tidyMoves(moves).split("\n")) {
    if (/^check\s*\|/i.test(line)) continue;
    const [list, ...rest] = line.slice(line.indexOf("|") + 1).split(" — ");
    if (!rest.length || !list.split(/,\s*/).some(entry => lineKey(entry) === lineKey(name))) continue;
    const text = rest.join(" — ").replace(/−/g, "-");
    return { hits: [...text.matchAll(/([+-]\d+) to hit/g)].map(match => Number(match[1])),
      dice: [...text.matchAll(/\b\d*d\d+(?:\s?[+-]\s?\d+(?!d))?/g)].map(match => match[0].replace(/\s/g, "")) };
  }
  return null;
}
// base: the built-in sheet (with any level-up numbers). shipped: the same
// character as the app ships them ({ role, moves }). member: as saved at the
// table. Only a number the DM changed from the shipped text is applied, so a
// sheet nobody edited, or one a level-up raised, stays as it was.
export function sheetWithEdits(base, shipped, member) {
  if (!base || !shipped || !member) return base;
  const edited = (name, at, field) => {
    const before = lineNumbers(shipped.moves, name)?.[field]?.[at];
    const now = lineNumbers(member.moves, name)?.[field]?.[at];
    return now !== undefined && now !== before ? { before, now } : null;
  };
  const relabel = new Map(); // quick numbers that repeat an attack's: old → new
  const attacks = (base.attacks ?? []).map((attack, order) => {
    if (attack.save) return attack;
    const line = attack.line ?? attack.name;
    const at = attack.pick ?? 0;
    const hit = Number.isFinite(attack.hit) ? edited(line, at, "hits") : null;
    const first = attack.steps?.[0] ?? attack.damage;
    const shippedDice = lineNumbers(shipped.moves, line)?.dice ?? [];
    // The line's roll has to be this attack's damage to begin with: a spell's
    // "4d6 fire" and a feature's extra die are left alone.
    const damage = shippedDice[at] === first ? edited(line, at, "dice") : null;
    const steps = attack.steps?.map((step, index) => shippedDice[index] === step ? edited(line, index, "dice")?.now ?? step : step);
    const next = { ...attack, ...(hit && hit.now !== attack.hit ? { hit: hit.now, dmSet: true } : {}), ...(damage ? { damage: damage.now, dmSet: true } : {}), ...(steps ? { steps } : {}) };
    if (next.hit !== attack.hit) relabel.set(attack.name, [signed(attack.hit), signed(next.hit)]);
    if (order === 0 && next.damage !== attack.damage) relabel.set("Damage", [attack.damage, next.damage]);
    return next;
  });
  const heals = base.heals?.map(entry => {
    const heal = lineNumbers(shipped.moves, entry.name)?.dice?.[0] === entry.heal ? edited(entry.name, 0, "dice") : null;
    return heal ? { ...entry, heal: heal.now } : entry;
  });
  const ac = roleAc(member.role);
  const newAc = ac && ac !== roleAc(shipped.role) ? String(ac) : null;
  return {
    ...base,
    attacks,
    ...(heals ? { heals } : {}),
    combat: (base.combat ?? []).map(([label, value]) => newAc && label === "AC" ? [label, newAc] : [label, value]),
    rolls: (base.rolls ?? []).map(([label, value]) => newAc && label === "AC" ? [label, newAc]
      : relabel.get(label)?.[0] === value ? [label, relabel.get(label)[1]] : [label, value])
  };
}
// The AC the DM just gave a character on the sheet form, or null when the
// role line's AC didn't change: the number saved with their HP follows it.
export function editedAc(before, after) {
  const now = roleAc(after?.role);
  return now && now !== roleAc(before?.role) ? now : null;
}
