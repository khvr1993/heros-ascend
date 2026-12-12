import {
  ATTACK_POWERS,
  DEFENSE_POWERS,
  getBoardTile,
  getHeroAttacks,
  getPowerDetails,
  HAZARD_EFFECTS,
  HEROES,
  MAX_ATTACK_SLOTS,
  MAX_DEFENSE_SLOTS,
  MAX_HP,
  MAX_XP,
  SELF_POWER_UPS,
  WIN_TILE,
} from './catalog';
import {
  ActionBanner,
  AttackPreview,
  AttackSelection,
  GameMode,
  HeroId,
  LastAttackOutcome,
  MatchState,
  MoveStance,
  PlayerState,
} from './types';

/**
 * Maps tile number 1..100 to visual 10x10 grid coordinates (row 0 = top, col 0 = left).
 * Classic Snakes & Ladders Boustrophedon path:
 * - Tile 1 is bottom-left (row 9, col 0) -> Tile 10 is bottom-right (row 9, col 9)
 * - Tile 11 is (row 8, col 9) -> Tile 20 is (row 8, col 0)
 * - Tile 100 is top-left (row 0, col 0)
 */
export function getTileCoordinates(tileNumber: number): { row: number; col: number } {
  const clamped = Math.max(1, Math.min(100, Math.round(tileNumber)));
  const zeroBased = clamped - 1;
  const rowFromBottom = Math.floor(zeroBased / 10);
  const colInRow = zeroBased % 10;
  const isRightToLeft = rowFromBottom % 2 === 1;
  const col = isRightToLeft ? 9 - colInRow : colInRow;
  const row = 9 - rowFromBottom;
  return { row, col };
}

/**
 * Returns tile numbers ordered visually from top-left (row 0, col 0 = 100) to bottom-right (row 9, col 9 = 10).
 */
export function getVisualBoardOrder(): number[] {
  const tiles: number[] = [];
  for (let row = 0; row < 10; row++) {
    const rowFromBottom = 9 - row;
    const isRightToLeft = rowFromBottom % 2 === 1;
    for (let col = 0; col < 10; col++) {
      const colInRow = isRightToLeft ? 9 - col : col;
      const tile = rowFromBottom * 10 + colInRow + 1;
      tiles.push(tile);
    }
  }
  return tiles;
}

function makePlayer(slot: 0 | 1, heroId: HeroId, isAi: boolean): PlayerState {
  const hero = HEROES[heroId];
  const startingAttacks: string[] = heroId === 'batman' ? ['batarang_emp'] : [];
  const startingDefenses: string[] = heroId === 'captain' ? ['vibranium_shield'] : [];
  const startingXp = heroId === 'batman' ? 15 : 0;
  return {
    slot,
    name: slot === 0 ? `P1 · ${hero.name}` : isAi ? `CPU · ${hero.name}` : `P2 · ${hero.name}`,
    heroId,
    isAi,
    position: 1,
    hp: MAX_HP,
    maxHp: MAX_HP,
    xp: startingXp,
    maxXp: MAX_XP,
    attacks: startingAttacks,
    defenses: startingDefenses,
    frozenTurns: 0,
    attackCooldownTurns: 0,
    signatureUsed: false,
    spiderSenseReady: heroId === 'spider',
    stats: {
      rolls: 0,
      damageDealt: 0,
      attacksUsed: 0,
      attacksBlocked: 0,
      powerUpsTriggered: 0,
      healthCollapses: 0,
      xpEarned: startingXp,
    },
  };
}

export function createInitialMatch(
  p1HeroId: HeroId,
  p2HeroId: HeroId,
  mode: GameMode,
  diceModesEnabled = false
): MatchState {
  return {
    mode,
    diceModesEnabled,
    turnNumber: 1,
    activeSlot: 0,
    phase: 'pre_roll',
    players: [makePlayer(0, p1HeroId, false), makePlayer(1, p2HeroId, mode === 'ai')],
    lastRoll: null,
    lastXpGain: null,
    lastStance: 'standard',
    hasAttackedThisTurn: false,
    bonusRollPending: false,
    lastAttackOutcome: null,
    pendingPickup: null,
    winnerSlot: null,
    banner: {
      id: 1,
      tone: 'info',
      title: `${HEROES[p1HeroId].name} Moves First`,
      detail: 'Roll dice to charge Power XP & move — or unleash an unlocked attack before rolling!',
    },
    log: [
      {
        id: 1,
        turn: 1,
        tone: 'info',
        message: `Match started: ${HEROES[p1HeroId].name} vs ${HEROES[p2HeroId].name}. Reach Tile 100 to win!`,
      },
    ],
    nextEventId: 2,
  };
}

function clonePlayers(players: [PlayerState, PlayerState]): [PlayerState, PlayerState] {
  return [
    {
      ...players[0],
      attacks: [...players[0].attacks],
      defenses: [...players[0].defenses],
      stats: { ...players[0].stats },
    },
    {
      ...players[1],
      attacks: [...players[1].attacks],
      defenses: [...players[1].defenses],
      stats: { ...players[1].stats },
    },
  ];
}

function pushEvent(
  state: MatchState,
  tone: ActionBanner['tone'],
  title: string,
  detail: string,
  sticker?: ActionBanner['sticker']
): MatchState {
  const id = state.nextEventId;
  return {
    ...state,
    nextEventId: id + 1,
    banner: { id, tone, title, detail, sticker },
    log: [{ id, turn: state.turnNumber, tone, message: `${title}: ${detail}` }, ...state.log].slice(
      0,
      36
    ),
  };
}

