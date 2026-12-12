export type HeroId = 'thor' | 'captain' | 'spider' | 'batman' | 'goku';

export type GameMode = 'pvp' | 'ai';

export type DiceMode = 'standard' | 'dash' | 'precision';

export type TileCategory = 'self' | 'hazard';

export type TurnPhase = 'idle' | 'victory';

export interface HeroDefinition {
  id: HeroId;
  name: string;
  title: string;
  tagline: string;
  avatar: string;
  primaryColor: string;
  secondaryColor: string;
  accentHex: string;
  badgeText: string;
  maxHp: number;
  passiveName: string;
  passiveDesc: string;
  signatureName: string;
  signatureDesc: string;
  /** 4 Hero-specific attacks unlocked by accumulating Power XP */
  heroAttacks: string[];
}

export interface SelfPowerUp {
  id: string;
  name: string;
  shortLabel: string;
  icon: string;
  description: string;
  healHp?: number;
  advanceSpaces?: number;
  bonusRoll?: boolean;
  xpBonus?: number;
  cleanseFreeze?: boolean;
}

export interface AttackPower {
  id: string;
  name: string;
  shortLabel: string;
  icon: string;
  description: string;
  damage: number;
  knockback: number;
  skipTurn?: boolean;
  /** Power XP required & spent to cast this hero attack */
  xpCost: number;
  /** Owning hero id */
  heroId: HeroId;
  /** 1..4 tier indicator */
  tier: 1 | 2 | 3 | 4;
}

export interface HazardPower {
  id: string;
  name: string;
  shortLabel: string;
  icon: string;
  description: string;
  damage: number;
  knockback: number;
}

export interface SpecialTile {
  tile: number;
  category: TileCategory;
  powerId: string;
}

export interface PlayerState {
  index: 0 | 1;
  heroId: HeroId;
  name: string;
  isAI: boolean;
  tile: number;
  hp: number;
  maxHp: number;
  /** Power XP charged by rolling dice & landing on boost tiles; unlocks hero attacks */
  xp: number;
  maxXp: number;
  /** Remaining turns before player can launch another attack (0 = ready) */
  attackCooldown: number;
  skipTurns: number;
  signatureUsed: boolean;
  damageDealt: number;
  attacksLanded: number;
  boostsTriggered: number;
  collapses: number;
}

export interface AttackSelection {
  source: 'hero';
  attackId: string;
}

export interface BattleLogEntry {
  id: string;
  turn: number;
  actorIndex: 0 | 1;
  type: 'move' | 'boost' | 'attack' | 'hazard' | 'collapse' | 'signature' | 'system';
  message: string;
}

export interface LastAttackOutcome {
  id: number;
  attackerIndex: 0 | 1;
  defenderIndex: 0 | 1;
  attackId: string;
  outcome: 'hit' | 'collapse' | 'frozen';
  damageDealt: number;
  knockbackApplied: number;
  defenderStartTile: number;
  defenderEndTile: number;
  headline: string;
  detail: string;
}

export interface MatchState {
  mode: GameMode;
  diceModesEnabled: boolean;
  turnNumber: number;
  activePlayerIndex: 0 | 1;
  turnHasRolled: boolean;
  phase: TurnPhase;
  players: [PlayerState, PlayerState];
  selectedDiceMode: DiceMode;
  lastRoll: {
    raw: number;
    effective: number;
    mode: DiceMode;
    playerIndex: 0 | 1;
    bonusRollGranted: boolean;
  } | null;
  lastEventBanner: {
    title: string;
    detail: string;
    tone: 'neutral' | 'boost' | 'attack' | 'hazard' | 'collapse' | 'victory';
    id: number;
  } | null;
  lastAttackOutcome: LastAttackOutcome | null;
  winnerIndex: 0 | 1 | null;
  logs: BattleLogEntry[];
}

export interface AttackPreview {
  attack: AttackPower;
  attackerIndex: 0 | 1;
  defenderIndex: 0 | 1;
  xpCost: number;
  projectedDamage: number;
  projectedKnockback: number;
  defenderStartTile: number;
  defenderEndTile: number;
  defenderStartHp: number;
  defenderEndHp: number;
  willCollapse: boolean;
  collapseTile: number | null;
  landingTileCategory: TileCategory | null;
  landingTileName: string | null;
  warningText: string | null;
  advantageText: string | null;
}
