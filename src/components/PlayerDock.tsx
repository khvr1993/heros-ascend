import React from 'react';
import { getHeroAttacks } from '../game/catalog';
import { getVitalityStatus } from '../game/engine';
import { DiceMode, MatchState, PlayerState } from '../game/types';
import { getXpStatus } from './CircularGauge';
import { PlayerDockMobile } from './PlayerDockMobile';
import { PlayerDockSidebar } from './PlayerDockSidebar';

interface PlayerDockProps {
  variant: 'sidebar' | 'mobile';
  player: PlayerState;
  match: MatchState;
  isActive: boolean;
  isAnimating: boolean;
  isRollingDie: boolean;
  dieValue: number;
  flipTabletop?: boolean;
  onSelectDiceMode: (mode: DiceMode) => void;
  onRollDice: () => void;
  onActivateSignature: () => void;
  onInspectHero: (playerIndex: 0 | 1) => void;
  onOpenAttackDrawer: (playerIndex: 0 | 1) => void;
}

export const PlayerDock: React.FC<PlayerDockProps> = ({
  variant,
  player,
  match,
  isActive,
  isAnimating,
  isRollingDie,
  dieValue,
  flipTabletop = false,
  onSelectDiceMode,
  onRollDice,
  onActivateSignature,
  onInspectHero,
  onOpenAttackDrawer,
}) => {
  const heroAttacks = getHeroAttacks(player.heroId);
  const totalAttackSlots = heroAttacks.length;
  const readyHeroCount = heroAttacks.filter((a) => player.xp >= a.xpCost).length;
  const minAttackCost = heroAttacks.reduce(
    (min, a) => Math.min(min, a.xpCost),
    heroAttacks[0]?.xpCost ?? 25
  );

  const isCooldownActive = player.attackCooldown > 0;
  const isFrozen = player.skipTurns > 0;
  const canAct = isActive && !player.isAI && !isAnimating && match.phase === 'idle';
  const hasRolledThisTurn = isActive && match.turnHasRolled;
  const canAttackNow = canAct && !isCooldownActive && !isFrozen && !hasRolledThisTurn;
  const attackHighlight = canAttackNow && readyHeroCount > 0;
  const sigReady = canAct && !player.signatureUsed && !isFrozen;

  const vitality = getVitalityStatus(player.hp, player.maxHp);
  const xpStatus = getXpStatus(player.xp, player.maxXp, readyHeroCount, totalAttackSlots);
  const diceMode: DiceMode = match.diceModesEnabled ? match.selectedDiceMode : 'standard';

  const nextDiceMode = (): DiceMode => {
    if (diceMode === 'standard') return 'dash';
    if (diceMode === 'dash') return 'precision';
    return 'standard';
  };

  const attackStatusSub = isCooldownActive
    ? `CD ${player.attackCooldown}T`
    : hasRolledThisTurn
    ? 'Rolled'
    : readyHeroCount > 0
    ? `${readyHeroCount}/${totalAttackSlots} Ready`
    : `Need ${minAttackCost} XP`;

  const sharedProps = {
    player,
    match,
    isActive,
    isFrozen,
    isCooldownActive,
    hasRolledThisTurn,
    canAct,
    attackHighlight,
    sigReady,
    attackStatusSub,
    vitality,
    xpStatus,
    diceMode,
    nextDiceMode,
    isRollingDie,
    dieValue,
    flipTabletop,
    onSelectDiceMode,
    onRollDice,
    onActivateSignature,
    onInspectHero,
    onOpenAttackDrawer,
  };

  if (variant === 'mobile') {
    return <PlayerDockMobile {...sharedProps} />;
  }

  return <PlayerDockSidebar {...sharedProps} />;
};
