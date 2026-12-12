import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Info, Sparkles, Swords, Zap } from 'lucide-react';
import { ATTACK_COOLDOWN_TURNS, HEROES, getHeroAttacks } from '../game/catalog';
import {
  AttackSelection,
  DiceMode,
  MatchState,
  PlayerState,
} from '../game/types';
import { Dice3D } from './Dice3D';

interface PlayerDockProps {
  player: PlayerState;
  match: MatchState;
  isActive: boolean;
  isAnimating: boolean;
  isRollingDie: boolean;
  dieValue: number;
  selectedAttack: AttackSelection | null;
  flipTabletop?: boolean;
  onSelectDiceMode: (mode: DiceMode) => void;
  onRollDice: () => void;
  onSelectAttack: (selection: AttackSelection | null) => void;
  onLaunchAttack: (selection: AttackSelection) => void;
  onActivateSignature: () => void;
  onInspectHero: (playerIndex: 0 | 1) => void;
  onOpenMobileDrawer?: (playerIndex: 0 | 1) => void;
}

function sameSelection(a: AttackSelection | null, b: AttackSelection): boolean {
  return Boolean(a && a.source === b.source && a.attackId === b.attackId);
}

export const PlayerDock: React.FC<PlayerDockProps> = ({
  player,
  match,
  isActive,
  isAnimating,
  isRollingDie,
  dieValue,
  selectedAttack,
  flipTabletop = false,
  onSelectDiceMode,
  onRollDice,
  onSelectAttack,
  onLaunchAttack,
  onActivateSignature,
  onInspectHero,
  onOpenMobileDrawer,
}) => {
  const [attacksExpanded, setAttacksExpanded] = useState(false);

  const hero = HEROES[player.heroId];
  const heroAttacks = getHeroAttacks(player.heroId);
  const readyHeroCount = heroAttacks.filter((a) => player.xp >= a.xpCost).length;

  const isP1 = player.index === 0;
  const theme = isP1 ? 'amber' : 'sky';

  const hpPct = Math.round((player.hp / player.maxHp) * 100);
  const xpPct = Math.round((player.xp / player.maxXp) * 100);
  const isCooldownActive = player.attackCooldown > 0;
  const isFrozen = player.skipTurns > 0;

  const canAct =
    isActive && !player.isAI && !isAnimating && match.phase === 'idle';
  const hasRolledThisTurn = isActive && match.turnHasRolled;
  const canAttackNow = canAct && !isCooldownActive && !isFrozen && !hasRolledThisTurn;

  const vitalityState =
    hpPct > 55
      ? { label: 'STABLE', textCls: 'text-emerald-300', barCls: 'bg-emerald-400' }
      : hpPct > 28
      ? { label: 'CAUTION', textCls: 'text-amber-300', barCls: 'bg-amber-400' }
      : { label: 'CRITICAL', textCls: 'text-rose-400', barCls: 'bg-rose-500' };

  const diceMode: DiceMode = match.diceModesEnabled ? match.selectedDiceMode : 'standard';

  const nextDiceMode = (): DiceMode => {
    if (diceMode === 'standard') return 'dash';
    if (diceMode === 'dash') return 'precision';
    return 'standard';
  };

  // Exact active vs inactive dock skins from khvr1993.github.io/heros-ladder
  const desktopContainerCls = isActive
    ? isP1
      ? 'border-2 border-amber-400 bg-gradient-to-b from-[#2C2212] via-[#1D1B23] to-[#121724] shadow-[0_0_34px_rgba(245,158,11,0.32),inset_0_1px_0_rgba(254,240,138,0.3)] ring-2 ring-amber-400/30'
      : 'border-2 border-sky-400 bg-gradient-to-b from-[#0E2438] via-[#151E2E] to-[#111724] shadow-[0_0_34px_rgba(56,189,248,0.3),inset_0_1px_0_rgba(186,230,253,0.3)] ring-2 ring-sky-400/30'
    : 'border border-white/[0.06] bg-[#0B1019]/85 opacity-55 saturate-[0.65] hover:opacity-85';

  const mobileContainerCls = isActive
    ? isP1
      ? 'border-2 border-amber-400 bg-gradient-to-br from-[#2E2311] via-[#211C1B] to-[#131724] shadow-[0_0_26px_rgba(245,158,11,0.38),inset_0_1px_0_rgba(254,240,138,0.35)] ring-2 ring-amber-400/35'
      : 'border-2 border-sky-400 bg-gradient-to-br from-[#0E2438] via-[#141E2D] to-[#111724] shadow-[0_0_26px_rgba(56,189,248,0.35),inset_0_1px_0_rgba(186,230,253,0.35)] ring-2 ring-sky-400/35'
    : 'border border-white/[0.06] bg-[#090D16]/85 opacity-55 saturate-[0.65]';

  return (
    <>
      {/* ===================================================================== */}
      {/* COMPACT MOBILE / TABLET DOCK (< xl)                                   */}
      {/* ===================================================================== */}
      <aside
        data-testid={`mobile-dock-p${player.index + 1}`}
        data-active-turn={isActive ? 'true' : 'false'}
        aria-label={`P${player.index + 1} · ${hero.name} compact mobile controls`}
        className={`flex xl:hidden flex-col gap-1.5 rounded-xl px-2.5 py-2 transition-all duration-300 ${mobileContainerCls}`}
      >
        <div className="flex items-center gap-2.5">
          {/* Recessed 3D Dice Pad */}
          <div data-testid={`mobile-dice-p${player.index + 1}`} className="shrink-0">
            <Dice3D
              value={dieValue}
              rolling={isRollingDie}
              disabled={!canAct}
              mode={diceMode}
              theme={theme}
              size="xs"
              onRoll={onRollDice}
              testId={`dice-roll-btn-mobile-${player.index}`}
              ariaLabel={`Tap dice to roll for ${hero.name} (${diceMode})`}
            />
          </div>

          {/* Portrait + Name + HP/XP */}
          <div className="min-w-0 flex-1 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1.5 leading-none">
              <button
                type="button"
                onClick={() => onInspectHero(player.index)}
                data-testid={`mobile-hero-btn-${player.index}`}
                className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer"
              >
                <img
                  src={hero.avatar}
                  alt={hero.name}
                  draggable={false}
                  className="h-6 w-6 rounded-md object-cover object-top border border-white/25 shrink-0"
                />
                <span className="font-display text-base font-bold tracking-wide text-white truncate">
                  {hero.name}
                </span>
                {isActive && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold uppercase text-slate-950 shrink-0 ${
                      isP1 ? 'bg-amber-400' : 'bg-sky-400'
                    }`}
                  >
                    {player.isAI ? 'AI' : 'TURN'}
                  </span>
                )}
                {isFrozen && <span className="text-[11px]">❄️</span>}
              </button>
              <span
                className={`font-mono-num text-xs font-bold shrink-0 ${
                  isP1 ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                T{player.tile}
              </span>
            </div>

            {/* Compact HP & XP Bars */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between font-mono-num text-[9px] leading-none mb-0.5">
                  <span className="text-slate-400">HP</span>
                  <span className="font-bold text-slate-100">
                    {player.hp}/{player.maxHp}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${vitalityState.barCls}`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-mono-num text-[9px] leading-none mb-0.5">
                  <span className={isP1 ? 'text-amber-300' : 'text-sky-300'}>XP</span>
                  <span className="font-bold text-slate-100">
                    {player.xp}/{player.maxXp}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isP1 ? 'bg-amber-400' : 'bg-sky-400'
                    }`}
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: 44px Touch Action Strip (Attacks + Sig + Optional Stance, NO Defenses) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenMobileDrawer?.(player.index)}
              data-testid={`mobile-attacks-btn-${player.index}`}
              className={`min-h-[44px] px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                canAttackNow && readyHeroCount > 0
                  ? 'border-rose-400/70 bg-rose-500/20 text-rose-100'
                  : 'border-white/10 bg-[#111826] text-slate-300'
              }`}
            >
              <Swords className="h-3.5 w-3.5" />
              <span className="font-mono-num">
                {isCooldownActive ? `CD${player.attackCooldown}` : `${readyHeroCount}`}
              </span>
            </button>

            <button
              type="button"
              disabled={!canAct || player.signatureUsed || isFrozen}
              onClick={onActivateSignature}
              data-testid={`mobile-signature-btn-${player.index}`}
              className={`min-h-[44px] px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition-colors ${
                !player.signatureUsed && canAct && !isFrozen
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-200 cursor-pointer'
                  : 'border-white/10 bg-[#0D131F] text-slate-500 cursor-not-allowed'
              }`}
              title={`${hero.signatureName}: ${hero.signatureDesc}`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{player.signatureUsed ? 'Used' : 'Sig'}</span>
            </button>

            {match.diceModesEnabled && (
              <button
                type="button"
                disabled={!canAct || isFrozen}
                onClick={() => onSelectDiceMode(nextDiceMode())}
                className={`min-h-[44px] px-2 rounded-lg border font-mono-num text-[10px] font-bold transition-colors ${
                  canAct && !isFrozen
                    ? 'border-amber-400/40 bg-[#121926] text-amber-200 cursor-pointer'
                    : 'border-white/10 bg-[#0D131F] text-slate-500 cursor-not-allowed'
                }`}
                title="Cycle Dice Mode"
              >
                {diceMode === 'dash' ? '+2' : diceMode === 'precision' ? '1-3' : '1-6'}
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* ===================================================================== */}
      {/* DESKTOP SIDEBAR DOCK (xl+) — Exact khvr1993.github.io/heros-ladder    */}
      {/* ===================================================================== */}
      <aside
        data-testid={`player-dock-${player.index}`}
        data-active-turn={isActive ? 'true' : 'false'}
        aria-label={`P${player.index + 1} · ${hero.name} status and powers`}
        className={`hidden xl:flex max-h-full min-h-0 flex-col gap-2.5 overflow-hidden rounded-xl p-3 transition-all duration-300 ${desktopContainerCls} ${
          flipTabletop ? 'xl:rotate-180' : ''
        }`}
      >
        {/* Active Turn Top Strip */}
        {isActive && (
          <div
            className={`shrink-0 -mx-0.5 -mt-0.5 flex items-center justify-between rounded-lg px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-slate-950 ${
              isP1 ? 'bg-amber-400' : 'bg-sky-400'
            }`}
          >
            <span>{player.isAI ? 'AI TAKING TURN' : 'YOUR TURN TO PLAY'}</span>
            <span className="font-mono-num text-[10px]">
              {isFrozen
                ? 'STUNNED'
                : player.isAI
                ? 'THINKING'
                : hasRolledThisTurn
                ? 'BONUS ROLL'
                : canAttackNow && readyHeroCount > 0
                ? 'ROLL OR ATK'
                : 'TAP DIE'}
            </span>
          </div>
        )}

        {/* Hero Portrait & Header Button */}
        <button
          type="button"
          onClick={() => onInspectHero(player.index)}
          data-testid={`desktop-hero-btn-${player.index}`}
          aria-label={`Inspect ${hero.name} attacks and XP (${player.xp} of ${player.maxXp} XP)`}
          className="group shrink-0 flex w-full items-center gap-3 rounded-lg p-1 -m-1 text-left transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
        >
          <div
            className="relative h-13 w-13 shrink-0 overflow-hidden rounded-lg border-2 bg-[#090D14] transition-transform duration-150 group-hover:scale-105"
            style={{ borderColor: isP1 ? '#fbbf24' : '#38bdf8' }}
          >
            <img
              src={hero.avatar}
              alt={hero.name}
              draggable={false}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display truncate text-xl font-bold leading-none tracking-wide text-white group-hover:text-amber-300 transition-colors">
                {hero.name}
              </h2>
              <span
                className="font-mono-num shrink-0 text-xs font-bold whitespace-nowrap"
                style={{ color: isP1 ? '#f59e0b' : '#38bdf8' }}
              >
                TILE {player.tile}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-1 text-[11px] text-slate-400">
              <span className="truncate">
                {player.isAI ? 'Rival AI' : `Player ${player.index + 1}`}
                {isActive && (
                  <span className={`font-bold ${isP1 ? 'text-amber-300' : 'text-sky-300'}`}>
                    {' '}
                    · Active
                  </span>
                )}
              </span>
              <span className="flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-slate-400 group-hover:text-amber-300 whitespace-nowrap">
                <Info className="h-3 w-3" />
                Moves
              </span>
            </div>
          </div>
        </button>

        {/* Vitality & Power XP Telemetry */}
        <div className="shrink-0 space-y-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-400">
                VITALITY · <strong className={vitalityState.textCls}>{vitalityState.label}</strong>
              </span>
              <span className="font-mono-num font-bold text-slate-100">
                {player.hp}
                <span className="text-slate-500">/{player.maxHp} HP</span>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
              <div
                className={`h-full rounded-full transition-all duration-300 ${vitalityState.barCls}`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span
                className={`flex items-center gap-1 font-semibold ${
                  isP1 ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                <Zap className="h-3 w-3" />
                POWER XP
              </span>
              <span className="font-mono-num font-bold text-slate-100">
                {player.xp}
                <span className="text-slate-500">/{player.maxXp}</span>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isP1
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                    : 'bg-gradient-to-r from-sky-500 to-cyan-300'
                }`}
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          {(isFrozen || isCooldownActive) && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {isFrozen && (
                <span className="rounded border border-cyan-400/40 bg-cyan-950/70 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                  ❄️ Stunned · Skip next roll
                </span>
              )}
              {isCooldownActive && (
                <span
                  data-testid={`cooldown-badge-${player.index}`}
                  className="rounded border border-amber-400/40 bg-amber-950/60 px-2 py-0.5 font-mono-num text-[10px] font-bold text-amber-200"
                >
                  ⏳ Cooldown {player.attackCooldown}/{ATTACK_COOLDOWN_TURNS}T
                </span>
              )}
            </div>
          )}
        </div>

        {/* Scrollable Middle: Hero Attacks Accordion + Signature + Optional Dice Modes */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-2">
          {/* Hero Attacks Accordion (NO Defenses!) */}
          <div className="rounded-lg border border-white/10 bg-[#0D131F]/90 overflow-hidden">
            <button
              type="button"
              onClick={() => setAttacksExpanded((prev) => !prev)}
              data-testid={`toggle-attacks-accordion-${player.index}`}
              className="flex w-full items-center justify-between px-2.5 py-2 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <Swords className="h-3.5 w-3.5 text-rose-400" />
                <span className="text-xs font-bold text-slate-100">Hero Attacks</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono-num text-[10px] font-bold ${
                    canAttackNow && readyHeroCount > 0
                      ? 'bg-rose-500/25 text-rose-200 border border-rose-400/35'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {readyHeroCount}/4
                </span>
              </div>
              {attacksExpanded ? (
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>

            {attacksExpanded && (
              <div className="space-y-1.5 border-t border-white/[0.08] p-2">
                {hasRolledThisTurn ? (
                  <div className="rounded-md border border-amber-400/35 bg-amber-950/45 px-2 py-1.5 text-[10px] font-semibold text-amber-200">
                    🎲 Rolled this turn — Bonus Roll only (Attack or Roll, not both).
                  </div>
                ) : canAttackNow && readyHeroCount > 0 ? (
                  <div className="rounded-md border border-rose-400/30 bg-rose-950/35 px-2 py-1 text-[10px] font-semibold text-rose-200">
                    ⚔️ Attacking uses your turn (no dice roll this turn).
                  </div>
                ) : null}
                {heroAttacks.map((atk) => {
                  const unlocked = player.xp >= atk.xpCost;
                  const sel: AttackSelection = { source: 'hero', attackId: atk.id };
                  const isSelected = sameSelection(selectedAttack, sel);
                  const usable = canAttackNow && unlocked;

                  return (
                    <div
                      key={atk.id}
                      className={`rounded-lg border p-2 transition-all ${
                        isSelected
                          ? 'border-rose-400 bg-rose-950/60'
                          : unlocked
                          ? 'border-white/12 bg-[#121A29] hover:border-rose-400/50'
                          : 'border-white/[0.05] bg-[#0A0F18] opacity-55'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!usable}
                        onClick={() => onSelectAttack(isSelected ? null : sel)}
                        data-testid={`hero-attack-${player.index}-${atk.id}`}
                        className={`w-full text-left ${
                          usable ? 'cursor-pointer' : 'cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-[11px] font-bold text-slate-100">
                            {atk.icon} {atk.name}
                          </span>
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 font-mono-num text-[9px] font-bold ${
                              unlocked
                                ? 'bg-amber-400/20 text-amber-200'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {atk.xpCost} XP
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2 font-mono-num text-[10px] font-semibold">
                          <span className="text-rose-300">-{atk.damage} HP</span>
                          <span className="text-amber-300">-{atk.knockback} Tiles</span>
                          {atk.skipTurn && <span className="text-cyan-300">❄️ Stun</span>}
                        </div>
                      </button>

                      {isSelected && usable && (
                        <button
                          type="button"
                          onClick={() => onLaunchAttack(sel)}
                          data-testid={`launch-attack-${player.index}-${atk.id}`}
                          className="mt-2 w-full rounded-md bg-rose-500 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white transition-colors hover:bg-rose-400 cursor-pointer"
                        >
                          Launch {atk.shortLabel} · Ends Turn
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 1x Hero Signature Button */}
          <button
            type="button"
            disabled={!canAct || player.signatureUsed || isFrozen}
            onClick={onActivateSignature}
            data-testid={`desktop-signature-btn-${player.index}`}
            className={`w-full rounded-lg border p-2.5 text-left transition-colors ${
              !player.signatureUsed && canAct && !isFrozen
                ? 'border-amber-400/45 bg-amber-400/10 hover:border-amber-300 cursor-pointer'
                : 'border-white/[0.06] bg-[#0B101A] opacity-55 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-bold text-amber-200">
                <Sparkles className="mr-1 inline h-3 w-3" />
                {hero.signatureName}
              </span>
              <span className="shrink-0 rounded bg-amber-400/15 px-1.5 py-0.5 font-mono-num text-[9px] font-bold text-amber-300 uppercase">
                {player.signatureUsed ? 'Used' : '1×'}
              </span>
            </div>
            <p className="mt-1 text-[10px] leading-snug text-slate-300">
              {hero.signatureDesc}
            </p>
          </button>

          {/* Optional Extra Dice Modes Selector */}
          {match.diceModesEnabled && (
            <div className="rounded-lg border border-white/10 bg-[#0D131F] p-2">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Dice Mode
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'standard', label: '1–6', sub: 'Classic' },
                    { id: 'dash', label: '+2', sub: '-5 HP' },
                    { id: 'precision', label: '1–3', sub: 'Exact' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!canAct || isFrozen}
                    onClick={() => onSelectDiceMode(opt.id)}
                    className={`rounded-md border py-1.5 text-center transition-colors ${
                      diceMode === opt.id
                        ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                        : 'border-white/10 bg-[#121926] text-slate-400 hover:text-slate-200'
                    } ${canAct && !isFrozen ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}
                  >
                    <div className="font-mono-num text-[11px] font-bold leading-none">
                      {opt.label}
                    </div>
                    <div className="mt-0.5 text-[9px] opacity-80">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom: Recessed 3D Dice Pedestal + Roll CTA */}
        <div className="shrink-0 border-t border-white/[0.08] pt-2.5 flex items-center gap-3">
          <Dice3D
            value={dieValue}
            rolling={isRollingDie}
            disabled={!canAct}
            mode={diceMode}
            theme={theme}
            size="md"
            onRoll={onRollDice}
            testId={`dice-roll-btn-desktop-${player.index}`}
            ariaLabel={`Tap dice to roll for ${hero.name} (${diceMode})`}
          />
          <div className="min-w-0 flex-1 flex flex-col gap-1.5">
            <button
              type="button"
              disabled={!canAct}
              onClick={onRollDice}
              data-testid={`roll-cta-${player.index}`}
              className={`w-full rounded-lg py-2.5 px-3 text-xs font-extrabold uppercase tracking-wider transition-all ${
                canAct
                  ? isP1
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-[0_4px_16px_rgba(245,158,11,0.3)] cursor-pointer'
                    : 'bg-sky-400 text-slate-950 hover:bg-sky-300 shadow-[0_4px_16px_rgba(56,189,248,0.3)] cursor-pointer'
                  : 'border border-white/10 bg-[#121926] text-slate-500 cursor-not-allowed'
              }`}
            >
              {isFrozen && isActive
                ? 'Skip Stun'
                : canAct
                ? 'Roll Dice'
                : isActive && player.isAI
                ? 'AI Turn…'
                : 'Waiting'}
            </button>
            <span className="truncate font-mono-num text-[10px] text-slate-400 text-center">
              {canAct ? 'Press R or tap die' : `Passive: ${hero.passiveName}`}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
