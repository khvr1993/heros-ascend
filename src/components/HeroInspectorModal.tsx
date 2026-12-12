import React from 'react';
import { HEROES, getHeroAttacks } from '../game/catalog';
import { PlayerState } from '../game/types';

interface HeroInspectorModalProps {
  player: PlayerState | null;
  onClose: () => void;
}

export const HeroInspectorModal: React.FC<HeroInspectorModalProps> = ({ player, onClose }) => {
  if (!player) return null;

  const hero = HEROES[player.heroId];
  const heroAttacks = getHeroAttacks(player.heroId);
  const xpPct = Math.round((player.xp / player.maxXp) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
      data-testid="hero-inspector-modal"
    >
      <div
        className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-2xl border border-amber-400/45 bg-slate-950 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Banner */}
        <div className={`p-4 bg-gradient-to-r ${hero.primaryColor} flex items-center justify-between gap-3`}>
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={hero.avatar}
              alt={hero.name}
              draggable={false}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-white/60 shadow-xl shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-black/45 text-[10px] font-black uppercase text-amber-200 tracking-wider">
                  {player.isAI ? 'AI Rival' : `Player ${player.index + 1}`}
                </span>
                <span className="text-[11px] font-bold text-white/80">
                  Tile {player.tile} · {player.hp}/{player.maxHp} HP
                </span>
              </div>
              <h2 className="text-xl font-black text-white truncate mt-0.5">{hero.name}</h2>
              <p className="text-xs text-white/85 truncate">{hero.title}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-black/35 hover:bg-black/55 text-white font-black cursor-pointer shrink-0"
            aria-label="Close hero profile"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* Passive & Signature */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
              <div className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                Passive · {hero.passiveName}
              </div>
              <p className="text-xs text-slate-300 mt-1 leading-snug">{hero.passiveDesc}</p>
            </div>
            <div className="rounded-xl bg-slate-900 border border-amber-500/30 p-3">
              <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                1× Signature · {hero.signatureName}
              </div>
              <p className="text-xs text-slate-300 mt-1 leading-snug">{hero.signatureDesc}</p>
            </div>
          </div>

          {/* Power XP Progress */}
          <div className="rounded-xl bg-slate-900/90 border border-violet-500/35 p-3">
            <div className="flex items-center justify-between text-xs font-black mb-1.5">
              <span className="text-violet-300 uppercase tracking-wider">Power XP Charge</span>
              <span className="text-white tabular-nums">
                {player.xp} / {player.maxXp} XP
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-amber-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          {/* 4 Hero Attacks */}
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-rose-300 mb-2">
              ⚔️ Hero Attacks (Unlocked with Power XP)
            </h3>
            <div className="space-y-2">
              {heroAttacks.map((atk) => {
                const unlocked = player.xp >= atk.xpCost;
                return (
                  <div
                    key={atk.id}
                    className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${
                      unlocked
                        ? 'bg-slate-900 border-rose-400/45'
                        : 'bg-slate-900/50 border-slate-800 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl shrink-0">{atk.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white flex items-center gap-2">
                          <span>{atk.name}</span>
                          {unlocked && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 uppercase">
                              Ready
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {atk.description}
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded-lg bg-violet-500/20 text-violet-200 text-xs font-black shrink-0">
                      {atk.xpCost} XP
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
