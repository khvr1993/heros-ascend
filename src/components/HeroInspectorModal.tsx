import React from 'react';
import { Lock, Sparkles, Swords, X, Zap } from 'lucide-react';
import { ATTACK_POWERS, getHeroAttacks, HEROES } from '../game/catalog';
import { getEffectiveAttackDamage } from '../game/engine';
import { AttackSelection, MatchState, PlayerState } from '../game/types';
import { PowerSticker } from './PowerStickers';

interface HeroInspectorModalProps {
  player: PlayerState;
  match: MatchState;
  onSelectAttack: (sel: AttackSelection) => void;
  onClose: () => void;
}

export const HeroInspectorModal: React.FC<HeroInspectorModalProps> = ({
  player,
  match,
  onSelectAttack,
  onClose,
}) => {
  const hero = HEROES[player.heroId];
  const heroMoves = getHeroAttacks(player.heroId);
  const isTurn = match.activeSlot === player.slot;
  const onCooldown = player.attackCooldownTurns > 0;
  const canAttackNow =
    isTurn &&
    !player.isAi &&
    match.phase === 'pre_roll' &&
    !match.hasAttackedThisTurn &&
    !onCooldown &&
    player.frozenTurns === 0;

  const xpPct = Math.max(0, Math.min(100, (player.xp / player.maxXp) * 100));
  const unlockedCount = heroMoves.filter((m) => player.xp >= m.xpCost).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hero-inspector-title"
      data-testid="hero-inspector-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#101725] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={hero.image}
              alt={hero.name}
              referrerPolicy="no-referrer"
              className="h-14 w-14 shrink-0 rounded-xl border-2 object-cover object-top"
              style={{ borderColor: hero.accentHex }}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-400">
                <span>{player.slot === 0 ? 'Player 1' : player.isAi ? 'CPU' : 'Player 2'}</span>
                <span aria-hidden="true">·</span>
                <span>{hero.universe}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-amber-300">Tile {player.position}</span>
              </div>
              <h2
                id="hero-inspector-title"
                className="font-display text-3xl font-extrabold leading-none tracking-wide text-white"
              >
                {hero.name}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                <strong className="text-slate-200">{hero.passiveName}:</strong> {hero.passiveDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Hero Moveset"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5 space-y-5">
          {/* Live Power XP Charge Progress */}
          <div className="rounded-xl border border-amber-400/30 bg-[#141D2E] p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-bold text-amber-300">
                <Zap className="h-3.5 w-3.5" />
                Current Power XP
              </span>
              <span className="font-mono-num font-bold text-white">
                {player.xp} / {player.maxXp} XP · {unlockedCount}/{heroMoves.length} Unlocked
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-sky-400 transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              Every dice roll charges Power XP (higher rolls give more XP!). Use any unlocked attack{' '}
              <strong className="text-slate-200">before rolling</strong> on your turn.
            </p>
          </div>

          {/* Hero XP-Tiered Attack List */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 font-display text-xl font-bold tracking-wide text-red-300">
                <Swords className="h-4 w-4" />
                {hero.name}&apos;s XP Attack Moveset
              </h3>
              <span className="text-[11px] text-slate-400">
                {onCooldown ? (
                  <span className="font-semibold text-amber-300">
                    Cooldown: wait {player.attackCooldownTurns} more turn
                    {player.attackCooldownTurns > 1 ? 's' : ''}
                  </span>
                ) : canAttackNow ? (
                  'Tap an unlocked attack to target rival'
                ) : isTurn && match.hasAttackedThisTurn ? (
                  'Already attacked this turn — tap die to roll!'
                ) : (
                  'Available before rolling on your turn'
                )}
              </span>
            </div>

            <div className="space-y-2">
              {heroMoves.map((move) => {
                const unlocked = player.xp >= move.xpCost;
                const remainingXp = Math.max(0, move.xpCost - player.xp);
                const effDmg = getEffectiveAttackDamage(player, move.id);
                const clickable = unlocked && canAttackNow;

                return (
                  <button
                    key={move.id}
                    type="button"
                    disabled={!clickable}
                    onClick={() => {
                      if (!clickable) return;
                      onSelectAttack({ source: 'hero', attackId: move.id });
                      onClose();
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                      clickable
                        ? 'border-amber-400/60 bg-amber-500/10 hover:border-amber-300 hover:bg-amber-500/18 cursor-pointer'
                        : unlocked
                        ? 'border-emerald-400/35 bg-emerald-950/20 opacity-90 cursor-default'
                        : 'border-white/[0.08] bg-[#0B101A] opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <PowerSticker id={move.sticker} className="h-9 w-9 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white">{move.name}</span>
                        <span
                          className={`font-mono-num flex items-center gap-1 text-[11px] font-bold ${
                            unlocked ? 'text-emerald-300' : 'text-slate-400'
                          }`}
                        >
                          {unlocked ? (
                            <>
                              <Sparkles className="h-3 w-3" />
                              {move.xpCost} XP · READY
                            </>
                          ) : (
                            <>
                              <Lock className="h-3 w-3" />
                              {move.xpCost} XP (Need +{remainingXp})
                            </>
                          )}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-300">
                        <span className="font-mono-num font-bold text-red-300">-{effDmg} HP</span>
                        {move.knockback > 0 && (
                          <span className="font-mono-num text-amber-200"> · -{move.knockback} tiles</span>
                        )}
                        {move.freezeTurns > 0 && (
                          <span className="font-semibold text-cyan-300"> · Skip 1 Turn</span>
                        )}
                        {' — '}
                        <span className="text-slate-400">{move.description}</span>
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bonus Board Attack Cards if any */}
          {player.attacks.length > 0 && (
            <div>
              <h3 className="mb-2 font-display text-lg font-bold tracking-wide text-amber-300">
                Bonus Board Attack Cards (0 XP)
              </h3>
              <div className="space-y-2">
                {player.attacks.map((atkId, idx) => {
                  const atk = ATTACK_POWERS[atkId];
                  if (!atk) return null;
                  const effDmg = getEffectiveAttackDamage(player, atk.id);
                  return (
                    <button
                      key={`${atkId}-${idx}`}
                      type="button"
                      disabled={!canAttackNow}
                      onClick={() => {
                        if (!canAttackNow) return;
                        onSelectAttack({ source: 'vault', vaultIndex: idx, attackId: atk.id });
                        onClose();
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                        canAttackNow
                          ? 'border-red-400/50 bg-red-950/25 hover:border-amber-400 cursor-pointer'
                          : 'border-white/10 bg-[#0B101A] opacity-75 cursor-default'
                      }`}
                    >
                      <PowerSticker id={atk.sticker} className="h-8 w-8 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-white">{atk.name}</span>
                          <span className="font-mono-num text-emerald-300">FREE · 0 XP</span>
                        </div>
                        <div className="font-mono-num text-[11px] text-slate-300">
                          -{effDmg} HP
                          {atk.knockback > 0 ? ` · -${atk.knockback} tiles` : ''}
                          {atk.freezeTurns > 0 ? ' · Skip 1 Turn' : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
