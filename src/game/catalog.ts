import {
  AttackPower,
  HazardPower,
  HeroDefinition,
  HeroId,
  SelfPowerUp,
  SpecialTile,
} from './types';

export const WIN_TILE = 100;
export const BOARD_SIZE = 100;
export const BOARD_COLS = 10;
export const MAX_XP = 100;
export const MAX_ROLL_XP = 10;
export const HERO_ATTACK_SLOTS = 4;
export const ATTACK_COOLDOWN_TURNS = 4;
export const DEFENDER_ATTACK_LOCKOUT_TURNS = 1;
export const COLLAPSE_DROP_TILES = 20;

export const HEROES: Record<HeroId, HeroDefinition> = {
  thor: {
    id: 'thor',
    name: 'Thor',
    title: 'God of Thunder',
    tagline: 'Heavy lightning strikes & huge forward surges.',
    primaryColor: 'from-sky-600 via-blue-700 to-indigo-900',
    secondaryColor: 'bg-sky-500/20 border-sky-400/50 text-sky-200',
    accentHex: '#38bdf8',
    badgeText: 'THUNDER',
    maxHp: 110,
    passiveName: 'Thunder Might',
    passiveDesc: 'All Hero Attacks deal +5 bonus HP damage.',
    signatureName: 'Bifrost Ascent',
    signatureDesc: 'Surge +8 spaces ahead and restore +15 HP immediately.',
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
    title: 'First Avenger',
    tagline: 'Tough Vibranium resilience & tactical shield knockbacks.',
    primaryColor: 'from-blue-600 via-red-700 to-slate-900',
    secondaryColor: 'bg-blue-500/20 border-blue-400/50 text-blue-200',
    accentHex: '#3b82f6',
    badgeText: 'SHIELD',
    maxHp: 115,
    passiveName: 'Super Soldier Grit',
    passiveDesc: 'Takes 20% less HP damage from rival attacks & hazards.',
    signatureName: 'Shield Rally',
    signatureDesc: 'Restore +35 HP and advance +4 spaces immediately.',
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
    title: 'Web-Slinger',
    tagline: 'Fast XP charge, web-yank knockbacks & hazard agility.',
    primaryColor: 'from-rose-600 via-red-700 to-blue-950',
    secondaryColor: 'bg-rose-500/20 border-rose-400/50 text-rose-200',
    accentHex: '#f43f5e',
    badgeText: 'AGILITY',
    maxHp: 100,
    passiveName: 'Spider Agility',
    passiveDesc: 'Gains +2 bonus Power XP every roll (max 10/roll) & takes 5 less hazard damage.',
    signatureName: 'Web Zip Ambush',
    signatureDesc: 'Swing +6 spaces ahead and charge +25 Power XP.',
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
    tagline: 'Starts battle-ready with bonus XP & ruthless knockbacks.',
    primaryColor: 'from-slate-700 via-zinc-800 to-amber-950',
    secondaryColor: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
    accentHex: '#f59e0b',
    badgeText: 'TACTICAL',
    maxHp: 105,
    passiveName: 'Tactical Prep',
    passiveDesc: 'Starts with +25 Power XP & gains +2 bonus Power XP every roll (max 10/roll).',
    signatureName: 'Batwing Strike',
    signatureDesc: 'Air-strike rival for 20 HP damage and knock them back 4 spaces.',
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
    title: 'Saiyan Warrior',
    tagline: 'Massive Ki blasts & Zenkai comeback power.',
    primaryColor: 'from-orange-500 via-amber-600 to-blue-950',
    secondaryColor: 'bg-orange-500/20 border-orange-400/50 text-orange-200',
    accentHex: '#f97316',
    badgeText: 'SAIYAN',
    maxHp: 105,
    passiveName: 'Saiyan Zenkai',
    passiveDesc: 'Health Collapse revives at 75 HP with +35 bonus Power XP.',
    signatureName: 'Super Saiyan Surge',
    signatureDesc: 'Restore +25 HP and gain +35 Power XP without ending your turn.',
    heroAttacks: [
      'goku_ki_volley',
      'goku_solar_flare',
      'goku_kamehameha_wave',
      'goku_spirit_bomb',
    ],
  },
};

export const HERO_LIST: HeroDefinition[] = Object.values(HEROES);

/**
 * Board Boost & Health Tiles — ONLY Health Points & Moving Forward!
 */
