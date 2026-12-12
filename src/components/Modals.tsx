import React, { useState } from 'react';
import {
  ATTACK_POWERS,
  DEFENSE_POWERS,
  HAZARD_EFFECTS,
  HEROES,
  SELF_POWER_UPS,
} from '../game/catalog';
import { MatchState } from '../game/types';
import { PowerSticker } from './PowerStickers';

/* 1. Pause Modal */
interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onOpenCodex?: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onReturnTitle,
  onOpenCodex,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="pause-modal-title"
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
  >
    <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#101622] p-6 shadow-2xl">
      <h2
        id="pause-modal-title"
        className="font-display text-3xl font-extrabold tracking-wide text-white"
      >
        Match Paused
      </h2>
      <p className="mt-1 text-xs text-slate-400">
        Your current board positions, HP, and collected power vaults are preserved.
      </p>
      <div className="mt-5 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="w-full rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 cursor-pointer"
        >
          Resume Match
        </button>
        {onOpenCodex && (
          <button
            type="button"
            onClick={onOpenCodex}
            className="w-full rounded-lg border border-white/15 bg-[#161F30] px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-amber-400/50 cursor-pointer"
          >
            Power Codex & Rules
          </button>
        )}
        <button
          type="button"
          onClick={onRestart}
          className="w-full rounded-lg border border-white/15 bg-[#161F30] px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-white/30 cursor-pointer"
        >
          Restart Match
        </button>
        <button
          type="button"
          onClick={onReturnTitle}
          className="w-full rounded-lg border border-white/10 bg-transparent px-4 py-2.5 text-sm font-semibold text-slate-400 transition-colors hover:text-white cursor-pointer"
        >
          Change Heroes
        </button>
      </div>
    </div>
  </div>
);

