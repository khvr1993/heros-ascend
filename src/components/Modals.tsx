import React, { useState } from 'react';
import {
  ATTACK_COOLDOWN_TURNS,
  ATTACK_POWERS,
  HAZARD_POWERS,
  HEROES,
  SELF_POWER_UPS,
  WIN_TILE,
} from '../game/catalog';
import { MatchState } from '../game/types';

/* -------------------------------------------------------------------------- */
/* 1. VICTORY MODAL                                                           */
/* -------------------------------------------------------------------------- */

interface VictoryModalProps {
  match: MatchState;
  onRematch: () => void;
  onBackToTitle: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  match,
  onRematch,
  onBackToTitle,
}) => {
  if (match.phase !== 'victory' || match.winnerIndex === null) return null;
  const winner = match.players[match.winnerIndex];
  const hero = HEROES[winner.heroId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
      data-testid="victory-modal"
    >
      <div className="w-full max-w-md rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-slate-900 via-[#0d162d] to-slate-950 p-6 text-center shadow-[0_24px_80px_rgba(251,191,36,0.3)]">
        <div className="text-5xl mb-2 animate-bounce">🏆</div>
        <div className="inline-block px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-black uppercase tracking-widest">
          Champion of Tile {WIN_TILE}
        </div>

        <div className="mt-4 flex justify-center">
          <div className="relative">
            <img
              src={hero.avatar}
              alt={hero.name}
              draggable={false}
              className="w-28 h-28 rounded-2xl object-cover border-4 border-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.55)]"
            />
            <span className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-black">
              {winner.isAI ? 'AI' : `P${winner.index + 1}`}
            </span>
          </div>
        </div>

        <h2 className="font-display text-3xl font-black text-white mt-4">{hero.name} Wins!</h2>
        <p className="text-sm text-slate-300 mt-1">
          Conquered the 100-tile arena in <span className="text-amber-300 font-bold">{match.turnNumber}</span> turns.
        </p>

        {/* Match Stats */}
        <div className="grid grid-cols-3 gap-2 mt-5 text-center">
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
            <div className="text-lg font-black text-rose-400">{winner.damageDealt}</div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Damage</div>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
            <div className="text-lg font-black text-amber-400">{winner.attacksLanded}</div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Attacks</div>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-2.5">
            <div className="text-lg font-black text-emerald-400">{winner.boostsTriggered}</div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Boosts</div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onRematch}
            data-testid="victory-rematch-btn"
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm cursor-pointer transition-all shadow-[0_6px_22px_rgba(245,158,11,0.3)]"
          >
            Rematch
          </button>
          <button
            type="button"
            onClick={onBackToTitle}
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#111826] hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold text-sm cursor-pointer transition-all"
          >
            Hero Select
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. RULES & TILES CODEX MODAL (NO DEFENSES TAB)                             */
/* -------------------------------------------------------------------------- */

interface CodexModalProps {
  open: boolean;
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<'rules' | 'tiles' | 'attacks'>('rules');
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
      data-testid="codex-modal"
    >
      <div
        className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl border border-slate-700/80 bg-[#0C111C] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between bg-[#111826]">
          <div>
            <h2 className="text-lg font-extrabold text-white">Hero Ascent Codex</h2>
            <p className="text-xs text-slate-400">
              Board tiles, Health Collapse, and Hero XP Attacks
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Codex"
            data-testid="close-codex-btn"
            className="w-10 h-10 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700/80 text-slate-200 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 flex gap-1.5 border-b border-slate-800 pb-3">
          {(
            [
              { id: 'rules', label: 'How to Play' },
              { id: 'tiles', label: 'Boost & Hazard Tiles' },
              { id: 'attacks', label: 'Hero Attacks' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer transition-all ${
                tab === t.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="p-5 overflow-y-auto space-y-3 text-sm text-slate-300">
          {tab === 'rules' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-3.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 mb-1">
                  🏆 Win Condition
                </h3>
                <p className="text-xs leading-relaxed">
                  First hero to reach <strong className="text-white">Tile {WIN_TILE}</strong> wins the match.
                  Rolling a 6 or landing on a Bonus Sprint tile grants an extra roll!
                </p>
              </div>
              <div className="rounded-xl bg-slate-900 border border-emerald-500/30 p-3.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300 mb-1">
                  🚀 Board Tiles: Boosts, Health & Hazards
                </h3>
                <p className="text-xs leading-relaxed">
                  Special board tiles only grant <strong className="text-emerald-200">Health & Position Boosts</strong> (like
                  +20 Hyper Warps, +15 Quantum Leaps, +10 Bifrost Warps, and +35 HP Senzu Beans) or trigger{' '}
                  <strong className="text-fuchsia-200">Hazards</strong> that drain HP and drop you back tiles.
                </p>
              </div>
              <div className="rounded-xl bg-slate-900 border border-rose-500/30 p-3.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-rose-300 mb-1">
                  ⚡ Hero Attacks (Attack OR Roll) &amp; 2-Turn Cooldown
                </h3>
                <p className="text-xs leading-relaxed">
                  Every dice roll charges your <strong className="text-violet-300">Power XP</strong> (up to{' '}
                  <strong className="text-white">10 XP max per roll</strong>). On any turn you can{' '}
                  <strong className="text-white">either Roll Dice OR launch 1 Hero Attack (not both)</strong> — attacking
                  deals direct HP damage, knocks your rival down positions, ends your turn, and triggers a{' '}
                  <strong className="text-amber-300">{ATTACK_COOLDOWN_TURNS}-turn cooldown</strong>.
                </p>
              </div>
              <div className="rounded-xl bg-slate-900 border border-red-500/30 p-3.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-red-300 mb-1">
                  💀 Health Collapse (50% Drop)
                </h3>
                <p className="text-xs leading-relaxed">
                  If a hero&apos;s HP drops to 0 from a rival attack or hazard, they suffer a{' '}
                  <strong className="text-white">Health Collapse</strong> — falling back 50% of their board progress
                  (e.g., Tile 60 → Tile 30) and reviving with Second Wind HP & bonus XP.
                </p>
              </div>
            </div>
          )}

          {tab === 'tiles' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300 mb-2">
                  🚀 Boost & Health Tiles
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.values(SELF_POWER_UPS).map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl bg-emerald-950/35 border border-emerald-500/30 p-2.5 flex items-start gap-2.5"
                    >
                      <span className="text-xl shrink-0">{p.icon}</span>
                      <div>
                        <div className="text-xs font-black text-white">
                          {p.name}{' '}
                          <span className="text-emerald-300 font-bold">({p.shortLabel})</span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-0.5">{p.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-fuchsia-300 mb-2">
                  ☢️ Hazard Traps
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.values(HAZARD_POWERS).map((h) => (
                    <div
                      key={h.id}
                      className="rounded-xl bg-fuchsia-950/35 border border-fuchsia-500/30 p-2.5 flex items-start gap-2.5"
                    >
                      <span className="text-xl shrink-0">{h.icon}</span>
                      <div>
                        <div className="text-xs font-black text-white">
                          {h.name}{' '}
                          <span className="text-fuchsia-300 font-bold">({h.shortLabel})</span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-0.5">{h.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'attacks' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.values(ATTACK_POWERS).map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl bg-rose-950/30 border border-rose-500/30 p-2.5 flex items-start gap-2.5"
                >
                  <span className="text-xl shrink-0">{a.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white flex items-center gap-1.5 flex-wrap">
                      <span>{a.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-200">
                        {a.xpCost} XP
                      </span>
                    </div>
                    <div className="text-[10px] font-bold text-slate-400">
                      {HEROES[a.heroId].name} · -{a.damage} HP · -{a.knockback} Tiles
                      {a.skipTurn ? ' · Stun' : ''}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">{a.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