export const SELF_POWER_UPS: Record<string, SelfPowerUp> = {
  hyper_warp: {
    id: 'hyper_warp',
    name: 'Hyper Warp +20',
    shortLabel: '+20',
    icon: '🚀',
    description: 'Rocket +20 tiles up the board & gain +15 Power XP!',
    advanceSpaces: 20,
    xpBonus: 15,
  },
  quantum_leap: {
    id: 'quantum_leap',
    name: 'Quantum Leap +15',
    shortLabel: '+15',
    icon: '🌌',
    description: 'Warp +15 tiles forward & gain +12 Power XP!',
    advanceSpaces: 15,
    xpBonus: 12,
  },
  bifrost_warp: {
    id: 'bifrost_warp',
    name: 'Bifrost Warp +10',
    shortLabel: '+10',
    icon: '🌈',
    description: 'Teleport +10 tiles forward & gain +10 Power XP.',
    advanceSpaces: 10,
    xpBonus: 10,
  },
  instant_transmission: {
    id: 'instant_transmission',
    name: 'Instant Dash +8',
    shortLabel: '+8',
    icon: '✨',
    description: 'Blink +8 tiles forward & gain +10 Power XP.',
    advanceSpaces: 8,
    xpBonus: 10,
  },
  arc_thruster: {
    id: 'arc_thruster',
    name: 'Arc Thruster',
    shortLabel: '+6/+15HP',
    icon: '🔥',
    description: 'Boost +6 tiles forward and restore +15 HP.',
    advanceSpaces: 6,
    healHp: 15,
    xpBonus: 8,
  },
  storm_surge: {
    id: 'storm_surge',
    name: 'Storm Surge',
    shortLabel: '+5/+20HP',
    icon: '⚡',
    description: 'Advance +5 tiles and restore +20 HP.',
    advanceSpaces: 5,
    healHp: 20,
    xpBonus: 8,
  },
  web_overdrive: {
    id: 'web_overdrive',
    name: 'Bonus Sprint',
    shortLabel: '+4 Roll',
    icon: '🕸️',
    description: 'Advance +4 tiles & immediately earn a Bonus Roll!',
    advanceSpaces: 4,
    bonusRoll: true,
    xpBonus: 8,
  },
  senzu_bean: {
    id: 'senzu_bean',
    name: 'Senzu Bean',
    shortLabel: '+35 HP',
    icon: '💚',
    description: 'Restore +35 HP, cleanse Freeze, and gain +10 XP.',
    healHp: 35,
    cleanseFreeze: true,
    xpBonus: 10,
  },
  vitality_surge: {
    id: 'vitality_surge',
    name: 'Vitality Well',
    shortLabel: '+25 HP',
    icon: '❤️',
    description: 'Restore +25 HP & charge +12 Power XP.',
    healHp: 25,
    xpBonus: 12,
  },
  med_bay: {
    id: 'med_bay',
    name: 'Hero Med-Bay',
    shortLabel: '+20 HP',
    icon: '🩺',
    description: 'Restore +20 HP & advance +2 spaces.',
    healHp: 20,
    advanceSpaces: 2,
    xpBonus: 8,
  },
};

/**
 * Hero XP Attacks — unlocked by charging Power XP, reducing rival HP & knocking them down positions.
 */
