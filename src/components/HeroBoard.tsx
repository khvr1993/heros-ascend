import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BOARD_TILES,
  getBoardTile,
  getPowerDetails,
  HEROES,
  ZONE_LABELS,
} from '../game/catalog';
import { getTileCoordinates, getVisualBoardOrder } from '../game/engine';
import { AttackPreview, BoardTile, MatchState, PlayerState } from '../game/types';
import { AttackClashFX } from './AttackClashOverlay';
import { PowerSticker } from './PowerStickers';

export interface MoveTrailFX {
  id: number;
  slot: 0 | 1;
  fromTile: number;
  toTile: number;
  tone: 'knockback' | 'boost' | 'collapse';
  label: string;
}

interface HeroBoardProps {
  match: MatchState;
  displayPositions: [number, number];
  attackPreview: AttackPreview | null;
  impactSlot: 0 | 1 | null;
  clashFx: AttackClashFX | null;
  moveTrailFx?: MoveTrailFX | null;
}

const ZONE_TILE_BG: Record<BoardTile['zone'], [string, string]> = {
  metro: ['bg-[#131B29]', 'bg-[#172133]'],
  tech: ['bg-[#141E2F]', 'bg-[#19263B]'],
  asgard: ['bg-[#171E31]', 'bg-[#1D253C]'],
  cosmic: ['bg-[#1A1D33]', 'bg-[#222540]'],
};

const CATEGORY_BORDER: Record<NonNullable<BoardTile['special']>['category'], string> = {
  attack: 'border-red-500/40 bg-red-950/25',
  defense: 'border-sky-400/40 bg-sky-950/25',
  self: 'border-emerald-400/45 bg-emerald-950/25',
  hazard: 'border-fuchsia-500/40 bg-fuchsia-950/25',
};

const CATEGORY_TEXT: Record<NonNullable<BoardTile['special']>['category'], string> = {
  attack: 'text-red-300',
  defense: 'text-sky-300',
  self: 'text-emerald-300',
  hazard: 'text-fuchsia-300',
};

function getTileShortLabel(tile: BoardTile): { desktop: string; mobile: string } | null {
  if (!tile.special) return null;
  const details = getPowerDetails(tile.special);
  if (!details) return null;
  if (details.category === 'self') {
    if (details.moveForward > 0) {
      const lbl = `+${details.moveForward}`;
      return { desktop: lbl, mobile: lbl };
    }
    return { desktop: `+${details.healAmount}HP`, mobile: `+${details.healAmount}` };
  }
  if (details.category === 'attack') {
    return { desktop: `ATK ${details.powerLevel}`, mobile: `${details.powerLevel}` };
  }
  if (details.category === 'defense') return { desktop: 'DEF', mobile: 'DEF' };
  if (details.category === 'hazard') {
    if (details.knockback > 0) {
      const lbl = `-${details.knockback}`;
      return { desktop: lbl, mobile: lbl };
    }
    return { desktop: `-${details.damage}HP`, mobile: `-${details.damage}` };
  }
  return null;
}

function getPathDirectionArrow(tileNum: number): 'right' | 'left' | 'up' | null {
  if (tileNum === 100) return null;
  const rowFromBottom = Math.floor((tileNum - 1) / 10);
  if (tileNum % 10 === 0) return 'up';
  return rowFromBottom % 2 === 0 ? 'right' : 'left';
}

interface FigurineTokenProps {
  player: PlayerState;
  tilePos: number;
  isActive: boolean;
  sharedTile: boolean;
  isImpacted: boolean;
}

