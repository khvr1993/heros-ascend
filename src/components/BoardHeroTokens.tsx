import React from 'react';
import { HEROES } from '../game/catalog';
import { getTileCoordinates } from '../game/engine';
import { getHeroAvatar } from '../game/heroAssets';
import { MatchState } from '../game/types';

interface BoardHeroTokensProps {
  match: MatchState;
  displayTiles: [number, number];
  hoppingPlayer: 0 | 1 | null;
  hitPlayer: 0 | 1 | null;
}

export const BoardHeroTokens: React.FC<BoardHeroTokensProps> = ({
  match,
  displayTiles,
  hoppingPlayer,
  hitPlayer,
}) => {
  const p0Coords = getTileCoordinates(displayTiles[0]);
  const p1Coords = getTileCoordinates(displayTiles[1]);
  const sameTile = displayTiles[0] === displayTiles[1];

  const p0Hero = HEROES[match.players[0].heroId];
  const p1Hero = HEROES[match.players[1].heroId];

  return (
    <>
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
              <div
                className={`absolute -bottom-1 w-7 sm:w-9 h-2 sm:h-2.5 rounded-full bg-black/75 blur-[2px] transition-transform duration-150 ${
                  isHopping ? 'scale-75 opacity-45' : 'scale-100 opacity-85'
                }`}
              />

              {isActive && (
                <span
                  className="absolute -bottom-1.5 w-9 h-3.5 sm:w-11 sm:h-4 rounded-full animate-ping opacity-55"
                  style={{ backgroundColor: ringHex }}
                />
              )}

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
                    src={getHeroAvatar(player.heroId)}
                    alt={hero.name}
                    draggable={false}
                    className="w-full h-full object-cover object-top rounded-t-[10px] rounded-b-[6px]"
                  />
                </div>

                <div
                  className="w-7 sm:w-10 h-1.5 sm:h-2 -mt-0.5 rounded-full border border-white/60 shadow-inner"
                  style={{ backgroundColor: ringHex }}
                />
              </div>

              <span
                className={`-mt-0.5 px-1.5 py-[1px] rounded font-mono-num text-[7.5px] sm:text-[9px] font-extrabold uppercase shadow-md border border-black/40 ${
                  idx === 0 ? 'bg-amber-400 text-slate-950' : 'bg-sky-400 text-slate-950'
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
    </>
  );
};
