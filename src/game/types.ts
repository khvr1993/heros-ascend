export type HeroId = 'thor' | 'captain' | 'spider' | 'batman' | 'goku';

export type PowerCategory = 'attack' | 'defense' | 'self' | 'hazard';

export type MoveStance = 'standard' | 'power_dash' | 'precision';

export type GameMode = '2p' | 'ai';

export type AppScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type TurnPhase =
  | 'pre_roll'        // Can optionally use an unlocked attack (before rolling!), signature, pick stance, then roll dice
  | 'animating'       // Hero token hopping along tiles
  | 'inventory_full'  // Picked up a bonus card when vault (3/3) is full; swap or discard
  | 'victory';        // Match ended

export type StickerId =
  | 'stormbreaker'
  | 'repulsor'
  | 'kamehameha'
  | 'timestonestrike'
  | 'websnare'
  | 'batarang'
  | 'vibranium_shield'
  | 'mirror_dim'
  | 'nanotech'
  | 'ultra_instinct'
  | 'bat_grapple'
  | 'bifrost'
  | 'instant_tx'
  | 'arc_thruster'
  | 'storm_surge'
  | 'senzu'
  | 'websling'
  | 'kryptonite'
  | 'timeloop'
  | 'gravity'
  | 'symbiote';

export interface HeroDefinition {
  id: HeroId;
  name: string;
  title: string;
  universe: 'Marvel' | 'DC' | 'Dragon Ball';
  image: string;
  accentHex: string;
  accentSoft: string;
  passiveName: string;
  passiveDesc: string;
  signatureName: string;
  signatureDesc: string;
  heroAttacks: string[]; // Ordered XP-tiered attacks unlocked by rolling dice
}

export interface AttackPower {
  id: string;
  name: string;
  category: 'attack';
  sticker: StickerId;
  powerLevel: number;
  xpCost: number;          // 0 for bonus board cards; >0 for hero XP-charged moves
  heroId?: HeroId;         // Set for hero-specific moveset attacks
  damage: number;          // HP damage dealt
  knockback: number;       // Tiles opponent is pushed back
  freezeTurns: number;     // 1 = opponent misses next turn
  stripDefense?: boolean;  // Strips 1 random defense if not fully blocked
  description: string;
}

export interface DefensePower {
  id: string;
  name: string;
  category: 'defense';
  sticker: StickerId;
  damageReduction: number; // 0.5 = 50%, 0.75 = 75%, 1.0 = 100%
  blocksKnockback: boolean;
  blocksFreeze: boolean;
  reflectsAttack?: boolean; // Reflects 50% damage + knockback/freeze back at attacker
  healAmount?: number;      // Restores HP on trigger
  counterLeap?: number;     // Moves defender forward on trigger
  description: string;
}

export interface SelfPowerUp {
  id: string;
  name: string;
  category: 'self';
  sticker: StickerId;
  moveForward: number;
  healAmount: number;
  cleanseFreeze?: boolean;
  bonusRoll?: boolean;
  xpGain?: number;
  description: string;
}

export interface HazardEffect {
  id: string;
  name: string;
  category: 'hazard';
  sticker: StickerId;
  damage: number;
  knockback: number;
  freezeTurns: number;
  description: string;
}

export type RealmZone = 'metro' | 'tech' | 'asgard' | 'cosmic';

export interface BoardTile {
  tile: number;
  zone: RealmZone;
  special?: {
    category: PowerCategory;
    powerId: string;
  };
}

export interface PlayerStats {
  rolls: number;
  damageDealt: number;
  attacksUsed: number;
  attacksBlocked: number;
  powerUpsTriggered: number;
  healthCollapses: number;
  xpEarned: number;
}

export interface PlayerState {
  slot: 0 | 1;
  name: string;
  heroId: HeroId;
  isAi: boolean;
  position: number;           // 1..100
  hp: number;                 // 0..100
  maxHp: number;
  xp: number;                 // 0..100 Power XP charged on every dice roll
  maxXp: number;
  attacks: string[];          // Bonus board AttackPower IDs, max 3 (0 XP cost)
  defenses: string[];         // Auto-applied DefensePower IDs, max 3
  frozenTurns: number;        // If > 0, skips next turn
  attackCooldownTurns: number; // Turns player must wait before attacking again (2 turns after each attack)
  signatureUsed: boolean;
  spiderSenseReady: boolean;  // Spider-Man passive
  stats: PlayerStats;
}

export type AttackSelection =
  | { source: 'hero'; attackId: string }
  | { source: 'vault'; vaultIndex: number; attackId: string };

export interface LastAttackOutcome {
  id: number;
  attackerSlot: 0 | 1;
  defenderSlot: 0 | 1;
  attackId: string;
  defenseUsedId: string | null;
  effectiveDamage: number;
  outcome: 'hit' | 'blocked' | 'dodged' | 'reflected' | 'mitigated' | 'collapse' | 'frozen';
  fromTile: number;
  toTile: number;
  headline: string;
  subline: string;
  boardCallout: string;
}

export interface PendingPickup {
  playerSlot: 0 | 1;
  category: 'attack' | 'defense';
  powerId: string;
  endTurnAfter: boolean;
}

export interface ActionBanner {
  id: number;
  tone: 'attack' | 'defense' | 'self' | 'hazard' | 'collapse' | 'info' | 'clash';
  title: string;
  detail: string;
  sticker?: StickerId;
}

export interface CombatLogEntry {
  id: number;
  turn: number;
  tone: ActionBanner['tone'];
  message: string;
}

export interface AttackPreview {
  attack: AttackPower;
  source: 'hero' | 'vault';
  xpCost: number;
  effectiveDamage: number;
  currentTargetPos: number;
  projectedTargetPos: number;
  projectedTargetHp: number;
  triggersCollapse: boolean;
  collapsePos: number | null;
  landingTileSpecial: BoardTile['special'] | null;
  landingWarning: string | null;
  landingAdvantage: string | null;
  defenderDefenseCount: number;
}

export interface MatchState {
  mode: GameMode;
  diceModesEnabled: boolean;
  turnNumber: number;
  activeSlot: 0 | 1;
  phase: TurnPhase;
  players: [PlayerState, PlayerState];
  lastRoll: number | null;
  lastXpGain: number | null;
  lastStance: MoveStance;
  hasAttackedThisTurn: boolean;
  bonusRollPending: boolean;
  lastAttackOutcome: LastAttackOutcome | null;
  pendingPickup: PendingPickup | null;
  winnerSlot: 0 | 1 | null;
  banner: ActionBanner | null;
  log: CombatLogEntry[];
  nextEventId: number;
}
