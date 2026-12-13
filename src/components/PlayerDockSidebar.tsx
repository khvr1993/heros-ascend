import React, { useEffect, useRef } from 'react';
import { Info, Sparkles, Swords } from 'lucide-react';
import { HEROES } from '../game/catalog';
import { getHeroAvatar } from '../game/heroAssets';
import { CircularGauge } from './CircularGauge';
import { Dice3D } from './Dice3D';
import { PlayerDockSharedProps } from './PlayerDockMobile';

export const PlayerDockSidebar: React.FC<PlayerDockSharedProps> = ({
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
  const avatarSrc = getHeroAvatar(player.heroId);
  const isP1 = player.index === 0;
  const asideRef = useRef<HTMLElement>(null);

  // On short screens the rail scrolls. Keep the active card fully in view.
  useEffect(() => {
    if (!isActive) return;
    const card = asideRef.current;
    const rail = card?.parentElement;
    if (!card || !rail) return;
    if (rail.scrollHeight <= rail.clientHeight) return;
    card.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }, [isActive]);
  const theme = isP1 ? 'amber' : 'sky';

  const desktopContainerCls = isActive
    ? isP1
      ? 'border-2 border-amber-400 bg-gradient-to-b from-[#2B2112] via-[#1B1A23] to-[#111622] shadow-[0_0_26px_rgba(245,158,11,0.28),inset_0_1px_0_rgba(254,240,138,0.28)] ring-1 ring-amber-400/35'
      : 'border-2 border-sky-400 bg-gradient-to-b from-[#0E2438] via-[#141D2C] to-[#101622] shadow-[0_0_26px_rgba(56,189,248,0.26),inset_0_1px_0_rgba(186,230,253,0.28)] ring-1 ring-sky-400/35'
    : 'border border-white/[0.1] bg-[#0B1019]/95 opacity-85 hover:opacity-100';

  return (
    <aside
      ref={asideRef}
      data-testid={`player-dock-${player.index}`}
      data-active-turn={isActive ? 'true' : 'false'}
      aria-label={`P${player.index + 1} · ${hero.name} status and actions`}
      className={`flex flex-1 shrink-0 min-h-fit flex-col justify-between gap-1 overflow-hidden rounded-xl p-1.5 transition-all duration-300 ${desktopContainerCls} ${
        flipTabletop ? 'md:rotate-180' : ''
      }`}
    >
      {/* Top: Slim Active Turn Strip + Hero Header */}
      <div className="shrink-0 space-y-1">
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
            className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg border-2 bg-[#090D14]"
            style={{ borderColor: isP1 ? '#fbbf24' : '#38bdf8' }}
          >
            <img
              src={avatarSrc}
              alt={hero.name}
              draggable={false}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <h2 className="font-display truncate text-base lg:text-lg font-bold leading-none tracking-wide text-white group-hover:text-amber-300 transition-colors">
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
              {isFrozen || isCooldownActive ? (
                <span className="flex shrink-0 items-center gap-1 font-mono-num text-[9px] font-bold">
                  {isFrozen && (
                    <span className="rounded border border-cyan-400/40 bg-cyan-950/70 px-1 text-cyan-200">
                      ❄️ Stun
                    </span>
                  )}
                  {isCooldownActive && (
                    <span
                      data-testid={`cooldown-badge-${player.index}`}
                      className="rounded border border-amber-400/40 bg-amber-950/60 px-1 text-amber-200"
                    >
                      ⏳ CD {player.attackCooldown}T
                    </span>
                  )}
                </span>
              ) : (
                <span className="flex shrink-0 items-center gap-0.5 font-semibold text-slate-400 group-hover:text-amber-300">
                  <Info className="h-2.5 w-2.5" />
                  Info
                </span>
              )}
            </div>
          </div>
        </button>
      </div>

      {/* Middle-Top: Compact Circular HP & XP Gauges (Green / Yellow / Red) */}
      <div className="shrink-0 flex items-center justify-around rounded-lg border border-white/[0.07] bg-[#090E18]/85 px-2 py-0.5">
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

        <div className="h-8 w-px bg-white/10" aria-hidden="true" />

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

      {/* Prominent Combat Actions: LARGE Attack Button + LARGE Sig Button */}
      <div className="flex-1 min-h-[52px] grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onOpenAttackDrawer(player.index)}
          data-testid={`toggle-attacks-accordion-${player.index}`}
          aria-label={`Attack with ${hero.name} (${attackStatusSub})`}
          className={`h-full min-h-[52px] rounded-xl border-2 px-2 py-1 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
            attackHighlight
              ? 'border-rose-400 bg-rose-500/25 text-white shadow-[0_0_20px_rgba(244,63,94,0.3)] hover:bg-rose-500/35 active:scale-[0.98]'
              : 'border-white/14 bg-[#121A2A] text-slate-200 hover:border-rose-400/55 hover:bg-[#172136]'
          }`}
        >
          <Swords className={`h-5 w-5 lg:h-6 lg:w-6 ${attackHighlight ? 'text-rose-200' : 'text-rose-400'}`} />
          <span className="text-[12.5px] font-extrabold uppercase tracking-wider leading-none whitespace-nowrap">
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
          className={`h-full min-h-[52px] rounded-xl border-2 px-2 py-1 flex flex-col items-center justify-center gap-0.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
            sigReady
              ? 'border-amber-400 bg-amber-400/20 text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.24)] hover:bg-amber-400/30 cursor-pointer active:scale-[0.98]'
              : 'border-white/[0.08] bg-[#0D1320] text-slate-500 cursor-not-allowed'
          }`}
        >
          <Sparkles className={`h-5 w-5 lg:h-6 lg:w-6 ${sigReady ? 'text-amber-300' : 'text-slate-600'}`} />
          <span className="text-[12.5px] font-extrabold uppercase tracking-wider leading-none whitespace-nowrap">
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
              className={`rounded-md border py-0 font-mono-num text-[9.5px] font-bold leading-tight transition-colors ${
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

      {/* Bottom: Clear 3D Dice Showcase + Compact Turn CTA / Status (no oversized Waiting pill) */}
      <div className="shrink-0 border-t border-white/[0.08] pt-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 shrink-0">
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
        </div>

        {canAct ? (
          <button
            type="button"
            onClick={onRollDice}
            data-testid={`roll-cta-${player.index}`}
            className={`flex-1 min-h-[46px] rounded-xl px-3 text-xs font-extrabold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer active:scale-[0.98] ${
              isP1
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-[0_4px_14px_rgba(245,158,11,0.3)]'
                : 'bg-sky-400 text-slate-950 hover:bg-sky-300 shadow-[0_4px_14px_rgba(56,189,248,0.3)]'
            }`}
          >
            {isFrozen && isActive ? 'Skip Stun' : 'Roll Dice'}
          </button>
        ) : (
          <div className="flex flex-1 min-w-0 items-center justify-between gap-1.5 rounded-lg border border-white/[0.08] bg-[#0F1522] px-2.5 py-2">
            <div className="min-w-0">
              <div className="font-mono-num text-[9px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                {isActive && player.isAI ? 'AI Turn' : 'Standby'}
              </div>
              <div className="font-mono-num text-[11px] font-bold text-slate-200 mt-1 leading-none">
                {isActive && player.isAI ? 'Rolling…' : `Die: ${dieValue}`}
              </div>
            </div>
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase ${
                isActive && player.isAI
                  ? 'bg-sky-400/20 text-sky-200 border border-sky-400/35'
                  : 'bg-white/[0.05] text-slate-400 border border-white/10'
              }`}
            >
              {isActive && player.isAI ? 'AI' : 'Wait'}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
};
