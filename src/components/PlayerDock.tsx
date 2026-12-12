import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info, Lock, Shield, Swords, Zap } from 'lucide-react';
import {
  ATTACK_POWERS,
  DEFENSE_POWERS,
  getHeroAttacks,
  HEROES,
  MAX_DEFENSE_SLOTS,
} from '../game/catalog';
import { countReadyAttacks, getEffectiveAttackDamage } from '../game/engine';
import { AttackSelection, MatchState, MoveStance, PlayerState } from '../game/types';
import { Dice3D } from './Dice3D';
import { PowerSticker } from './PowerStickers';

interface PlayerDockProps {
  player: PlayerState;
  match: MatchState;
  diceValue: number;
  diceRolling: boolean;
  rollCount: number;
  stance: MoveStance;
  selectedAttack: AttackSelection | null;
  flippedForTabletop?: boolean;
  onSelectStance: (stance: MoveStance) => void;
  onTapDice: () => void;
  onSelectAttack: (sel: AttackSelection | null) => void;
  onHoverAttack: (sel: AttackSelection | null) => void;
  onUseSignature: () => void;
  onInspectHero: (slot: 0 | 1) => void;
  onOpenMobileDrawer?: (slot: 0 | 1, tab: 'attacks' | 'defenses') => void;
}

const COMPACT_STANCES: { id: MoveStance; label: string; sub: string }[] = [
  { id: 'standard', label: 'Std', sub: '1–6' },
  { id: 'power_dash', label: 'Dash', sub: '+2' },
  { id: 'precision', label: 'Step', sub: '1–3' },
];

