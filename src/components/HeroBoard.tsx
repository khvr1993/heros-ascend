import React, { memo, useCallback, useMemo, useState } from 'react';
import { SPECIAL_TILE_MAP, WIN_TILE, getSpecialTileDetails } from '../game/catalog';
import { getPathDirectionArrow, getVisualBoardOrder } from '../game/engine';
import { AttackPreview, MatchState, TileCategory } from '../game/types';
import { BoardHeroTokens } from './BoardHeroTokens';
import { ActiveBeam, BoardOverlays, MovementTrail } from './BoardOverlays';

export type { ActiveBeam, MovementTrail };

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

interface StaticTile {
  tileNum: number;
  isSpecial: boolean;
  details: ReturnType<typeof getSpecialTileDetails>;
  catStyle: ReturnType<typeof getCategoryStyles>;
  arrow: string;
  isStart: boolean;
  isWin: boolean;
  isBigWarp: boolean;
  baseClass: string;
  numberClass: string;
  arrowClass: string;
  ariaLabel: string;
}

const STATIC_TILES: StaticTile[] = getVisualBoardOrder().map((tileNum) => {
  const special = SPECIAL_TILE_MAP[tileNum];
  const details = special ? getSpecialTileDetails(tileNum) : null;
  const catStyle = getCategoryStyles(special?.category);
  const isStart = tileNum === 1;
  const isWin = tileNum === WIN_TILE;
  const isBigWarp =
    special?.category === 'self' &&
    (special.powerId === 'hyper_warp' ||
      special.powerId === 'quantum_leap' ||
      special.powerId === 'bifrost_warp');
  const isAltRow = Math.floor((tileNum - 1) / 10) % 2 === 1;

  const baseClass = `relative group flex flex-col justify-between p-[2px] sm:p-1 rounded-[4px] sm:rounded-md border text-left transition-colors duration-150 overflow-hidden cursor-pointer ${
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
  }`;

  const numberClass = `font-mono-num font-bold text-[7.5px] sm:text-[10px] md:text-[11px] leading-none ${
    isWin
      ? 'text-slate-950 font-extrabold'
      : isStart
      ? 'text-amber-300'
      : isBigWarp
      ? 'text-emerald-200'
      : 'text-slate-400'
  }`;

  const arrowClass = `text-[6.5px] sm:text-[9px] leading-none opacity-55 ${
    isWin ? 'text-slate-950 opacity-100' : 'text-slate-500'
  }`;

  return {
    tileNum,
    isSpecial: Boolean(special),
    details,
    catStyle,
    arrow: getPathDirectionArrow(tileNum),
    isStart,
    isWin,
    isBigWarp,
    baseClass,
    numberClass,
    arrowClass,
    ariaLabel: `Tile ${tileNum}${details?.power ? `: ${details.power.name}` : ''}`,
  };
});

interface BoardTileProps {
  tile: StaticTile;
  isHighlighted: boolean;
  isPreviewLanding: boolean;
  onHover: (tileNum: number) => void;
  onUnhover: (tileNum: number) => void;
  onToggle: (tileNum: number) => void;
}

const BoardTile: React.FC<BoardTileProps> = memo(
  ({ tile, isHighlighted, isPreviewLanding, onHover, onUnhover, onToggle }) => {
    const { tileNum, details, catStyle, isWin, isStart, isBigWarp } = tile;

    const handleEnter = useCallback(() => onHover(tileNum), [onHover, tileNum]);
    const handleLeave = useCallback(() => onUnhover(tileNum), [onUnhover, tileNum]);
    const handleClick = useCallback(() => onToggle(tileNum), [onToggle, tileNum]);

    return (
      <button
        type="button"
        onClick={handleClick}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        className={`${tile.baseClass} ${
          isHighlighted
            ? 'ring-2 ring-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.65)] z-10'
            : ''
        } ${
          isPreviewLanding
            ? 'ring-2 ring-rose-400 shadow-[0_0_14px_rgba(244,63,94,0.8)] z-10 animate-pulse'
            : ''
        }`}
        aria-label={tile.ariaLabel}
      >
        <div className="flex items-start justify-between w-full leading-none">
          <span className={tile.numberClass}>{tileNum}</span>
          <span className={tile.arrowClass}>{tile.arrow}</span>
        </div>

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
  }
);

BoardTile.displayName = 'BoardTile';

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
  // Hover previews are transient; a click pins the tooltip until it is clicked again.
  const [inspect, setInspect] = useState<{ hovered: number | null; pinned: number | null }>({
    hovered: null,
    pinned: null,
  });
  const highlightSet = useMemo(() => new Set(highlightTiles), [highlightTiles]);

  const handleHover = useCallback((tileNum: number) => {
    if (!SPECIAL_TILE_MAP[tileNum]) return;
    setInspect((prev) => (prev.hovered === tileNum ? prev : { ...prev, hovered: tileNum }));
  }, []);

  const handleUnhover = useCallback((tileNum: number) => {
    setInspect((prev) => (prev.hovered === tileNum ? { ...prev, hovered: null } : prev));
  }, []);

  const handleToggle = useCallback((tileNum: number) => {
    if (!SPECIAL_TILE_MAP[tileNum]) return;
    setInspect((prev) =>
      prev.pinned === tileNum ? { hovered: null, pinned: null } : { hovered: null, pinned: tileNum }
    );
  }, []);

  const inspectedTile = inspect.pinned ?? inspect.hovered;
  const inspectedDetails = inspectedTile ? getSpecialTileDetails(inspectedTile) : null;

  return (
    <div
      className={`relative flex w-full h-full min-h-0 flex-col items-center justify-center select-none ${
        shaking ? 'animate-shake' : ''
      }`}
    >
      {/* Container-Query Square Board Frame maximizing full available height */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center [container-type:size]">
        <div
          className="relative w-[min(100cqw,100cqh)] h-[min(100cqw,100cqh)] rounded-xl border border-slate-700/80 bg-[#0C111C] p-1 sm:p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.65),0_4px_0_#05070B]"
          data-testid="hero-board"
        >
          {/* Inner 10x10 Grid */}
          <div className="relative h-full w-full grid grid-cols-10 grid-rows-10 gap-[2px] sm:gap-[3px]">
            {STATIC_TILES.map((tile) => (
              <BoardTile
                key={tile.tileNum}
                tile={tile}
                isHighlighted={highlightSet.has(tile.tileNum)}
                isPreviewLanding={attackPreview?.defenderEndTile === tile.tileNum}
                onHover={handleHover}
                onUnhover={handleUnhover}
                onToggle={handleToggle}
              />
            ))}

            <BoardOverlays
              match={match}
              attackPreview={attackPreview}
              movementTrail={movementTrail}
              attackBeam={attackBeam}
            />

            <BoardHeroTokens
              match={match}
              displayTiles={displayTiles}
              hoppingPlayer={hoppingPlayer}
              hitPlayer={hitPlayer}
            />
          </div>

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
