import {
  AttackPower,
  BoardTile,
  DefensePower,
  HazardEffect,
  HeroDefinition,
  HeroId,
  RealmZone,
  SelfPowerUp,
} from './types';

export const MAX_ATTACK_SLOTS = 3;
export const MAX_DEFENSE_SLOTS = 3;
export const MAX_HP = 100;
export const MAX_XP = 100;
export const WIN_TILE = 100;

export const HEROES: Record<HeroId, HeroDefinition> = {
  thor: {
    id: 'thor',
    name: 'Thor',
    title: 'God of Thunder',
    universe: 'Marvel',
    image: './src/assets/images/hero_thor_figurine_1797085050274.jpg',
    accentHex: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.16)',
    passiveName: 'Stormborn',
    passiveDesc: 'All Attack powers deal +5 bonus HP damage.',
    signatureName: 'Bifrost Drop',
    signatureDesc: 'Advance +6 tiles and zap rival for 15 HP if within 12 tiles.',
    heroAttacks: [
      'thor_mjolnir_toss',
      'thor_thunder_shock',
      'thor_stormbreaker_cleave',
      'thor_bifrost_overdrive',
    ],
  },
  captain: {
    id: 'captain',
    name: 'Captain America',
    title: 'First Vanguard',
    universe: 'Marvel',
    image: './src/assets/images/hero_captain_figurine_1797085051887.jpg',
    accentHex: '#EF4444',
    accentSoft: 'rgba(239, 68, 68, 0.16)',
    passiveName: 'Vanguard Shield',
    passiveDesc: 'Starts every match with 1 Vibranium Shield auto-defense.',
    signatureName: 'Tactical Rally',
    signatureDesc: 'Restore +25 HP and surge +5 tiles forward.',
    heroAttacks: [
      'cap_shield_ricochet',
      'cap_concussion_bash',
      'cap_vibranium_slam',
      'cap_assemble_strike',
    ],
  },
  spider: {
    id: 'spider',
    name: 'Spider-Man',
    title: 'Web Acrobat',
    universe: 'Marvel',
    image: './src/assets/images/hero_spider_figurine_1797085053026.jpg',
    accentHex: '#F43F5E',
    accentSoft: 'rgba(244, 63, 94, 0.16)',
    passiveName: 'Spider-Sense',
    passiveDesc: 'Automatically evades the first Hazard tile landed on.',
    signatureName: 'Web Zip Ambush',
    signatureDesc: 'Swing +5 tiles ahead and load a free Web-Snare Pullback attack.',
    heroAttacks: [
      'spider_web_yank',
      'spider_web_cocoon',
      'spider_iron_barrage',
      'spider_symbiote_slam',
    ],
  },
  batman: {
    id: 'batman',
    name: 'Batman',
    title: 'Dark Knight',
    universe: 'DC',
    image: './src/assets/images/hero_batman_figurine_1797085054516.jpg',
    accentHex: '#94A3B8',
    accentSoft: 'rgba(148, 163, 184, 0.18)',
    passiveName: 'Prep Time',
    passiveDesc: 'Starts every match with 1 free Batarang EMP attack and +15 starting XP.',
    signatureName: 'Contingency Plan',
    signatureDesc: 'Advance +4 tiles and equip a Bat-Grapple auto-defense.',
    heroAttacks: [
      'bat_twin_batarangs',
      'bat_cryo_emp',
      'bat_missile_strike',
      'bat_knight_protocol',
    ],
  },
  goku: {
    id: 'goku',
    name: 'Goku',
    title: 'Super Saiyan',
    universe: 'Dragon Ball',
    image: './src/assets/images/hero_goku_figurine_1797085054571.jpg',
    accentHex: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.18)',
    passiveName: 'Zenkai Surge',
    passiveDesc: 'Recovers to 75 HP on Health Collapse (vs 60) and surges +35 Power XP.',
    signatureName: 'Super Saiyan Burst',
    signatureDesc: 'Power leap +7 tiles forward and recover +15 HP.',
    heroAttacks: [
      'goku_ki_volley',
      'goku_solar_flare',
      'goku_kamehameha_wave',
      'goku_spirit_bomb',
    ],
  },
};

export const HERO_LIST: HeroDefinition[] = [
  HEROES.thor,
  HEROES.captain,
  HEROES.spider,
  HEROES.batman,
  HEROES.goku,
];

