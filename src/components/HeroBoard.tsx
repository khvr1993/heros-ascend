import React, { useMemo, useState } from 'react';
import {
  HEROES,
  SPECIAL_TILE_MAP,
  WIN_TILE,
  getSpecialTileDetails,
} from '../game/catalog';
import {
  getPathDirectionArrow,
  getTileCoordinates,
  getVisualBoardOrder,
} from '../game/engine';
import { AttackPreview, MatchState, TileCategory } from '../game/types';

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

interface HeroBoardProps {
  match: MatchState;
  displayTiles: [number, number];
  hoppingPlayer: 0 | 1 | null;
  hitPlayer: 0 | 1 | null;
  attackBeam: ActiveBeam | null;
  movementTrail: MovementTrail | null;
  attackPreview: AttackPreview | null;
  highlightTiles: number[];
  shaking: boolean;
}

function getCategoryStyles(category: TileCategory | undefined) {
  if (category === 'self') {
    return {
      bg: 'bg-emerald-950/65 hover:bg-emerald-900/75 border-emerald-400/45',
      badge: 'text-emerald-200',
    };
  }
  if (category === 'hazard') {
    return {
      bg: 'bg-fuchsia-950/65 hover:bg-fuchsia-900/75 border-fuchsia-400/45',
      badge: 'text-fuchsia-200',
    };
  }
  return {
    bg: 'bg-[#111724] border-white/[0.06]',
    badge: 'text-slate-400',
  };
}

