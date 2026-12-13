import React from 'react';
import { DiceMode } from '../game/types';

interface Dice3DProps {
  value: number;
  rolling: boolean;
  disabled: boolean;
  mode: DiceMode;
  theme?: 'amber' | 'sky';
  size?: 'xs' | 'md' | 'lg';
  onRoll?: () => void;
  testId?: string;
  ariaLabel?: string;
}

/**
 * Exact 3x3 pip positions for faces 1–6 matching khvr1993.github.io/heros-ladder.
 */
const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/**
 * Exact cube rotations aligning each .dice-face-1..6 forward inside .dice-stage-tilt:
 * - dice-face-1: rotateY(0deg)   -> cube rotateX(0deg) rotateY(0deg)
 * - dice-face-2: rotateY(90deg)  -> cube rotateX(0deg) rotateY(-90deg)
 * - dice-face-3: rotateX(90deg)  -> cube rotateX(-90deg) rotateY(0deg)
 * - dice-face-4: rotateX(-90deg) -> cube rotateX(90deg) rotateY(0deg)
 * - dice-face-5: rotateY(-90deg) -> cube rotateX(0deg) rotateY(90deg)
 * - dice-face-6: rotateY(180deg) -> cube rotateX(0deg) rotateY(180deg)
 */
const FACE_ROTATIONS: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(0deg) rotateY(-90deg)',
  3: 'rotateX(-90deg) rotateY(0deg)',
  4: 'rotateX(90deg) rotateY(0deg)',
  5: 'rotateX(0deg) rotateY(90deg)',
  6: 'rotateX(0deg) rotateY(180deg)',
};

const DieFace: React.FC<{ face: 1 | 2 | 3 | 4 | 5 | 6 }> = ({ face }) => {
  const pips = PIP_POSITIONS[face];
  return (
    <div className={`dice-face dice-face-${face}`}>
      {Array.from({ length: 9 }).map((_, idx) =>
        pips.includes(idx) ? (
          <span key={idx} className="dice-pip" />
        ) : (
          <span key={idx} className="opacity-0" />
        )
      )}
    </div>
  );
};

export const Dice3D: React.FC<Dice3DProps> = ({
  value,
  rolling,
  disabled,
  mode,
  theme = 'amber',
  size = 'md',
  onRoll,
  testId = 'dice-roll-btn',
  ariaLabel,
}) => {
  const safeVal = Math.max(1, Math.min(6, value || 1));

  const sceneClass =
    size === 'lg'
      ? 'dice-scene-lg'
      : size === 'xs'
      ? 'dice-scene-xs'
      : 'dice-scene';

  const themeClass =
    mode === 'dash'
      ? 'dice-theme-dash'
      : mode === 'precision'
      ? 'dice-theme-sky'
      : theme === 'sky'
      ? 'dice-theme-sky'
      : 'dice-theme-amber';

  const cubeContent = (
    <div className={`relative flex flex-col items-center justify-center select-none`}>
      {/* Cast ground shadow under 3D cube */}
      {size !== 'lg' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute rounded-full bg-black/80 transition-all duration-200 ${
            size === 'xs'
              ? '-bottom-1.5 h-2.5 w-8 blur-[3px]'
              : '-bottom-2 h-3 w-11 blur-[4px]'
          } group-hover:scale-85 group-hover:opacity-55`}
        />
      )}

      <div
        className={`${sceneClass} ${themeClass} shrink-0 transition-transform duration-200 ${
          onRoll && !disabled ? 'group-hover:-translate-y-1' : ''
        }`}
      >
        <div
          className="dice-stage-tilt"
          style={{ transform: 'rotateX(-24deg) rotateY(24deg)' }}
        >
          <div
            className={`${size === 'lg' ? 'dice-cube-throw' : 'dice-cube'} ${
              rolling ? 'animate-dice-tumble' : ''
            }`}
            style={{
              transform: rolling ? undefined : FACE_ROTATIONS[safeVal],
            }}
          >
            <DieFace face={1} />
            <DieFace face={2} />
            <DieFace face={3} />
            <DieFace face={4} />
            <DieFace face={5} />
            <DieFace face={6} />
          </div>
        </div>
      </div>
    </div>
  );

  if (!onRoll) {
    return cubeContent;
  }

  const isAmber = theme !== 'sky';
  const padSizeClass = size === 'xs' ? 'h-[52px] w-[52px]' : 'h-[62px] w-[62px]';
  const activePadStyle = isAmber
    ? 'animate-turn-die-amber border-amber-300 bg-gradient-to-b from-amber-300/28 via-[#261E14] to-[#101420] hover:border-amber-200 active:scale-95 cursor-pointer'
    : 'animate-turn-die-sky border-sky-300 bg-gradient-to-b from-sky-300/28 via-[#122233] to-[#101420] hover:border-sky-200 active:scale-95 cursor-pointer';

  const inactivePadStyle =
    'border-white/15 bg-[#0F1522] cursor-not-allowed';

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={disabled}
      data-testid={testId}
      aria-label={ariaLabel ?? `Tap dice to roll (${mode})`}
      className={`group relative flex shrink-0 items-center justify-center rounded-xl border-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${padSizeClass} ${
        disabled ? inactivePadStyle : activePadStyle
      }`}
    >
      <div className={disabled ? 'opacity-90' : ''}>{cubeContent}</div>
    </button>
  );
};
