import React, { RefObject, useRef } from 'react';
import { HEROES } from '../game/catalog';
import { getHeroAvatar } from '../game/heroAssets';
import { HeroId } from '../game/types';
import { useDialogFocusTrap } from '../hooks/useDialogFocusTrap';

export interface AttackClashVisual {
  id: number;
  attackerHeroId: HeroId;
  defenderHeroId: HeroId;
  attackName: string;
  attackIcon: string;
  outcome: 'hit' | 'collapse' | 'frozen' | 'clash';
  headline: string;
  detail: string;
  damageDealt: number;
  knockbackApplied: number;
  defenderStartTile: number;
  defenderEndTile: number;
}

interface AttackClashOverlayProps {
  clash: AttackClashVisual | null;
  onDismiss?: () => void;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}

export const AttackClashOverlay: React.FC<AttackClashOverlayProps> = ({
  clash,
  onDismiss,
  fallbackFocusRef,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const dismissBtnRef = useRef<HTMLButtonElement>(null);

  useDialogFocusTrap({
    open: Boolean(clash),
    containerRef: dialogRef,
    initialFocusRef: dismissBtnRef,
    onClose: onDismiss,
    restoreFocus: true,
    fallbackFocusRef,
  });

  if (!clash) return null;

  const attacker = HEROES[clash.attackerHeroId];
  const defender = HEROES[clash.defenderHeroId];

  const isCollapse = clash.outcome === 'collapse';
  const isFrozen = clash.outcome === 'frozen';

  const burstText = isCollapse
    ? 'COLLAPSE!'
    : isFrozen
    ? 'STUNNED!'
    : clash.outcome === 'clash'
    ? 'CLASH!'
    : 'BAM!';

  const burstStyle = isCollapse
    ? 'from-red-500 via-orange-500 to-yellow-300 text-slate-950 border-white'
    : isFrozen
    ? 'from-cyan-300 via-sky-400 to-blue-600 text-slate-950 border-cyan-100'
    : 'from-rose-500 via-orange-500 to-amber-300 text-slate-950 border-white';

  const tileChanged = clash.defenderStartTile !== clash.defenderEndTile;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!onDismiss) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onDismiss();
    }
  };

  return (
    <div
      key={clash.id}
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="clash-headline"
      aria-describedby="clash-detail"
      tabIndex={-1}
      onClick={onDismiss}
      onKeyDown={handleKeyDown}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 focus:outline-none ${
        onDismiss ? 'cursor-pointer' : 'pointer-events-none'
      }`}
      data-testid="attack-clash-overlay"
    >
      {/* Dramatic Radial Backdrop */}
      <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-[4px] animate-fade-in" />

      {/* Center Action Panel */}
      <div
        onClick={(e) => {
          if (onDismiss) {
            e.stopPropagation();
            onDismiss();
          }
        }}
        className="relative z-10 w-full max-w-2xl rounded-3xl border-2 border-amber-300/60 bg-gradient-to-b from-slate-900/95 via-[#0b1328]/98 to-slate-950/98 p-4 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.9)] overflow-hidden"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${attacker.accentHex}, transparent 68%)`,
          }}
        />

        <div className="relative z-10 text-center mb-3 sm:mb-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/60 border border-white/20 text-[11px] sm:text-xs font-black uppercase tracking-widest text-amber-200">
            <span>{clash.attackIcon}</span>
            <span>{clash.attackName}</span>
          </div>
        </div>

        {/* Face-Off Stage */}
        <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-5">
          {/* Attacker Lunge */}
          <div className="flex flex-col items-center animate-attacker-lunge">
            <div
              className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-2xl p-1 shadow-2xl"
              style={{
                background: `linear-gradient(135deg, ${attacker.accentHex}, #ffffff)`,
                boxShadow: `0 0 32px ${attacker.accentHex}`,
              }}
            >
              <img
                src={getHeroAvatar(clash.attackerHeroId)}
                alt={attacker.name}
                draggable={false}
                className="w-full h-full object-cover rounded-xl"
              />
              <span className="absolute -top-2.5 -left-2.5 w-9 h-9 rounded-xl bg-slate-950 border-2 border-amber-300 flex items-center justify-center text-xl shadow-lg">
                {clash.attackIcon}
              </span>
            </div>
            <span className="mt-2 text-xs sm:text-sm font-black text-white uppercase tracking-wide">
              {attacker.name}
            </span>
          </div>

          {/* Center Comic Impact Burst */}
          <div className="flex flex-col items-center justify-center">
            <div
              className={`px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-2xl border-2 bg-gradient-to-r font-display text-base sm:text-2xl font-black tracking-wider uppercase shadow-[0_0_30px_rgba(255,255,255,0.45)] animate-clash-pop ${burstStyle}`}
            >
              {burstText}
            </div>
            {clash.damageDealt > 0 && (
              <div className="mt-2 px-2.5 py-0.5 rounded-full bg-rose-600/90 border border-rose-300/60 text-white text-xs sm:text-sm font-black shadow-lg">
                -{clash.damageDealt} HP
              </div>
            )}
            {tileChanged && (
              <div className="mt-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-300/60 text-amber-200 text-[11px] sm:text-xs font-black">
                Tile {clash.defenderStartTile} → Tile {clash.defenderEndTile}
              </div>
            )}
          </div>

          {/* Defender Recoil */}
          <div className="flex flex-col items-center animate-defender-recoil">
            <div
              className={`relative w-24 h-24 sm:w-32 sm:h-32 rounded-2xl p-1 shadow-2xl ${
                isCollapse ? 'ring-4 ring-red-500' : ''
              }`}
              style={{
                background: `linear-gradient(135deg, ${defender.accentHex}, #0f172a)`,
              }}
            >
              <img
                src={getHeroAvatar(clash.defenderHeroId)}
                alt={defender.name}
                draggable={false}
                className="w-full h-full object-cover rounded-xl"
              />
              {isFrozen && (
                <span className="absolute -top-2.5 -right-2.5 w-9 h-9 rounded-xl bg-cyan-950 border-2 border-cyan-300 flex items-center justify-center text-xl shadow-lg">
                  ❄️
                </span>
              )}
              {isCollapse && (
                <span className="absolute -top-2.5 -right-2.5 w-9 h-9 rounded-xl bg-red-950 border-2 border-red-400 flex items-center justify-center text-xl shadow-lg">
                  💀
                </span>
              )}
            </div>
            <span className="mt-2 text-xs sm:text-sm font-black text-white uppercase tracking-wide">
              {defender.name}
            </span>
          </div>
        </div>

        {/* Bottom Outcome Strip + Keyboard Dismiss */}
        <div className="relative z-10 mt-4 pt-3 border-t border-white/10 text-center">
          <div id="clash-headline" className="text-sm sm:text-base font-black text-white">
            {clash.headline}
          </div>
          <p id="clash-detail" className="text-xs sm:text-sm text-slate-300 mt-0.5">
            {clash.detail}
          </p>
          {onDismiss && (
            <button
              ref={dismissBtnRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss();
              }}
              data-testid="dismiss-clash-btn"
              className="mt-2.5 inline-flex items-center rounded-lg border border-white/15 bg-black/45 px-3 py-1 font-mono-num text-[11px] font-semibold text-slate-300 hover:border-amber-300/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
            >
              Continue (Tap or Enter)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