/**
 * Computes how much Power XP a hero charges from a dice roll.
 * Higher dice rolls grant more XP (+ small random spark), and trailing by 12+ tiles adds an Underdog Bonus!
 */
export function calculateRollXpGain(
  dieFace: number,
  activePos: number,
  rivalPos: number,
  rng: () => number = Math.random
): number {
  const clampedFace = Math.max(1, Math.min(6, Math.round(dieFace)));
  const base = 6 + clampedFace * 3; // 9 (roll 1) .. 24 (roll 6)
  const spark = Math.floor(rng() * 7); // 0..6 random XP spark
  const underdogBonus = rivalPos - activePos >= 12 ? 6 : 0;
  return base + spark + underdogBonus;
}

/**
 * Returns how many total attacks (unlocked hero XP attacks + free bonus vault cards) are currently usable.
 */
export function countReadyAttacks(player: PlayerState): number {
  const heroUnlocked = getHeroAttacks(player.heroId).filter((a) => player.xp >= a.xpCost).length;
  return heroUnlocked + player.attacks.length;
}

/**
 * Health Collapse Rule:
 * If HP drops to <= 0, player immediately falls by 50% of current progress
 * (e.g., Tile 50 -> Tile 25) and revives with Second Wind HP (75 HP + 35 XP for Goku, 60 HP for others).
 */
export function applyHealthCollapse(player: PlayerState): {
  player: PlayerState;
  collapsed: boolean;
  previousPos: number;
  droppedPos: number;
} {
  if (player.hp > 0) {
    return {
      player,
      collapsed: false,
      previousPos: player.position,
      droppedPos: player.position,
    };
  }

  const previousPos = player.position;
  const droppedPos = Math.max(1, Math.floor(previousPos / 2));
  const secondWindHp = player.heroId === 'goku' ? 75 : 60;
  const zenkaiXp = player.heroId === 'goku' ? 35 : 15;
  const nextXp = Math.min(player.maxXp, player.xp + zenkaiXp);

  return {
    player: {
      ...player,
      position: droppedPos,
      hp: secondWindHp,
      xp: nextXp,
      stats: {
        ...player.stats,
        healthCollapses: player.stats.healthCollapses + 1,
        xpEarned: player.stats.xpEarned + zenkaiXp,
      },
    },
    collapsed: true,
    previousPos,
    droppedPos,
  };
}

export function getEffectiveAttackDamage(attacker: PlayerState, attackId: string): number {
  const attack = ATTACK_POWERS[attackId];
  if (!attack) return 0;
  const thorBonus = attacker.heroId === 'thor' ? 5 : 0;
  return attack.damage + thorBonus;
}

/**
 * Computes tactical attack forecast so the attacker can see the exact mind-game trade-off:
 * Will knocking the rival back land them on a Power Boost or Pickup tile?
 * Will it trigger a Health Collapse?
 */
export function previewAttackOutcome(
  state: MatchState,
  attackerSlot: 0 | 1,
  selection: AttackSelection
): AttackPreview | null {
  const attack = ATTACK_POWERS[selection.attackId];
  if (!attack) return null;
  const defenderSlot: 0 | 1 = attackerSlot === 0 ? 1 : 0;
  const attacker = state.players[attackerSlot];
  const defender = state.players[defenderSlot];

  const xpCost = selection.source === 'hero' ? attack.xpCost : 0;
  const effectiveDamage = getEffectiveAttackDamage(attacker, selection.attackId);
  const projectedTargetPos = Math.max(1, defender.position - attack.knockback);
  const projectedTargetHp = defender.hp - effectiveDamage;
  const triggersCollapse = projectedTargetHp <= 0;
  const collapsePos = triggersCollapse ? Math.max(1, Math.floor(projectedTargetPos / 2)) : null;

  const finalCheckTile = collapsePos ?? projectedTargetPos;
  const tile = getBoardTile(finalCheckTile);
  const special = attack.knockback > 0 || triggersCollapse ? tile.special ?? null : null;
  const details = special ? getPowerDetails(special) : null;

  let landingWarning: string | null = null;
  let landingAdvantage: string | null = null;

  if (special && details) {
    if (special.category === 'self') {
      landingWarning = `Risk! Tile ${finalCheckTile} gives rival ${details.name}.`;
    } else if (special.category === 'attack') {
      landingWarning = `Risk! Tile ${finalCheckTile} arms rival with ${details.name}.`;
    } else if (special.category === 'defense') {
      landingWarning = `Risk! Tile ${finalCheckTile} gives rival ${details.name}.`;
    } else if (special.category === 'hazard') {
      landingAdvantage = `Combo! Tile ${finalCheckTile} drops rival into ${details.name}!`;
    }
  } else if (triggersCollapse) {
    landingAdvantage = `Health Collapse! Rival drops 50% back to Tile ${collapsePos}!`;
  } else if (attack.freezeTurns > 0) {
    landingAdvantage = `Skip Turn! Rival misses their next dice roll.`;
  }

  return {
    attack,
    source: selection.source,
    xpCost,
    effectiveDamage,
    currentTargetPos: defender.position,
    projectedTargetPos,
    projectedTargetHp,
    triggersCollapse,
    collapsePos,
    landingTileSpecial: special,
    landingWarning,
    landingAdvantage,
    defenderDefenseCount: defender.defenses.length,
  };
}