export const ATTACK_POWERS: Record<string, AttackPower> = {
  // ---- HERO XP-UNLOCKED MOVESETS (4 tiers per hero: 25, 45, 70, 95 XP) ----

  // Thor
  thor_mjolnir_toss: {
    id: 'thor_mjolnir_toss',
    name: 'Mjolnir Toss',
    category: 'attack',
    sticker: 'stormbreaker',
    powerLevel: 15,
    xpCost: 25,
    heroId: 'thor',
    damage: 15,
    knockback: 3,
    freezeTurns: 0,
    description: 'Hurls Mjolnir for 15 HP damage and knocks rival down 3 tiles.',
  },
  thor_thunder_shock: {
    id: 'thor_thunder_shock',
    name: 'Thunder Shock',
    category: 'attack',
    sticker: 'timestonestrike',
    powerLevel: 20,
    xpCost: 45,
    heroId: 'thor',
    damage: 18,
    knockback: 0,
    freezeTurns: 1,
    description: 'Paralyzing lightning deals 18 HP and makes rival skip 1 turn.',
  },
  thor_stormbreaker_cleave: {
    id: 'thor_stormbreaker_cleave',
    name: 'Stormbreaker Cleave',
    category: 'attack',
    sticker: 'stormbreaker',
    powerLevel: 35,
    xpCost: 70,
    heroId: 'thor',
    damage: 32,
    knockback: 6,
    freezeTurns: 0,
    description: 'Heavy Uru thunder slash for 32 HP and -6 tile knockback.',
  },
  thor_bifrost_overdrive: {
    id: 'thor_bifrost_overdrive',
    name: 'Bifrost Overdrive',
    category: 'attack',
    sticker: 'kamehameha',
    powerLevel: 50,
    xpCost: 95,
    heroId: 'thor',
    damage: 48,
    knockback: 10,
    freezeTurns: 0,
    description: 'Ultimate Asgardian beam deals 48 HP and blasts rival back 10 tiles!',
  },

  // Captain America
  cap_shield_ricochet: {
    id: 'cap_shield_ricochet',
    name: 'Shield Ricochet',
    category: 'attack',
    sticker: 'repulsor',
    powerLevel: 15,
    xpCost: 25,
    heroId: 'captain',
    damage: 14,
    knockback: 3,
    freezeTurns: 0,
    description: 'Bouncing shield strike deals 14 HP and pushes rival down 3 tiles.',
  },
  cap_concussion_bash: {
    id: 'cap_concussion_bash',
    name: 'Concussion Bash',
    category: 'attack',
    sticker: 'timestonestrike',
    powerLevel: 20,
    xpCost: 45,
    heroId: 'captain',
    damage: 16,
    knockback: 0,
    freezeTurns: 1,
    description: 'Shockwave bash deals 16 HP and stuns rival for 1 full turn.',
  },
  cap_vibranium_slam: {
    id: 'cap_vibranium_slam',
    name: 'Vibranium Slam',
    category: 'attack',
    sticker: 'stormbreaker',
    powerLevel: 35,
    xpCost: 70,
    heroId: 'captain',
    damage: 30,
    knockback: 6,
    freezeTurns: 0,
    description: 'Kinetic shield slam deals 30 HP and sends rival back 6 tiles.',
  },
  cap_assemble_strike: {
    id: 'cap_assemble_strike',
    name: 'Assemble Strike',
    category: 'attack',
    sticker: 'kamehameha',
    powerLevel: 50,
    xpCost: 95,
    heroId: 'captain',
    damage: 46,
    knockback: 10,
    freezeTurns: 0,
    description: 'Ultimate Vanguard assault deals 46 HP and knocks rival back 10 tiles!',
  },

  // Spider-Man
  spider_web_yank: {
    id: 'spider_web_yank',
    name: 'Web Yank',
    category: 'attack',
    sticker: 'websnare',
    powerLevel: 15,
    xpCost: 25,
    heroId: 'spider',
    damage: 14,
    knockback: 4,
    freezeTurns: 0,
    description: 'Snatches rival for 14 HP and pulls them back 4 tiles.',
  },
  spider_web_cocoon: {
    id: 'spider_web_cocoon',
    name: 'Web Cocoon',
    category: 'attack',
    sticker: 'timestonestrike',
    powerLevel: 20,
    xpCost: 45,
    heroId: 'spider',
    damage: 15,
    knockback: 0,
    freezeTurns: 1,
    description: 'Traps rival in reinforced webbing for 15 HP and skips their next turn.',
  },
  spider_iron_barrage: {
    id: 'spider_iron_barrage',
    name: 'Iron Spider Barrage',
    category: 'attack',
    sticker: 'repulsor',
    powerLevel: 35,
    xpCost: 70,
    heroId: 'spider',
    damage: 30,
    knockback: 6,
    freezeTurns: 0,
    description: 'Multi-waldo combo deals 30 HP and knocks rival back 6 tiles.',
  },
  spider_symbiote_slam: {
    id: 'spider_symbiote_slam',
    name: 'Symbiote Surge Slam',
    category: 'attack',
    sticker: 'websnare',
    powerLevel: 50,
    xpCost: 95,
    heroId: 'spider',
    damage: 45,
    knockback: 10,
    freezeTurns: 0,
    description: 'Ultimate acrobatic slam deals 45 HP and drags rival down 10 tiles!',
  },

  // Batman
  bat_twin_batarangs: {
    id: 'bat_twin_batarangs',
    name: 'Twin Batarangs',
    category: 'attack',
    sticker: 'batarang',
    powerLevel: 15,
    xpCost: 25,
    heroId: 'batman',
    damage: 15,
    knockback: 3,
    freezeTurns: 0,
    description: 'Razor Batarangs deal 15 HP and force rival back 3 tiles.',
  },
  bat_cryo_emp: {
    id: 'bat_cryo_emp',
    name: 'Cryo EMP Grenade',
    category: 'attack',
    sticker: 'timestonestrike',
    powerLevel: 20,
    xpCost: 45,
    heroId: 'batman',
    damage: 16,
    knockback: 0,
    freezeTurns: 1,
    stripDefense: true,
    description: 'EMP blast deals 16 HP, skips rival turn, and strips 1 defense if unblocked.',
  },
  bat_missile_strike: {
    id: 'bat_missile_strike',
    name: 'Batmobile Missile',
    category: 'attack',
    sticker: 'repulsor',
    powerLevel: 35,
    xpCost: 70,
    heroId: 'batman',
    damage: 32,
    knockback: 6,
    freezeTurns: 0,
    description: 'Targeted Batmobile salvo deals 32 HP and blasts rival back 6 tiles.',
  },
  bat_knight_protocol: {
    id: 'bat_knight_protocol',
    name: 'Dark Knight Protocol',
    category: 'attack',
    sticker: 'batarang',
    powerLevel: 50,
    xpCost: 95,
    heroId: 'batman',
    damage: 48,
    knockback: 10,
    freezeTurns: 0,
    stripDefense: true,
    description: 'Ultimate contingency strike deals 48 HP and knocks rival down 10 tiles!',
  },

  // Goku
  goku_ki_volley: {
    id: 'goku_ki_volley',
    name: 'Ki Blast Volley',
    category: 'attack',
    sticker: 'repulsor',
    powerLevel: 15,
    xpCost: 25,
    heroId: 'goku',
    damage: 15,
    knockback: 3,
    freezeTurns: 0,
    description: 'Rapid golden Ki blasts deal 15 HP and knock rival down 3 tiles.',
  },
  goku_solar_flare: {
    id: 'goku_solar_flare',
    name: 'Solar Flare',
    category: 'attack',
    sticker: 'timestonestrike',
    powerLevel: 20,
    xpCost: 45,
    heroId: 'goku',
    damage: 16,
    knockback: 0,
    freezeTurns: 1,
    description: 'Blinding flash deals 16 HP and forces rival to skip 1 full turn.',
  },
  goku_kamehameha_wave: {
    id: 'goku_kamehameha_wave',
    name: 'Kamehameha Wave',
    category: 'attack',
    sticker: 'kamehameha',
    powerLevel: 38,
    xpCost: 70,
    heroId: 'goku',
    damage: 35,
    knockback: 6,
    freezeTurns: 0,
    description: 'Signature blue energy beam deals 35 HP and blasts rival back 6 tiles.',
  },
  goku_spirit_bomb: {
    id: 'goku_spirit_bomb',
    name: 'Spirit Bomb',
    category: 'attack',
    sticker: 'kamehameha',
    powerLevel: 55,
    xpCost: 95,
    heroId: 'goku',
    damage: 50,
    knockback: 10,
    freezeTurns: 0,
    description: 'Ultimate planetary sphere deals 50 HP and sends rival tumbling 10 tiles!',
  },

  // ---- BONUS BOARD ATTACK PICKUPS (0 XP cost — free tactical cards!) ----
  stormbreaker: {
    id: 'stormbreaker',
    name: 'Stormbreaker Lightning',
    category: 'attack',
    sticker: 'stormbreaker',
    powerLevel: 30,
    xpCost: 0,
    damage: 30,
    knockback: 4,
    freezeTurns: 0,
    description: 'Bonus card (0 XP): 30 HP thunder damage and blasts rival back 4 tiles.',
  },
  repulsor: {
    id: 'repulsor',
    name: 'Repulsor Barrage',
    category: 'attack',
    sticker: 'repulsor',
    powerLevel: 20,
    xpCost: 0,
    damage: 20,
    knockback: 6,
    freezeTurns: 0,
    description: 'Bonus card (0 XP): Twin arc blasts for 20 HP and -6 tile knockback.',
  },
  kamehameha: {
    id: 'kamehameha',
    name: 'Super Kamehameha',
    category: 'attack',
    sticker: 'kamehameha',
    powerLevel: 50,
    xpCost: 0,
    damage: 50,
    knockback: 3,
    freezeTurns: 0,
    description: 'Bonus card (0 XP): Devastating 50 HP beam and -3 tile knockback.',
  },
  time_freeze: {
    id: 'time_freeze',
    name: 'Time Stone Freeze',
    category: 'attack',
    sticker: 'timestonestrike',
    powerLevel: 15,
    xpCost: 0,
    damage: 15,
    knockback: 0,
    freezeTurns: 1,
    description: 'Bonus card (0 XP): Deals 15 HP and freezes rival for 1 full turn.',
  },
  web_snare: {
    id: 'web_snare',
    name: 'Web-Snare Pullback',
    category: 'attack',
    sticker: 'websnare',
    powerLevel: 10,
    xpCost: 0,
    damage: 10,
    knockback: 10,
    freezeTurns: 0,
    description: 'Bonus card (0 XP): Deals 10 HP and yanks rival down 10 tiles.',
  },
  batarang_emp: {
    id: 'batarang_emp',
    name: 'Batarang EMP',
    category: 'attack',
    sticker: 'batarang',
    powerLevel: 25,
    xpCost: 0,
    damage: 25,
    knockback: 2,
    freezeTurns: 0,
    stripDefense: true,
    description: 'Bonus card (0 XP): Deals 25 HP, -2 tiles, and strips 1 unspent Defense.',
  },
};

