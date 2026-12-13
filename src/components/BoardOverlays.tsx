import React from 'react';
import { getTileCoordinates } from '../game/engine';
import { AttackPreview, MatchState } from '../game/types';

export interface ActiveBeam {
  fromTile: number;
  toTile: number;
  color: string;
  label: string;
  id: number;
}

export interface MovementTrail {
  fromTile: number;
  toTile: number;
  heroName: string;
  color: string;
  tone: 'drop' | 'collapse' | 'boost';
  id: number;
}

interface BoardOverlaysProps {
  match: MatchState;
  attackPreview: AttackPreview | null;
  movementTrail: MovementTrail | null;
  attackBeam: ActiveBeam | null;
}

export const BoardOverlays: React.FC<BoardOverlaysProps> = ({
  match,
  attackPreview,
  movementTrail,
  attackBeam,
}) => {
  const beamCoords = attackBeam
    ? {
        from: getTileCoordinates(attackBeam.fromTile),
        to: getTileCoordinates(attackBeam.toTile),
      }
    : null;

  const trailCoords = movementTrail
    ? {
        from: getTileCoordinates(movementTrail.fromTile),
        to: getTileCoordinates(movementTrail.toTile),
      }
    : null;

  const previewCoords = attackPreview
    ? {
        attacker: getTileCoordinates(match.players[attackPreview.attackerIndex].tile),
        defenderStart: getTileCoordinates(attackPreview.defenderStartTile),
        defenderEnd: getTileCoordinates(attackPreview.defenderEndTile),
      }
    : null;

  return (
    <>
      {/* Attack Preview Trajectory Overlay */}
      {previewCoords && attackPreview && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <line
            x1={previewCoords.attacker.xPercent}
            y1={previewCoords.attacker.yPercent}
            x2={previewCoords.defenderStart.xPercent}
            y2={previewCoords.defenderStart.yPercent}
            stroke="#fb7185"
            strokeWidth="0.9"
            strokeDasharray="2 1.5"
            strokeLinecap="round"
            opacity="0.85"
          />
          {attackPreview.defenderEndTile !== attackPreview.defenderStartTile && (
            <>
              <line
                x1={previewCoords.defenderStart.xPercent}
                y1={previewCoords.defenderStart.yPercent}
                x2={previewCoords.defenderEnd.xPercent}
                y2={previewCoords.defenderEnd.yPercent}
                stroke={attackPreview.willCollapse ? '#f59e0b' : '#f43f5e'}
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <circle
                cx={previewCoords.defenderEnd.xPercent}
                cy={previewCoords.defenderEnd.yPercent}
                r="2.4"
                fill={attackPreview.willCollapse ? '#f59e0b' : '#f43f5e'}
                opacity="0.85"
              />
            </>
          )}
        </svg>
      )}

      {/* Post-Attack / Post-Collapse Visible Position Shift Trail */}
      {trailCoords && movementTrail && (
        <svg
          key={movementTrail.id}
          className="absolute inset-0 w-full h-full pointer-events-none z-25"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            <filter id="trailGlow">
              <feGaussianBlur stdDeviation="0.9" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <line
            x1={trailCoords.from.xPercent}
            y1={trailCoords.from.yPercent}
            x2={trailCoords.to.xPercent}
            y2={trailCoords.to.yPercent}
            stroke={movementTrail.color}
            strokeWidth="2.1"
            strokeDasharray="2.4 1.6"
            strokeLinecap="round"
            filter="url(#trailGlow)"
            opacity="0.95"
          />
          <circle
            cx={trailCoords.from.xPercent}
            cy={trailCoords.from.yPercent}
            r="2.3"
            fill="#090D14"
            stroke={movementTrail.color}
            strokeWidth="0.9"
          />
          <circle
            cx={trailCoords.to.xPercent}
            cy={trailCoords.to.yPercent}
            r="2.7"
            fill={movementTrail.color}
            opacity="0.92"
          />
        </svg>
      )}

      {/* Floating Tile X -> Tile Y Movement Badge */}
      {trailCoords && movementTrail && (
        <div
          key={`trail-badge-${movementTrail.id}`}
          style={{
            left: `${Math.min(
              82,
              Math.max(18, (trailCoords.from.xPercent + trailCoords.to.xPercent) / 2)
            )}%`,
            top: `${Math.min(
              86,
              Math.max(12, (trailCoords.from.yPercent + trailCoords.to.yPercent) / 2)
            )}%`,
            transform: 'translate(-50%, -50%)',
          }}
          className={`absolute z-40 pointer-events-none px-2.5 py-1 rounded-md border shadow-[0_8px_24px_rgba(0,0,0,0.85)] font-mono-num text-[10px] sm:text-xs font-extrabold whitespace-nowrap ${
            movementTrail.tone === 'collapse'
              ? 'bg-red-950/95 border-red-400 text-red-100'
              : movementTrail.tone === 'boost'
              ? 'bg-emerald-950/95 border-emerald-400 text-emerald-100'
              : 'bg-[#1A1510]/95 border-amber-400 text-amber-200'
          }`}
          data-testid="movement-trail-badge"
        >
          {movementTrail.heroName}: Tile {movementTrail.fromTile} → Tile {movementTrail.toTile}
        </div>
      )}

      {/* Live Attack Beam Overlay */}
      {beamCoords && attackBeam && (
        <svg
          key={attackBeam.id}
          className="absolute inset-0 w-full h-full pointer-events-none z-30"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            <filter id="beamGlow">
              <feGaussianBlur stdDeviation="1.4" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <line
            x1={beamCoords.from.xPercent}
            y1={beamCoords.from.yPercent}
            x2={beamCoords.to.xPercent}
            y2={beamCoords.to.yPercent}
            stroke={attackBeam.color}
            strokeWidth="3.2"
            strokeLinecap="round"
            filter="url(#beamGlow)"
            className="animate-beam"
          />
          <line
            x1={beamCoords.from.xPercent}
            y1={beamCoords.from.yPercent}
            x2={beamCoords.to.xPercent}
            y2={beamCoords.to.yPercent}
            stroke="#ffffff"
            strokeWidth="1.2"
            strokeLinecap="round"
            className="animate-beam"
          />
          <circle
            cx={beamCoords.to.xPercent}
            cy={beamCoords.to.yPercent}
            r="4.5"
            fill={attackBeam.color}
            opacity="0.7"
            className="animate-ping"
          />
        </svg>
      )}
    </>
  );
};
