import React from 'react';
import { Sparkles, Swords } from 'lucide-react';
import { HEROES } from '../game/catalog';
import { VitalityStatus } from '../game/engine';
import { getHeroAvatar } from '../game/heroAssets';
import { DiceMode, MatchState, PlayerState } from '../game/types';
import { CircularGauge, XpGaugeStatus } from './CircularGauge';
import { Dice3D } from './Dice3D';

export interface PlayerDockSharedProps {
  player: PlayerState;
  match: MatchState;
  isActive: boolean;
  isFrozen: boolean;
  isCooldownActive: boolean;
  hasRolledThisTurn: boolean;
  canAct: boolean;
  attackHighlight: boolean;
  sigReady: boolean;
  attackStatusSub: string;
  vitality: VitalityStatus;
  xpStatus: XpGaugeStatus;
  diceMode: DiceMode;
  nextDiceMode: () => DiceMode;
  isRollingDie: boolean;
  dieValue: number;
  flipTabletop?: boolean;
  onSelectDiceMode: (mode: DiceMode) => void;
  onRollDice: () => void;
  onActivateSignature: () => void;
  onInspectHero: (playerIndex: 0 | 1) => void;
  onOpenAttackDrawer: (playerIndex: 0 | 1) => void;
}

export const PlayerDockMobile: React.FC<PlayerDockSharedProps> = ({
  player,
  match,
  isActive,
  isFrozen,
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
  onSelectDiceMode,
  onRollDice,
  onActivateSignature,
  onInspectHero,
  onOpenAttackDrawer,
}) => {
  const hero = HEROES[player.heroId];
  const avatarSrc = getHeroAvatar(player.heroId);
  const isP1 = player.index === 0;
  const theme = isP1 ? 'amber' : 'sky';

  const mobileContainerCls = isActive
    ? isP1
      ? 'border-2 border-amber-400 bg-gradient-to-br from-[#2E2311] via-[#211C1B] to-[#131724] shadow-[0_0_22px_rgba(245,158,11,0.34),inset_0_1px_0_rgba(254,240,138,0.32)] ring-1 ring-amber-400/35'
      : 'border-2 border-sky-400 bg-gradient-to-br from-[#0E2438] via-[#141E2D] to-[#111724] shadow-[0_0_22px_rgba(56,189,248,0.32),inset_0_1px_0_rgba(186,230,253,0.32)] ring-1 ring-sky-400/35'
    : 'border border-white/[0.07] bg-[#090D16]/90 opacity-80 saturate-[0.85]';

  return (
    <aside
      data-testid={`mobile-dock-p${player.index + 1}`}
      data-active-turn={isActive ? 'true' : 'false'}
      aria-label={`P${player.index + 1} · ${hero.name} compact mobile controls`}
      className={`flex flex-col gap-1.5 overflow-hidden rounded-xl px-2 py-2 transition-all duration-300 ${mobileContainerCls}`}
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
            src={avatarSrc}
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
              {isFrozen && (
                <span className="text-[11px]" title="Stunned">
                  ❄️
                </span>
              )}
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

      {/* Bottom Action Row: Crisp 3D Dice + Prominent ATTACK & SIG Buttons */}
      <div className="flex items-center gap-1.5">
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
          className={`flex-1 min-w-0 min-h-[50px] px-2 rounded-xl border-2 flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap ${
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
          className={`flex-1 min-w-0 min-h-[50px] px-2 rounded-xl border-2 flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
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
            className={`min-h-[50px] px-1.5 rounded-xl border font-mono-num text-[10px] font-bold transition-colors shrink-0 ${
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
};