export const DEFENSE_POWERS: Record<string, DefensePower> = {
  vibranium_shield: {
    id: 'vibranium_shield',
    name: 'Vibranium Shield',
    category: 'defense',
    sticker: 'vibranium_shield',
    damageReduction: 1,
    blocksKnockback: true,
    blocksFreeze: true,
    description: 'Auto-blocks 100% of HP damage, knockback, and freeze.',
  },
  mirror_dimension: {
    id: 'mirror_dimension',
    name: 'Mirror Dimension',
    category: 'defense',
    sticker: 'mirror_dim',
    damageReduction: 1,
    blocksKnockback: true,
    blocksFreeze: true,
    reflectsAttack: true,
    description: 'Auto-reflects 50% damage + knockback/freeze back at the attacker!',
  },
  nanotech_armor: {
    id: 'nanotech_armor',
    name: 'Nanotech Armor',
    category: 'defense',
    sticker: 'nanotech',
    damageReduction: 0.75,
    blocksKnockback: true,
    blocksFreeze: false,
    healAmount: 15,
    description: 'Auto-absorbs 75% damage, stops knockback, and repairs +15 HP.',
  },
  ultra_instinct: {
    id: 'ultra_instinct',
    name: 'Ultra Instinct Dodge',
    category: 'defense',
    sticker: 'ultra_instinct',
    damageReduction: 1,
    blocksKnockback: true,
    blocksFreeze: true,
    counterLeap: 3,
    description: 'Auto-evades all damage and counter-leaps +3 tiles ahead!',
  },
  bat_grapple: {
    id: 'bat_grapple',
    name: 'Bat-Grapple Anchor',
    category: 'defense',
    sticker: 'bat_grapple',
    damageReduction: 0.5,
    blocksKnockback: true,
    blocksFreeze: true,
    description: 'Auto-cuts damage by 50%, anchors tile position, and resists Freeze.',
  },
};

