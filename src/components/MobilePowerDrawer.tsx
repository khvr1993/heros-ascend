import React from 'react';
import { Lock, Shield, Swords, X, Zap } from 'lucide-react';
import {
  ATTACK_POWERS,
  DEFENSE_POWERS,
  getHeroAttacks,
  HEROES,
  MAX_DEFENSE_SLOTS,
} from '../game/catalog';
import { getEffectiveAttackDamage, previewAttackOutcome } from '../game/engine';
import { AttackSelection, MatchState, PlayerState } from '../game/types';
import { PowerSticker } from './PowerStickers';

interface MobilePowerDrawerProps {
  player: PlayerState;
  match: MatchState;
  tab: 'attacks' | 'defenses';
  selectedAttack: AttackSelection | null;
  onChangeTab: (tab: 'attacks' | 'defenses') => void;
  onSelectAttack: (sel: AttackSelection | null) => void;
  onLaunchAttack: (sel: AttackSelection) => void;
  onClose: () => void;
}

export const MobilePowerDrawer: React.FC<MobilePowerDrawerProps> = ({
  player,
  match,
  tab,
  selectedAttack,
  onChangeTab,
  onSelectAttack,
  onLaunchAttack,
  onClose,
}) => {
  const hero = HEROES[player.heroId];
  const heroMoves = getHeroAttacks(player.heroId);
  const isTurn = match.activeSlot === player.slot && match.phase !== 'victory';
  const onCooldown = player.attackCooldownTurns > 0;
  const canAttackNow =
    isTurn &&
    !player.isAi &&
    match.phase === 'pre_roll' &&
    !match.hasAttackedThisTurn &&
    !onCooldown &&
    player.frozenTurns === 0;

  const preview =
    canAttackNow && selectedAttack
      ? previewAttackOutcome(match, player.slot, selectedAttack)
      : null;

  const isSelectedHeroMove = (id: string) =>
    selectedAttack?.source === 'hero' && selectedAttack.attackId === id;
  const isSelectedVaultMove = (idx: number, id: string) =>
    selectedAttack?.source === 'vault' &&
    selectedAttack.vaultIndex === idx &&
    selectedAttack.attackId === id;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-power-drawer-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-[2px] lg:hidden"
    >
      <div
        data-testid="mobile-power-drawer"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[78vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border-t border-white/15 bg-[#101724] shadow-2xl"
      >
        {/* Drag Handle */}
        <div className="flex justify-center pt-2.5 pb-1">
          <div className="h-1.5 w-10 rounded-full bg-slate-700" aria-hidden="true" />
        </div>

        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={hero.image}
              alt={hero.name}
              referrerPolicy="no-referrer"
              className="h-10 w-10 shrink-0 rounded-lg border border-white/20 object-cover object-top"
            />
            <div className="min-w-0">
              <h2
                id="mobile-power-drawer-title"
                className="font-display truncate text-xl font-extrabold leading-none tracking-wide text-white"
              >
                {hero.name} · Power Vault
              </h2>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                <span className="font-mono-num flex items-center gap-0.5 font-bold text-amber-300">
                  <Zap className="h-3 w-3" />
                  {player.xp}/{player.maxXp} XP
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-slate-300">
                  {player.hp}/{player.maxHp} HP
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close power drawer"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-[#161F30] text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented Tab Switch */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#0C121D] p-2 border-b border-white/[0.06]">
          <button
            type="button"
            onClick={() => onChangeTab('attacks')}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tab === 'attacks'
                ? 'bg-red-500/20 text-red-200 border border-red-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            Attacks ({heroMoves.filter((m) => player.xp >= m.xpCost).length + player.attacks.length} Ready)
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('defenses')}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tab === 'defenses'
                ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            Auto-Defenses ({player.defenses.length}/{MAX_DEFENSE_SLOTS})
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-2 overflow-y-auto p-3.5">
          {tab === 'attacks' ? (
            <>
              <p className="text-[11px] text-slate-400">
                {onCooldown ? (
                  <span className="font-semibold text-amber-300">
                    Attack cooldown: wait {player.attackCooldownTurns} more turn
                    {player.attackCooldownTurns > 1 ? 's' : ''} before your next attack.
                  </span>
                ) : canAttackNow ? (
                  'Select any unlocked attack before rolling your dice:'
                ) : isTurn && match.hasAttackedThisTurn ? (
                  'Already attacked this turn — close drawer and tap your 3D die!'
                ) : (
                  'Attacks can be fired before rolling on your turn.'
                )}
              </p>

              {/* Hero XP Attacks */}
              {heroMoves.map((move) => {
                const unlocked = player.xp >= move.xpCost;
                const selected = isSelectedHeroMove(move.id);
                const effDmg = getEffectiveAttackDamage(player, move.id);
                const clickable = unlocked && canAttackNow;
                const needed = Math.max(0, move.xpCost - player.xp);

                return (
                  <button
                    key={move.id}
                    type="button"
                    disabled={!clickable}
                    onClick={() =>
                      clickable &&
                      onSelectAttack(
                        selected ? null : { source: 'hero', attackId: move.id }
                      )
                    }
                    className={`flex min-h-[54px] w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-all ${
                      selected
                        ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50 cursor-pointer'
                        : clickable
                        ? 'border-red-500/45 bg-red-950/25 active:scale-[0.99] cursor-pointer'
                        : unlocked
                        ? 'border-emerald-400/25 bg-emerald-950/15 opacity-80 cursor-default'
                        : 'border-white/[0.06] bg-[#0B101A] opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <PowerSticker id={move.sticker} className="h-8 w-8 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-slate-100">
                          {move.name}
                        </span>
                        <span
                          className={`font-mono-num shrink-0 text-[11px] font-bold ${
                            unlocked ? 'text-emerald-300' : 'text-slate-500'
                          }`}
                        >
                          {unlocked ? (
                            `${move.xpCost} XP`
                          ) : (
                            <span className="inline-flex items-center gap-0.5">
                              <Lock className="h-3 w-3" />+{needed} XP
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="font-mono-num mt-0.5 text-[11px] text-slate-400">
                        -{effDmg} HP
                        {move.knockback > 0 ? ` · -${move.knockback} tiles` : ''}
                        {move.freezeTurns > 0 ? ' · Skip 1 Turn' : ''}
                      </div>
                    </div>
                  </button>
                );
              })}

              {/* Bonus Board Attack Cards */}
              {player.attacks.map((atkId, idx) => {
                const atk = ATTACK_POWERS[atkId];
                if (!atk) return null;
                const selected = isSelectedVaultMove(idx, atk.id);
                const effDmg = getEffectiveAttackDamage(player, atk.id);

                return (
                  <button
                    key={`${atkId}-${idx}`}
                    type="button"
                    disabled={!canAttackNow}
                    onClick={() =>
                      canAttackNow &&
                      onSelectAttack(
                        selected
                          ? null
                          : { source: 'vault', vaultIndex: idx, attackId: atk.id }
                      )
                    }
                    className={`flex min-h-[54px] w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-all ${
                      selected
                        ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50 cursor-pointer'
                        : canAttackNow
                        ? 'border-amber-400/40 bg-amber-950/20 active:scale-[0.99] cursor-pointer'
                        : 'border-white/10 bg-[#0B101A] opacity-65 cursor-default'
                    }`}
                  >
                    <PowerSticker id={atk.sticker} className="h-8 w-8 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-amber-100">
                          {atk.name}
                        </span>
                        <span className="font-mono-num shrink-0 text-[11px] font-bold text-emerald-300">
                          FREE CARD
                        </span>
                      </div>
                      <div className="font-mono-num mt-0.5 text-[11px] text-slate-400">
                        -{effDmg} HP
                        {atk.knockback > 0 ? ` · -${atk.knockback} tiles` : ''}
                        {atk.freezeTurns > 0 ? ' · Skip 1 Turn' : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </>
          ) : (
            <>
              <p className="text-[11px] text-slate-400">
                Your strongest equipped defense triggers automatically whenever your rival attacks.
              </p>
              {player.defenses.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 py-6 text-center text-xs text-slate-500">
                  No auto-defenses equipped yet. Land on rare blue shield tiles to collect them.
                </div>
              ) : (
                player.defenses.map((defId, idx) => {
                  const def = DEFENSE_POWERS[defId];
                  if (!def) return null;
                  return (
                    <div
                      key={`${defId}-${idx}`}
                      className="flex items-center gap-3 rounded-xl border border-sky-400/35 bg-sky-950/20 px-3 py-2.5"
                    >
                      <PowerSticker id={def.sticker} className="h-8 w-8 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-100">{def.name}</div>
                        <div className="text-[11px] text-sky-300/90">{def.description}</div>
                      </div>
                    </div>
                  );
                })
              )}
            </>
          )}
        </div>

        {/* Sticky Live Attack Confirmation Footer inside Mobile Drawer */}
        {tab === 'attacks' && preview && selectedAttack && (
          <div className="border-t border-amber-400/40 bg-[#171622] p-3.5 space-y-2.5">
            <div className="text-xs leading-snug">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-white">{preview.attack.name}</span>
                <span className="font-mono-num font-bold text-red-300">
                  -{preview.effectiveDamage} HP
                </span>
                {preview.attack.knockback > 0 && (
                  <span className="font-mono-num text-slate-300">
                    Tile {preview.currentTargetPos} → {preview.projectedTargetPos}
                  </span>
                )}
              </div>
              {preview.landingWarning ? (
                <p className="mt-1 font-semibold text-amber-300">{preview.landingWarning}</p>
              ) : preview.landingAdvantage ? (
                <p className="mt-1 font-semibold text-emerald-300">{preview.landingAdvantage}</p>
              ) : (
                <p className="mt-1 text-slate-400">
                  Clean strike on Tile {preview.projectedTargetPos}
                  {preview.defenderDefenseCount > 0
                    ? ` · Rival has ${preview.defenderDefenseCount} auto-defense`
                    : ''}
                </p>
              )}
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <button
                type="button"
                data-testid="mobile-launch-attack-btn"
                onClick={() => {
                  onLaunchAttack(selectedAttack);
                  onClose();
                }}
                className="h-11 rounded-xl bg-red-500 px-4 text-sm font-extrabold text-white transition-colors hover:bg-red-400 active:scale-[0.98] cursor-pointer"
              >
                Launch {preview.attack.name}
              </button>
              <button
                type="button"
                onClick={() => onSelectAttack(null)}
                className="h-11 rounded-xl border border-white/15 px-3.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
