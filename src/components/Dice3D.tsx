import React from 'react';

interface Dice3DProps {
  value: number;
  rolling: boolean;
  rollCount: number;
  interactive?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  accentColor?: 'amber' | 'sky';
  size?: 'sm' | 'lg';
  onRoll?: () => void;
}

export const DICE_FACE_TRANSFORMS: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 0, y: 180 },
};

const PIP_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function renderDiceFaces() {
  return [1, 2, 3, 4, 5, 6].map((faceNum) => {
    const activePips = PIP_LAYOUTS[faceNum];
    return (
      <div key={faceNum} className={`dice-face dice-face-${faceNum}`}>
        {Array.from({ length: 9 }, (_, i) => (
          <span
            key={i}
            className={activePips.includes(i) ? 'dice-pip' : 'opacity-0'}
          />
        ))}
      </div>
    );
  });
}

export const Dice3D: React.FC<Dice3DProps> = ({
  value,
  rolling,
  rollCount,
  interactive = false,
  disabled = false,
  ariaLabel,
  accentColor = 'amber',
  size = 'sm',
  onRoll,
}) => {
  const safeVal = Math.max(1, Math.min(6, value));
  const target = DICE_FACE_TRANSFORMS[safeVal];
  const spinX = target.x + rollCount * 360 + (rolling ? 225 : 0);
  const spinY = target.y + rollCount * 360 + (rolling ? 315 : 0);
  const themeClass = accentColor === 'sky' ? 'dice-theme-sky' : 'dice-theme-amber';

  // Isometric standing angle so the die clearly shows 3 faces standing on the tabletop sheet
  const restingTiltY = accentColor === 'sky' ? -24 : 24;

  const cube = (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Grounded contact shadow on the tabletop sheet */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-2.5 h-3.5 w-11 rounded-full bg-black/80 blur-[5px] transition-all duration-200 ${
          !disabled && interactive ? 'group-hover:scale-85 group-hover:opacity-55' : ''
        }`}
      />
      <div
        className={`${size === 'lg' ? 'dice-scene-lg' : 'dice-scene'} ${themeClass} shrink-0 transition-transform duration-200 ${
          !disabled && interactive ? 'group-hover:-translate-y-1.5' : ''
        }`}
      >
        <div
          className="dice-stage-tilt"
          style={{
            transform: `rotateX(-24deg) rotateY(${restingTiltY}deg)`,
          }}
        >
          <div
            className="dice-cube"
            style={{
              transform: `rotateX(${spinX}deg) rotateY(${spinY}deg)`,
            }}
          >
            {renderDiceFaces()}
          </div>
        </div>
      </div>
    </div>
  );

  if (!interactive) {
    return (
      <div aria-label={ariaLabel ?? `Dice showing ${safeVal}`}>
        {cube}
      </div>
    );
  }

  const ringActive =
    accentColor === 'amber'
      ? 'border-amber-400/75 bg-gradient-to-b from-amber-400/14 via-[#151a26] to-[#0b0f18] shadow-[0_6px_22px_rgba(245,158,11,0.24)] hover:border-amber-300 active:scale-95 cursor-pointer'
      : 'border-sky-400/75 bg-gradient-to-b from-sky-400/14 via-[#111c2c] to-[#0b0f18] shadow-[0_6px_22px_rgba(56,189,248,0.24)] hover:border-sky-300 active:scale-95 cursor-pointer';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onRoll}
      aria-label={ariaLabel ?? `Tap dice to roll, currently showing ${safeVal}`}
      className={`group relative flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-xl border-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
        disabled
          ? 'border-white/10 bg-[#0B101A] opacity-50 cursor-not-allowed'
          : ringActive
      }`}
    >
      {cube}
    </button>
  );
};