export const SELF_POWER_UPS: Record<string, SelfPowerUp> = {
  bifrost_warp: {
    id: 'bifrost_warp',
    name: 'Bifrost Warp',
    category: 'self',
    sticker: 'bifrost',
    moveForward: 10,
    healAmount: 0,
    xpGain: 15,
    description: 'Teleports +10 spaces up the board and charges +15 Power XP!',
  },
  instant_transmission: {
    id: 'instant_transmission',
    name: 'Instant Transmission',
    category: 'self',
    sticker: 'instant_tx',
    moveForward: 8,
    healAmount: 0,
    xpGain: 15,
    description: 'Warps +8 spaces forward and charges +15 Power XP.',
  },
  arc_thruster: {
    id: 'arc_thruster',
    name: 'Arc Thruster Boost',
    category: 'self',
    sticker: 'arc_thruster',
    moveForward: 6,
    healAmount: 10,
    xpGain: 12,
    description: 'Boosts +6 spaces, restores +10 HP, and adds +12 Power XP.',
  },
  storm_surge: {
    id: 'storm_surge',
    name: 'Thunder Charge',
    category: 'self',
    sticker: 'storm_surge',
    moveForward: 5,
    healAmount: 10,
    xpGain: 15,
    description: 'Surges +5 spaces, +10 HP, and charges +15 Power XP.',
  },
  senzu_bean: {
    id: 'senzu_bean',
    name: 'Senzu Vitality',
    category: 'self',
    sticker: 'senzu',
    moveForward: 0,
    healAmount: 35,
    xpGain: 20,
    cleanseFreeze: true,
    description: 'Restores +35 HP, +20 Power XP, and clears Time Freeze.',
  },
  web_overdrive: {
    id: 'web_overdrive',
    name: 'Web-Sling Overdrive',
    category: 'self',
    sticker: 'websling',
    moveForward: 4,
    healAmount: 0,
    bonusRoll: true,
    description: 'Swings +4 spaces forward and grants a Bonus Dice Roll!',
  },
};