const FigurineToken: React.FC<FigurineTokenProps> = ({
  player,
  tilePos,
  isActive,
  sharedTile,
  isImpacted,
}) => {
  const hero = HEROES[player.heroId];
  const { row, col } = getTileCoordinates(tilePos);
  const isP2 = player.slot === 1;

  // Detect every tile move so the standing 3D figurine hops / leaps up off the sheet!
  const prevTileRef = useRef<number>(tilePos);
  const [hopAnim, setHopAnim] = useState<{ key: number; superLeap: boolean } | null>(null);

  useEffect(() => {
    const prev = prevTileRef.current;
    if (prev !== tilePos) {
      const jumpDist = Math.abs(tilePos - prev);
      prevTileRef.current = tilePos;
      setHopAnim((curr) => ({
        key: (curr?.key ?? 0) + 1,
        superLeap: jumpDist >= 3,
      }));
    }
  }, [tilePos]);

  const offsetX = sharedTile ? (isP2 ? 13 : -13) : 0;
  const offsetY = sharedTile ? (isP2 ? 4 : -3) : 0;
  const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  const tokenScale = isActive ? 1.05 : 0.94;

  const rimColor = isImpacted
    ? '#EF4444'
    : player.frozenTurns > 0
    ? '#67E8F9'
    : isP2
    ? '#38BDF8'
    : '#F59E0B';

  const sideTiltY = isP2 ? -12 : 12;
  const standeeHopClass = hopAnim
    ? hopAnim.superLeap
      ? 'animate-hero-super-leap'
      : 'animate-hero-3d-hop'
    : '';
  const shadowHopClass = hopAnim
    ? hopAnim.superLeap
      ? 'animate-hero-shadow-super'
      : 'animate-hero-shadow-hop'
    : '';

  return (
    <div
      data-testid={`hero-token-p${player.slot + 1}`}
      data-tile={tilePos}
      className="hero-standee-stage pointer-events-none absolute flex flex-col items-center transition-[left,top,transform] duration-240 ease-[cubic-bezier(0.22,1.18,0.36,1)]"
      style={{
        left: `${col * 10 + 5}%`,
        top: `${row * 10 + 5}%`,
        zIndex: isActive ? 34 : 30 + player.slot,
        transform: `translate3d(calc(-50% + ${offsetX}px), calc(-66% + ${offsetY}px), 0) scale(${tokenScale})`,
        willChange: 'transform, left, top',
      }}
    >
      <div className={`relative flex flex-col items-center ${isImpacted ? 'animate-figurine-impact' : ''}`}>
        {/* Expanding Landing Ripple on the Sheet after each 3D Hop */}
        {hopAnim && (
          <div
            key={`ring-${hopAnim.key}`}
            aria-hidden="true"
            className="animate-hero-land-ring absolute -bottom-1 left-1/2 h-4 w-10 rounded-full border-2 sm:h-5 sm:w-12"
            style={{ borderColor: rimColor }}
          />
        )}

        {/* Grounded Cast Shadow on the Tabletop Sheet (shrinks & softens while airborne) */}
        <div
          key={hopAnim ? `shadow-${hopAnim.key}` : 'shadow-idle'}
          aria-hidden="true"
          className={`absolute -bottom-1.5 left-1/2 h-3.5 w-11 -translate-x-1/2 rounded-full bg-black/85 blur-[4px] sm:h-4 sm:w-14 ${shadowHopClass}`}
        />

        {/* 3D Metallic Collector Pedestal Disc resting flat on the tile */}
        <div
          aria-hidden="true"
          className="absolute -bottom-0.5 left-1/2 h-3.5 w-10 -translate-x-1/2 rounded-full sm:h-4 sm:w-13"
          style={{
            background: isP2
              ? 'radial-gradient(ellipse at 50% 35%, #38BDF8 0%, #0C4A6E 65%, #071A2B 100%)'
              : 'radial-gradient(ellipse at 50% 35%, #FBBF24 0%, #92400E 65%, #2B1706 100%)',
            boxShadow: isActive
              ? `0 3px 0 #05080F, 0 0 14px ${rimColor}99`
              : '0 3px 0 #05080F',
          }}
        >
          {/* Inner glossy disc top */}
          <div className="absolute inset-[2px] rounded-full bg-[#0C121E]/90" />
        </div>

        {/* Upright 3D Sculpted Hero Standee Rising Off the Pedestal */}
        <div
          key={hopAnim ? `standee-${hopAnim.key}` : 'standee-idle'}
          className={`relative z-10 ${standeeHopClass}`}
        >
          <div
            className="hero-standee-card relative h-[42px] w-[33px] sm:h-[64px] sm:w-[50px]"
            style={{
              transform: `rotateX(-11deg) rotateY(${sideTiltY}deg) translateY(${
                isActive ? '-3px' : '0px'
              })`,
            }}
          >
            {/* 3D Side-Thickness Back Extrusion Plate */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-t-[16px] rounded-b-[7px]"
              style={{
                transform: `translate3d(${isP2 ? '3px' : '-3px'}, 2px, -5px)`,
                background: isP2
                  ? 'linear-gradient(180deg, #0284C7 0%, #082F49 100%)'
                  : 'linear-gradient(180deg, #D97706 0%, #451A03 100%)',
                boxShadow: '0 6px 14px rgba(0,0,0,0.75)',
              }}
            />

            {/* Front Sculpted 3D Figurine Card */}
            <div
              className="relative h-full w-full overflow-hidden rounded-t-[16px] rounded-b-[7px] border-2 bg-[#0B111D]"
              style={{
                borderColor: rimColor,
                boxShadow: isActive
                  ? `0 10px 18px rgba(0,0,0,0.82), 0 0 16px ${rimColor}66, inset 0 1px 1px rgba(255,255,255,0.35)`
                  : '0 8px 14px rgba(0,0,0,0.78), inset 0 1px 1px rgba(255,255,255,0.2)',
              }}
            >
              <img
                src={hero.image}
                alt={hero.name}
                referrerPolicy="no-referrer"
                className="h-full w-full scale-[1.16] object-cover object-top"
              />

              {/* Subtle 3D specular top edge sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/55"
              />

              {player.frozenTurns > 0 && (
                <div className="absolute inset-0 bg-cyan-400/40 mix-blend-screen" />
              )}

              {/* Embedded Micro HP Bar at Foot of Standee */}
              <div className="absolute inset-x-1 bottom-1 h-[3px] overflow-hidden rounded-full bg-slate-950/90">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${hpPct}%`,
                    backgroundColor:
                      hpPct <= 25 ? '#EF4444' : hpPct <= 55 ? '#F59E0B' : '#34D399',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Crisp Slot Badge Mounted on Front of 3D Pedestal */}
        <div
          className="font-mono-num relative z-20 -mt-1.5 rounded border border-slate-950 px-1.5 py-[1px] text-[9px] sm:text-[10px] font-extrabold leading-none text-slate-950 shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
          style={{
            backgroundColor: isP2 ? '#38BDF8' : '#F59E0B',
          }}
        >
          {player.slot === 0 ? 'P1' : player.isAi ? 'CPU' : 'P2'}
        </div>
      </div>
    </div>
  );
};

export const HeroBoard: React.FC<HeroBoardProps> = ({
  match,
  displayPositions,
  attackPreview,
  impactSlot,
  clashFx,
  moveTrailFx = null,
}) => {
  const [hoveredTileNum, setHoveredTileNum] = useState<number | null>(null);
  const visualTiles = useMemo(() => getVisualBoardOrder(), []);

  const hoveredTile = hoveredTileNum ? getBoardTile(hoveredTileNum) : null;
  const hoveredPower = hoveredTile?.special ? getPowerDetails(hoveredTile.special) : null;

  const sharedTile = displayPositions[0] === displayPositions[1];
  const previewDestTile = attackPreview
    ? attackPreview.collapsePos ?? attackPreview.projectedTargetPos
    : null;

  // Compute SVG trajectory line coordinates when previewing an attack
  const previewLine = useMemo(() => {
    if (!attackPreview || previewDestTile === null) return null;
    if (attackPreview.currentTargetPos === previewDestTile) return null;
    const from = getTileCoordinates(attackPreview.currentTargetPos);
    const to = getTileCoordinates(previewDestTile);
    return {
      x1: from.col * 10 + 5,
      y1: from.row * 10 + 5,
      x2: to.col * 10 + 5,
      y2: to.row * 10 + 5,
      isWarning: Boolean(attackPreview.landingWarning),
    };
  }, [attackPreview, previewDestTile]);

  // Live attack beam coordinates across the board
  const activeBeam = useMemo(() => {
    if (!clashFx) return null;
    const from = getTileCoordinates(clashFx.fromTile);
    const to = getTileCoordinates(clashFx.toTile);
    return {
      x1: from.col * 10 + 5,
      y1: from.row * 10 + 5,
      x2: to.col * 10 + 5,
      y2: to.row * 10 + 5,
      calloutTile: clashFx.outcome === 'reflected' ? clashFx.fromTile : clashFx.toTile,
    };
  }, [clashFx]);

  // Post-attack / post-signature movement trail geometry (Tile X -> Tile Y)
  const moveTrail = useMemo(() => {
    if (!moveTrailFx || moveTrailFx.fromTile === moveTrailFx.toTile) return null;
    const from = getTileCoordinates(moveTrailFx.fromTile);
    const to = getTileCoordinates(moveTrailFx.toTile);
    const x1 = from.col * 10 + 5;
    const y1 = from.row * 10 + 5;
    const x2 = to.col * 10 + 5;
    const y2 = to.row * 10 + 5;
    const midX = Math.max(20, Math.min(80, (x1 + x2) / 2));
    const midY = Math.max(10, Math.min(86, Math.min(y1, y2) - 5));
    const stroke =
      moveTrailFx.tone === 'boost'
        ? '#34D399'
        : moveTrailFx.tone === 'collapse'
        ? '#F59E0B'
        : '#FB7185';
    return { x1, y1, x2, y2, midX, midY, stroke };
  }, [moveTrailFx]);

  return (
    <div className="flex w-full min-h-0 flex-1 flex-col items-center justify-center gap-1.5 lg:justify-start lg:gap-2">
      {/* Desktop Board Legend & Hover Inspector Bar (hidden on mobile to keep full game single-screen!) */}
      <div className="hidden lg:flex w-full max-w-[650px] shrink-0 flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
        <div className="flex items-center gap-3">
          <span className="text-emerald-300 font-medium">Self-Boost</span>
          <span aria-hidden="true">·</span>
          <span className="text-red-300 font-medium">Attack Pickup</span>
          <span aria-hidden="true">·</span>
          <span className="text-sky-300 font-medium">Defense Pickup</span>
          <span aria-hidden="true">·</span>
          <span className="text-fuchsia-300 font-medium">Hazard</span>
        </div>
        <div className="min-h-[18px] text-right text-slate-300">
          {hoveredTile && hoveredPower ? (
            <span>
              <strong className="text-slate-100">Tile {hoveredTile.tile}</strong>
              {' · '}
              <span className={CATEGORY_TEXT[hoveredTile.special!.category]}>
                {hoveredPower.name}
              </span>
              {' — '}
              <span className="text-slate-400">{hoveredPower.description}</span>
            </span>
          ) : hoveredTile ? (
            <span>
              <strong className="text-slate-100">Tile {hoveredTile.tile}</strong>
              {' · '}
              <span>{ZONE_LABELS[hoveredTile.zone].name}</span>
              {' · Neutral ground'}
            </span>
          ) : (
            <span>Hover any tile to inspect its power sticker</span>
          )}
        </div>
      </div>

      {/* Auto-Fit 3D-Feel Tabletop Board Pedestal: Always fits inside 100dvh on Phone, Portrait Tablet & Landscape Tablet with ZERO scroll */}
      <div
        data-testid="hero-board"
        className="relative aspect-square w-full max-w-[min(100%,calc(100dvh-295px))] md:max-w-[min(650px,calc(100dvh-275px))] lg:max-w-[min(650px,calc(100dvh-118px))] mx-auto rounded-xl border border-slate-700/80 bg-[#0C111C] p-1 sm:p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.65),0_4px_0_#05070B]"
      >
        {/* Mobile Tap-to-Inspect Floating Tile Tooltip (zero permanent height) */}
        {hoveredTile && hoveredPower && (
          <button
            type="button"
            onClick={() => setHoveredTileNum(null)}
            className="lg:hidden absolute top-2 left-1/2 z-45 flex max-w-[92%] -translate-x-1/2 items-center gap-2 rounded-lg border border-white/20 bg-[#0B101B]/95 px-2.5 py-1.5 text-left text-[11px] shadow-xl backdrop-blur-sm"
          >
            <PowerSticker id={hoveredPower.sticker} className="h-5 w-5 shrink-0" />
            <span className="truncate text-slate-200">
              <strong className="text-white">T{hoveredTile.tile}</strong>{' '}
              <span className={CATEGORY_TEXT[hoveredTile.special!.category]}>
                {hoveredPower.name}
              </span>
              {' — '}
              <span className="text-slate-400">{hoveredPower.description}</span>
            </span>
          </button>
        )}
        <div className="relative grid h-full w-full grid-cols-10 grid-rows-10 gap-[2px] overflow-hidden rounded-lg bg-[#080C14]">
          {visualTiles.map((tileNum) => {
            const tile = BOARD_TILES[tileNum - 1];
            const power = tile.special ? getPowerDetails(tile.special) : null;
            const shortLabel = getTileShortLabel(tile);
            const arrow = getPathDirectionArrow(tileNum);
            const checker = (Math.floor((tileNum - 1) / 10) + ((tileNum - 1) % 10)) % 2;
            const baseBg = ZONE_TILE_BG[tile.zone][checker];

            const isSummit = tileNum === 100;
            const isStart = tileNum === 1;
            const isPreviewTarget = attackPreview?.currentTargetPos === tileNum;
            const isPreviewDest = previewDestTile === tileNum;

            return (
              <button
                key={tileNum}
                type="button"
                onClick={() =>
                  setHoveredTileNum((curr) => (curr === tileNum ? null : tileNum))
                }
                onMouseEnter={() => setHoveredTileNum(tileNum)}
                onMouseLeave={() => setHoveredTileNum(null)}
                onFocus={() => setHoveredTileNum(tileNum)}
                aria-label={
                  power
                    ? `Tile ${tileNum}, ${power.name}: ${power.description}`
                    : `Tile ${tileNum}, ${ZONE_LABELS[tile.zone].name}`
                }
                className={`group relative flex min-h-0 min-w-0 flex-col items-center justify-between overflow-hidden rounded-[4px] border p-[1px] sm:p-0.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isSummit
                    ? 'border-amber-400/80 bg-amber-500/20'
                    : isStart
                    ? 'border-slate-500/60 bg-slate-800/70'
                    : tile.special
                    ? CATEGORY_BORDER[tile.special.category]
                    : `${baseBg} border-white/[0.05] hover:border-white/20`
                } ${
                  isPreviewDest
                    ? attackPreview?.landingWarning
                      ? 'ring-2 ring-amber-400 z-20'
                      : 'ring-2 ring-red-400 z-20'
                    : isPreviewTarget
                    ? 'ring-1 ring-red-400/70 z-10'
                    : ''
                }`}
              >
                {/* Top row: Tile number + subtle path arrow */}
                <div className="flex w-full shrink-0 items-center justify-between px-0.5 leading-none">
                  <span
                    className={`font-mono-num text-[7.5px] sm:text-[9.5px] font-bold leading-none ${
                      isSummit
                        ? 'text-amber-300'
                        : tile.special
                        ? 'text-slate-100'
                        : 'text-slate-500'
                    }`}
                  >
                    {tileNum}
                  </span>
                  {arrow && !tile.special && !isSummit && (
                    <span className="hidden xl:inline text-[8px] text-slate-600 select-none" aria-hidden="true">
                      {arrow === 'right' ? '›' : arrow === 'left' ? '‹' : '⌃'}
                    </span>
                  )}
                  {isSummit && (
                    <span className="hidden xl:inline font-display text-[9px] font-bold tracking-wide text-amber-300">
                      WIN
                    </span>
                  )}
                  {isStart && (
                    <span className="hidden xl:inline font-display text-[9px] font-bold tracking-wide text-slate-300">
                      GO
                    </span>
                  )}
                </div>

                {/* Center SVG Power Sticker */}
                {power && (
                  <div className="flex min-h-0 flex-1 items-center justify-center">
                    <PowerSticker
                      id={power.sticker}
                      className="h-3.5 w-3.5 sm:h-5 sm:w-5 lg:h-4 lg:w-4 xl:h-6 xl:w-6 drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)] transition-transform duration-150 group-hover:scale-110"
                    />
                  </div>
                )}

                {/* Bottom micro-value clue (zero clipping on mobile and iPad landscape!) */}
                {shortLabel && tile.special && (
                  <span
                    className={`font-mono-num w-full shrink-0 truncate text-center text-[7px] sm:text-[8.5px] lg:text-[7.5px] xl:text-[9px] font-bold leading-none ${
                      CATEGORY_TEXT[tile.special.category]
                    }`}
                  >
                    <span className="xl:hidden">{shortLabel.mobile}</span>
                    <span className="hidden xl:inline">{shortLabel.desktop}</span>
                  </span>
                )}

                {/* Preview Destination Marker */}
                {isPreviewDest && (
                  <span
                    className={`pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55 font-display text-[10px] font-bold tracking-wider ${
                      attackPreview?.landingWarning ? 'text-amber-300' : 'text-red-300'
                    }`}
                  >
                    {attackPreview?.triggersCollapse ? 'FALL' : 'DROP'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Overflow-Visible 3D Tabletop Layer for Upright Standing Heroes, Beams & Callouts */}
        <div className="pointer-events-none absolute inset-1.5 overflow-visible">
          {/* Attack Trajectory Preview SVG Overlay */}
          {previewLine && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 z-25 h-full w-full"
            >
              <line
                x1={previewLine.x1}
                y1={previewLine.y1}
                x2={previewLine.x2}
                y2={previewLine.y2}
                stroke={previewLine.isWarning ? '#F59E0B' : '#EF4444'}
                strokeWidth="0.9"
                strokeDasharray="2 1.4"
                strokeLinecap="round"
              />
              <circle
                cx={previewLine.x2}
                cy={previewLine.y2}
                r="2.2"
                fill={previewLine.isWarning ? '#F59E0B' : '#EF4444'}
              />
            </svg>
          )}

          {/* Live On-Board Attack Energy Beam & Impact Burst */}
          {clashFx && activeBeam && (
            <>
              <svg
                key={clashFx.id}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-35 h-full w-full"
              >
                <line
                  x1={activeBeam.x1}
                  y1={activeBeam.y1}
                  x2={activeBeam.x2}
                  y2={activeBeam.y2}
                  stroke={clashFx.beamColor}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className="animate-board-beam"
                />
                <line
                  x1={activeBeam.x1}
                  y1={activeBeam.y1}
                  x2={activeBeam.x2}
                  y2={activeBeam.y2}
                  stroke="#FFFFFF"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                  className="animate-board-beam"
                />
                <circle
                  cx={clashFx.outcome === 'reflected' ? activeBeam.x1 : activeBeam.x2}
                  cy={clashFx.outcome === 'reflected' ? activeBeam.y1 : activeBeam.y2}
                  r="5.5"
                  fill="none"
                  stroke={clashFx.beamColor}
                  strokeWidth="1.5"
                  className="animate-shield-dome"
                />
              </svg>
              {(() => {
                const c = getTileCoordinates(activeBeam.calloutTile);
                return (
                  <div
                    key={`callout-${clashFx.id}`}
                    className="animate-float-callout pointer-events-none absolute z-40 whitespace-nowrap rounded-md border border-white/25 bg-[#0B101B]/95 px-2 py-0.5 font-display text-sm font-extrabold tracking-wide text-amber-300 shadow-lg"
                    style={{
                      left: `${c.col * 10 + 5}%`,
                      top: `${c.row * 10 + 2}%`,
                    }}
                  >
                    {clashFx.boardCallout}
                  </div>
                );
              })()}
            </>
          )}

          {/* Post-Attack / Signature On-Board Movement Trail (Tile X -> Tile Y) */}
          {moveTrailFx && moveTrail && (
            <>
              <svg
                key={`trail-${moveTrailFx.id}`}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-28 h-full w-full"
              >
                <defs>
                  <marker
                    id={`move-arrow-${moveTrailFx.id}`}
                    viewBox="0 0 10 10"
                    refX="6"
                    refY="5"
                    markerWidth="4.5"
                    markerHeight="4.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill={moveTrail.stroke} />
                  </marker>
                </defs>
                {/* Origin tile marker ring */}
                <circle
                  cx={moveTrail.x1}
                  cy={moveTrail.y1}
                  r="3.2"
                  fill="rgba(15,23,42,0.75)"
                  stroke={moveTrail.stroke}
                  strokeWidth="1.1"
                  strokeDasharray="1.8 1.2"
                />
                {/* Glow halo line */}
                <line
                  x1={moveTrail.x1}
                  y1={moveTrail.y1}
                  x2={moveTrail.x2}
                  y2={moveTrail.y2}
                  stroke={moveTrail.stroke}
                  strokeOpacity="0.3"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
                {/* Primary directional dashed trajectory with arrowhead */}
                <line
                  x1={moveTrail.x1}
                  y1={moveTrail.y1}
                  x2={moveTrail.x2}
                  y2={moveTrail.y2}
                  stroke={moveTrail.stroke}
                  strokeWidth="1.35"
                  strokeDasharray="2.4 1.6"
                  strokeLinecap="round"
                  markerEnd={`url(#move-arrow-${moveTrailFx.id})`}
                />
                {/* Destination tile landing ring */}
                <circle
                  cx={moveTrail.x2}
                  cy={moveTrail.y2}
                  r="4.2"
                  fill="none"
                  stroke={moveTrail.stroke}
                  strokeWidth="1.3"
                />
              </svg>

              {/* Floating Tile X -> Tile Y Callout Badge */}
              <div
                key={`trail-badge-${moveTrailFx.id}`}
                data-testid="move-trail-badge"
                className={`pointer-events-none absolute z-42 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg border-2 bg-[#090E18]/95 px-2.5 py-1 font-mono-num text-xs font-extrabold tracking-wide shadow-[0_10px_28px_rgba(0,0,0,0.8)] ${
                  moveTrailFx.tone === 'boost'
                    ? 'border-emerald-400 text-emerald-200'
                    : moveTrailFx.tone === 'collapse'
                    ? 'border-amber-400 text-amber-200'
                    : 'border-rose-400 text-rose-200'
                }`}
                style={{
                  left: `${moveTrail.midX}%`,
                  top: `${moveTrail.midY}%`,
                }}
              >
                {moveTrailFx.label}
              </div>
            </>
          )}

          {/* Upright 3D Standing Hero Standees */}
          <FigurineToken
            player={match.players[0]}
            tilePos={displayPositions[0]}
            isActive={match.activeSlot === 0}
            sharedTile={sharedTile}
            isImpacted={impactSlot === 0}
          />
          <FigurineToken
            player={match.players[1]}
            tilePos={displayPositions[1]}
            isActive={match.activeSlot === 1}
            sharedTile={sharedTile}
            isImpacted={impactSlot === 1}
          />
        </div>
      </div>
    </div>
  );
};
