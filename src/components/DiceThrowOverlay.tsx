import React, { useEffect, useState } from 'react';
import { HEROES } from '../game/catalog';
import { HeroId, MoveStance } from '../game/types';
import { DICE_FACE_TRANSFORMS, renderDiceFaces } from './Dice3D';

export interface DiceThrowFX {
  id: number;
  slot: 0 | 1;
  heroId: HeroId;
  dieFace: number;
  steps: number;
  xpGain: number;
  stance: MoveStance;
}

interface DiceThrowOverlayProps {
  fx: DiceThrowFX | null;
}

export const DiceThrowOverlay: React.FC<DiceThrowOverlayProps> = ({ fx }) => {
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!fx) {
      setSettled(false);
      return;
    }
    setSettled(false);
    // Start in a wild mid-air 3D tumble orientation, then snap smoothly onto the winning face on the next frame
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setSettled(true);
      });
    });
    return () => cancelAnimationFrame(raf1);
  }, [fx]);

  if (!fx) return null;

  const hero = HEROES[fx.heroId];
  const isP2 = fx.slot === 1;
  const safeVal = Math.max(1, Math.min(6, fx.dieFace));
  const target = DICE_FACE_TRANSFORMS[safeVal];

  // Initial mid-air wild 3-axis tumble -> settles cleanly onto target face (2 full spins)
  const cubeTransform = settled
    ? `rotateX(${target.x + 720}deg) rotateY(${target.y + 720}deg)`
    : `rotateX(${target.x - 190}deg) rotateY(${target.y - 260}deg) rotateZ(-48deg)`;

  const standingTiltY = isP2 ? -22 : 22;
  const themeClass = isP2 ? 'dice-theme-sky' : 'dice-theme-amber';

  const stanceTag =
    fx.stance === 'power_dash'
      ? `POWER DASH · ${fx.steps} STEPS`
      : fx.stance === 'precision'
      ? `PRECISION STEP · ${fx.steps} STEPS`
      : `${fx.steps} ${fx.steps === 1 ? 'STEP' : 'STEPS'}`;

  return (
    <div
      key={fx.id}
      data-testid="dice-throw-overlay"
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center"
    >
      {/* Subtle focused radial tabletop vignette directly behind the floating 3D die */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(9,13,20,0.52)_0%,rgba(9,13,20,0.12)_38%,transparent_70%)]"
      />

      {/* 3D Floating Tabletop Stage */}
      <div className="relative flex flex-col items-center justify-center">
        {/* Expanding Shockwave Ring on the sheet upon die slam */}
        <div
          aria-hidden="true"
          className={`animate-dice-slam-ring absolute top-[96px] h-28 w-28 rounded-full border-4 ${
            isP2
              ? 'border-sky-400/80 shadow-[0_0_28px_rgba(56,189,248,0.65)]'
              : 'border-amber-400/80 shadow-[0_0_28px_rgba(245,158,11,0.65)]'
          }`}
        />

        {/* Dynamic Cast Shadow on the sheet that reacts to die height */}
        <div
          aria-hidden="true"
          className="animate-dice-shadow absolute top-[120px] h-11 w-36 rounded-full bg-black/85"
        />

        {/* Giant 3D Die coming off the sheet toward the viewer & landing solidly */}
        <div className={isP2 ? 'animate-dice-throw-p2' : 'animate-dice-throw-p1'}>
          <div className={`dice-scene-lg ${themeClass}`}>
            <div
              className="dice-stage-tilt"
              style={{
                transform: `rotateX(-24deg) rotateY(${standingTiltY}deg)`,
              }}
            >
              <div
                className="dice-cube-throw"
                style={{
                  transform: cubeTransform,
                }}
              >
                {renderDiceFaces()}
              </div>
            </div>
          </div>
        </div>

        {/* Crisp Landed Roll Readout below the standing 3D die */}
        <div
          className={`animate-dice-result-pop mt-12 flex items-center gap-3 rounded-xl border-2 px-4 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.75)] ${
            isP2
              ? 'border-sky-400/80 bg-[#0D1A2B]/95'
              : 'border-amber-400/80 bg-[#1B1610]/95'
          }`}
        >
          <img
            src={hero.image}
            alt={hero.name}
            className="h-9 w-9 rounded-lg border border-white/15 object-cover"
          />
          <div className="leading-tight">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl font-extrabold tracking-wide text-white uppercase">
                {hero.name} Rolled {safeVal}!
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono-num text-[11px] font-bold tracking-wider uppercase">
              <span className={isP2 ? 'text-sky-300' : 'text-amber-300'}>{stanceTag}</span>
              <span className="text-emerald-300">+{fx.xpGain} XP</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