export const HAZARD_EFFECTS: Record<string, HazardEffect> = {
  kryptonite: {
    id: 'kryptonite',
    name: 'Kryptonite Field',
    category: 'hazard',
    sticker: 'kryptonite',
    damage: 20,
    knockback: 0,
    freezeTurns: 0,
    description: 'Radiation drains 20 HP on impact.',
  },
  time_loop: {
    id: 'time_loop',
    name: 'Time Loop Rift',
    category: 'hazard',
    sticker: 'timeloop',
    damage: 10,
    knockback: 6,
    freezeTurns: 0,
    description: 'Pulls you back 6 spaces and deals 10 HP damage.',
  },
  gravity_chamber: {
    id: 'gravity_chamber',
    name: '100x Gravity Chamber',
    category: 'hazard',
    sticker: 'gravity',
    damage: 15,
    knockback: 4,
    freezeTurns: 0,
    description: 'Crushing gravity deals 15 HP and knocks you back 4 spaces.',
  },
  symbiote_trap: {
    id: 'symbiote_trap',
    name: 'Symbiote Snare',
    category: 'hazard',
    sticker: 'symbiote',
    damage: 10,
    knockback: 0,
    freezeTurns: 1,
    description: 'Deals 10 HP and binds you for 1 turn.',
  },
};

export function getZoneForTile(tile: number): RealmZone {
  if (tile <= 25) return 'metro';
  if (tile <= 50) return 'tech';
  if (tile <= 75) return 'asgard';
  return 'cosmic';
}

export const ZONE_LABELS: Record<RealmZone, { name: string; range: string }> = {
  metro: { name: 'Metro Streets', range: '1–25' },
  tech: { name: 'Stark Spire', range: '26–50' },
  asgard: { name: 'Asgard Bridge', range: '51–75' },
  cosmic: { name: 'Cosmic Summit', range: '76–100' },
};