export const ATTACK_POWERS: Record<string, AttackPower> = {
  // --- THOR ---
  thor_mjolnir_toss: {
    id: 'thor_mjolnir_toss',
    heroId: 'thor',
    tier: 1,
    xpCost: 25,
    name: 'Mjolnir Toss',
    shortLabel: 'Mjolnir',
    icon: '🔨',
    description: 'Hurl Mjolnir for 20 HP damage & knock rival back 4 spaces.',
    damage: 20,
    knockback: 4,
  },
  thor_thunder_shock: {
    id: 'thor_thunder_shock',
    heroId: 'thor',
    tier: 2,
    xpCost: 45,
    name: 'Thunder Shock',
    shortLabel: 'T-Shock',
    icon: '⚡',
    description: 'Stun rival for 25 HP damage, knock back 4 spaces & skip 1 turn.',
    damage: 25,
    knockback: 4,
    skipTurn: true,
  },
  thor_stormbreaker_cleave: {
    id: 'thor_stormbreaker_cleave',
    heroId: 'thor',
    tier: 3,
    xpCost: 70,
    name: 'Stormbreaker Cleave',
    shortLabel: 'Stormbrk',
    icon: '🪓',
    description: 'Massive 35 HP strike & blast rival back 7 spaces.',
    damage: 35,
    knockback: 7,
  },
  thor_bifrost_overdrive: {
    id: 'thor_bifrost_overdrive',
    heroId: 'thor',
    tier: 4,
    xpCost: 95,
    name: 'Bifrost Wave',
    shortLabel: 'Bifrost',
    icon: '🌩️',
    description: 'ULTIMATE: Deal 45 HP damage & hurl rival back 10 spaces!',
    damage: 45,
    knockback: 10,
  },

  // --- CAPTAIN AMERICA ---
  cap_shield_ricochet: {
    id: 'cap_shield_ricochet',
    heroId: 'captain',
    tier: 1,
    xpCost: 25,
    name: 'Shield Ricochet',
    shortLabel: 'Ricochet',
    icon: '🛡️',
    description: 'Bounce the shield for 18 HP damage & push rival back 4 spaces.',
    damage: 18,
    knockback: 4,
  },
  cap_concussion_bash: {
    id: 'cap_concussion_bash',
    heroId: 'captain',
    tier: 2,
    xpCost: 45,
    name: 'Concussion Bash',
    shortLabel: 'Bash',
    icon: '💥',
    description: 'Deal 22 HP damage, push back 5 spaces & stun rival for 1 turn.',
    damage: 22,
    knockback: 5,
    skipTurn: true,
  },
  cap_vibranium_slam: {
    id: 'cap_vibranium_slam',
    heroId: 'captain',
    tier: 3,
    xpCost: 70,
    name: 'Vibranium Slam',
    shortLabel: 'Vib-Slam',
    icon: '⭐',
    description: 'Shockwave strike: 32 HP damage & knock rival back 7 spaces.',
    damage: 32,
    knockback: 7,
  },
  cap_assemble_strike: {
    id: 'cap_assemble_strike',
    heroId: 'captain',
    tier: 4,
    xpCost: 95,
    name: 'Avengers Assemble',
    shortLabel: 'Assemble',
    icon: '🇺🇸',
    description: 'ULTIMATE: Deal 42 HP damage & knock rival back 9 spaces!',
    damage: 42,
    knockback: 9,
  },

  // --- SPIDER-MAN ---
  spider_web_yank: {
    id: 'spider_web_yank',
    heroId: 'spider',
    tier: 1,
    xpCost: 25,
    name: 'Web Yank',
    shortLabel: 'Web Yank',
    icon: '🕸️',
    description: 'Deal 15 HP damage & yank rival down 6 spaces!',
    damage: 15,
    knockback: 6,
  },
  spider_web_cocoon: {
    id: 'spider_web_cocoon',
    heroId: 'spider',
    tier: 2,
    xpCost: 45,
    name: 'Web Cocoon',
    shortLabel: 'Cocoon',
    icon: '🕷️',
    description: 'Deal 20 HP damage, pull back 5 spaces & freeze rival for 1 turn.',
    damage: 20,
    knockback: 5,
    skipTurn: true,
  },
  spider_iron_barrage: {
    id: 'spider_iron_barrage',
    heroId: 'spider',
    tier: 3,
    xpCost: 70,
    name: 'Iron Spider Barrage',
    shortLabel: 'Iron-Spd',
    icon: '🦾',
    description: 'Rapid combo: 30 HP damage & knock rival back 7 spaces.',
    damage: 30,
    knockback: 7,
  },
  spider_symbiote_slam: {
    id: 'spider_symbiote_slam',
    heroId: 'spider',
    tier: 4,
    xpCost: 95,
    name: 'Symbiote Slam',
    shortLabel: 'Symbiote',
    icon: '🖤',
    description: 'ULTIMATE: Deal 40 HP damage & slam rival back 10 spaces!',
    damage: 40,
    knockback: 10,
  },

  // --- BATMAN ---
  bat_twin_batarangs: {
    id: 'bat_twin_batarangs',
    heroId: 'batman',
    tier: 1,
    xpCost: 25,
    name: 'Twin Batarangs',
    shortLabel: 'Batarang',
    icon: '🦇',
    description: 'Precision throw: 20 HP damage & push rival back 4 spaces.',
    damage: 20,
    knockback: 4,
  },
  bat_cryo_emp: {
    id: 'bat_cryo_emp',
    heroId: 'batman',
    tier: 2,
    xpCost: 45,
    name: 'Cryo EMP Blast',
    shortLabel: 'Cryo EMP',
    icon: '❄️',
    description: 'Deal 22 HP damage, push back 4 spaces & freeze rival 1 turn.',
    damage: 22,
    knockback: 4,
    skipTurn: true,
  },
  bat_missile_strike: {
    id: 'bat_missile_strike',
    heroId: 'batman',
    tier: 3,
    xpCost: 70,
    name: 'Batmobile Barrage',
    shortLabel: 'Barrage',
    icon: '🚀',
    description: 'Heavy salvo: 34 HP damage & knock rival back 7 spaces.',
    damage: 34,
    knockback: 7,
  },
  bat_knight_protocol: {
    id: 'bat_knight_protocol',
    heroId: 'batman',
    tier: 4,
    xpCost: 95,
    name: 'Knightfall Protocol',
    shortLabel: 'Knightfl',
    icon: '🌑',
    description: 'ULTIMATE: Deal 44 HP damage & knock rival back 9 spaces!',
    damage: 44,
    knockback: 9,
  },

  // --- GOKU ---
  goku_ki_volley: {
    id: 'goku_ki_volley',
    heroId: 'goku',
    tier: 1,
    xpCost: 25,
    name: 'Ki Blast Volley',
    shortLabel: 'Ki Blast',
    icon: '✨',
    description: 'Rapid golden blasts: 22 HP damage & push rival back 4 spaces.',
    damage: 22,
    knockback: 4,
  },
  goku_solar_flare: {
    id: 'goku_solar_flare',
    heroId: 'goku',
    tier: 2,
    xpCost: 45,
    name: 'Solar Flare',
    shortLabel: 'SolarFlr',
    icon: '☀️',
    description: 'Blinding flash: 18 HP damage, push back 4 spaces & skip 1 turn.',
    damage: 18,
    knockback: 4,
    skipTurn: true,
  },
  goku_kamehameha_wave: {
    id: 'goku_kamehameha_wave',
    heroId: 'goku',
    tier: 3,
    xpCost: 70,
    name: 'Kamehameha Wave',
    shortLabel: 'Kamehame',
    icon: '☄️',
    description: 'Iconic beam: 38 HP damage & blast rival back 7 spaces.',
    damage: 38,
    knockback: 7,
  },
  goku_spirit_bomb: {
    id: 'goku_spirit_bomb',
    heroId: 'goku',
    tier: 4,
    xpCost: 95,
    name: 'Spirit Bomb',
    shortLabel: 'SpiritBm',
    icon: '🌐',
    description: 'ULTIMATE: Colossal 50 HP damage & hurl rival back 10 spaces!',
    damage: 50,
    knockback: 10,
  },
};

