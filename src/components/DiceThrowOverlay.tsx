import React, { RefObject, useRef } from 'react';
import { HEROES } from '../game/catalog';
import { getHeroAvatar } from '../game/heroAssets';
import { DiceMode, HeroId } from '../game/types';
import { useDialogFocusTrap } from '../hooks/useDialogFocusTrap';
import { Dice3D } from './Dice3D';

export interface ActiveDiceThrow {
  id: number;
  playerIndex: 0 | 1;
  heroId: HeroId;
  value: number;
  effective: number;
  mode: DiceMode;
  settled: boolean;
}

interface DiceThrowOverlayProps {
  throwData: ActiveDiceThrow | null;
  onSkip?: () => void;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}

export const DiceThrowOverlay: React.FC<DiceThrowOverlayProps> = ({
  throwData,
  onSkip,
  fallbackFocusRef,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);

  useDialogFocusTrap({
    open: Boolean(throwData),
    containerRef: dialogRef,
    initialFocusRef: skipBtnRef,
    onClose: onSkip,
    restoreFocus: true,
    fallbackFocusRef,
  });

  if (!throwData) return null;

  const hero = HEROES[throwData.heroId];
  const isP1 = throwData.playerIndex === 0;
  const theme = isP1 ? 'amber' : 'sky';

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!onSkip) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onSkip();
    }
  };

  return (
    <div
      key={throwData.id}
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${hero.name} dice roll`}
      tabIndex={-1}
      onClick={onSkip}
      onKeyDown={handleKeyDown}
      className={`fixed inset-0 z-50 flex items-center justify-center focus:outline-none ${
        onSkip ? 'cursor-pointer' : 'pointer-events-none'
      }`}
      data-testid="dice-throw-overlay"
    >
      {/* Subtle Dark Backdrop */}
      <div className="absolute inset-0 bg-[#05080F]/65 backdrop-blur-[3px] animate-fade-in" />

      {/* Center Stage Arena */}
      <div className="relative flex flex-col items-center justify-center">
        {/* Sleek Hero Callout Header */}
        <div
          className={`mb-6 flex items-center gap-2.5 rounded-lg border px-3.5 py-1.5 shadow-2xl ${
            isP1
              ? 'border-amber-400/50 bg-[#141A26]/95 text-amber-200'
              : 'border-sky-400/50 bg-[#101A28]/95 text-sky-200'
          }`}
        >
          <img
            src={getHeroAvatar(throwData.heroId)}
            alt={hero.name}
            draggable={false}
            className="h-6 w-6 rounded-md object-cover object-top border border-white/30"
          />
          <span className="font-display text-sm font-extrabold uppercase tracking-wider text-white">
            {hero.name} Rolls
          </span>
        </div>

        {/* Parabolic 3D Throw + Cast Shadow + Impact Slam Ring */}
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-8 h-8 w-32 rounded-full bg-black/85 animate-dice-shadow-throw"
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-6 h-24 w-24 rounded-full border-2 animate-dice-slam-ring ${
              isP1 ? 'border-amber-400/80' : 'border-sky-400/80'
            }`}
          />

          <div className={isP1 ? 'animate-dice-throw-p1' : 'animate-dice-throw-p2'}>
            <Dice3D
              value={throwData.value}
              rolling={!throwData.settled}
              disabled={false}
              mode={throwData.mode}
              theme={theme}
              size="lg"
            />
          </div>
        </div>

        {/* Settled Number Pop Badge / Keyboard-Accessible Skip Button */}
        <div className="mt-10 h-12 flex items-center justify-center">
          {throwData.settled ? (
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-1.5 shadow-2xl animate-dice-result-pop ${
                isP1
                  ? 'border-amber-400/70 bg-[#141A26]/95'
                  : 'border-sky-400/70 bg-[#101A28]/95'
              }`}
            >
              <span
                className={`font-mono-num text-2xl font-extrabold ${
                  isP1 ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                {throwData.value}
              </span>
              <span className="font-display text-sm font-extrabold uppercase tracking-wider text-white">
                {throwData.mode === 'dash'
                  ? `→ +${throwData.effective} Dash`
                  : throwData.value === 6
                  ? 'Bonus Roll!'
                  : `Step${throwData.effective > 1 ? 's' : ''}`}
              </span>
            </div>
          ) : onSkip ? (
            <button
              ref={skipBtnRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSkip();
              }}
              data-testid="skip-dice-throw-btn"
              className="rounded-lg border border-white/15 bg-[#121926]/90 px-3.5 py-1.5 font-mono-num text-xs font-semibold uppercase tracking-widest text-slate-300 hover:border-amber-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
            >
              Rolling… (Tap or Enter to skip)
            </button>
          ) : (
            <span className="font-mono-num text-xs font-semibold uppercase tracking-widest text-slate-400">
              Rolling…
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
