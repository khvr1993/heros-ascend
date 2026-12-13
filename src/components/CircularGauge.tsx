import React from 'react';
import { HERO_ATTACK_SLOTS } from '../game/catalog';

export interface XpGaugeStatus {
  level: 'healthy' | 'warning' | 'critical';
  label: string;
  pct: number;
  strokeHex: string;
  textCls: string;
}

export interface CircularGaugeProps {
  value: number;
  max: number;
  label: 'HP' | 'XP';
  statusLabel: string;
  statusLevel: 'healthy' | 'warning' | 'critical';
  strokeHex: string;
  textCls: string;
  size?: 'sm' | 'md';
  showCaption?: boolean;
  testId?: string;
}

export function getXpStatus(
  xp: number,
  maxXp: number,
  readyAttacksCount: number,
  totalAttacksCount: number = HERO_ATTACK_SLOTS
): XpGaugeStatus {
  const pct = maxXp > 0 ? Math.max(0, Math.min(100, Math.round((xp / maxXp) * 100))) : 0;
  if (readyAttacksCount > 0) {
    return {
      level: 'healthy',
      label: `${readyAttacksCount}/${totalAttacksCount} Ready`,
      pct,
      strokeHex: '#22c55e',
      textCls: 'text-emerald-300',
    };
  }
  if (xp >= 12) {
    return {
      level: 'warning',
      label: 'Charging',
      pct,
      strokeHex: '#eab308',
      textCls: 'text-amber-300',
    };
  }
  return {
    level: 'critical',
    label: 'Low XP',
    pct,
    strokeHex: '#ef4444',
    textCls: 'text-rose-400',
  };
}

export const CircularGauge: React.FC<CircularGaugeProps> = ({
  value,
  max,
  label,
  statusLabel,
  statusLevel,
  strokeHex,
  textCls,
  size = 'md',
  showCaption = true,
  testId,
}) => {
  const safeMax = Math.max(1, max);
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const radius = 19.5;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  const dimCls = size === 'sm' ? 'h-10 w-10' : 'h-12 w-12';
  const numCls = size === 'sm' ? 'text-[11px]' : 'text-[13px]';
  const unitCls = size === 'sm' ? 'text-[7px]' : 'text-[7.5px]';

  return (
    <div
      data-testid={testId}
      data-status={statusLevel}
      role="meter"
      aria-label={`${label} ${value} of ${max} (${statusLabel})`}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      title={`${label}: ${value}/${max} · ${statusLabel}`}
      className="flex flex-col items-center gap-0.5 shrink-0"
    >
      <div className={`relative ${dimCls} flex items-center justify-center`}>
        <svg
          viewBox="0 0 48 48"
          className="h-full w-full -rotate-90 overflow-visible"
          aria-hidden="true"
        >
          {/* Recessed dial face */}
          <circle cx="24" cy="24" r={radius} fill="#090D14" />
          {/* Background track */}
          <circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.2)"
            strokeWidth="4.2"
          />
          {/* Progress arc */}
          {ratio > 0 && (
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke={strokeHex}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{
                transition: 'stroke-dashoffset 320ms cubic-bezier(0.16, 1, 0.3, 1), stroke 240ms ease',
                filter: `drop-shadow(0 0 3px ${strokeHex}88)`,
              }}
            />
          )}
        </svg>

        {/* Centered numeric readout + label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none pointer-events-none">
          <span className={`font-mono-num font-extrabold text-white ${numCls}`}>
            {Math.round(value)}
          </span>
          <span className={`font-mono-num font-bold tracking-wider uppercase mt-[1px] ${unitCls} ${textCls}`}>
            {label}
          </span>
        </div>
      </div>

      {showCaption && (
        <span
          className={`font-mono-num text-[9px] font-bold leading-none whitespace-nowrap ${textCls}`}
        >
          {statusLabel}
        </span>
      )}
    </div>
  );
};