export const HeroBoard: React.FC<HeroBoardProps> = ({
  match,
  displayTiles,
  hoppingPlayer,
  hitPlayer,
  attackBeam,
  movementTrail,
  attackPreview,
  highlightTiles,
  shaking,
}) => {
  const [inspectedTile, setInspectedTile] = useState<number | null>(null);
  const visualOrder = useMemo(() => getVisualBoardOrder(), []);
  const highlightSet = useMemo(() => new Set(highlightTiles), [highlightTiles]);

  const p0Coords = getTileCoordinates(displayTiles[0]);
  const p1Coords = getTileCoordinates(displayTiles[1]);
  const sameTile = displayTiles[0] === displayTiles[1];

  const p0Hero = HEROES[match.players[0].heroId];
  const p1Hero = HEROES[match.players[1].heroId];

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

  const inspectedDetails = inspectedTile ? getSpecialTileDetails(inspectedTile) : null;

  return (
    <div
      className={`relative flex w-full h-full min-h-0 flex-col items-center justify-center select-none ${
        shaking ? 'animate-shake' : ''
      }`}
    >
      {/* Compact Editorial Legend (desktop xl+) */}
      <div className="hidden xl:flex items-center justify-center gap-5 mb-1.5 text-[11px] font-medium text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-400" />
          Boost / Heal (+20 Warp, +HP)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-fuchsia-400" />
          Hazard (-HP / Drop)
        </span>
      </div>

      {/* Exact Container-Query Square Board Frame matching khvr1993.github.io/heros-ladder */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center [container-type:size]">
        <div
          className="relative w-[min(100cqw,100cqh)] h-[min(100cqw,100cqh)] rounded-xl border border-slate-700/80 bg-[#0C111C] p-1 sm:p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.65),0_4px_0_#05070B]"
          data-testid="hero-board"
        >
          {/* Inner 10x10 Grid */}
          <div className="relative h-full w-full grid grid-cols-10 grid-rows-10 gap-[2px] sm:gap-[3px]">
            {visualOrder.map((tileNum) => {
              const special = SPECIAL_TILE_MAP[tileNum];
              const details = special ? getSpecialTileDetails(tileNum) : null;
              const catStyle = getCategoryStyles(special?.category);
              const arrow = getPathDirectionArrow(tileNum);
              const isStart = tileNum === 1;
              const isWin = tileNum === WIN_TILE;
              const isHighlighted = highlightSet.has(tileNum);
              const isPreviewLanding = attackPreview?.defenderEndTile === tileNum;
              const isBigWarp =
                special?.category === 'self' &&
                (special.powerId === 'hyper_warp' ||
                  special.powerId === 'quantum_leap' ||
                  special.powerId === 'bifrost_warp');

              const rowFromBottom = Math.floor((tileNum - 1) / 10);
              const isAltRow = rowFromBottom % 2 === 1;

              return (
                <button
                  key={tileNum}
                  type="button"
                  onClick={() => setInspectedTile(inspectedTile === tileNum ? null : tileNum)}
                  onMouseEnter={() => {
                    if (special) setInspectedTile(tileNum);
                  }}
                  onMouseLeave={() => {
                    if (inspectedTile === tileNum) setInspectedTile(null);
                  }}
                  className={`relative group flex flex-col justify-between p-[2px] sm:p-1 rounded-[4px] sm:rounded-md border text-left transition-colors duration-150 overflow-hidden cursor-pointer ${
                    isWin
                      ? 'bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 border-amber-200 shadow-[inset_0_0_12px_rgba(255,251,235,0.55)]'
                      : isStart
                      ? 'bg-[#132033] border-amber-400/50'
                      : isBigWarp
                      ? 'bg-gradient-to-br from-emerald-900/90 via-teal-950/90 to-[#0C1D1B] border-emerald-400/75 shadow-[inset_0_0_10px_rgba(52,211,153,0.25)]'
                      : special
                      ? catStyle.bg
                      : isAltRow
                      ? 'bg-[#121927] border-white/[0.06] hover:bg-[#182235]'
                      : 'bg-[#0F1522] border-white/[0.06] hover:bg-[#182235]'
                  } ${
                    isHighlighted
                      ? 'ring-2 ring-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.65)] z-10'
                      : ''
                  } ${
                    isPreviewLanding
                      ? 'ring-2 ring-rose-400 shadow-[0_0_14px_rgba(244,63,94,0.8)] z-10 animate-pulse'
                      : ''
                  }`}
                  aria-label={`Tile ${tileNum}${details?.power ? `: ${details.power.name}` : ''}`}
                >
                  {/* Top row: Tile number + direction arrow */}
                  <div className="flex items-start justify-between w-full leading-none">
                    <span
                      className={`font-mono-num font-bold text-[7.5px] sm:text-[10px] md:text-[11px] leading-none ${
                        isWin
                          ? 'text-slate-950 font-extrabold'
                          : isStart
                          ? 'text-amber-300'
                          : isBigWarp
                          ? 'text-emerald-200'
                          : 'text-slate-400'
                      }`}
                    >
                      {tileNum}
                    </span>
                    <span
                      className={`text-[6.5px] sm:text-[9px] leading-none opacity-55 ${
                        isWin ? 'text-slate-950 opacity-100' : 'text-slate-500'
                      }`}
                    >
                      {arrow}
                    </span>
                  </div>

                  {/* Center / Bottom Special Icon */}
                  {isWin ? (
                    <div className="flex flex-col items-center justify-center my-auto">
                      <span className="text-xs sm:text-base md:text-lg leading-none">🏆</span>
                      <span className="hidden sm:block font-mono-num text-[7px] font-extrabold uppercase tracking-wider text-slate-950">
                        FINISH
                      </span>
                    </div>
                  ) : isStart ? (
                    <div className="flex flex-col items-center justify-center my-auto">
                      <span className="font-mono-num text-[7.5px] sm:text-[9px] font-extrabold uppercase tracking-wider text-amber-300/90">
                        START
                      </span>
                    </div>
                  ) : details?.power ? (
                    <div className="flex flex-col items-center justify-center my-auto leading-none">
                      <span className="text-[11px] sm:text-sm md:text-base leading-none">
                        {details.power.icon}
                      </span>
                      <span
                        className={`font-mono-num text-[6.5px] sm:text-[8px] font-bold truncate max-w-full mt-0.5 leading-none ${
                          isBigWarp ? 'text-amber-200' : catStyle.badge
                        }`}
                      >
                        {details.power.shortLabel}
                      </span>
                    </div>
                  ) : null}
                </button>
              );
            })}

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

            {/* Post-Attack / Post-Collapse Visible Position Shift Trail (Tile X -> Tile Y) */}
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

            {/* Animated Standing Hero Figurines (P1 Amber / P2 Sky) */}
            {[
              { idx: 0 as const, coords: p0Coords, hero: p0Hero, player: match.players[0] },
              { idx: 1 as const, coords: p1Coords, hero: p1Hero, player: match.players[1] },
            ].map(({ idx, coords, hero, player }) => {
              const isActive = match.activePlayerIndex === idx && match.phase !== 'victory';
              const isHopping = hoppingPlayer === idx;
              const isHit = hitPlayer === idx;
              const offsetX = sameTile ? (idx === 0 ? -12 : 12) : 0;
              const offsetY = sameTile ? (idx === 0 ? -4 : 5) : 0;
              const ringHex = idx === 0 ? '#fbbf24' : '#38bdf8';

              return (
                <div
                  key={idx}
                  data-testid={`hero-token-${idx}`}
                  data-tile={displayTiles[idx]}
                  style={{
                    left: `${coords.xPercent}%`,
                    top: `${coords.yPercent}%`,
                    transform: `translate(calc(-50% + ${offsetX}px), calc(-62% + ${offsetY}px))`,
                  }}
                  className={`absolute pointer-events-none transition-all duration-180 ease-out ${
                    isActive ? 'z-30' : 'z-20'
                  }`}
                >
                  <div className="relative flex flex-col items-center">
                    {/* Ground shadow */}
                    <div
                      className={`absolute -bottom-1 w-7 sm:w-9 h-2 sm:h-2.5 rounded-full bg-black/75 blur-[2px] transition-transform duration-150 ${
                        isHopping ? 'scale-75 opacity-45' : 'scale-100 opacity-85'
                      }`}
                    />

                    {/* Active turn pulsing aura */}
                    {isActive && (
                      <span
                        className="absolute -bottom-1.5 w-9 h-3.5 sm:w-11 sm:h-4 rounded-full animate-ping opacity-55"
                        style={{ backgroundColor: ringHex }}
                      />
                    )}

                    {/* Standing Hero Standee */}
                    <div
                      className={`relative flex flex-col items-center ${
                        isHopping ? 'animate-hero-hop' : ''
                      } ${isHit ? 'animate-hit-flash' : ''}`}
                    >
                      <div
                        className="relative w-8 h-9 sm:w-11 sm:h-12 md:w-12 md:h-14 rounded-t-xl rounded-b-lg p-[2px]"
                        style={{
                          background: `linear-gradient(180deg, ${ringHex}, #090d14)`,
                          boxShadow: isActive
                            ? `0 0 18px ${ringHex}, 0 8px 16px rgba(0,0,0,0.85)`
                            : '0 6px 14px rgba(0,0,0,0.85)',
                        }}
                      >
                        <img
                          src={hero.avatar}
                          alt={hero.name}
                          draggable={false}
                          className="w-full h-full object-cover object-top rounded-t-[10px] rounded-b-[6px]"
                        />
                      </div>

                      {/* Pedestal Base Ring */}
                      <div
                        className="w-7 sm:w-10 h-1.5 sm:h-2 -mt-0.5 rounded-full border border-white/60 shadow-inner"
                        style={{ backgroundColor: ringHex }}
                      />
                    </div>

                    {/* Player Tag */}
                    <span
                      className={`-mt-0.5 px-1.5 py-[1px] rounded font-mono-num text-[7.5px] sm:text-[9px] font-extrabold uppercase shadow-md border border-black/40 ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-sky-400 text-slate-950'
                      }`}
                    >
                      {player.isAI ? 'AI' : `P${idx + 1}`}
                    </span>

                    {player.skipTurns > 0 && (
                      <span className="absolute -top-2 -right-2 text-xs sm:text-sm drop-shadow animate-bounce">
                        ❄️
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Floating Tile Inspector Tooltip */}
          {inspectedTile && inspectedDetails?.power && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-xs px-3 py-2 rounded-lg bg-[#0D131F]/95 border border-amber-400/45 shadow-2xl backdrop-blur-md pointer-events-none">
              <div className="flex items-center gap-2">
                <span className="text-xl">{inspectedDetails.power.icon}</span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-white truncate">
                      Tile {inspectedTile}: {inspectedDetails.power.name}
                    </span>
                    <span
                      className={`font-mono-num text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        inspectedDetails.category === 'self'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-fuchsia-500/20 text-fuchsia-300'
                      }`}
                    >
                      {inspectedDetails.category === 'self' ? 'Boost' : 'Hazard'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                    {inspectedDetails.power.description}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
