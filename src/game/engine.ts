import {
  ATTACK_COOLDOWN_TURNS,
  ATTACK_POWERS,
  BOARD_COLS,
  BOARD_SIZE,
  COLLAPSE_DROP_TILES,
  DEFENDER_ATTACK_LOCKOUT_TURNS,
  HAZARD_POWERS,
  HEROES,
  MAX_ROLL_XP,
  MAX_XP,
  SELF_POWER_UPS,
  SPECIAL_TILE_MAP,
  WIN_TILE,
  getHeroAttacks,
  getSpecialTileDetails,
} from './catalog';
import {
  AttackPower,
  AttackPreview,
  AttackSelection,
  BattleLogEntry,
  DiceMode,
  GameMode,
  HeroId,
  LastAttackOutcome,
  MatchState,
  PlayerState,
} from './types';

/** Landing on the rival's tile knocks them back this many tiles. */
export const CLASH_KNOCKBACK_TILES = 10;

/** Base damage plus the attacker's own passive bonus (Thor +5). */
export function getEffectiveAttackDamage(attack: AttackPower, attackerHeroId: HeroId): number {
  return attack.damage + (attackerHeroId === 'thor' ? 5 : 0);
}

let logCounter = 1;
let eventCounter = 1;
let outcomeCounter = 1;

function nextLogId(): string {
  return `log_${Date.now()}_${logCounter++}`;
}

function nextEventId(): number {
  return eventCounter++;
}