// Rebalanced Board: Prominent Attacks (13 tiles) + Strategic Rare Defenses (4 tiles) + Self-Boosts + Hazards
const SPECIAL_TILES: Record<number, BoardTile['special']> = {
  // Metro Streets (1–25)
  4: { category: 'self', powerId: 'storm_surge' },          // -> 9
  6: { category: 'attack', powerId: 'repulsor' },
  8: { category: 'attack', powerId: 'batarang_emp' },
  11: { category: 'self', powerId: 'web_overdrive' },       // -> 15 + bonus roll
  13: { category: 'attack', powerId: 'stormbreaker' },
  16: { category: 'hazard', powerId: 'kryptonite' },
  18: { category: 'defense', powerId: 'vibranium_shield' }, // Rare Defense #1
  21: { category: 'self', powerId: 'bifrost_warp' },        // -> 31
  23: { category: 'attack', powerId: 'web_snare' },

  // Stark Spire (26–50)
  27: { category: 'attack', powerId: 'repulsor' },
  29: { category: 'hazard', powerId: 'time_loop' },         // -> 23
  33: { category: 'self', powerId: 'arc_thruster' },        // -> 39
  35: { category: 'attack', powerId: 'time_freeze' },
  38: { category: 'self', powerId: 'senzu_bean' },
  41: { category: 'defense', powerId: 'mirror_dimension' }, // Rare Defense #2
  44: { category: 'attack', powerId: 'batarang_emp' },
  47: { category: 'hazard', powerId: 'gravity_chamber' },   // -> 43
  49: { category: 'self', powerId: 'instant_transmission' }, // -> 57

  // Asgard Bridge (51–75)
  53: { category: 'attack', powerId: 'kamehameha' },
  55: { category: 'attack', powerId: 'stormbreaker' },
  58: { category: 'hazard', powerId: 'symbiote_trap' },
  61: { category: 'self', powerId: 'bifrost_warp' },        // -> 71
  64: { category: 'attack', powerId: 'stormbreaker' },
  67: { category: 'self', powerId: 'senzu_bean' },
  69: { category: 'defense', powerId: 'nanotech_armor' },   // Rare Defense #3
  72: { category: 'hazard', powerId: 'time_loop' },         // -> 66
  74: { category: 'attack', powerId: 'web_snare' },

  // Cosmic Summit (76–100)
  77: { category: 'self', powerId: 'web_overdrive' },       // -> 81 + bonus roll
  79: { category: 'attack', powerId: 'batarang_emp' },
  82: { category: 'attack', powerId: 'kamehameha' },
  85: { category: 'hazard', powerId: 'kryptonite' },
  87: { category: 'self', powerId: 'arc_thruster' },        // -> 93
  89: { category: 'attack', powerId: 'time_freeze' },
  91: { category: 'defense', powerId: 'ultra_instinct' },   // Rare Defense #4
  94: { category: 'hazard', powerId: 'gravity_chamber' },   // -> 90
  96: { category: 'hazard', powerId: 'time_loop' },         // -> 90
};

export const BOARD_TILES: BoardTile[] = Array.from({ length: 100 }, (_, index) => {
  const tile = index + 1;
  return {
    tile,
    zone: getZoneForTile(tile),
    special: SPECIAL_TILES[tile],
  };
});

export function getBoardTile(tileNumber: number): BoardTile {
  const clamped = Math.max(1, Math.min(100, Math.round(tileNumber)));
  return BOARD_TILES[clamped - 1];
}

export function getPowerDetails(special: BoardTile['special']) {
  if (!special) return null;
  switch (special.category) {
    case 'attack':
      return ATTACK_POWERS[special.powerId] ?? null;
    case 'defense':
      return DEFENSE_POWERS[special.powerId] ?? null;
    case 'self':
      return SELF_POWER_UPS[special.powerId] ?? null;
    case 'hazard':
      return HAZARD_EFFECTS[special.powerId] ?? null;
  }
}

export function getHeroAttacks(heroId: HeroId): AttackPower[] {
  return HEROES[heroId].heroAttacks
    .map((id) => ATTACK_POWERS[id])
    .filter((a): a is AttackPower => Boolean(a));
}