export const PlayerDock: React.FC<PlayerDockProps> = ({
  player,
  match,
  diceValue,
  diceRolling,
  rollCount,
  stance,
  selectedAttack,
  flippedForTabletop = false,
  onSelectStance,
  onTapDice,
  onSelectAttack,
  onHoverAttack,
  onUseSignature,
  onInspectHero,
  onOpenMobileDrawer,
}) => {
  // Collapsed by default per user preference!
  const [attacksOpen, setAttacksOpen] = useState(false);
  const [defensesOpen, setDefensesOpen] = useState(false);

  const hero = HEROES[player.heroId];
  const heroMoves = getHeroAttacks(player.heroId);
  const isP2 = player.slot === 1;
  const isTurn = match.activeSlot === player.slot && match.phase !== 'victory';

  const canTapDice = isTurn && !player.isAi && match.phase === 'pre_roll' && !diceRolling;
  const onCooldown = player.attackCooldownTurns > 0;
  const canAttackNow =
    isTurn &&
    !player.isAi &&
    match.phase === 'pre_roll' &&
    !match.hasAttackedThisTurn &&
    !onCooldown &&
    player.frozenTurns === 0;
  const canUseSignature =
    isTurn &&
    !player.isAi &&
    match.phase === 'pre_roll' &&
    !player.signatureUsed &&
    player.frozenTurns === 0;

  const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  const hpStateLabel =
    player.hp <= 25 ? 'CRITICAL' : player.hp <= 55 ? 'WOUNDED' : 'STABLE';
  const hpBarColor =
    player.hp <= 25 ? 'bg-red-500' : player.hp <= 55 ? 'bg-amber-400' : 'bg-emerald-400';

  const xpPct = Math.max(0, Math.min(100, (player.xp / player.maxXp) * 100));
  const readyAttacks = countReadyAttacks(player);
  const nextLockedMove = heroMoves.find((m) => player.xp < m.xpCost);

  const turnStatusHint = !isTurn
    ? 'Waiting for turn'
    : player.isAi
    ? 'AI taking turn...'
    : match.phase === 'animating'
    ? 'Moving hero...'
    : player.frozenTurns > 0
    ? 'Tap die to thaw'
    : readyAttacks > 0 && canAttackNow
    ? 'Attack first or tap die'
    : 'Tap die to roll';

  const isSelectedHeroMove = (id: string) =>
    selectedAttack?.source === 'hero' && selectedAttack.attackId === id;
  const isSelectedVaultMove = (idx: number, id: string) =>
    selectedAttack?.source === 'vault' &&
    selectedAttack.vaultIndex === idx &&
    selectedAttack.attackId === id;

  // Diagonal Personal Dice Station:
  // - Player 1 (slot 0): BOTTOM of dock, 3D Die on the LEFT (bottom-left corner)
  // - Player 2 (slot 1): TOP of dock, 3D Die on the RIGHT (top-right corner)
  const diceStation = (
    <div
      data-testid={`dice-station-p${player.slot + 1}`}
      className={`shrink-0 rounded-xl border p-2.5 transition-all duration-300 ${
        isTurn
          ? isP2
            ? 'border-sky-300/80 bg-[#12263C] shadow-[0_0_18px_rgba(56,189,248,0.2)]'
            : 'border-amber-300/80 bg-[#251E12] shadow-[0_0_18px_rgba(245,158,11,0.2)]'
          : 'border-white/[0.06] bg-[#090D16]'
      }`}
    >
      <div
        className={`flex items-center gap-3 ${
          isP2 ? 'flex-row-reverse text-right' : 'flex-row text-left'
        }`}
      >
        <Dice3D
          value={diceValue}
          rolling={isTurn && diceRolling}
          rollCount={rollCount}
          interactive
          disabled={!canTapDice}
          accentColor={isP2 ? 'sky' : 'amber'}
          ariaLabel={
            canTapDice
              ? `Tap dice to roll for ${hero.name} (${stance.replace('_', ' ')})`
              : `${hero.name} dice showing ${diceValue}`
          }
          onRoll={onTapDice}
        />

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-col">
            <span
              className={`text-xs font-bold leading-tight ${
                canTapDice
                  ? isP2
                    ? 'text-sky-300'
                    : 'text-amber-300'
                  : 'text-slate-300'
              }`}
            >
              {turnStatusHint}
            </span>
            <span className="text-[11px] text-slate-400">
              {canTapDice
                ? match.diceModesEnabled
                  ? 'Rolls charge Power XP'
                  : 'Classic 1–6 · Charges XP'
                : `${hero.name}'s 3D Die`}
            </span>
          </div>

          {match.diceModesEnabled && (
            <div
              data-testid={`desktop-stance-group-p${player.slot + 1}`}
              className="grid grid-cols-3 gap-1"
              role="group"
              aria-label={`${hero.name} movement stance`}
            >
              {COMPACT_STANCES.map((s) => {
                const disabled =
                  !canTapDice || (s.id === 'power_dash' && player.hp <= 15);
                const active = isTurn && stance === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelectStance(s.id)}
                    className={`flex flex-col items-center justify-center rounded-md border py-1 text-[10px] leading-tight transition-colors whitespace-nowrap ${
                      active
                        ? isP2
                          ? 'border-sky-400 bg-sky-400 text-slate-950 font-extrabold cursor-pointer'
                          : 'border-amber-400 bg-amber-400 text-slate-950 font-extrabold cursor-pointer'
                        : disabled
                        ? 'border-white/[0.06] bg-slate-900/50 text-slate-600 cursor-not-allowed'
                        : 'border-white/12 bg-[#131C2B] text-slate-200 hover:border-white/30 cursor-pointer'
                    }`}
                  >
                    <span className="font-bold">{s.label}</span>
                    <span className="font-mono-num text-[9px] opacity-80">{s.sub}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const activeStanceMeta =
    COMPACT_STANCES.find((s) => s.id === stance) ?? COMPACT_STANCES[0];

  const cycleStance = () => {
    if (!canTapDice) return;
    const order: MoveStance[] =
      player.hp <= 15
        ? ['standard', 'precision']
        : ['standard', 'power_dash', 'precision'];
    const idx = order.indexOf(stance);
    const next = order[(idx + 1) % order.length];
    onSelectStance(next);
  };

  return (
    <>
      {/* COMPACT MOBILE / PORTRAIT TABLET BAR (<lg): Bright unmistakable spotlight on active player, recessed waiting player */}
      <aside
        data-testid={`mobile-dock-p${player.slot + 1}`}
        data-active-turn={isTurn ? 'true' : 'false'}
        aria-label={`${player.name} compact mobile controls`}
        className={`flex lg:hidden flex-col gap-1.5 rounded-xl px-2.5 py-2 transition-all duration-300 ${
          flippedForTabletop ? 'rotate-180' : ''
        } ${
          isTurn
            ? isP2
              ? 'border-2 border-sky-400 bg-gradient-to-br from-[#0F2A42] via-[#132234] to-[#101827] shadow-[0_0_26px_rgba(56,189,248,0.38),inset_0_1px_0_rgba(186,230,253,0.35)] ring-2 ring-sky-400/35'
              : 'border-2 border-amber-400 bg-gradient-to-br from-[#2E2311] via-[#211C1B] to-[#131724] shadow-[0_0_26px_rgba(245,158,11,0.38),inset_0_1px_0_rgba(254,240,138,0.35)] ring-2 ring-amber-400/35'
            : 'border border-white/[0.06] bg-[#090D16]/85 opacity-55 saturate-[0.65]'
        }`}
      >
        {/* Row 1: Diagonal 3D Die (P1 Bottom-Left, P2 Top-Right) + Hero Portrait + Inline HP & XP Bars */}
        <div
          className={`flex items-center gap-2.5 ${
            isP2 ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          <div data-testid={`mobile-dice-p${player.slot + 1}`} className="shrink-0">
            <Dice3D
              value={diceValue}
              rolling={isTurn && diceRolling}
              rollCount={rollCount}
              interactive
              disabled={!canTapDice}
              size="xs"
              accentColor={isP2 ? 'sky' : 'amber'}
              ariaLabel={
                canTapDice
                  ? `Tap dice to roll for ${hero.name} (${stance.replace('_', ' ')})`
                  : `${hero.name} dice showing ${diceValue}`
              }
              onRoll={onTapDice}
            />
          </div>

          <button
            type="button"
            onClick={() => onInspectHero(player.slot)}
            aria-label={`Inspect ${hero.name} attacks and XP (${player.xp} of ${player.maxXp} XP)`}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <div
              className={`relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border-2 bg-[#090D14] ${
                isTurn ? 'shadow-[0_0_12px_rgba(255,255,255,0.2)]' : ''
              }`}
              style={{ borderColor: isTurn ? (isP2 ? '#38BDF8' : '#FBBF24') : 'rgba(148,163,184,0.25)' }}
            >
              <img
                src={hero.image}
                alt={hero.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
              {player.frozenTurns > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-cyan-500/50 text-[8px] font-bold text-white">
                  STUN
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-display truncate text-base font-extrabold leading-none tracking-wide text-white">
                    {hero.name}
                  </span>
                  {isTurn ? (
                    <span
                      className={`shrink-0 rounded px-1.5 py-[2px] text-[9px] font-extrabold leading-none tracking-wide text-slate-950 whitespace-nowrap ${
                        isP2 ? 'bg-sky-400' : 'bg-amber-400'
                      }`}
                    >
                      {player.isAi
                        ? 'CPU TURN'
                        : canTapDice
                        ? 'YOUR TURN'
                        : 'MOVING'}
                    </span>
                  ) : (
                    <span className="truncate text-[10px] font-medium text-slate-500">
                      {player.isAi ? 'CPU · Wait' : `P${player.slot + 1} · Wait`}
                    </span>
                  )}
                </div>
                <span
                  className="font-mono-num shrink-0 text-[11px] font-bold whitespace-nowrap"
                  style={{ color: isP2 ? '#38BDF8' : '#F59E0B' }}
                >
                  T{player.position}
                </span>
              </div>

              {/* Dual Inline HP & XP Bars */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[9px] leading-none">
                    <span className="text-slate-400">HP</span>
                    <span className="font-mono-num font-bold text-slate-100">
                      {player.hp}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${hpBarColor}`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[9px] leading-none">
                    <span className="text-amber-300">XP</span>
                    <span className="font-mono-num font-bold text-white">
                      {player.xp}/{player.maxXp}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-sky-400 transition-all duration-300"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </button>
        </div>

        {/* Row 2: Compact 1-Line Action Strip (Opens Slide-Up Power Drawer — Zero Board Push!) */}
        <div
          className={`grid gap-1.5 ${
            match.diceModesEnabled ? 'grid-cols-4' : 'grid-cols-3'
          }`}
        >
          <button
            type="button"
            data-testid={`mobile-attacks-p${player.slot + 1}`}
            onClick={() => onOpenMobileDrawer?.(player.slot, 'attacks')}
            className={`flex h-8 items-center justify-center gap-1 rounded-lg border text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
              onCooldown
                ? 'border-amber-400/35 bg-amber-950/20 text-amber-200/85'
                : readyAttacks > 0 && canAttackNow
                ? 'border-red-400/70 bg-red-500/20 text-red-100'
                : 'border-white/10 bg-[#0A0F19] text-slate-300'
            }`}
          >
            <Swords className="h-3 w-3 text-red-300 shrink-0" />
            <span>
              {onCooldown
                ? `Wait ${player.attackCooldownTurns}T`
                : `Atk ${readyAttacks}`}
            </span>
          </button>

          <button
            type="button"
            data-testid={`mobile-defenses-p${player.slot + 1}`}
            onClick={() => onOpenMobileDrawer?.(player.slot, 'defenses')}
            className="flex h-8 items-center justify-center gap-1 rounded-lg border border-white/10 bg-[#0A0F19] text-[11px] font-semibold text-sky-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Shield className="h-3 w-3 text-sky-300 shrink-0" />
            <span className="font-mono-num">
              {player.defenses.length}/{MAX_DEFENSE_SLOTS}
            </span>
          </button>

          <button
            type="button"
            disabled={!canUseSignature}
            onClick={onUseSignature}
            className={`flex h-8 items-center justify-center gap-1 rounded-lg border text-[11px] font-bold transition-colors whitespace-nowrap ${
              canUseSignature
                ? 'border-amber-400/65 bg-amber-500/15 text-amber-200 cursor-pointer'
                : 'border-white/[0.06] bg-[#0A0F19]/60 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Zap className="h-3 w-3 shrink-0" />
            <span>{player.signatureUsed ? 'Used' : 'Sig'}</span>
          </button>

          {match.diceModesEnabled && (
            <button
              type="button"
              data-testid={`mobile-stance-p${player.slot + 1}`}
              disabled={!canTapDice}
              onClick={cycleStance}
              aria-label={`Change move stance, currently ${activeStanceMeta.label} ${activeStanceMeta.sub}`}
              className={`flex h-8 items-center justify-center gap-1 rounded-lg border text-[10px] font-bold transition-colors whitespace-nowrap ${
                canTapDice
                  ? isP2
                    ? 'border-sky-400/55 bg-sky-500/15 text-sky-200 cursor-pointer'
                    : 'border-amber-400/55 bg-amber-500/15 text-amber-200 cursor-pointer'
                  : 'border-white/[0.06] bg-[#0A0F19]/60 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span>{activeStanceMeta.label}</span>
              <span className="font-mono-num opacity-80">{activeStanceMeta.sub}</span>
            </button>
          )}
        </div>
      </aside>

      {/* DESKTOP FULL SIDE DOCK (lg: >=1024px) */}
      <aside
        data-testid={`dock-p${player.slot + 1}`}
        data-active-turn={isTurn ? 'true' : 'false'}
        aria-label={`${player.name} status and powers`}
        className={`hidden lg:flex max-h-full min-h-0 flex-col gap-2.5 overflow-hidden rounded-xl p-3 transition-all duration-300 ${
          flippedForTabletop ? 'rotate-180' : ''
        } ${
          isTurn
            ? isP2
              ? 'border-2 border-sky-400 bg-gradient-to-b from-[#102940] via-[#131F31] to-[#101725] shadow-[0_0_34px_rgba(56,189,248,0.32),inset_0_1px_0_rgba(186,230,253,0.3)] ring-2 ring-sky-400/30'
              : 'border-2 border-amber-400 bg-gradient-to-b from-[#2C2212] via-[#1D1B23] to-[#121724] shadow-[0_0_34px_rgba(245,158,11,0.32),inset_0_1px_0_rgba(254,240,138,0.3)] ring-2 ring-amber-400/30'
            : 'border border-white/[0.06] bg-[#0B1019]/85 opacity-55 saturate-[0.65] hover:opacity-85'
        }`}
      >
        {/* Active Turn Banner Header inside Desktop Dock */}
        {isTurn && (
          <div
            className={`shrink-0 -mx-0.5 -mt-0.5 flex items-center justify-between rounded-lg px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-slate-950 ${
              isP2 ? 'bg-sky-400' : 'bg-amber-400'
            }`}
          >
            <span>{player.isAi ? 'CPU TURN' : 'YOUR TURN TO PLAY'}</span>
            <span className="font-mono-num text-[10px]">
              {canTapDice ? 'TAP DIE' : 'ACTIVE'}
            </span>
          </div>
        )}

        {/* Player 2 Personal Dice Station sits at the TOP (diagonal top-right) */}
        {isP2 && diceStation}

      {/* Clickable Hero Portrait Header -> Opens Hero Attack & XP Inspector */}
      <button
        type="button"
        data-testid={`inspect-hero-p${player.slot + 1}`}
        onClick={() => onInspectHero(player.slot)}
        aria-label={`Inspect ${hero.name} attacks and XP (${player.xp} of ${player.maxXp} XP)`}
        className="group shrink-0 flex w-full items-center gap-3 rounded-lg p-1 -m-1 text-left transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
      >
        <div
          className="relative h-13 w-13 shrink-0 overflow-hidden rounded-lg border-2 bg-[#090D14] transition-transform duration-150 group-hover:scale-105"
          style={{ borderColor: isTurn ? (isP2 ? '#38BDF8' : '#FBBF24') : 'rgba(148,163,184,0.28)' }}
        >
          <img
            src={hero.image}
            alt={hero.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top"
          />
          {player.frozenTurns > 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-cyan-500/45 text-[9px] font-bold tracking-wider text-white">
              STUN
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display truncate text-xl font-bold leading-none tracking-wide text-white group-hover:text-amber-300 transition-colors">
              {hero.name}
            </h2>
            <span
              className="font-mono-num shrink-0 text-xs font-bold whitespace-nowrap"
              style={{ color: isP2 ? '#38BDF8' : '#F59E0B' }}
            >
              TILE {player.position}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <span className="truncate">
              {player.slot === 0 ? 'Player 1' : player.isAi ? 'CPU' : 'Player 2'}
              {isTurn ? (
                <span className={`font-bold ${isP2 ? 'text-sky-300' : 'text-amber-300'}`}>
                  {' · Active'}
                </span>
              ) : (
                <span> · Waiting</span>
              )}
            </span>
            <span className="flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-slate-400 group-hover:text-amber-300 whitespace-nowrap">
              <Info className="h-3 w-3" />
              Moves
            </span>
          </div>
        </div>
      </button>

      {/* Vitality + Power XP Bars */}
      <div className="shrink-0 space-y-2">
        {/* Vitality HP Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-400">
              VITALITY ·{' '}
              <strong
                className={
                  player.hp <= 25
                    ? 'text-red-400'
                    : player.hp <= 55
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }
              >
                {hpStateLabel}
              </strong>
            </span>
            <span className="font-mono-num font-bold text-slate-100">
              {player.hp}
              <span className="text-slate-500">/{player.maxHp} HP</span>
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className={`h-full rounded-full transition-all duration-300 ${hpBarColor}`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>

        {/* Power XP Charge Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 font-semibold text-amber-300">
              <Zap className="h-3 w-3" />
              POWER XP
            </span>
            <span
              data-testid={`xp-readout-p${player.slot + 1}`}
              className="font-mono-num font-bold text-white"
            >
              {player.xp}
              <span className="text-slate-500">/{player.maxXp}</span>
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-sky-400 transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>
              {readyAttacks > 0 ? (
                <strong className="text-emerald-300">
                  {readyAttacks} Attack{readyAttacks > 1 ? 's' : ''} Unlocked
                </strong>
              ) : (
                'Roll dice to unlock attacks'
              )}
            </span>
            {nextLockedMove && (
              <span className="font-mono-num text-slate-500">
                Next: {nextLockedMove.xpCost} XP
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Attacks Accordion (Collapsed by default!) */}
      <div
        className={`flex min-h-0 flex-col rounded-lg border border-white/[0.08] bg-[#0B101A]/90 overflow-hidden ${
          attacksOpen ? 'shrink' : 'shrink-0'
        }`}
      >
        <button
          type="button"
          data-testid={`toggle-attacks-p${player.slot + 1}`}
          aria-expanded={attacksOpen}
          onClick={() => setAttacksOpen((v) => !v)}
          className="shrink-0 flex w-full items-center justify-between px-3 py-2 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
        >
          <span className="flex items-center gap-1.5 text-xs font-bold text-red-300">
            <Swords className="h-3.5 w-3.5" />
            Attacks
          </span>
          <span className="flex items-center gap-2">
            <span
              data-testid={`attack-status-p${player.slot + 1}`}
              className={`font-mono-num text-[11px] font-bold ${
                onCooldown
                  ? 'text-amber-300'
                  : readyAttacks > 0
                  ? 'text-emerald-300'
                  : 'text-slate-500'
              }`}
            >
              {onCooldown
                ? `Wait ${player.attackCooldownTurns}T`
                : `${readyAttacks} Ready`}
            </span>
            {attacksOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            )}
          </span>
        </button>

        {attacksOpen && (
          <div
            data-testid={`attacks-list-p${player.slot + 1}`}
            className="flex-1 min-h-0 max-h-[195px] overflow-y-auto space-y-1.5 border-t border-white/[0.06] p-2"
          >
            <div className="px-1 text-[10px] text-slate-400">
              {onCooldown ? (
                <span className="font-semibold text-amber-300">
                  Attack cooldown: wait {player.attackCooldownTurns} more turn
                  {player.attackCooldownTurns > 1 ? 's' : ''} before attacking again.
                </span>
              ) : canAttackNow ? (
                'Tap an unlocked attack BEFORE rolling dice:'
              ) : isTurn && match.hasAttackedThisTurn ? (
                'Attacked this turn — tap your 3D die to roll!'
              ) : (
                'Use unlocked attacks before rolling on your turn.'
              )}
            </div>

            {/* Hero XP-Tiered Moveset */}
            {heroMoves.map((move) => {
              const unlocked = player.xp >= move.xpCost;
              const selected = isSelectedHeroMove(move.id);
              const effDmg = getEffectiveAttackDamage(player, move.id);
              const clickable = unlocked && canAttackNow;
              const needed = Math.max(0, move.xpCost - player.xp);

              return (
                <button
                  key={move.id}
                  type="button"
                  disabled={!clickable}
                  onMouseEnter={() =>
                    clickable && onHoverAttack({ source: 'hero', attackId: move.id })
                  }
                  onMouseLeave={() => onHoverAttack(null)}
                  onClick={() =>
                    clickable &&
                    onSelectAttack(
                      selected ? null : { source: 'hero', attackId: move.id }
                    )
                  }
                  aria-label={`Select attack ${move.name} (${move.xpCost} XP)`}
                  className={`shrink-0 flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-all ${
                    selected
                      ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50 cursor-pointer'
                      : clickable
                      ? 'border-red-500/45 bg-red-950/25 hover:border-amber-400/80 hover:bg-red-950/40 cursor-pointer'
                      : unlocked
                      ? 'border-emerald-400/25 bg-emerald-950/15 opacity-80 cursor-default'
                      : 'border-white/[0.06] bg-[#090D14]/80 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <PowerSticker id={move.sticker} className="h-6 w-6 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-[11px] font-bold text-slate-100">
                        {move.name}
                      </span>
                      <span
                        className={`font-mono-num shrink-0 text-[10px] font-bold ${
                          unlocked ? 'text-emerald-300' : 'text-slate-500'
                        }`}
                      >
                        {unlocked ? (
                          `${move.xpCost} XP`
                        ) : (
                          <span className="inline-flex items-center gap-0.5">
                            <Lock className="h-2.5 w-2.5" />+{needed}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="font-mono-num truncate text-[10px] text-slate-400">
                      -{effDmg} HP
                      {move.knockback > 0 ? ` · -${move.knockback} tiles` : ''}
                      {move.freezeTurns > 0 ? ' · Skip 1 Turn' : ''}
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Bonus Free Board Attack Cards */}
            {player.attacks.map((atkId, idx) => {
              const atk = ATTACK_POWERS[atkId];
              if (!atk) return null;
              const selected = isSelectedVaultMove(idx, atk.id);
              const effDmg = getEffectiveAttackDamage(player, atk.id);
              return (
                <button
                  key={`${atkId}-${idx}`}
                  type="button"
                  disabled={!canAttackNow}
                  onMouseEnter={() =>
                    canAttackNow &&
                    onHoverAttack({ source: 'vault', vaultIndex: idx, attackId: atk.id })
                  }
                  onMouseLeave={() => onHoverAttack(null)}
                  onClick={() =>
                    canAttackNow &&
                    onSelectAttack(
                      selected
                        ? null
                        : { source: 'vault', vaultIndex: idx, attackId: atk.id }
                    )
                  }
                  aria-label={`Select bonus attack ${atk.name} (0 XP)`}
                  className={`shrink-0 flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-all ${
                    selected
                      ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50 cursor-pointer'
                      : canAttackNow
                      ? 'border-amber-400/40 bg-amber-950/20 hover:border-amber-300 cursor-pointer'
                      : 'border-white/10 bg-[#090D14]/80 opacity-65 cursor-default'
                  }`}
                >
                  <PowerSticker id={atk.sticker} className="h-6 w-6 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-[11px] font-bold text-amber-100">
                        {atk.name}
                      </span>
                      <span className="font-mono-num shrink-0 text-[10px] font-bold text-emerald-300">
                        FREE
                      </span>
                    </div>
                    <div className="font-mono-num truncate text-[10px] text-slate-400">
                      -{effDmg} HP
                      {atk.knockback > 0 ? ` · -${atk.knockback} tiles` : ''}
                      {atk.freezeTurns > 0 ? ' · Skip 1 Turn' : ''}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Collapsible Auto-Defenses Accordion (Collapsed by default!) */}
      <div
        className={`flex min-h-0 flex-col rounded-lg border border-white/[0.08] bg-[#0B101A]/90 overflow-hidden ${
          defensesOpen ? 'shrink' : 'shrink-0'
        }`}
      >
        <button
          type="button"
          data-testid={`toggle-defenses-p${player.slot + 1}`}
          aria-expanded={defensesOpen}
          onClick={() => setDefensesOpen((v) => !v)}
          className="shrink-0 flex w-full items-center justify-between px-3 py-2 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
        >
          <span className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
            <Shield className="h-3.5 w-3.5" />
            Defenses (Auto)
          </span>
          <span className="flex items-center gap-2">
            <span className="font-mono-num text-[11px] font-bold text-slate-400">
              {player.defenses.length}/{MAX_DEFENSE_SLOTS}
            </span>
            {defensesOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            )}
          </span>
        </button>

        {defensesOpen && (
          <div className="flex-1 min-h-0 max-h-[120px] overflow-y-auto space-y-1.5 border-t border-white/[0.06] p-2">
            <div className="px-1 text-[10px] text-slate-400">
              Best defense triggers automatically when attacked.
            </div>
            {player.defenses.length === 0 ? (
              <div className="rounded-md border border-dashed border-white/[0.08] py-2 text-center text-[11px] text-slate-500">
                No auto-defenses equipped
              </div>
            ) : (
              player.defenses.map((defId, idx) => {
                const def = DEFENSE_POWERS[defId];
                if (!def) return null;
                return (
                  <div
                    key={`${defId}-${idx}`}
                    className="shrink-0 flex items-center gap-2 rounded-lg border border-sky-400/30 bg-sky-950/20 px-2 py-1.5"
                  >
                    <PowerSticker id={def.sticker} className="h-6 w-6 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11px] font-bold text-slate-100">
                        {def.name}
                      </div>
                      <div className="truncate text-[10px] text-sky-300/85">
                        {def.reflectsAttack
                          ? 'Auto-Reflects 50% back'
                          : def.counterLeap
                          ? 'Auto-Dodge +3 tiles'
                          : `Auto-Blocks ${Math.round(def.damageReduction * 100)}%`}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* 1-Per-Match Hero Signature Move */}
      <button
        type="button"
        disabled={!canUseSignature}
        onClick={onUseSignature}
        className={`shrink-0 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-all ${
          canUseSignature
            ? 'border-amber-400/70 bg-amber-500/12 text-amber-100 hover:bg-amber-500/20 cursor-pointer'
            : 'border-white/[0.07] bg-slate-900/50 text-slate-500 cursor-not-allowed'
        }`}
      >
        <div className="min-w-0">
          <div className="truncate text-[11px] font-bold">
            Signature · {hero.signatureName}
          </div>
          <div className="truncate text-[10px] opacity-80">{hero.signatureDesc}</div>
        </div>
        <span className="font-mono-num shrink-0 text-[10px] font-bold whitespace-nowrap">
          {player.signatureUsed ? 'USED' : '1X'}
        </span>
      </button>

      {/* Player 1 Personal Dice Station sits at the BOTTOM (diagonal bottom-left) */}
      {!isP2 && diceStation}
      </aside>
    </>
  );
};
