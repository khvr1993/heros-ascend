import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  ATTACK_COOLDOWN_TURNS,
  ATTACK_POWERS,
  HAZARD_POWERS,
  HEROES,
  MAX_ROLL_XP,
  SELF_POWER_UPS,
  WIN_TILE,
} from '../game/catalog';
import { getHeroAvatar } from '../game/heroAssets';
import { getEffectiveAttackDamage } from '../game/engine';
import { GameMode, MatchState } from '../game/types';
import { useDialogFocusTrap } from '../hooks/useDialogFocusTrap';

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
  const isOpen = match.phase === 'victory' && match.winnerIndex !== null;
  const dialogRef = useRef<HTMLDivElement>(null);
  const rematchBtnRef = useRef<HTMLButtonElement>(null);

  useDialogFocusTrap({
    open: isOpen,
    containerRef: dialogRef,
    initialFocusRef: rematchBtnRef,
    // The match is over, so Escape must not reach the global shortcut and stack the Pause modal.
    onClose: () => {},
    restoreFocus: true,
  });

  if (!isOpen || match.winnerIndex === null) return null;
  const winner = match.players[match.winnerIndex];
  const hero = HEROES[winner.heroId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
      data-testid="victory-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-modal-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-slate-900 via-[#0d162d] to-slate-950 p-6 text-center shadow-[0_24px_80px_rgba(251,191,36,0.3)] focus:outline-none"
      >
        <div className="text-5xl mb-2 animate-bounce">🏆</div>
        <div className="inline-block px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-black uppercase tracking-widest">
          Champion of Tile {WIN_TILE}
        </div>

        <div className="mt-4 flex justify-center">
          <div className="relative">
            <img
              src={getHeroAvatar(winner.heroId)}
              alt={hero.name}
              draggable={false}
              className="w-28 h-28 rounded-2xl object-cover border-4 border-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.55)]"
            />
            <span className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-black">
              {winner.isAI ? 'AI' : `P${winner.index + 1}`}
            </span>
          </div>
        </div>

        <h2 id="victory-modal-title" className="font-display text-3xl font-black text-white mt-4">
          {hero.name} Wins!
        </h2>
        <p className="text-sm text-slate-300 mt-1">
          Conquered the 100-tile arena in <span className="text-amber-300 font-bold">{match.turnNumber}</span> turns.
        </p>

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

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <button
            ref={rematchBtnRef}
            type="button"
            onClick={onRematch}
            data-testid="victory-rematch-btn"
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm cursor-pointer transition-all shadow-[0_6px_22px_rgba(245,158,11,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Rematch
          </button>
          <button
            type="button"
            onClick={onBackToTitle}
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#111826] hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold text-sm cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Hero Select
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. PAUSE MODAL                                                             */
/* -------------------------------------------------------------------------- */

interface PauseModalProps {
  open: boolean;
  turnNumber: number;
  activeHeroName: string;
  gameMode: GameMode;
  flipP2Tabletop: boolean;
  onResume: () => void;
  onToggleFlipP2: () => void;
  onRestart: () => void;
  onBackToTitle: () => void;
  onEndGame: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  open,
  turnNumber,
  activeHeroName,
  gameMode,
  flipP2Tabletop,
  onResume,
  onToggleFlipP2,
  onRestart,
  onBackToTitle,
  onEndGame,
}) => {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const resumeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) setConfirmEnd(false);
  }, [open]);

  useDialogFocusTrap({
    open,
    containerRef: dialogRef,
    initialFocusRef: resumeBtnRef,
    onClose: onResume,
    restoreFocus: true,
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
      onClick={onResume}
      data-testid="pause-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-sm rounded-xl border border-white/15 bg-[#111826] p-5 shadow-2xl space-y-3 focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 id="pause-modal-title" className="font-display text-2xl font-extrabold tracking-wide text-white">
              GAME PAUSED
            </h2>
            <p className="font-mono-num text-xs text-slate-400">
              Turn {turnNumber} · {activeHeroName}&apos;s turn
            </p>
          </div>
          <button
            type="button"
            onClick={onResume}
            aria-label="Close pause menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#172030] text-slate-300 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2 pt-1">
          <button
            ref={resumeBtnRef}
            type="button"
            onClick={onResume}
            data-testid="pause-resume-btn"
            className="w-full min-h-[46px] rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Resume Battle
          </button>

          {gameMode === 'pvp' && (
            <button
              type="button"
              onClick={onToggleFlipP2}
              className="w-full min-h-[44px] rounded-lg border border-white/12 bg-[#161F30] hover:border-amber-400/50 text-slate-200 font-semibold text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              Flip P2 Tabletop Panel: {flipP2Tabletop ? 'ON' : 'OFF'}
            </button>
          )}

          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[44px] rounded-lg border border-white/12 bg-[#161F30] hover:border-amber-400/50 text-amber-200 font-semibold text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Restart Match
          </button>

          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full min-h-[44px] rounded-lg border border-white/12 bg-[#0D131F] hover:border-white/25 text-slate-300 font-semibold text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Hero Select (Progress Saved)
          </button>

          {confirmEnd ? (
            <div className="space-y-2 rounded-lg border border-rose-400/40 bg-rose-950/40 p-3">
              <p className="text-center text-xs font-semibold text-rose-200">
                End this match? Saved progress will be deleted.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmEnd(false)}
                  data-testid="pause-end-game-cancel-btn"
                  className="flex-1 min-h-[44px] rounded-lg border border-white/12 bg-[#161F30] hover:border-white/25 text-slate-200 font-semibold text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onEndGame}
                  data-testid="pause-end-game-confirm-btn"
                  className="flex-1 min-h-[44px] rounded-lg border border-rose-400/40 bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 font-semibold text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                >
                  End Game
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmEnd(true)}
              data-testid="pause-end-game-btn"
              className="w-full min-h-[44px] rounded-lg border border-rose-400/40 bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 font-semibold text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              End Game
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. RULES & TILES CODEX MODAL                                               */
/* -------------------------------------------------------------------------- */

interface CodexModalProps {
  open: boolean;
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<'rules' | 'tiles' | 'attacks'>('rules');
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useDialogFocusTrap({
    open,
    containerRef: dialogRef,
    initialFocusRef: closeBtnRef,
    onClose,
    restoreFocus: true,
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
      data-testid="codex-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="codex-modal-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl border border-slate-700/80 bg-[#0C111C] shadow-2xl overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between bg-[#111826]">
          <div>
            <h2 id="codex-modal-title" className="text-lg font-extrabold text-white">
              Hero Ascent Codex
            </h2>
            <p className="text-xs text-slate-400">
              Board tiles, Health Collapse, and Hero XP Attacks
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close Codex"
            data-testid="close-codex-btn"
            className="w-10 h-10 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700/80 text-slate-200 font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            ✕
          </button>
        </div>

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
                  🚀 Board Tiles: Boosts, Health &amp; Hazards
                </h3>
                <p className="text-xs leading-relaxed">
                  Special board tiles only grant <strong className="text-emerald-200">Health &amp; Position Boosts</strong> (like
                  +20 Hyper Warps, +15 Quantum Leaps, +10 Bifrost Warps, +35 HP Senzu Beans, +25 HP Vitality Wells, and +20 HP Med-Bays &amp; Storm Surges) or trigger{' '}
                  <strong className="text-fuchsia-200">Hazards</strong> that drain HP and drop you back tiles.
                </p>
              </div>
              <div className="rounded-xl bg-slate-900 border border-rose-500/30 p-3.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-rose-300 mb-1">
                  ⚡ Hero Attacks (Attack OR Roll) &amp; {ATTACK_COOLDOWN_TURNS}-Turn Cooldown
                </h3>
                <p className="text-xs leading-relaxed">
                  Every dice roll charges your <strong className="text-violet-300">Power XP</strong> (up to{' '}
                  <strong className="text-white">{MAX_ROLL_XP} XP max per roll</strong>). On any turn you can{' '}
                  <strong className="text-white">either Roll Dice OR launch 1 Hero Attack (not both)</strong> — attacking
                  deals direct HP damage, knocks your rival down positions, ends your turn, and triggers a{' '}
                  <strong className="text-amber-300">{ATTACK_COOLDOWN_TURNS}-turn cooldown</strong>. Attacks also{' '}
                  <strong className="text-emerald-300">drain the damage dealt back to you as HP</strong> (lifesteal, capped at max HP).
                </p>
              </div>
              <div className="rounded-xl bg-slate-900 border border-red-500/30 p-3.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-red-300 mb-1">
                  💀 Health Collapse (20-Tile Drop)
                </h3>
                <p className="text-xs leading-relaxed">
                  If a hero&apos;s HP drops to 0 from a rival attack or hazard, they suffer a{' '}
                  <strong className="text-white">Health Collapse</strong> — dropping back 20 tiles
                  (e.g., Tile 60 → Tile 40, never below Tile 1) and reviving with Second Wind HP &amp; bonus XP.
                </p>
              </div>
            </div>
          )}

          {tab === 'tiles' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300 mb-2">
                  🚀 Boost &amp; Health Tiles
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
                      {HEROES[a.heroId].name} · -{getEffectiveAttackDamage(a, a.heroId)} HP · -{a.knockback} Tiles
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