function nextOutcomeId(): number {
  return outcomeCounter++;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function clonePlayers(players: [PlayerState, PlayerState]): [PlayerState, PlayerState] {
  return [{ ...players[0] }, { ...players[1] }];
}

function appendLog(
  logs: BattleLogEntry[],
  turn: number,
  actorIndex: 0 | 1,
  type: BattleLogEntry['type'],
  message: string
): BattleLogEntry[] {
  const entry: BattleLogEntry = {
    id: nextLogId(),
    turn,
    actorIndex,
    type,
    message,
  };
  return [entry, ...logs].slice(0, 45);
}

/**
 * Compute Boustrophedon (Snakes & Ladders serpentine) 10x10 coordinates.
 * Tile 1 is bottom-left (row 9, col 0), Tile 10 is bottom-right (row 9, col 9),
 * Tile 11 is (row 8, col 9) going left to Tile 20 at (row 8, col 0),
 * ... Tile 100 is top-left (row 0, col 0).
 */
export function getTileCoordinates(tile: number): {
  row: number;
  col: number;
  xPercent: number;
  yPercent: number;
} {
  const safeTile = clamp(tile, 1, BOARD_SIZE);
  const zeroBased = safeTile - 1;
  const rowFromBottom = Math.floor(zeroBased / BOARD_COLS);
  const posInRow = zeroBased % BOARD_COLS;
  const col = rowFromBottom % 2 === 0 ? posInRow : BOARD_COLS - 1 - posInRow;
  const row = BOARD_COLS - 1 - rowFromBottom;

  return {
    row,
    col,
    xPercent: (col + 0.5) * (100 / BOARD_COLS),
    yPercent: (row + 0.5) * (100 / BOARD_COLS),
  };
}

/**
 * Returns tile numbers in CSS Grid visual order (top-left to bottom-right).
 */
export function getVisualBoardOrder(): number[] {
  const tiles: number[] = [];
  for (let visualRow = 0; visualRow < BOARD_COLS; visualRow++) {
    const rowFromBottom = BOARD_COLS - 1 - visualRow;
    const base = rowFromBottom * BOARD_COLS;
    if (rowFromBottom % 2 === 0) {
      for (let c = 0; c < BOARD_COLS; c++) {
        tiles.push(base + c + 1);
      }
    } else {
      for (let c = BOARD_COLS - 1; c >= 0; c--) {
        tiles.push(base + c + 1);
      }
    }
  }
  return tiles;
}

/**
 * Returns the visual arrow indicating path direction from a tile toward Tile 100.
 */
export function getPathDirectionArrow(tile: number): '→' | '←' | '↑' | '★' {
  if (tile >= BOARD_SIZE) return '★';
  const rowFromBottom = Math.floor((tile - 1) / BOARD_COLS);
  const posInRow = (tile - 1) % BOARD_COLS;
  if (posInRow === BOARD_COLS - 1) return '↑';
  return rowFromBottom % 2 === 0 ? '→' : '←';
}

function createPlayer(index: 0 | 1, heroId: HeroId, isAI: boolean): PlayerState {
  const hero = HEROES[heroId];
  return {
    index,
    heroId,
    name: hero.name,
    isAI,
    tile: 1,
    hp: hero.maxHp,
    maxHp: hero.maxHp,
    xp: heroId === 'batman' ? 25 : 0,
    maxXp: MAX_XP,
    attackCooldown: 0,
    skipTurns: 0,
    signatureUsed: false,
    damageDealt: 0,
    attacksLanded: 0,
    boostsTriggered: 0,
    collapses: 0,
  };
}

export function createInitialMatch(
  p1Hero: HeroId,
  p2Hero: HeroId,
  mode: GameMode,
  diceModesEnabled = false
): MatchState {
  const p1 = createPlayer(0, p1Hero, false);
  const p2 = createPlayer(1, p2Hero, mode === 'ai');

  return {
    mode,
    diceModesEnabled,
    turnNumber: 1,
    activePlayerIndex: 0,
    turnHasRolled: false,
    phase: 'idle',
    players: [p1, p2],
    selectedDiceMode: 'standard',
    lastRoll: null,
    lastEventBanner: {
      title: 'Race to Tile 100!',
      detail: `${p1.name} starts first. Roll the dice, grab Boosts & Health, and unleash Hero Attacks!`,
      tone: 'neutral',
      id: nextEventId(),
    },
    lastAttackOutcome: null,
    winnerIndex: null,
    logs: [
      {
        id: nextLogId(),
        turn: 1,
        actorIndex: 0,
        type: 'system',
        message: `Match started: ${p1.name} vs ${p2.name}${p2.isAI ? ' (AI)' : ''}. First to Tile ${WIN_TILE} wins!`,
      },
    ],
  };
}

/**
 * Pure helper to grant XP capped at maxXp.
 */
function addXp(player: PlayerState, amount: number): number {
  const prev = player.xp;
  player.xp = clamp(player.xp + amount, 0, player.maxXp);
  return player.xp - prev;
}

/**
 * Compute Power XP granted by a single dice roll.
 * Capped strictly at MAX_ROLL_XP (10) so unlocking Hero Attacks requires multiple rolls.
 */
export function calculateRollXp(rawRoll: number, heroId: HeroId): number {
  const safeRoll = clamp(Math.round(rawRoll), 1, 6);
  const baseXp = safeRoll + 2; // 1->3, 2->4, 3->5, 4->6, 5->7, 6->8
  const passiveBonus = heroId === 'spider' || heroId === 'batman' ? 2 : 0; // up to 10
  return clamp(baseXp + passiveBonus, 1, MAX_ROLL_XP);
}

export type VitalityLevel = 'healthy' | 'warning' | 'critical';

export interface VitalityStatus {
  level: VitalityLevel;
  label: string;
  shortLabel: string;
  pct: number;
  strokeHex: string;
  textCls: string;
  barCls: string;
}

/**
 * Pure helper mapping HP ratio to Healthy (green), Warning (yellow), or Critical (red).
 */
export function getVitalityStatus(hp: number, maxHp: number): VitalityStatus {
  const pct = maxHp > 0 ? clamp(Math.round((hp / maxHp) * 100), 0, 100) : 0;
  if (pct > 55) {
    return {
      level: 'healthy',
      label: 'Healthy',
      shortLabel: 'Healthy',
      pct,
      strokeHex: '#22c55e',
      textCls: 'text-emerald-300',
      barCls: 'bg-emerald-400',
    };
  }
  if (pct > 28) {
    return {
      level: 'warning',
      label: 'Warning',
      shortLabel: 'Warn',
      pct,
      strokeHex: '#eab308',
      textCls: 'text-amber-300',
      barCls: 'bg-amber-400',
    };
  }
  return {
    level: 'critical',
    label: 'Critical',
    shortLabel: 'Crit',
    pct,
    strokeHex: '#ef4444',
    textCls: 'text-rose-400',
    barCls: 'bg-rose-500',
  };
}

/**
 * Apply Captain America's 20% damage reduction passive.
 */
function applyDamageReduction(target: PlayerState, rawDamage: number): number {
  if (rawDamage <= 0) return 0;
  if (target.heroId === 'captain') {
    return Math.max(1, Math.round(rawDamage * 0.8));
  }
  return rawDamage;
}

/**
 * Lifesteal: heal the attacker by the damage they dealt, capped at maxHp.
 * Returns the actual amount healed (0 if already at full HP).
 */
export function applyLifesteal(attacker: PlayerState, damageDealt: number): number {
  if (damageDealt <= 0) return 0;
  const healed = Math.min(damageDealt, attacker.maxHp - attacker.hp);
  if (healed <= 0) return 0;
  attacker.hp += healed;
  return healed;
}

/**
 * Compute HP damage and handle Health Collapse (20-tile drop + revive!).
 */
function applyDamageAndCheckCollapse(
  target: PlayerState,
  damage: number,
  turnNumber: number,
  logs: BattleLogEntry[]
): { collapsed: boolean; collapseTile: number; logs: BattleLogEntry[] } {
  target.hp = Math.max(0, target.hp - damage);
  if (target.hp > 0) {
    return { collapsed: false, collapseTile: target.tile, logs };
  }

  // Health Collapse! Drop 20 tiles (never below Tile 1), revive with Second Wind
  const prevTile = target.tile;
  const collapseTile = Math.max(1, prevTile - COLLAPSE_DROP_TILES);
  target.tile = collapseTile;
  target.collapses += 1;

  if (target.heroId === 'goku') {
    target.hp = Math.min(target.maxHp, 75);
    addXp(target, 35);
    logs = appendLog(
      logs,
      turnNumber,
      target.index,
      'collapse',
      `⚡ HEALTH COLLAPSE! ${target.name} dropped from Tile ${prevTile} → ${collapseTile}, but Saiyan Zenkai revives them at 75 HP & +35 XP!`
    );
  } else {
    target.hp = Math.min(target.maxHp, 60);
    addXp(target, 20);
    logs = appendLog(
      logs,
      turnNumber,
      target.index,
      'collapse',
      `💀 HEALTH COLLAPSE! ${target.name} fell from Tile ${prevTile} → ${collapseTile} and revives with 60 HP & +20 XP!`
    );
  }

  return { collapsed: true, collapseTile, logs };
}

export function setDiceMode(state: MatchState, mode: DiceMode): MatchState {
  if (state.phase !== 'idle') return state;
  if (!state.diceModesEnabled && mode !== 'standard') return state;
  return {
    ...state,
    selectedDiceMode: mode,
  };
}

/**
 * Returns the exact XP-unlocked Hero Attacks ready right now for the player.
 */
export function getReadyHeroAttacks(player: PlayerState): AttackPower[] {
  return getHeroAttacks(player.heroId).filter((atk) => player.xp >= atk.xpCost);
}

/**
 * Check whether the active player is allowed to launch an attack right now.
 */
export function canPlayerAttackNow(state: MatchState, playerIndex: 0 | 1): boolean {
  if (state.phase !== 'idle' || state.activePlayerIndex !== playerIndex) return false;
  if (state.turnHasRolled) return false;
  const player = state.players[playerIndex];
  if (player.skipTurns > 0) return false;
  if (player.attackCooldown > 0) return false;
  return getReadyHeroAttacks(player).length > 0;
}

/**
 * Check whether the active player is allowed to activate their Signature right now.
 */
export function canPlayerActivateSignature(state: MatchState, playerIndex: 0 | 1): boolean {
  if (state.phase !== 'idle' || state.activePlayerIndex !== playerIndex) return false;
  const player = state.players[playerIndex];
  return !player.signatureUsed && player.skipTurns === 0;
}

/**
 * Roll value generator (can accept fixedRoll for deterministic testing).
 */
export function rollDieValue(mode: DiceMode, rng: () => number = Math.random): number {
  if (mode === 'precision') {
    return Math.floor(rng() * 3) + 1; // 1..3
  }
  return Math.floor(rng() * 6) + 1; // 1..6
}

/**
 * Resolve dice roll, movement, Hero Clash, Boost/Heal tiles, and Hazard tiles.
 */
export function resolveDiceMove(
  state: MatchState,
  fixedRawRoll?: number,
  rng: () => number = Math.random
): {
  nextState: MatchState;
  movePath: number[];
  clashTriggered: boolean;
  clashDamage: number;
  bonusRoll: boolean;
  rawRoll: number;
} {
  if (state.phase !== 'idle') {
    return {
      nextState: state,
      movePath: [],
      clashTriggered: false,
      clashDamage: 0,
      bonusRoll: false,
      rawRoll: 1,
    };
  }

  const players = clonePlayers(state.players);
  const activeIdx = state.activePlayerIndex;
  const oppIdx: 0 | 1 = activeIdx === 0 ? 1 : 0;
  const active = players[activeIdx];
  const opponent = players[oppIdx];
  let logs = [...state.logs];

  // Handle frozen/skipped turn
  if (active.skipTurns > 0) {
    active.skipTurns -= 1;
    logs = appendLog(
      logs,
      state.turnNumber,
      activeIdx,
      'system',
      `❄️ ${active.name} was stunned and skipped their turn!`
    );
    const nextIdx = oppIdx;
    const nextState: MatchState = {
      ...state,
      players,
      logs,
      lastAttackOutcome: null,
      lastEventBanner: {
        title: `${active.name} Stunned!`,
        detail: `Turn skipped — ${opponent.name} is up next!`,
        tone: 'hazard',
        id: nextEventId(),
      },
    };
    return {
      nextState: endTurn(nextState, nextIdx),
      movePath: [active.tile],
      clashTriggered: false,
      clashDamage: 0,
      bonusRoll: false,
      rawRoll: 0,
    };
  }

  const diceMode: DiceMode = state.diceModesEnabled ? state.selectedDiceMode : 'standard';
  const rawRoll = fixedRawRoll ?? rollDieValue(diceMode, rng);
  let effectiveSteps = rawRoll;
  let bannerTitle = `${active.name} rolled ${rawRoll}`;
  let bannerDetail = '';
  let bannerTone: NonNullable<MatchState['lastEventBanner']>['tone'] = 'neutral';
  let bonusRoll = false;

  // Apply Dice Stance effects if enabled
  if (diceMode === 'dash') {
    effectiveSteps = rawRoll + 2;
    const selfCost = 5;
    active.hp = Math.max(1, active.hp - selfCost);
    logs = appendLog(
      logs,
      state.turnNumber,
      activeIdx,
      'move',
      `⚡ Power Dash! ${active.name} spent 5 HP to boost roll ${rawRoll} → ${effectiveSteps} spaces.`
    );
  } else if (diceMode === 'precision') {
    logs = appendLog(
      logs,
      state.turnNumber,
      activeIdx,
      'move',
      `🎯 Precision Roll: ${active.name} moved accurately by ${effectiveSteps} spaces.`
    );
  } else {
    logs = appendLog(
      logs,
      state.turnNumber,
      activeIdx,
      'move',
      `🎲 ${active.name} rolled a ${rawRoll}!`
    );
  }

  // Charge Power XP from every dice roll (strictly capped at MAX_ROLL_XP = 10)
  const rollXp = calculateRollXp(rawRoll, active.heroId);
  const gainedXp = addXp(active, rollXp);

  // Build step-by-step path
  const startTile = active.tile;
  const targetTile = clamp(startTile + effectiveSteps, 1, WIN_TILE);
  const movePath: number[] = [];
  for (let t = startTile + 1; t <= targetTile; t++) {
    movePath.push(t);
  }
  active.tile = targetTile;
  bannerDetail = `Moved ${startTile} → ${targetTile} (+${gainedXp} XP).`;

  // Check instant victory on Tile 100
  if (active.tile >= WIN_TILE) {
    logs = appendLog(
      logs,
      state.turnNumber,
      activeIdx,
      'system',
      `🏆 ${active.name} reached Tile ${WIN_TILE} and won the battle!`
    );
    return {
      nextState: {
        ...state,
        players,
        phase: 'victory',
        winnerIndex: activeIdx,
        lastAttackOutcome: null,
        lastRoll: {
          raw: rawRoll,
          effective: effectiveSteps,
          mode: diceMode,
          playerIndex: activeIdx,
          bonusRollGranted: false,
        },
        lastEventBanner: {
          title: `${active.name} Wins!`,
          detail: `Reached Tile ${WIN_TILE} and claimed victory!`,
          tone: 'victory',
          id: nextEventId(),
        },
        logs,
      },
      movePath,
      clashTriggered: false,
      clashDamage: 0,
      bonusRoll: false,
      rawRoll,
    };
  }

  // Hero Clash: landing directly on opponent's tile knocks them back 10 & deals 10 HP!
  let clashTriggered = false;
  let clashDamage = 0;
  if (active.tile === opponent.tile && active.tile > 1) {
    clashTriggered = true;
    const clashDmg = applyDamageReduction(opponent, 10);
    clashDamage = clashDmg;
    const prevOppTile = opponent.tile;
    opponent.tile = Math.max(1, opponent.tile - CLASH_KNOCKBACK_TILES);
    active.damageDealt += clashDmg;
    const res = applyDamageAndCheckCollapse(opponent, clashDmg, state.turnNumber, logs);
    logs = res.logs;
    const clashHealed = applyLifesteal(active, clashDmg);
    const clashDrainText = clashHealed > 0 ? ` +${clashHealed} HP drained` : '';
    logs = appendLog(
      logs,
      state.turnNumber,
      activeIdx,
      'attack',
      `💥 HERO CLASH! ${active.name} bumped ${opponent.name} (${prevOppTile} → ${opponent.tile}) for ${clashDmg} HP${clashDrainText}!`
    );
    bannerTitle = `HERO CLASH!`;
    bannerDetail = `${active.name} collided with ${opponent.name}: -${clashDmg} HP & knocked back to Tile ${opponent.tile}!${clashHealed > 0 ? ` Drained +${clashHealed} HP!` : ''}`;
    bannerTone = 'attack';
  }

  // Resolve special tile (ONLY 'self' Boost/Heal or 'hazard' HP Loss/Drop!)
  const special = SPECIAL_TILE_MAP[active.tile];
  if (special) {
    if (special.category === 'self') {
      const power = SELF_POWER_UPS[special.powerId];
      if (power) {
        active.boostsTriggered += 1;
        const parts: string[] = [];

        if (power.healHp) {
          const before = active.hp;
          active.hp = Math.min(active.maxHp, active.hp + power.healHp);
          const healed = active.hp - before;
          parts.push(`+${healed > 0 ? healed : power.healHp} HP`);
        }
        if (power.cleanseFreeze && active.skipTurns > 0) {
          active.skipTurns = 0;
          parts.push('Freeze cleansed');
        }
        if (power.xpBonus) {
          const bonusXp = addXp(active, power.xpBonus);
          if (bonusXp > 0) parts.push(`+${bonusXp} XP`);
        }
        if (power.advanceSpaces) {
          const fromTile = active.tile;
          const boostedTile = clamp(active.tile + power.advanceSpaces, 1, WIN_TILE);
          for (let t = fromTile + 1; t <= boostedTile; t++) {
            movePath.push(t);
          }
          active.tile = boostedTile;
          parts.push(`Warped ${fromTile} → ${boostedTile} (+${power.advanceSpaces})`);
        }
        if (power.bonusRoll) {
          bonusRoll = true;
          parts.push('Bonus Roll!');
        }

        logs = appendLog(
          logs,
          state.turnNumber,
          activeIdx,
          'boost',
          `${power.icon} ${active.name} landed on ${power.name}: ${parts.join(', ')}.`
        );
        bannerTitle = `${power.icon} ${power.name}!`;
        bannerDetail = parts.join(' • ');
        bannerTone = 'boost';

        // Check victory via warp boost (e.g. +20 / +15 / +10 into Tile 100!)
        if (active.tile >= WIN_TILE) {
          logs = appendLog(
            logs,
            state.turnNumber,
            activeIdx,
            'system',
            `🏆 ${active.name} warped straight to Tile ${WIN_TILE} and won!`
          );
          return {
            nextState: {
              ...state,
              players,
              phase: 'victory',
              winnerIndex: activeIdx,
              lastAttackOutcome: null,
              lastRoll: {
                raw: rawRoll,
                effective: effectiveSteps,
                mode: diceMode,
                playerIndex: activeIdx,
                bonusRollGranted: false,
              },
              lastEventBanner: {
                title: `${active.name} Wins!`,
                detail: `${power.name} carried them to Tile ${WIN_TILE}!`,
                tone: 'victory',
                id: nextEventId(),
              },
              logs,
            },
            movePath,
            clashTriggered,
            clashDamage,
            bonusRoll: false,
            rawRoll,
          };
        }
      }
    } else if (special.category === 'hazard') {
      const hazard = HAZARD_POWERS[special.powerId];
      if (hazard) {
        let hazardDmg = hazard.damage;
        if (active.heroId === 'spider') {
          hazardDmg = Math.max(5, hazardDmg - 5);
        }
        hazardDmg = applyDamageReduction(active, hazardDmg);

        const fromTile = active.tile;
        if (hazard.knockback > 0) {
          active.tile = Math.max(1, active.tile - hazard.knockback);
          movePath.push(active.tile);
        }

        const collapseRes = applyDamageAndCheckCollapse(active, hazardDmg, state.turnNumber, logs);
        logs = collapseRes.logs;

        if (collapseRes.collapsed) {
          movePath.push(collapseRes.collapseTile);
          bannerTitle = `💀 HEALTH COLLAPSE!`;
          bannerDetail = `${hazard.name} dropped ${active.name} to Tile ${collapseRes.collapseTile}! Revived with Second Wind.`;
          bannerTone = 'collapse';
        } else {
          const dropNote =
            hazard.knockback > 0 ? ` & fell ${fromTile} → ${active.tile}` : '';
          logs = appendLog(
            logs,
            state.turnNumber,
            activeIdx,
            'hazard',
            `${hazard.icon} ${active.name} hit ${hazard.name}: -${hazardDmg} HP${dropNote}!`
          );
          bannerTitle = `${hazard.icon} ${hazard.name}!`;
          bannerDetail = `-${hazardDmg} HP${dropNote}.`;
          bannerTone = 'hazard';
        }
      }
    }
  }

  // Rolling a 6 grants a thrilling Bonus Roll (if not already granted and didn't collapse)
  if (!bonusRoll && rawRoll === 6 && bannerTone !== 'collapse') {
    bonusRoll = true;
    bannerDetail = `${bannerDetail} 🎲 Rolled 6 — Bonus Roll!`;
  }

  const updated: MatchState = {
    ...state,
    players,
    selectedDiceMode: 'standard',
    lastAttackOutcome: null,
    lastRoll: {
      raw: rawRoll,
      effective: effectiveSteps,
      mode: diceMode,
      playerIndex: activeIdx,
      bonusRollGranted: bonusRoll,
    },
    lastEventBanner: {
      title: bannerTitle,
      detail: bannerDetail,
      tone: bannerTone,
      id: nextEventId(),
    },
    logs,
  };

  if (bonusRoll) {
    return {
      nextState: {
        ...updated,
        turnHasRolled: true,
      },
      movePath,
      clashTriggered,
      clashDamage,
      bonusRoll: true,
      rawRoll,
    };
  }

  return {
    nextState: endTurn(updated, oppIdx),
    movePath,
    clashTriggered,
    clashDamage,
    bonusRoll: false,
    rawRoll,
  };
}

/**
 * Preview the exact outcome of launching a Hero Attack before confirming.
 */
export function previewAttackOutcome(
  state: MatchState,
  selection: AttackSelection
): AttackPreview | null {
  const attackerIdx = state.activePlayerIndex;
  const defenderIdx: 0 | 1 = attackerIdx === 0 ? 1 : 0;
  const attacker = state.players[attackerIdx];
  const defender = state.players[defenderIdx];

  const attack = ATTACK_POWERS[selection.attackId];
  if (!attack || attack.heroId !== attacker.heroId) return null;

  const rawDamage = getEffectiveAttackDamage(attack, attacker.heroId);
  const projectedDamage = applyDamageReduction(defender, rawDamage);
  const projectedKnockback = attack.knockback;

  const knockbackTile = Math.max(1, defender.tile - projectedKnockback);
  const defenderEndHp = Math.max(0, defender.hp - projectedDamage);
  const willCollapse = defenderEndHp <= 0;
  const collapseTile = willCollapse ? Math.max(1, knockbackTile - COLLAPSE_DROP_TILES) : null;
  const defenderEndTile = collapseTile ?? knockbackTile;

  const landingSpecial = getSpecialTileDetails(defenderEndTile);
  const landingTileCategory = landingSpecial?.category ?? null;
  const landingTileName = landingSpecial?.power?.name ?? null;

  let warningText: string | null = null;
  let advantageText: string | null = null;

  if (willCollapse) {
    advantageText = `Triggers HEALTH COLLAPSE — rival drops to Tile ${defenderEndTile}!`;
  } else if (landingTileCategory === 'self') {
    warningText = `Caution: knocks rival onto ${landingTileName} (Tile ${defenderEndTile})!`;
  } else if (landingTileCategory === 'hazard') {
    advantageText = `Knocks rival straight onto ${landingTileName} (Tile ${defenderEndTile})!`;
  } else if (attack.skipTurn) {
    advantageText = `Stuns ${defender.name} so they skip their next turn!`;
  }

  return {
    attack,
    attackerIndex: attackerIdx,
    defenderIndex: defenderIdx,
    xpCost: attack.xpCost,
    projectedDamage,
    projectedKnockback,
    defenderStartTile: defender.tile,
    defenderEndTile,
    defenderStartHp: defender.hp,
    defenderEndHp,
    willCollapse,
    collapseTile,
    landingTileCategory,
    landingTileName,
    warningText,
    advantageText,
  };
}

/**
 * Launch a Hero Attack directly — reduces rival HP, knocks rival down positions,
 * triggers Health Collapse at 0 HP, and sets a 4-turn cooldown!
 */
export function initiateAttack(
  state: MatchState,
  selection: AttackSelection
): MatchState {
  if (state.phase !== 'idle') return state;

  const players = clonePlayers(state.players);
  const attackerIdx = state.activePlayerIndex;
  const defenderIdx: 0 | 1 = attackerIdx === 0 ? 1 : 0;
  const attacker = players[attackerIdx];
  const defender = players[defenderIdx];

  // Already rolled dice this turn (e.g. bonus roll): either attack OR roll dice, not both
  if (state.turnHasRolled) return state;

  // Frozen/stunned players cannot launch attacks before skipping their turn
  if (attacker.skipTurns > 0) return state;

  // Enforce 4-turn cooldown between attacks
  if (attacker.attackCooldown > 0) return state;

  const attack = ATTACK_POWERS[selection.attackId];
  if (!attack || attack.heroId !== attacker.heroId) return state;
  if (attacker.xp < attack.xpCost) return state;

  // Spend Power XP & set cooldown
  attacker.xp = Math.max(0, attacker.xp - attack.xpCost);
  attacker.attackCooldown = ATTACK_COOLDOWN_TURNS;

  let logs = [...state.logs];
  const defenderStartTile = defender.tile;

  // Calculate damage (Thor +5 passive, Captain America -20% passive)
  const rawDamage = getEffectiveAttackDamage(attack, attacker.heroId);
  const finalDamage = applyDamageReduction(defender, rawDamage);
  const finalKnockback = attack.knockback;

  // Knockback first
  if (finalKnockback > 0) {
    defender.tile = Math.max(1, defender.tile - finalKnockback);
  }

  attacker.damageDealt += finalDamage;
  attacker.attacksLanded += 1;

  // Apply stun/freeze
  if (attack.skipTurn) {
    defender.skipTurns += 1;
  }

  // Defender lockout: block the defender's attack on their immediately
  // following turn (dice rolls remain allowed). initiateAttack ends with
  // endTurn(attackedState, defenderIdx), which ticks the incoming
  // defender's attackCooldown down by 1 at hand-off — so preload
  // DEFENDER_ATTACK_LOCKOUT_TURNS + 1 here; the hand-off tick consumes the
  // +1, leaving attackCooldown === DEFENDER_ATTACK_LOCKOUT_TURNS while the
  // defender is active. Math.max keeps any longer pre-existing cooldown.
  defender.attackCooldown = Math.max(
    defender.attackCooldown,
    DEFENDER_ATTACK_LOCKOUT_TURNS + 1
  );

  const collapseRes = applyDamageAndCheckCollapse(defender, finalDamage, state.turnNumber, logs);
  logs = collapseRes.logs;

  const healed = applyLifesteal(attacker, finalDamage);
  const drainDetail = healed > 0 ? ` Drained +${healed} HP!` : '';
  const drainLog = healed > 0 ? ` +${healed} HP drained` : '';

  const defenderEndTile = defender.tile;
  const tileMovedText =
    defenderStartTile !== defenderEndTile
      ? `Tile ${defenderStartTile} → Tile ${defenderEndTile}`
      : `Tile ${defenderEndTile}`;

  let outcomeType: LastAttackOutcome['outcome'] = 'hit';
  let headline = attack.name;
  let detail = `-${finalDamage} HP & knocked back ${tileMovedText}!${drainDetail}`;
  let bannerTone: NonNullable<MatchState['lastEventBanner']>['tone'] = 'attack';

  if (collapseRes.collapsed) {
    outcomeType = 'collapse';
    headline = `${attack.name} — COLLAPSE!`;
    detail = `${defender.name} fell to 0 HP & crashed ${tileMovedText}!${drainDetail}`;
    bannerTone = 'collapse';
  } else if (attack.skipTurn) {
    outcomeType = 'frozen';
    headline = `${attack.name} — STUNNED!`;
    detail = `-${finalDamage} HP, ${tileMovedText}, & skips next turn!${drainDetail}`;
  }

  logs = appendLog(
    logs,
    state.turnNumber,
    attackerIdx,
    'attack',
    `${attack.icon} ${attacker.name} unleashed ${attack.name} on ${defender.name}: -${finalDamage} HP (${tileMovedText})${attack.skipTurn ? ' + Stunned' : ''}${drainLog}!`
  );

  const outcome: LastAttackOutcome = {
    id: nextOutcomeId(),
    attackerIndex: attackerIdx,
    defenderIndex: defenderIdx,
    attackId: attack.id,
    outcome: outcomeType,
    damageDealt: finalDamage,
    knockbackApplied: Math.max(0, defenderStartTile - defenderEndTile),
    defenderStartTile,
    defenderEndTile,
    headline,
    detail,
  };

  const attackedState: MatchState = {
    ...state,
    players,
    lastAttackOutcome: outcome,
    lastEventBanner: {
      title: headline,
      detail,
      tone: bannerTone,
      id: nextEventId(),
    },
    logs,
  };

  // Turn rule: each turn a player can either attack OR roll dice, never both.
  return endTurn(attackedState, defenderIdx);
}

/**
 * Activate a Hero's once-per-match Signature Move!
 */
export function activateHeroSignature(state: MatchState): {
  nextState: MatchState;
  movePath: number[];
} {
  if (state.phase !== 'idle') return { nextState: state, movePath: [] };

  const players = clonePlayers(state.players);
  const activeIdx = state.activePlayerIndex;
  const oppIdx: 0 | 1 = activeIdx === 0 ? 1 : 0;
  const active = players[activeIdx];
  const opponent = players[oppIdx];

  if (active.signatureUsed || active.skipTurns > 0) return { nextState: state, movePath: [] };

  active.signatureUsed = true;
  const hero = HEROES[active.heroId];
  let logs = [...state.logs];
  const movePath: number[] = [];
  let detail = '';

  switch (active.heroId) {
    case 'thor': {
      const from = active.tile;
      const to = clamp(from + 8, 1, WIN_TILE);
      for (let t = from + 1; t <= to; t++) movePath.push(t);
      active.tile = to;
      active.hp = Math.min(active.maxHp, active.hp + 15);
      detail = `Surged ${from} → ${to} (+8) & healed +15 HP!`;
      break;
    }
    case 'captain': {
      const from = active.tile;
      const to = clamp(from + 4, 1, WIN_TILE);
      for (let t = from + 1; t <= to; t++) movePath.push(t);
      active.tile = to;
      active.hp = Math.min(active.maxHp, active.hp + 35);
      detail = `Restored +35 HP & advanced ${from} → ${to}!`;
      break;
    }
    case 'spider': {
      const from = active.tile;
      const to = clamp(from + 6, 1, WIN_TILE);
      for (let t = from + 1; t <= to; t++) movePath.push(t);
      active.tile = to;
      const gained = addXp(active, 25);
      detail = `Swung ${from} → ${to} (+6) & charged +${gained} Power XP!`;
      break;
    }
    case 'batman': {
      const dmg = applyDamageReduction(opponent, 20);
      const fromOpp = opponent.tile;
      opponent.tile = Math.max(1, opponent.tile - 4);
      active.damageDealt += dmg;
      active.attacksLanded += 1;
      const res = applyDamageAndCheckCollapse(opponent, dmg, state.turnNumber, logs);
      logs = res.logs;
      const healed = applyLifesteal(active, dmg);
      detail = `Struck ${opponent.name} for -${dmg} HP & knocked back ${fromOpp} → ${opponent.tile}!${healed > 0 ? ` Drained +${healed} HP!` : ''}`;
      break;
    }
    case 'goku': {
      active.hp = Math.min(active.maxHp, active.hp + 25);
      const gained = addXp(active, 35);
      detail = `Restored +25 HP & charged +${gained} Power XP! Ready to strike & roll!`;
      break;
    }
  }

  logs = appendLog(
    logs,
    state.turnNumber,
    activeIdx,
    'signature',
    `🌟 ${active.name} activated ${hero.signatureName}: ${detail}`
  );

  // Check victory if signature reached Tile 100
  if (active.tile >= WIN_TILE) {
    logs = appendLog(
      logs,
      state.turnNumber,
      activeIdx,
      'system',
      `🏆 ${active.name}'s ${hero.signatureName} carried them to Tile ${WIN_TILE} for the win!`
    );
    return {
      nextState: {
        ...state,
        players,
        phase: 'victory',
        winnerIndex: activeIdx,
        lastAttackOutcome: null,
        lastEventBanner: {
          title: `${active.name} Wins!`,
          detail: `${hero.signatureName} reached Tile ${WIN_TILE}!`,
          tone: 'victory',
          id: nextEventId(),
        },
        logs,
      },
      movePath,
    };
  }

  return {
    nextState: {
      ...state,
      players,
      lastAttackOutcome: null,
      lastEventBanner: {
        title: `🌟 ${hero.signatureName}!`,
        detail,
        tone: 'boost',
        id: nextEventId(),
      },
      logs,
    },
    movePath,
  };
}

/**
 * Advance turn cleanly and tick down the incoming player's attack cooldown.
 */
export function endTurn(state: MatchState, nextActiveIndex: 0 | 1): MatchState {
  const players = clonePlayers(state.players);
  if (players[nextActiveIndex].attackCooldown > 0) {
    players[nextActiveIndex].attackCooldown = Math.max(
      0,
      players[nextActiveIndex].attackCooldown - 1
    );
  }
  return {
    ...state,
    players,
    activePlayerIndex: nextActiveIndex,
    turnHasRolled: false,
    turnNumber: state.turnNumber + 1,
    selectedDiceMode: 'standard',
  };
}

/**
 * Smart AI helper: picks the best unlocked Hero XP attack (avoiding knocking rival onto big warps/heals).
 * Respects turn rule: AI cannot attack after already rolling dice (e.g. bonus roll).
 */
export function chooseAiAttackSelection(state: MatchState): AttackSelection | null {
  if (state.turnHasRolled) return null;
  const oppIdx: 0 | 1 = state.activePlayerIndex === 0 ? 1 : 0;
  const ai = state.players[state.activePlayerIndex];
  const opp = state.players[oppIdx];
  if (ai.skipTurns > 0 || ai.attackCooldown > 0) return null;

  const readyAttacks = getReadyHeroAttacks(ai);
  if (readyAttacks.length === 0) return null;

  let bestSel: AttackSelection | null = null;
  let bestScore = -999;

  for (const atk of readyAttacks) {
    const sel: AttackSelection = { source: 'hero', attackId: atk.id };
    const preview = previewAttackOutcome(state, sel);
    if (!preview) continue;

    let score = preview.projectedDamage * 1.4 + preview.projectedKnockback * 4;
    if (preview.willCollapse) score += 90;
    if (atk.skipTurn) score += 28;
    if (preview.landingTileCategory === 'hazard') score += 22;
    if (preview.landingTileCategory === 'self') score -= 45;

    // Because attacking spends the AI's turn (no roll), avoid wasting a winning roll near Tile 100
    // unless the attack causes a Collapse or the rival is also close to winning.
    if (ai.tile >= 95 && !preview.willCollapse && opp.tile < 85) {
      score -= 60;
    }

    if (score > bestScore) {
      bestScore = score;
      bestSel = sel;
    }
  }

  return bestScore > 20 ? bestSel : null;
}

/**
 * AI dice mode selection (only uses extra stances when diceModesEnabled is true).
 */
export function chooseAiDiceMode(state: MatchState): DiceMode {
  if (!state.diceModesEnabled) return 'standard';
  const ai = state.players[state.activePlayerIndex];
  const distToWin = WIN_TILE - ai.tile;
  if (distToWin <= 3) return 'precision';
  if (ai.hp > 50 && distToWin <= 8 && distToWin >= 5) return 'dash';
  return 'standard';
}

/**
 * AI signature activation timing.
 */
export function shouldAiUseSignature(state: MatchState): boolean {
  const ai = state.players[state.activePlayerIndex];
  const opp = state.players[state.activePlayerIndex === 0 ? 1 : 0];
  if (ai.signatureUsed || ai.skipTurns > 0) return false;

  switch (ai.heroId) {
    case 'thor':
      return ai.tile >= 90 || (ai.hp <= 75 && ai.tile >= 40);
    case 'captain':
      return ai.hp <= 65 || ai.tile >= 94;
    case 'spider':
      return ai.tile >= 92 || (ai.xp < 25 && ai.tile >= 25);
    case 'batman':
      return opp.tile >= 55 || opp.hp <= 30;
    case 'goku':
      return ai.hp <= 75 || ai.xp <= 45;
  }
}