export const HAZARD_POWERS: Record<string, HazardPower> = {
  kryptonite_fog: {
    id: 'kryptonite_fog',
    name: 'Kryptonite Fog',
    shortLabel: '-20 HP',
    icon: '☢️',
    description: 'Toxic radiation drains 20 HP.',
    damage: 20,
    knockback: 0,
  },
  loki_trap: {
    id: 'loki_trap',
    name: 'Loki Portal Trap',
    shortLabel: '-15/-5',
    icon: '🌀',
    description: 'Deals 15 HP damage & drops you back 5 spaces.',
    damage: 15,
    knockback: 5,
  },
  darkseid_boom: {
    id: 'darkseid_boom',
    name: 'Omega Boom Tube',
    shortLabel: '-20/-6',
    icon: '🕳️',
    description: 'Deals 20 HP damage & drops you back 6 spaces.',
    damage: 20,
    knockback: 6,
  },
  gravity_well: {
    id: 'gravity_well',
    name: 'Gravity Pit',
    shortLabel: '-15/-8',
    icon: '⬇️',
    description: 'Crushing pull deals 15 HP damage & drops you 8 spaces.',
    damage: 15,
    knockback: 8,
  },
  ultron_surge: {
    id: 'ultron_surge',
    name: 'Ultron Shock',
    shortLabel: '-25/-3',
    icon: '⚡',
    description: 'Heavy shock drains 25 HP & pushes you back 3 spaces.',
    damage: 25,
    knockback: 3,
  },
};

/**
 * Hand-crafted 100-tile special layout containing ONLY:
 * - `self`: Health restores (+20 / +25 / +35 HP) & big position warps (+20, +15, +10, +8, +6, +5, +4 Bonus Roll)
 * - `hazard`: Health loss & backward drops (-15/-5, -20/-6, -15/-8, -25/-3, -20 HP)
 * ZERO attack pickup tiles and ZERO defense pickup tiles.
 */
