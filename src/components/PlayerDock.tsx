import React from 'react';
import { Info, Sparkles, Swords } from 'lucide-react';
import { ATTACK_COOLDOWN_TURNS, HEROES, getHeroAttacks } from '../game/catalog';
import { getVitalityStatus } from '../game/engine';
import {
  DiceMode,
  MatchState,
  PlayerState,
} from '../game/types';
import { CircularGauge, getXpStatus } from './CircularGauge';
import { Dice3D } from './Dice3D';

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
  const hero = HEROES[player.heroId];
  const heroAttacks = getHeroAttacks(player.heroId);
  const readyHeroCount = heroAttacks.filter((a) => player.xp >= a.xpCost).length;

  const isP1 = player.index === 0;
  const theme = isP1 ? 'amber' : 'sky';

  const isCooldownActive = player.attackCooldown > 0;
  const isFrozen = player.skipTurns > 0;

  const canAct =
    isActive && !player.isAI && !isAnimating && match.phase === 'idle';
  const hasRolledThisTurn = isActive && match.turnHasRolled;
  const canAttackNow = canAct && !isCooldownActive && !isFrozen && !hasRolledThisTurn;
  const attackHighlight = canAttackNow && readyHeroCount > 0;
  const sigReady = canAct && !player.signatureUsed && !isFrozen;

  const vitality = getVitalityStatus(player.hp, player.maxHp);
  const xpStatus = getXpStatus(player.xp, player.maxXp, readyHeroCount);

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
    ? `${readyHeroCount}/4 Ready`
    : 'Need 25 XP';

  const desktopContainerCls = isActive
    ? isP1
      ? 'border-2 border-amber-400 bg-gradient-to-b from-[#2B2112] via-[#1B1A23] to-[#111622] shadow-[0_0_26px_rgba(245,158,11,0.28),inset_0_1px_0_rgba(254,240,138,0.28)] ring-1 ring-amber-400/35'
      : 'border-2 border-sky-400 bg-gradient-to-b from-[#0E2438] via-[#141D2C] to-[#101622] shadow-[0_0_26px_rgba(56,189,248,0.26),inset_0_1px_0_rgba(186,230,253,0.28)] ring-1 ring-sky-400/35'
    : 'border border-white/[0.08] bg-[#0B1019]/90 opacity-65 saturate-[0.72] hover:opacity-90';

  const mobileContainerCls = isActive
    ? isP1
      ? 'border-2 border-amber-400 bg-gradient-to-br from-[#2E2311] via-[#211C1B] to-[#131724] shadow-[0_0_22px_rgba(245,158,11,0.34),inset_0_1px_0_rgba(254,240,138,0.32)] ring-1 ring-amber-400/35'
      : 'border-2 border-sky-400 bg-gradient-to-br from-[#0E2438] via-[#141E2D] to-[#111724] shadow-[0_0_22px_rgba(56,189,248,0.32),inset_0_1px_0_rgba(186,230,253,0.32)] ring-1 ring-sky-400/35'
    : 'border border-white/[0.07] bg-[#090D16]/90 opacity-65 saturate-[0.72]';

  if (variant === 'mobile') {
    return (
      <aside
        data-testid={`mobile-dock-p${player.index + 1}`}
        data-active-turn={isActive ? 'true' : 'false'}
        aria-label={`P${player.index + 1} · ${hero.name} compact mobile controls`}
        className={`flex flex-col gap-1.5 rounded-xl px-2.5 py-2 transition-all duration-300 ${mobileContainerCls}`}
      >
        {/* Top Strip: Hero Identity + Compact Circular HP & XP Gauges */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onInspectHero(player.index)}
            data-testid={`mobile-hero-btn-${player.index}`}
            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
          >
            <img
              src={hero.avatar}
              alt={hero.name}
              draggable={false}
              className="h-8 w-8 rounded-md object-cover object-top border border-white/30 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 leading-none">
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
                {isFrozen && <span className="text-[11px]" title="Stunned">❄️</span>}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 font-mono-num text-[10px] text-slate-400 leading-none">
                <span className={isP1 ? 'text-amber-300 font-bold' : 'text-sky-300 font-bold'}>
                  T{player.tile}
                </span>
                <span aria-hidden="true">·</span>
                <span className={vitality.textCls}>{vitality.shortLabel}</span>
              </div>
            </div>
          </button>

          {/* Compact Circular HP & XP Gauges */}
          <div className="flex items-center gap-1.5 shrink-0">
            <CircularGauge
              value={player.hp}
              max={player.maxHp}
              label="HP"
              statusLabel={vitality.shortLabel}
              statusLevel={vitality.level}
              strokeHex={vitality.strokeHex}
              textCls={vitality.textCls}
              size="sm"
              showCaption={false}
              testId={`mobile-hp-gauge-${player.index}`}
            />
            <CircularGauge
              value={player.xp}
              max={player.maxXp}
              label="XP"
              statusLabel={xpStatus.label}
              statusLevel={xpStatus.level}
              strokeHex={xpStatus.strokeHex}
              textCls={xpStatus.textCls}
              size="sm"
              showCaption={false}
              testId={`mobile-xp-gauge-${player.index}`}
            />
          </div>
        </div>

        {/* Bottom Action Row: Dice + Prominent ATTACK & SIG Buttons */}
        <div className="flex items-center gap-2">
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

          <button
            type="button"
            onClick={() => onOpenAttackDrawer(player.index)}
            data-testid={`mobile-attacks-btn-${player.index}`}
            aria-label={`Open ${hero.name} Attack menu (${attackStatusSub})`}
            className={`flex-1 min-h-[52px] px-3 rounded-xl border-2 flex items-center justify-center gap-2 cursor-pointer transition-all whitespace-nowrap ${
              attackHighlight
                ? 'border-rose-400 bg-rose-500/28 text-white shadow-[0_0_16px_rgba(244,63,94,0.3)] active:scale-[0.98]'
                : 'border-white/15 bg-[#121A29] text-slate-200 hover:border-rose-400/50'
            }`}
          >
            <Swords className={`h-4 w-4 shrink-0 ${attackHighlight ? 'text-rose-200' : 'text-rose-400'}`} />
            <div className="flex flex-col items-start leading-none">
              <span className="text-xs font-extrabold uppercase tracking-wider">Attack</span>
              <span className="font-mono-num text-[10px] opacity-85 mt-0.5">{attackStatusSub}</span>
            </div>
          </button>

          <button
            type="button"
            disabled={!sigReady}
            onClick={onActivateSignature}
            data-testid={`mobile-signature-btn-${player.index}`}
            aria-label={`Use ${hero.name} signature ${hero.signatureName}`}
            title={`${hero.signatureName}: ${hero.signatureDesc}`}
            className={`flex-1 min-h-[52px] px-3 rounded-xl border-2 flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
              sigReady
                ? 'border-amber-400 bg-amber-400/20 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.22)] cursor-pointer active:scale-[0.98]'
                : 'border-white/10 bg-[#0D131F] text-slate-500 cursor-not-allowed'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <div className="flex flex-col items-start leading-none">
              <span className="text-xs font-extrabold uppercase tracking-wider">Sig</span>
              <span className="font-mono-num text-[10px] opacity-85 mt-0.5">
                {player.signatureUsed ? 'Used' : '1× Ready'}
              </span>
            </div>
          </button>

          {match.diceModesEnabled && (
            <button
              type="button"
              disabled={!canAct || isFrozen}
              onClick={() => onSelectDiceMode(nextDiceMode())}
              className={`min-h-[52px] px-2.5 rounded-xl border font-mono-num text-[11px] font-bold transition-colors shrink-0 ${
                canAct && !isFrozen
                  ? 'border-amber-400/45 bg-[#121926] text-amber-200 cursor-pointer'
                  : 'border-white/10 bg-[#0D131F] text-slate-500 cursor-not-allowed'
              }`}
              title="Cycle Dice Mode"
            >
              {diceMode === 'dash' ? '+2' : diceMode === 'precision' ? '1-3' : '1-6'}
            </button>
          )}
        </div>
      </aside>
    );
  }

  return (
    <aside
      data-testid={`player-dock-${player.index}`}
      data-active-turn={isActive ? 'true' : 'false'}
      aria-label={`P${player.index + 1} · ${hero.name} status and actions`}
      className={`flex flex-1 min-h-0 flex-col justify-between gap-2 overflow-hidden rounded-xl p-2.5 transition-all duration-300 ${desktopContainerCls} ${
        flipTabletop ? 'md:rotate-180' : ''
      }`}
    >
        {/* Top: Slim Active Turn Strip + Hero Header */}
        <div className="shrink-0 space-y-1.5">
          {isActive && (
            <div
              className={`flex items-center justify-between rounded-md px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-950 ${
                isP1 ? 'bg-amber-400' : 'bg-sky-400'
              }`}
            >
              <span>{player.isAI ? 'AI TURN' : 'YOUR TURN'}</span>
              <span className="font-mono-num text-[9.5px]">
                {isFrozen
                  ? 'STUNNED'
                  : player.isAI
                  ? 'THINKING'
                  : hasRolledThisTurn
                  ? 'BONUS ROLL'
                  : attackHighlight
                  ? 'ROLL OR ATK'
                  : 'ROLL DIE'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => onInspectHero(player.index)}
            data-testid={`desktop-hero-btn-${player.index}`}
            aria-label={`Inspect ${hero.name} profile (${player.hp} HP, ${player.xp} XP)`}
            className="group flex w-full items-center gap-2 rounded-lg p-0.5 text-left transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
          >
            <div
              className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border-2 bg-[#090D14]"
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
              <div className="flex items-center justify-between gap-1.5">
                <h2 className="font-display truncate text-lg font-bold leading-none tracking-wide text-white group-hover:text-amber-300 transition-colors">
                  {hero.name}
                </h2>
                <span
                  className="font-mono-num shrink-0 text-[11px] font-extrabold whitespace-nowrap"
                  style={{ color: isP1 ? '#fbbf24' : '#38bdf8' }}
                >
                  T{player.tile}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-1 text-[10px] text-slate-400 leading-none">
                <span className="truncate">
                  {player.isAI ? 'Rival AI' : `Player ${player.index + 1}`}
                </span>
                <span className="flex shrink-0 items-center gap-0.5 font-semibold text-slate-400 group-hover:text-amber-300">
                  <Info className="h-2.5 w-2.5" />
                  Info
                </span>
              </div>
            </div>
          </button>
        </div>

        {/* Middle-Top: Compact Circular HP & XP Gauges (Green / Yellow / Red) */}
        <div className="shrink-0 flex items-center justify-around rounded-lg border border-white/[0.07] bg-[#090E18]/85 px-2 py-2">
          <CircularGauge
            value={player.hp}
            max={player.maxHp}
            label="HP"
            statusLabel={vitality.shortLabel}
            statusLevel={vitality.level}
            strokeHex={vitality.strokeHex}
            textCls={vitality.textCls}
            size="md"
            showCaption={true}
            testId={`desktop-hp-gauge-${player.index}`}
          />

          <div className="h-9 w-px bg-white/10" aria-hidden="true" />

          <CircularGauge
            value={player.xp}
            max={player.maxXp}
            label="XP"
            statusLabel={xpStatus.label}
            statusLevel={xpStatus.level}
            strokeHex={xpStatus.strokeHex}
            textCls={xpStatus.textCls}
            size="md"
            showCaption={true}
            testId={`desktop-xp-gauge-${player.index}`}
          />
        </div>

        {/* Status Cues (only when Stunned or Attack Cooldown active) */}
        {(isFrozen || isCooldownActive) && (
          <div className="shrink-0 flex flex-wrap gap-1">
            {isFrozen && (
              <span className="rounded border border-cyan-400/40 bg-cyan-950/70 px-1.5 py-0.5 text-[9.5px] font-bold text-cyan-200">
                ❄️ Stunned
              </span>
            )}
            {isCooldownActive && (
              <span
                data-testid={`cooldown-badge-${player.index}`}
                className="rounded border border-amber-400/40 bg-amber-950/60 px-1.5 py-0.5 font-mono-num text-[9.5px] font-bold text-amber-200"
              >
                ⏳ CD {player.attackCooldown}/{ATTACK_COOLDOWN_TURNS}T
              </span>
            )}
          </div>
        )}

        {/* Prominent Combat Actions: LARGE Attack Button + LARGE Sig Button */}
        <div className="flex-1 min-h-[76px] max-h-[98px] grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onOpenAttackDrawer(player.index)}
            data-testid={`toggle-attacks-accordion-${player.index}`}
            aria-label={`Attack with ${hero.name} (${attackStatusSub})`}
            className={`h-full min-h-[76px] rounded-xl border-2 px-2 py-2 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
              attackHighlight
                ? 'border-rose-400 bg-rose-500/25 text-white shadow-[0_0_20px_rgba(244,63,94,0.3)] hover:bg-rose-500/35 active:scale-[0.98]'
                : 'border-white/14 bg-[#121A2A] text-slate-200 hover:border-rose-400/55 hover:bg-[#172136]'
            }`}
          >
            <Swords className={`h-6 w-6 ${attackHighlight ? 'text-rose-200' : 'text-rose-400'}`} />
            <span className="text-[13px] font-extrabold uppercase tracking-wider leading-none whitespace-nowrap">
              Attack
            </span>
            <span
              className={`font-mono-num text-[10px] font-bold leading-none whitespace-nowrap ${
                attackHighlight ? 'text-rose-200' : 'text-slate-400'
              }`}
            >
              {attackStatusSub}
            </span>
          </button>

          <button
            type="button"
            disabled={!sigReady}
            onClick={onActivateSignature}
            data-testid={`desktop-signature-btn-${player.index}`}
            aria-label={`Activate ${hero.name} signature ${hero.signatureName}`}
            title={`${hero.signatureName}: ${hero.signatureDesc}`}
            className={`h-full min-h-[76px] rounded-xl border-2 px-2 py-2 flex flex-col items-center justify-center gap-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              sigReady
                ? 'border-amber-400 bg-amber-400/20 text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.24)] hover:bg-amber-400/30 cursor-pointer active:scale-[0.98]'
                : 'border-white/[0.08] bg-[#0D1320] text-slate-500 cursor-not-allowed'
            }`}
          >
            <Sparkles className={`h-6 w-6 ${sigReady ? 'text-amber-300' : 'text-slate-600'}`} />
            <span className="text-[13px] font-extrabold uppercase tracking-wider leading-none whitespace-nowrap">
              Sig
            </span>
            <span
              className={`font-mono-num text-[10px] font-bold leading-none whitespace-nowrap truncate max-w-full ${
                sigReady ? 'text-amber-200' : 'text-slate-500'
              }`}
            >
              {player.signatureUsed ? 'Used' : '1× Ready'}
            </span>
          </button>
        </div>

        {/* Optional Extra Dice Modes Strip */}
        {match.diceModesEnabled && (
          <div className="shrink-0 grid grid-cols-3 gap-1">
            {(
              [
                { id: 'standard', label: '1–6' },
                { id: 'dash', label: '+2' },
                { id: 'precision', label: '1–3' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={!canAct || isFrozen}
                onClick={() => onSelectDiceMode(opt.id)}
                className={`rounded-md border py-1 font-mono-num text-[10px] font-bold transition-colors ${
                  diceMode === opt.id
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                    : 'border-white/10 bg-[#121926] text-slate-400 hover:text-slate-200'
                } ${canAct && !isFrozen ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Bottom: Compact 3D Dice + Roll CTA */}
        <div className="shrink-0 border-t border-white/[0.08] pt-2 flex items-center gap-2">
          <Dice3D
            value={dieValue}
            rolling={isRollingDie}
            disabled={!canAct}
            mode={diceMode}
            theme={theme}
            size="xs"
            onRoll={onRollDice}
            testId={`dice-roll-btn-desktop-${player.index}`}
            ariaLabel={`Tap dice to roll for ${hero.name} (${diceMode})`}
          />
          <button
            type="button"
            disabled={!canAct}
            onClick={onRollDice}
            data-testid={`roll-cta-${player.index}`}
            className={`flex-1 min-h-[50px] rounded-xl px-2.5 text-xs font-extrabold uppercase tracking-wider transition-all whitespace-nowrap ${
              canAct
                ? isP1
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-[0_4px_14px_rgba(245,158,11,0.3)] cursor-pointer active:scale-[0.98]'
                  : 'bg-sky-400 text-slate-950 hover:bg-sky-300 shadow-[0_4px_14px_rgba(56,189,248,0.3)] cursor-pointer active:scale-[0.98]'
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
        </div>
      </aside>
  );
};