/* 2. Victory Modal */
interface VictoryModalProps {
  match: MatchState;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  match,
  onPlayAgain,
  onReturnTitle,
}) => {
  if (match.winnerSlot === null) return null;
  const winner = match.players[match.winnerSlot];
  const loser = match.players[match.winnerSlot === 0 ? 1 : 0];
  const winnerHero = HEROES[winner.heroId];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-amber-400/50 bg-[#101622] shadow-2xl">
        <div className="relative h-56 w-full overflow-hidden bg-[#080B12]">
          <img
            src={winnerHero.image}
            alt={winnerHero.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101622] via-[#101622]/75 to-transparent p-5 pt-14">
            <div className="text-xs font-bold tracking-wider text-amber-400">
              COSMIC SUMMIT CLAIMED · TILE 100
            </div>
            <h2
              id="victory-modal-title"
              className="font-display text-4xl font-extrabold leading-none tracking-wide text-white"
            >
              {winnerHero.name} Wins!
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              {winner.name} defeated {loser.name} (Tile {loser.position}) in {match.turnNumber} turns.
            </p>
          </div>
        </div>

        <div className="p-5">
          {/* Mastery Metrics */}
          <div className="grid grid-cols-3 gap-2 border-b border-white/10 pb-4 text-center">
            <div className="rounded-lg bg-[#161F30] p-2.5">
              <div className="font-mono-num text-xl font-bold text-amber-300">
                {match.turnNumber}
              </div>
              <div className="text-[11px] text-slate-400">Turns</div>
            </div>
            <div className="rounded-lg bg-[#161F30] p-2.5">
              <div className="font-mono-num text-xl font-bold text-red-300">
                {winner.stats.damageDealt}
              </div>
              <div className="text-[11px] text-slate-400">Damage Dealt</div>
            </div>
            <div className="rounded-lg bg-[#161F30] p-2.5">
              <div className="font-mono-num text-xl font-bold text-sky-300">
                {winner.stats.attacksBlocked + winner.stats.powerUpsTriggered}
              </div>
              <div className="text-[11px] text-slate-400">Powers & Blocks</div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onPlayAgain}
              className="flex-1 rounded-lg bg-amber-400 px-4 py-3 text-sm font-extrabold text-slate-950 transition-colors hover:bg-amber-300 cursor-pointer whitespace-nowrap"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="rounded-lg border border-white/15 bg-[#161F30] px-4 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-white/30 cursor-pointer whitespace-nowrap"
            >
              Hero Select
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 3. Inventory Full Swap Modal */
interface InventorySwapModalProps {
  match: MatchState;
  onSwap: (replaceIndex: number | null) => void;
}

export const InventorySwapModal: React.FC<InventorySwapModalProps> = ({ match, onSwap }) => {
  if (match.phase !== 'inventory_full' || !match.pendingPickup) return null;
  const { playerSlot, category, powerId } = match.pendingPickup;
  const player = match.players[playerSlot];
  const newCard =
    category === 'attack' ? ATTACK_POWERS[powerId] : DEFENSE_POWERS[powerId];
  if (!newCard) return null;

  const existingIds = category === 'attack' ? player.attacks : player.defenses;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vault-swap-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-amber-400/45 bg-[#101622] p-5 shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 pb-3.5">
          <PowerSticker id={newCard.sticker} className="h-11 w-11 shrink-0" />
          <div>
            <div className="text-xs font-semibold text-amber-300">
              {category === 'attack' ? 'Attack' : 'Defense'} Vault Full (3/3)
            </div>
            <h2
              id="vault-swap-title"
              className="font-display text-2xl font-extrabold text-white"
            >
              Found {newCard.name}
            </h2>
            <p className="text-xs text-slate-300">{newCard.description}</p>
          </div>
        </div>

        <div className="mt-3.5 space-y-2">
          <div className="text-xs text-slate-400">
            Select an existing card to replace, or keep your current vault:
          </div>
          {existingIds.map((id, idx) => {
            const existing =
              category === 'attack' ? ATTACK_POWERS[id] : DEFENSE_POWERS[id];
            if (!existing) return null;
            return (
              <button
                key={`${id}-${idx}`}
                type="button"
                onClick={() => onSwap(idx)}
                className="flex w-full items-center gap-3 rounded-lg border border-white/15 bg-[#161F30] p-2.5 text-left transition-colors hover:border-amber-400 cursor-pointer"
              >
                <PowerSticker id={existing.sticker} className="h-8 w-8 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-100">{existing.name}</div>
                  <div className="truncate text-[11px] text-slate-400">
                    {existing.description}
                  </div>
                </div>
                <span className="text-xs font-semibold text-amber-300">Replace</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => onSwap(null)}
            className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            Discard New Card
          </button>
        </div>
      </div>
    </div>
  );
};

/* 4. Power Codex & Rules Modal */
interface CodexModalProps {
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<'attacks' | 'defenses' | 'boosts' | 'rules'>('rules');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="codex-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-white/15 bg-[#101622] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 id="codex-title" className="font-display text-3xl font-extrabold text-white">
              Power Codex & Rules
            </h2>
            <p className="text-xs text-slate-400">
              Attacks, Reactive Defenses, Self-Power-Ups, Hazards & Tactical Moves
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Power Codex"
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 border-b border-white/10 bg-[#0C111C] px-5 py-2.5">
          {(
            [
              ['rules', 'Rules & Moves'],
              ['attacks', 'Attacks (6)'],
              ['defenses', 'Defenses (5)'],
              ['boosts', 'Boosts & Hazards'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === key
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto p-5 text-sm text-slate-300">
          {tab === 'rules' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-xl font-bold text-amber-300">
                  1. Objective & Health Collapse
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Be the first hero to reach <strong>Tile 100</strong>. Both heroes start with{' '}
                  <strong>100 HP</strong>. If your HP ever hits <strong>0 or below</strong>, you
                  suffer a <strong>Health Collapse</strong>: you immediately drop back by{' '}
                  <strong>50% of your current tile progress</strong> (e.g., Tile 50 → Tile 25) and
                  recover with Second Wind HP (60 HP, or 75 HP for Goku).
                </p>
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-amber-300">
                  2. Roll-to-Charge Power XP, Pre-Roll Attacks &amp; Auto-Defense
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Every dice roll charges your hero&apos;s <strong>Power XP</strong> (higher rolls give
                  more XP!). Tap any hero on the board panel to see their 4 unlockable attacks.
                  Attacks are always used <strong>before rolling the dice</strong> on your turn—preview
                  the exact tile your rival will land on first so you don&apos;t hand them a boost!
                  When attacked, your <strong>best Defense card triggers automatically</strong>.
                </p>
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-amber-300">
                  3. Three Tactical Move Stances + Hero Clash
                </h3>
                <ul className="mt-1.5 space-y-1.5 text-xs text-slate-300">
                  <li>
                    <strong className="text-slate-100">Standard Roll (1–6):</strong> Balanced
                    movement with zero HP cost.
                  </li>
                  <li>
                    <strong className="text-amber-300">Power Dash (Roll +2, -10 HP):</strong> Spend
                    10 HP to sprint further toward a key boost or Tile 100.
                  </li>
                  <li>
                    <strong className="text-sky-300">Precision Step (1–3):</strong> Controlled short
                    step to snipe a power tile right ahead of you.
                  </li>
                  <li>
                    <strong className="text-red-300">Hero Clash:</strong> Landing on the exact same
                    tile as your rival deals 10 HP bump damage and knocks them back 2 tiles!
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'attacks' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {Object.values(ATTACK_POWERS).map((atk) => (
                <div
                  key={atk.id}
                  className="flex items-start gap-3 rounded-lg border border-red-500/25 bg-[#151824] p-3"
                >
                  <PowerSticker id={atk.sticker} className="h-9 w-9 shrink-0" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-white">{atk.name}</span>
                      <span className="font-mono-num text-[11px] font-bold text-amber-300">
                        {atk.xpCost > 0 ? `${atk.xpCost} XP` : 'FREE CARD'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{atk.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'defenses' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {Object.values(DEFENSE_POWERS).map((def) => (
                <div
                  key={def.id}
                  className="flex items-start gap-3 rounded-lg border border-sky-500/25 bg-[#111A28] p-3"
                >
                  <PowerSticker id={def.sticker} className="h-9 w-9 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">{def.name}</div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{def.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'boosts' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {Object.values(SELF_POWER_UPS).map((boost) => (
                  <div
                    key={boost.id}
                    className="flex items-start gap-3 rounded-lg border border-emerald-500/25 bg-[#0F1E1C] p-3"
                  >
                    <PowerSticker id={boost.sticker} className="h-9 w-9 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-emerald-200">{boost.name}</div>
                      <p className="mt-0.5 text-[11px] text-slate-400">{boost.description}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {Object.values(HAZARD_EFFECTS).map((haz) => (
                  <div
                    key={haz.id}
                    className="flex items-start gap-3 rounded-lg border border-fuchsia-500/25 bg-[#1C1226] p-3"
                  >
                    <PowerSticker id={haz.sticker} className="h-9 w-9 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-fuchsia-200">{haz.name}</div>
                      <p className="mt-0.5 text-[11px] text-slate-400">{haz.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