export function rollDiceForStance(
  stance: MoveStance,
  rng: () => number = Math.random
): { dieFace: number; steps: number; hpCost: number } {
  if (stance === 'precision') {
    const face = Math.floor(rng() * 3) + 1; // 1..3
    return { dieFace: face, steps: face, hpCost: 0 };
  }
  const face = Math.floor(rng() * 6) + 1; // 1..6
  if (stance === 'power_dash') {
    return { dieFace: face, steps: face + 2, hpCost: 10 };
  }
  return { dieFace: face, steps: face, hpCost: 0 };
}

/**
 * Automatically selects the strongest available Defense card in the defender's vault
 * against an incoming attack!
 */
export function selectBestDefenseIndex(
  defender: PlayerState,
  effectiveDamage: number,
  knockback: number,
  freezeTurns: number
): number | null {
  if (defender.defenses.length === 0) return null;

  let bestIdx = 0;
  let bestScore = -1;

  defender.defenses.forEach((defId, idx) => {
    const def = DEFENSE_POWERS[defId];
    if (!def) return;

    let score = 0;
    const damageSaved = Math.round(effectiveDamage * def.damageReduction);
    score += damageSaved * 2;
    if (def.blocksKnockback && knockback > 0) score += knockback * 4;
    if (def.blocksFreeze && freezeTurns > 0) score += 28;
    if (def.reflectsAttack) {
      // Mirror Dimension shines brightest against heavy hits, knockbacks, or stuns
      score += effectiveDamage * 1.4 + knockback * 3 + freezeTurns * 20;
    }
    if (def.counterLeap) {
      score += def.counterLeap * 6;
    }
    if (def.healAmount) {
      const missingHp = Math.max(0, defender.maxHp - defender.hp);
      score += Math.min(missingHp, def.healAmount) * 1.5;
    }
    // Prefer 100% block when attack would cause a Health Collapse
    if (defender.hp - effectiveDamage <= 0 && def.damageReduction >= 1) {
      score += 50;
    }

    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  return bestIdx;
}

/**
 * Resolves the tile effect when a player lands on `player.position`.
 */
function resolveTileLanding(
  state: MatchState,
  targetSlot: 0 | 1,
  endTurnAfter: boolean,
  allowBonusRoll: boolean
): MatchState {
  const players = clonePlayers(state.players);
  const p = players[targetSlot];
  const tile = getBoardTile(p.position);

  if (p.position >= WIN_TILE) {
    p.position = WIN_TILE;
    return pushEvent(
      {
        ...state,
        players,
        phase: 'victory',
        winnerSlot: targetSlot,
      },
      'self',
      `${HEROES[p.heroId].name} Reaches Tile 100!`,
      'Victory claimed at the Cosmic Summit!'
    );
  }

  if (!tile.special) {
    return { ...state, players, phase: 'pre_roll' };
  }

  const { category, powerId } = tile.special;

  // 1. Self-Power-Up tile
  if (category === 'self') {
    const boost = SELF_POWER_UPS[powerId];
    if (!boost) return { ...state, players, phase: 'pre_roll' };

    const fromPos = p.position;
    p.position = Math.min(WIN_TILE, p.position + boost.moveForward);
    p.hp = Math.min(p.maxHp, p.hp + boost.healAmount);
    if (boost.xpGain) {
      p.xp = Math.min(p.maxXp, p.xp + boost.xpGain);
      p.stats.xpEarned += boost.xpGain;
    }
    if (boost.cleanseFreeze) p.frozenTurns = 0;
    p.stats.powerUpsTriggered += 1;

    let nextState: MatchState = {
      ...state,
      players,
      bonusRollPending: allowBonusRoll && Boolean(boost.bonusRoll) ? true : state.bonusRollPending,
      phase: p.position >= WIN_TILE ? 'victory' : 'pre_roll',
      winnerSlot: p.position >= WIN_TILE ? targetSlot : state.winnerSlot,
    };

    const parts: string[] = [];
    if (boost.moveForward > 0) parts.push(`Tile ${fromPos} → ${p.position} (+${boost.moveForward})`);
    if (boost.healAmount > 0) parts.push(`+${boost.healAmount} HP`);
    if (boost.xpGain) parts.push(`+${boost.xpGain} XP`);
    if (boost.bonusRoll && allowBonusRoll) parts.push('Bonus Roll earned!');

    nextState = pushEvent(
      nextState,
      'self',
      `${HEROES[p.heroId].name} · ${boost.name}`,
      parts.join(' · '),
      boost.sticker
    );
    return nextState;
  }

  // 2. Bonus Attack Pickup tile (0 XP free tactical card)
  if (category === 'attack') {
    const atk = ATTACK_POWERS[powerId];
    if (!atk) return { ...state, players, phase: 'pre_roll' };

    if (p.attacks.length < MAX_ATTACK_SLOTS) {
      p.attacks.push(atk.id);
      return pushEvent(
        { ...state, players, phase: 'pre_roll' },
        'attack',
        `${HEROES[p.heroId].name} Found Bonus ${atk.name}`,
        `Free 0 XP card stored in Attacks (${p.attacks.length}/${MAX_ATTACK_SLOTS}). Use before rolling!`,
        atk.sticker
      );
    }

    if (p.isAi) {
      let weakestIdx = 0;
      let weakestScore = ATTACK_POWERS[p.attacks[0]]?.powerLevel ?? 999;
      p.attacks.forEach((id, idx) => {
        const lvl = ATTACK_POWERS[id]?.powerLevel ?? 999;
        if (lvl < weakestScore) {
          weakestScore = lvl;
          weakestIdx = idx;
        }
      });
      if (atk.powerLevel > weakestScore) {
        p.attacks[weakestIdx] = atk.id;
        return pushEvent(
          { ...state, players, phase: 'pre_roll' },
          'attack',
          `${HEROES[p.heroId].name} Upgraded to ${atk.name}`,
          `Swapped out weaker bonus card.`,
          atk.sticker
        );
      }
      return pushEvent(
        { ...state, players, phase: 'pre_roll' },
        'info',
        `${HEROES[p.heroId].name} Passed on ${atk.name}`,
        `Bonus Attack slots already full (3/3).`
      );
    }

    return pushEvent(
      {
        ...state,
        players,
        phase: 'inventory_full',
        pendingPickup: {
          playerSlot: targetSlot,
          category: 'attack',
          powerId: atk.id,
          endTurnAfter,
        },
      },
      'attack',
      `Bonus Attack Slots Full — Found ${atk.name}`,
      `Choose a slot to replace or keep your current 3 bonus attacks.`,
      atk.sticker
    );
  }

  // 3. Rare Defense Pickup tile (Auto-applied when attacked!)
  if (category === 'defense') {
    const def = DEFENSE_POWERS[powerId];
    if (!def) return { ...state, players, phase: 'pre_roll' };

    if (p.defenses.length < MAX_DEFENSE_SLOTS) {
      p.defenses.push(def.id);
      return pushEvent(
        { ...state, players, phase: 'pre_roll' },
        'defense',
        `${HEROES[p.heroId].name} Equipped ${def.name}`,
        `Auto-defense armed (${p.defenses.length}/${MAX_DEFENSE_SLOTS}). Triggers automatically when attacked!`,
        def.sticker
      );
    }

    if (p.isAi) {
      return pushEvent(
        { ...state, players, phase: 'pre_roll' },
        'info',
        `${HEROES[p.heroId].name} Kept Current Auto-Defenses`,
        `Defense Vault already full (3/3).`
      );
    }

    return pushEvent(
      {
        ...state,
        players,
        phase: 'inventory_full',
        pendingPickup: {
          playerSlot: targetSlot,
          category: 'defense',
          powerId: def.id,
          endTurnAfter,
        },
      },
      'defense',
      `Defense Vault Full — Found ${def.name}`,
      `Choose a slot to replace or keep your current 3 auto-defenses.`,
      def.sticker
    );
  }

  // 4. Hazard tile
  if (category === 'hazard') {
    const hazard = HAZARD_EFFECTS[powerId];
    if (!hazard) return { ...state, players, phase: 'pre_roll' };

    if (p.spiderSenseReady) {
      p.spiderSenseReady = false;
      return pushEvent(
        { ...state, players, phase: 'pre_roll' },
        'defense',
        `Spider-Sense Evaded ${hazard.name}!`,
        `Spider-Man dodged all damage and knockback from Tile ${p.position}.`,
        hazard.sticker
      );
    }

    p.hp -= hazard.damage;
    p.position = Math.max(1, p.position - hazard.knockback);
    if (hazard.freezeTurns > 0) p.frozenTurns = Math.max(p.frozenTurns, hazard.freezeTurns);

    const collapseCheck = applyHealthCollapse(p);
    players[targetSlot] = collapseCheck.player;

    if (collapseCheck.collapsed) {
      return pushEvent(
        { ...state, players, phase: 'pre_roll' },
        'collapse',
        `${HEROES[p.heroId].name} Health Collapse!`,
        `${hazard.name} dropped HP to 0! Fell 50% from Tile ${collapseCheck.previousPos} → ${collapseCheck.droppedPos} and revived at ${collapseCheck.player.hp} HP.`,
        hazard.sticker
      );
    }

    const effects: string[] = [];
    if (hazard.damage > 0) effects.push(`-${hazard.damage} HP`);
    if (hazard.knockback > 0) effects.push(`back to Tile ${p.position}`);
    if (hazard.freezeTurns > 0) effects.push('Frozen 1 turn');

    return pushEvent(
      { ...state, players, phase: 'pre_roll' },
      'hazard',
      `${HEROES[p.heroId].name} Hit ${hazard.name}!`,
      effects.join(' · '),
      hazard.sticker
    );
  }

  return { ...state, players, phase: 'pre_roll' };
}

/**
 * Resolves a dice roll for the active player:
 * 1. Charges Power XP based on the rolled die face (+ underdog bonus if behind)
 * 2. Moves hero, resolves Hero Clash / tile effect
 * 3. Automatically advances turn to next player (since attacks happen BEFORE rolling!)
 */
export function resolveDiceMove(
  state: MatchState,
  stance: MoveStance,
  dieFace: number,
  steps: number,
  hpCost: number,
  xpGainOverride?: number
): MatchState {
  if (state.phase !== 'pre_roll' && state.phase !== 'animating') return state;

  const players = clonePlayers(state.players);
  const activeSlot = state.activeSlot;
  const rivalSlot: 0 | 1 = activeSlot === 0 ? 1 : 0;
  const active = players[activeSlot];
  const rival = players[rivalSlot];

  // If frozen, thaw and skip movement
  if (active.frozenTurns > 0) {
    active.frozenTurns -= 1;
    const thawed = pushEvent(
      { ...state, players, lastRoll: null, lastXpGain: null, lastAttackOutcome: null },
      'hazard',
      `${HEROES[active.heroId].name} Skipped Turn!`,
      'Was stunned/frozen — thawed out and ready for next turn.'
    );
    return endTurn(thawed);
  }

  active.stats.rolls += 1;
  if (hpCost > 0) {
    active.hp = Math.max(1, active.hp - hpCost);
  }

  const startPos = active.position;
  const xpGain =
    xpGainOverride !== undefined
      ? xpGainOverride
      : calculateRollXpGain(dieFace, startPos, rival.position);

  active.xp = Math.min(active.maxXp, active.xp + xpGain);
  active.stats.xpEarned += xpGain;

  const targetPos = Math.min(WIN_TILE, startPos + steps);
  active.position = targetPos;

  let nextState: MatchState = {
    ...state,
    players,
    lastRoll: dieFace,
    lastXpGain: xpGain,
    lastStance: stance,
    bonusRollPending: false,
    lastAttackOutcome: null,
  };

  const stanceLabel =
    stance === 'power_dash'
      ? `Power Dash (+2, -${hpCost} HP)`
      : stance === 'precision'
      ? 'Precision Step'
      : 'Standard Roll';

  nextState = pushEvent(
    nextState,
    'info',
    `${HEROES[active.heroId].name} Rolled ${dieFace} (+${xpGain} XP)`,
    `${stanceLabel} · Tile ${startPos} → ${targetPos} · Power XP: ${active.xp}/${active.maxXp}.`
  );

  // Check instant victory at 100
  if (targetPos >= WIN_TILE) {
    return pushEvent(
      { ...nextState, phase: 'victory', winnerSlot: activeSlot },
      'self',
      `${HEROES[active.heroId].name} Wins the Match!`,
      'Reached Tile 100 at the Cosmic Summit!'
    );
  }

  // Head-to-Head Hero Clash when landing on rival's exact tile (outside Tile 1)
  if (targetPos > 1 && targetPos === rival.position) {
    const clashPlayers = clonePlayers(nextState.players);
    clashPlayers[rivalSlot].hp -= 10;
    clashPlayers[rivalSlot].position = Math.max(1, clashPlayers[rivalSlot].position - 2);
    clashPlayers[activeSlot].stats.damageDealt += 10;
    const collapseCheck = applyHealthCollapse(clashPlayers[rivalSlot]);
    clashPlayers[rivalSlot] = collapseCheck.player;

    nextState = pushEvent(
      { ...nextState, players: clashPlayers },
      collapseCheck.collapsed ? 'collapse' : 'clash',
      collapseCheck.collapsed
        ? `Hero Clash Triggered Health Collapse!`
        : `Hero Clash on Tile ${targetPos}!`,
      collapseCheck.collapsed
        ? `${HEROES[rival.heroId].name} dropped to 0 HP and fell to Tile ${collapseCheck.droppedPos}!`
        : `${HEROES[active.heroId].name} slammed ${HEROES[rival.heroId].name} for 10 HP and -2 tiles!`
    );
  }

  // Resolve tile special effect (endTurnAfter = true after rolling!)
  nextState = resolveTileLanding(nextState, activeSlot, true, true);
  if (nextState.phase === 'victory' || nextState.phase === 'inventory_full') {
    return nextState;
  }

  // If Web-Sling Overdrive granted a bonus roll, return to pre_roll for same player!
  if (nextState.bonusRollPending) {
    return {
      ...nextState,
      bonusRollPending: false,
      phase: 'pre_roll',
    };
  }

  // Attacks must be used BEFORE rolling — so rolling finishes the turn cleanly!
  return endTurn(nextState);
}

/**
 * Resolves a full-inventory replacement decision.
 */
export function resolveInventorySwap(state: MatchState, replaceIndex: number | null): MatchState {
  if (state.phase !== 'inventory_full' || !state.pendingPickup) return state;

  const { playerSlot, category, powerId, endTurnAfter } = state.pendingPickup;
  const players = clonePlayers(state.players);
  const p = players[playerSlot];

  let nextState: MatchState = {
    ...state,
    players,
    pendingPickup: null,
    phase: 'pre_roll',
  };

  if (replaceIndex !== null && replaceIndex >= 0 && replaceIndex < 3) {
    if (category === 'attack') {
      const removed = ATTACK_POWERS[p.attacks[replaceIndex]];
      const added = ATTACK_POWERS[powerId];
      p.attacks[replaceIndex] = powerId;
      nextState = pushEvent(
        nextState,
        'attack',
        `${HEROES[p.heroId].name} Equipped ${added.name}`,
        `Replaced ${removed?.name ?? 'old card'} in Bonus Attacks.`,
        added.sticker
      );
    } else {
      const removed = DEFENSE_POWERS[p.defenses[replaceIndex]];
      const added = DEFENSE_POWERS[powerId];
      p.defenses[replaceIndex] = powerId;
      nextState = pushEvent(
        nextState,
        'defense',
        `${HEROES[p.heroId].name} Equipped ${added.name}`,
        `Replaced ${removed?.name ?? 'old card'} in Auto-Defenses.`,
        added.sticker
      );
    }
  } else {
    nextState = pushEvent(
      nextState,
      'info',
      `${HEROES[p.heroId].name} Kept Existing Vault`,
      'Discarded newly found power card.'
    );
  }

  if (nextState.bonusRollPending) {
    return { ...nextState, bonusRollPending: false, phase: 'pre_roll' };
  }

  if (endTurnAfter) {
    return endTurn(nextState);
  }

  return nextState;
}

/**
 * Launches a Pre-Roll Attack (either an unlocked Hero XP Attack or a free Bonus Attack card).
 * If the defender holds any Defense cards, the BEST defense is AUTOMATICALLY applied immediately!
 */
export function initiateAttack(state: MatchState, selection: AttackSelection): MatchState {
  // Attacks MUST be used BEFORE rolling the dice!
  if (state.phase !== 'pre_roll') return state;
  if (state.hasAttackedThisTurn) return state;

  const attackerSlot = state.activeSlot;
  const defenderSlot: 0 | 1 = attackerSlot === 0 ? 1 : 0;
  const players = clonePlayers(state.players);
  const attacker = players[attackerSlot];
  const defender = players[defenderSlot];

  // Enforce 2-turn cooldown between attacks
  if (attacker.attackCooldownTurns > 0) return state;

  const attack = ATTACK_POWERS[selection.attackId];
  if (!attack) return state;

  // Validate & spend cost
  if (selection.source === 'hero') {
    if (!HEROES[attacker.heroId].heroAttacks.includes(attack.id)) return state;
    if (attacker.xp < attack.xpCost) return state;
    attacker.xp = Math.max(0, attacker.xp - attack.xpCost);
  } else {
    if (attacker.attacks[selection.vaultIndex] !== selection.attackId) return state;
    attacker.attacks.splice(selection.vaultIndex, 1);
  }

  attacker.stats.attacksUsed += 1;
  attacker.attackCooldownTurns = 2;

  const effectiveDamage = getEffectiveAttackDamage(attacker, attack.id);
  const knockback = attack.knockback;
  const freezeTurns = attack.freezeTurns;
  const stripDefense = Boolean(attack.stripDefense);
  const fromTile = attacker.position;
  const toTile = defender.position;
  const outcomeId = state.nextEventId;

  let nextState: MatchState = {
    ...state,
    players,
    hasAttackedThisTurn: true,
    phase: 'pre_roll',
  };

  // Automatic Best Defense Check!
  const bestDefIdx = selectBestDefenseIndex(defender, effectiveDamage, knockback, freezeTurns);
  const chosenDefenseId = bestDefIdx !== null ? defender.defenses[bestDefIdx] : null;
  const defense = chosenDefenseId ? DEFENSE_POWERS[chosenDefenseId] : null;

  if (defense && bestDefIdx !== null) {
    defender.defenses.splice(bestDefIdx, 1);
    defender.stats.attacksBlocked += 1;

    // Case A: Mirror Dimension reflects back at attacker!
    if (defense.reflectsAttack) {
      const reflectedDamage = Math.round(effectiveDamage * 0.5);
      attacker.hp -= reflectedDamage;
      attacker.position = Math.max(1, attacker.position - knockback);
      if (freezeTurns > 0) attacker.frozenTurns = Math.max(attacker.frozenTurns, freezeTurns);
      defender.stats.damageDealt += reflectedDamage;

      const collapseCheck = applyHealthCollapse(attacker);
      players[attackerSlot] = collapseCheck.player;

      const headline = `${HEROES[defender.heroId].name} Auto-Reflected!`;
      const subline = collapseCheck.collapsed
        ? `Mirror Dimension bounced ${reflectedDamage} HP & triggered a Health Collapse to Tile ${collapseCheck.droppedPos}!`
        : `Mirror Dimension reflected ${reflectedDamage} HP${knockback > 0 ? ` & -${knockback} tiles` : ''}${freezeTurns > 0 ? ' & Skip Turn' : ''} back at ${HEROES[attacker.heroId].name}!`;

      const lastAttackOutcome: LastAttackOutcome = {
        id: outcomeId,
        attackerSlot,
        defenderSlot,
        attackId: attack.id,
        defenseUsedId: defense.id,
        effectiveDamage: reflectedDamage,
        outcome: 'reflected',
        fromTile,
        toTile,
        headline,
        subline,
        boardCallout: `REFLECTED -${reflectedDamage} HP!`,
      };

      nextState = pushEvent(
        { ...nextState, players, lastAttackOutcome },
        collapseCheck.collapsed ? 'collapse' : 'defense',
        headline,
        subline,
        defense.sticker
      );

      if (knockback > 0 && !collapseCheck.collapsed) {
        nextState = resolveTileLanding(nextState, attackerSlot, false, false);
      }
      return nextState;
    }

    // Case B: Auto-Applied Shield / Dodge / Nanotech / Grapple
    const finalDamage = Math.round(effectiveDamage * (1 - defense.damageReduction));
    const finalKnockback = defense.blocksKnockback ? 0 : knockback;
    const finalFreeze = defense.blocksFreeze ? 0 : freezeTurns;

    defender.hp -= finalDamage;
    attacker.stats.damageDealt += finalDamage;

    if (defense.healAmount) {
      defender.hp = Math.min(defender.maxHp, defender.hp + defense.healAmount);
    }
    if (defense.counterLeap) {
      defender.position = Math.min(WIN_TILE, defender.position + defense.counterLeap);
    }
    if (finalKnockback > 0) {
      defender.position = Math.max(1, defender.position - finalKnockback);
    }
    if (finalFreeze > 0) {
      defender.frozenTurns = Math.max(defender.frozenTurns, finalFreeze);
    }

    const collapseCheck = applyHealthCollapse(defender);
    players[defenderSlot] = collapseCheck.player;

    const summary: string[] = [];
    if (finalDamage === 0) summary.push('Blocked 100% damage');
    else summary.push(`Reduced hit to ${finalDamage} HP`);
    if (defense.healAmount) summary.push(`+${defense.healAmount} HP repaired`);
    if (defense.counterLeap) summary.push(`counter-leaped to Tile ${defender.position}`);

    const outcomeKind: LastAttackOutcome['outcome'] = defense.counterLeap
      ? 'dodged'
      : finalDamage === 0
      ? 'blocked'
      : 'mitigated';

    const headline = `${HEROES[defender.heroId].name} Auto-Triggered ${defense.name}!`;
    const subline = summary.join(' · ');
    const boardCallout = defense.counterLeap
      ? `DODGED! +${defense.counterLeap} TILES`
      : finalDamage === 0
      ? 'AUTO-BLOCKED!'
      : `ABSORBED! -${finalDamage} HP`;

    const lastAttackOutcome: LastAttackOutcome = {
      id: outcomeId,
      attackerSlot,
      defenderSlot,
      attackId: attack.id,
      defenseUsedId: defense.id,
      effectiveDamage: finalDamage,
      outcome: outcomeKind,
      fromTile,
      toTile,
      headline,
      subline,
      boardCallout,
    };

    nextState = pushEvent(
      { ...nextState, players, lastAttackOutcome },
      'defense',
      headline,
      subline,
      defense.sticker
    );

    if (defender.position >= WIN_TILE) {
      return pushEvent(
        { ...nextState, phase: 'victory', winnerSlot: defenderSlot },
        'self',
        `${HEROES[defender.heroId].name} Counter-Leaped to Tile 100!`,
        'Victory claimed on an Ultra Instinct dodge!'
      );
    }

    return nextState;
  }

  // Case C: Unblocked Direct Hit
  defender.hp -= effectiveDamage;
  attacker.stats.damageDealt += effectiveDamage;
  const oldPos = defender.position;
  defender.position = Math.max(1, defender.position - knockback);
  if (freezeTurns > 0) {
    defender.frozenTurns = Math.max(defender.frozenTurns, freezeTurns);
  }

  let strippedName: string | null = null;
  if (stripDefense && defender.defenses.length > 0) {
    const removedId = defender.defenses.pop();
    strippedName = removedId ? DEFENSE_POWERS[removedId]?.name ?? 'Defense' : null;
  }

  const collapseCheck = applyHealthCollapse(defender);
  players[defenderSlot] = collapseCheck.player;

  let outcomeKind: LastAttackOutcome['outcome'] = 'hit';
  let headline = `${HEROES[attacker.heroId].name} Unleashed ${attack.name}!`;
  let subline = '';
  let boardCallout = `-${effectiveDamage} HP${knockback > 0 ? ` · -${knockback} TILES` : ''}`;

  if (collapseCheck.collapsed) {
    outcomeKind = 'collapse';
    headline = `${attack.name} Triggered Health Collapse!`;
    subline = `${HEROES[defender.heroId].name} fell 50% from Tile ${collapseCheck.previousPos} → Tile ${collapseCheck.droppedPos} and revived at ${collapseCheck.player.hp} HP.`;
    boardCallout = `COLLAPSE! TILE ${collapseCheck.droppedPos}`;
  } else {
    if (freezeTurns > 0) {
      outcomeKind = 'frozen';
      boardCallout = `SKIP TURN! -${effectiveDamage} HP`;
    }
    const parts: string[] = [`-${effectiveDamage} HP`];
    if (knockback > 0) parts.push(`Tile ${oldPos} → ${defender.position}`);
    if (freezeTurns > 0) parts.push('Skips next turn');
    if (strippedName) parts.push(`Stripped ${strippedName}`);
    subline = parts.join(' · ');
  }

  const lastAttackOutcome: LastAttackOutcome = {
    id: outcomeId,
    attackerSlot,
    defenderSlot,
    attackId: attack.id,
    defenseUsedId: null,
    effectiveDamage,
    outcome: outcomeKind,
    fromTile,
    toTile,
    headline,
    subline,
    boardCallout,
  };

  nextState = pushEvent(
    { ...nextState, players, lastAttackOutcome },
    collapseCheck.collapsed ? 'collapse' : 'attack',
    headline,
    subline,
    attack.sticker
  );

  // Mind-Game Rule: If knockback or collapse landed defender on a special tile, they receive its effect!
  if (knockback > 0 || collapseCheck.collapsed) {
    const landedTile = getBoardTile(players[defenderSlot].position);
    if (landedTile.special) {
      nextState = resolveTileLanding(nextState, defenderSlot, false, false);
      if (nextState.phase === 'victory' || nextState.phase === 'inventory_full') {
        return nextState;
      }
    }
  }

  return nextState;
}

/**
 * Triggers the active hero's 1-per-match Signature Move (available during pre_roll).
 */
export function activateHeroSignature(state: MatchState): MatchState {
  if (state.phase !== 'pre_roll') return state;

  const activeSlot = state.activeSlot;
  const rivalSlot: 0 | 1 = activeSlot === 0 ? 1 : 0;
  const players = clonePlayers(state.players);
  const heroPlayer = players[activeSlot];
  const rival = players[rivalSlot];
  if (heroPlayer.signatureUsed || heroPlayer.frozenTurns > 0) return state;

  heroPlayer.signatureUsed = true;
  heroPlayer.stats.powerUpsTriggered += 1;
  const heroDef = HEROES[heroPlayer.heroId];
  let detail = '';

  switch (heroPlayer.heroId) {
    case 'thor': {
      heroPlayer.position = Math.min(WIN_TILE, heroPlayer.position + 6);
      const dist = Math.abs(heroPlayer.position - rival.position);
      if (dist <= 12) {
        rival.hp -= 15;
        heroPlayer.stats.damageDealt += 15;
        const c = applyHealthCollapse(rival);
        players[rivalSlot] = c.player;
        detail = c.collapsed
          ? `Leaped to Tile ${heroPlayer.position} and shocked ${HEROES[rival.heroId].name} into a Health Collapse!`
          : `Leaped to Tile ${heroPlayer.position} and zapped ${HEROES[rival.heroId].name} for 15 HP!`;
      } else {
        detail = `Bifrost leaped +6 tiles to Tile ${heroPlayer.position}!`;
      }
      break;
    }
    case 'captain': {
      heroPlayer.hp = Math.min(heroPlayer.maxHp, heroPlayer.hp + 25);
      heroPlayer.position = Math.min(WIN_TILE, heroPlayer.position + 5);
      detail = `Restored +25 HP and surged +5 tiles to Tile ${heroPlayer.position}!`;
      break;
    }
    case 'spider': {
      heroPlayer.position = Math.min(WIN_TILE, heroPlayer.position + 5);
      if (heroPlayer.attacks.length < MAX_ATTACK_SLOTS) {
        heroPlayer.attacks.push('web_snare');
        detail = `Web-zipped to Tile ${heroPlayer.position} and loaded free Web-Snare Pullback!`;
      } else {
        detail = `Web-zipped +5 tiles to Tile ${heroPlayer.position}!`;
      }
      break;
    }
    case 'batman': {
      heroPlayer.position = Math.min(WIN_TILE, heroPlayer.position + 4);
      if (heroPlayer.defenses.length < MAX_DEFENSE_SLOTS) {
        heroPlayer.defenses.push('bat_grapple');
        detail = `Advanced to Tile ${heroPlayer.position} and armed Bat-Grapple auto-defense!`;
      } else {
        detail = `Advanced +4 tiles to Tile ${heroPlayer.position}!`;
      }
      break;
    }
    case 'goku': {
      heroPlayer.position = Math.min(WIN_TILE, heroPlayer.position + 7);
      heroPlayer.hp = Math.min(heroPlayer.maxHp, heroPlayer.hp + 15);
      detail = `Super Saiyan burst +7 tiles to Tile ${heroPlayer.position} and +15 HP!`;
      break;
    }
  }

  let nextState = pushEvent(
    { ...state, players, lastAttackOutcome: null },
    'self',
    `${heroDef.name} · ${heroDef.signatureName}!`,
    detail
  );

  if (heroPlayer.position >= WIN_TILE) {
    return pushEvent(
      { ...nextState, phase: 'victory', winnerSlot: activeSlot },
      'self',
      `${heroDef.name} Wins With ${heroDef.signatureName}!`,
      'Reached Tile 100!'
    );
  }

  nextState = resolveTileLanding(nextState, activeSlot, false, false);
  return nextState;
}

export function endTurn(state: MatchState): MatchState {
  if (state.phase === 'victory') return state;
  const players = clonePlayers(state.players);
  const finishing = players[state.activeSlot];
  // Wait 2 full turns after attacking before the player can attack again
  if (!state.hasAttackedThisTurn && finishing.attackCooldownTurns > 0) {
    finishing.attackCooldownTurns = Math.max(0, finishing.attackCooldownTurns - 1);
  }
  const nextSlot: 0 | 1 = state.activeSlot === 0 ? 1 : 0;
  const nextTurn = nextSlot === 0 ? state.turnNumber + 1 : state.turnNumber;

  return {
    ...state,
    players,
    activeSlot: nextSlot,
    turnNumber: nextTurn,
    phase: 'pre_roll',
    hasAttackedThisTurn: false,
    bonusRollPending: false,
  };
}

/**
 * Smart Tactical AI Attack Decision Maker (evaluates BOTH unlocked Hero XP moves and free Bonus cards during pre_roll).
 */
export function chooseAiAttackSelection(state: MatchState): AttackSelection | null {
  const ai = state.players[state.activeSlot];
  if (
    state.phase !== 'pre_roll' ||
    state.hasAttackedThisTurn ||
    ai.attackCooldownTurns > 0
  ) {
    return null;
  }

  const candidates: AttackSelection[] = [];
  getHeroAttacks(ai.heroId).forEach((atk) => {
    if (ai.xp >= atk.xpCost) {
      candidates.push({ source: 'hero', attackId: atk.id });
    }
  });
  ai.attacks.forEach((attackId, vaultIndex) => {
    candidates.push({ source: 'vault', vaultIndex, attackId });
  });

  if (candidates.length === 0) return null;

  let best: AttackSelection | null = null;
  let bestScore = 14; // Skip bad mind-game attacks

  for (const sel of candidates) {
    const preview = previewAttackOutcome(state, state.activeSlot, sel);
    if (!preview) continue;

    let score = preview.effectiveDamage + preview.attack.knockback * 2 + preview.attack.freezeTurns * 22;
    if (preview.triggersCollapse) score += 65;
    if (preview.landingAdvantage) score += 25;
    if (preview.landingWarning) score -= 55;
    if (sel.source === 'vault') score += 8; // Free bonus card slightly preferred to save XP

    if (score > bestScore) {
      bestScore = score;
      best = sel;
    }
  }

  return best;
}

export function chooseAiStance(state: MatchState): MoveStance {
  if (!state.diceModesEnabled) return 'standard';
  const ai = state.players[state.activeSlot];
  if (ai.position >= 92 && ai.hp > 25) return 'power_dash';

  for (let delta = 1; delta <= 3; delta++) {
    const t = getBoardTile(ai.position + delta);
    if (t.special && (t.special.category === 'self' || t.special.category === 'defense')) {
      return 'precision';
    }
  }

  if (ai.hp >= 75 && ai.position < 85 && ai.position % 7 === 0) {
    return 'power_dash';
  }
  return 'standard';
}