export const SPECIAL_TILES: SpecialTile[] = [
  // Row 1 (1–10)
  { tile: 4, category: 'self', powerId: 'arc_thruster' },
  { tile: 7, category: 'self', powerId: 'vitality_surge' },
  { tile: 9, category: 'hazard', powerId: 'kryptonite_fog' },

  // Row 2 (11–20)
  { tile: 12, category: 'self', powerId: 'hyper_warp' }, // +20 -> Tile 32!
  { tile: 16, category: 'hazard', powerId: 'loki_trap' },
  { tile: 19, category: 'self', powerId: 'bifrost_warp' }, // +10 -> Tile 29

  // Row 3 (21–30)
  { tile: 21, category: 'self', powerId: 'vitality_surge' }, // +25 HP
  { tile: 23, category: 'self', powerId: 'senzu_bean' }, // +35 HP
  { tile: 26, category: 'hazard', powerId: 'ultron_surge' },
  { tile: 28, category: 'self', powerId: 'quantum_leap' }, // +15 -> Tile 43

  // Row 4 (31–40)
  { tile: 31, category: 'self', powerId: 'med_bay' }, // +20 HP
  { tile: 34, category: 'self', powerId: 'web_overdrive' }, // +4 + Bonus Roll
  { tile: 37, category: 'hazard', powerId: 'darkseid_boom' },
  { tile: 40, category: 'self', powerId: 'storm_surge' }, // +20 HP

  // Row 5 (41–50)
  { tile: 44, category: 'self', powerId: 'vitality_surge' }, // +25 HP
  { tile: 45, category: 'self', powerId: 'storm_surge' }, // +20 HP
  { tile: 47, category: 'hazard', powerId: 'gravity_well' },
  { tile: 49, category: 'self', powerId: 'hyper_warp' }, // +20 -> Tile 69!

  // Row 6 (51–60)
  { tile: 53, category: 'self', powerId: 'med_bay' }, // +20 HP
  { tile: 54, category: 'self', powerId: 'med_bay' }, // +20 HP
  { tile: 56, category: 'hazard', powerId: 'loki_trap' },
  { tile: 59, category: 'self', powerId: 'bifrost_warp' }, // +10 -> Tile 69

  // Row 7 (61–70)
  { tile: 63, category: 'self', powerId: 'senzu_bean' }, // +35 HP
  { tile: 66, category: 'self', powerId: 'quantum_leap' }, // +15 -> Tile 81!
  { tile: 68, category: 'hazard', powerId: 'ultron_surge' },
  { tile: 70, category: 'self', powerId: 'storm_surge' }, // +20 HP

  // Row 8 (71–80)
  { tile: 72, category: 'self', powerId: 'instant_transmission' }, // +8 -> Tile 80
  { tile: 75, category: 'hazard', powerId: 'darkseid_boom' },
  { tile: 78, category: 'self', powerId: 'web_overdrive' }, // +4 + Bonus Roll

  // Row 9 (81–90)
  { tile: 83, category: 'hazard', powerId: 'kryptonite_fog' },
  { tile: 86, category: 'self', powerId: 'senzu_bean' }, // +35 HP
  { tile: 89, category: 'self', powerId: 'arc_thruster' }, // +6 & +15 HP

  // Row 10 (91–100)
  { tile: 92, category: 'hazard', powerId: 'gravity_well' },
  { tile: 93, category: 'self', powerId: 'vitality_surge' }, // +25 HP
  { tile: 95, category: 'self', powerId: 'vitality_surge' }, // +25 HP
  { tile: 98, category: 'hazard', powerId: 'darkseid_boom' },
];

export const SPECIAL_TILE_MAP: Record<number, SpecialTile> = SPECIAL_TILES.reduce(
  (acc, item) => {
    acc[item.tile] = item;
    return acc;
  },
  {} as Record<number, SpecialTile>
);

export function getSpecialTileDetails(tileNum: number) {
  const entry = SPECIAL_TILE_MAP[tileNum];
  if (!entry) return null;
  if (entry.category === 'self') {
    const p = SELF_POWER_UPS[entry.powerId];
    return { category: entry.category, power: p };
  }
  const p = HAZARD_POWERS[entry.powerId];
  return { category: entry.category, power: p };
}

export function getHeroAttacks(heroId: HeroId): AttackPower[] {
  return HEROES[heroId].heroAttacks
    .map((id) => ATTACK_POWERS[id])
    .filter((a): a is AttackPower => Boolean(a));
}
