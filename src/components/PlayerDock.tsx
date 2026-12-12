import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info, Lock, Shield, Swords, Zap } from 'lucide-react';
import {
  ATTACK_POWERS,
  DEFENSE_POWERS,
  getHeroAttacks,
  HEROES,
  MAX_DEFENSE_SLOTS,
} from '../game/catalog';
import { countReadyAttacks, getEffectiveAttackDamage } from '../game/engine';
import { AttackSelection, MatchState, MoveStance, PlayerState } from '../game/types';
import { Dice3D } from './Dice3D';
import { PowerSticker } from './PowerStickers';

interface PlayerDockProps {
  player: PlayerState;
  match: MatchState;
  diceValue: number;
  diceRolling: boolean;
  rollCount: number;
  stance: MoveStance;
  selectedAttack: AttackSelection | null;
  flippedForTabletop?: boolean;
  onSelectStance: (stance: MoveStance) => void;
  onTapDice: () => void;
  onSelectAttack: (sel: AttackSelection | null) => void;
  onHoverAttack: (sel: AttackSelection | null) => void;
  onUseSignature: () => void;
  onInspectHero: (slot: 0 | 1) => void;
}

const COMPACT_STANCES: { id: MoveStance; label: string; sub: string }[] = [
  { id: 'standard', label: 'Std', sub: '1–6' },
  { id: 'power_dash', label: 'Dash', sub: '+2' },
  { id: 'precision', label: 'Step', sub: '1–3' },
];

export const PlayerDock: React.FC<PlayerDockProps> = ({
  player,
  match,
  diceValue,
  diceRolling,
  rollCount,
  stance,
  selectedAttack,
  flippedForTabletop = false,
  onSelectStance,
  onTapDice,
  onSelectAttack,
  onHoverAttack,
  onUseSignature,
  onInspectHero,
}) => {
  // Collapsed by default per user preference!
  const [attacksOpen, setAttacksOpen] = useState(false);
  const [defensesOpen, setDefensesOpen] = useState(false);

  const hero = HEROES[player.heroId];
  const heroMoves = getHeroAttacks(player.heroId);
  const isP2 = player.slot === 1;
  const isTurn = match.activeSlot === player.slot && match.phase !== 'victory';

  const canTapDice = isTurn && !player.isAi && match.phase === 'pre_roll' && !diceRolling;
  const canAttackNow =
    isTurn &&
    !player.isAi &&
    match.phase === 'pre_roll' &&
    !match.hasAttackedThisTurn &&
    player.frozenTurns === 0;
  const canUseSignature =
    isTurn &&
    !player.isAi &&
    match.phase === 'pre_roll' &&
    !player.signatureUsed &&
    player.frozenTurns === 0;

  const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  const hpStateLabel =
    player.hp <= 25 ? 'CRITICAL' : player.hp <= 55 ? 'WOUNDED' : 'STABLE';
  const hpBarColor =
    player.hp <= 25 ? 'bg-red-500' : player.hp <= 55 ? 'bg-amber-400' : 'bg-emerald-400';

  const xpPct = Math.max(0, Math.min(100, (player.xp / player.maxXp) * 100));
  const readyAttacks = countReadyAttacks(player);
  const nextLockedMove = heroMoves.find((m) => player.xp < m.xpCost);

  const turnStatusHint = !isTurn
    ? 'Waiting for turn'
    : player.isAi
    ? 'AI taking turn...'
    : match.phase === 'animating'
    ? 'Moving hero...'
    : player.frozenTurns > 0
    ? 'Tap die to thaw'
    : readyAttacks > 0 && !match.hasAttackedThisTurn
    ? 'Attack first or tap die'
    : 'Tap die to roll';

  const isSelectedHeroMove = (id: string) =>
    selectedAttack?.source === 'hero' && selectedAttack.attackId === id;
  const isSelectedVaultMove = (idx: number, id: string) =>
    selectedAttack?.source === 'vault' &&
    selectedAttack.vaultIndex === idx &&
    selectedAttack.attackId === id;

  // Diagonal Personal Dice Station:
  // - Player 1 (slot 0): BOTTOM of dock, 3D Die on the LEFT (bottom-left corner)
  // - Player 2 (slot 1): TOP of dock, 3D Die on the RIGHT (top-right corner)
  const diceStation = (
    <div
      data-testid={`dice-station-p${player.slot + 1}`}
      className={`rounded-xl border p-2.5 transition-colors ${
        isTurn
          ? isP2
            ? 'border-sky-400/50 bg-[#101C2C]'
            : 'border-amber-400/50 bg-[#181924]'
          : 'border-white/[0.08] bg-[#0B101A]'
      }`}
    >
      <div
        className={`flex items-center gap-3 ${
          isP2 ? 'flex-row-reverse text-right' : 'flex-row text-left'
        }`}
      >
        <Dice3D
          value={diceValue}
          rolling={isTurn && diceRolling}
          rollCount={rollCount}
          interactive
          disabled={!canTapDice}
          accentColor={isP2 ? 'sky' : 'amber'}
          ariaLabel={
            canTapDice
              ? `Tap dice to roll for ${hero.name} (${stance.replace('_', ' ')})`
              : `${hero.name} dice showing ${diceValue}`
          }
          onRoll={onTapDice}
        />

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-col">
            <span
              className={`text-xs font-bold leading-tight ${
                canTapDice
                  ? isP2
                    ? 'text-sky-300'
                    : 'text-amber-300'
                  : 'text-slate-300'
              }`}
            >
              {turnStatusHint}
            </span>
            <span className="text-[11px] text-slate-400">
              {canTapDice
                ? 'Rolls charge Power XP'
                : `${hero.name}'s 3D Die`}
            </span>
          </div>

          <div
            className="grid grid-cols-3 gap-1"
            role="group"
            aria-label={`${hero.name} movement stance`}
          >
            {COMPACT_STANCES.map((s) => {
              const disabled =
                !canTapDice || (s.id === 'power_dash' && player.hp <= 15);
              const active = isTurn && stance === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectStance(s.id)}
                  className={`flex flex-col items-center justify-center rounded-md border py-1 text-[10px] leading-tight transition-colors whitespace-nowrap ${
                    active
                      ? isP2
                        ? 'border-sky-400 bg-sky-400 text-slate-950 font-extrabold cursor-pointer'
                        : 'border-amber-400 bg-amber-400 text-slate-950 font-extrabold cursor-pointer'
                      : disabled
                      ? 'border-white/[0.06] bg-slate-900/50 text-slate-600 cursor-not-allowed'
                      : 'border-white/12 bg-[#131C2B] text-slate-200 hover:border-white/30 cursor-pointer'
                  }`}
                >
                  <span className="font-bold">{s.label}</span>
                  <span className="font-mono-num text-[9px] opacity-80">{s.sub}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <aside
      data-testid={`dock-p${player.slot + 1}`}
      aria-label={`${player.name} status and powers`}
      className={`flex flex-col gap-3 rounded-xl border p-3.5 transition-all duration-300 ${
        flippedForTabletop ? 'rotate-180' : ''
      } ${
        isTurn
          ? isP2
            ? 'border-sky-400/70 bg-[#131A28] shadow-[0_0_28px_rgba(56,189,248,0.14)]'
            : 'border-amber-400/70 bg-[#131A28] shadow-[0_0_28px_rgba(245,158,11,0.14)]'
          : 'border-white/[0.08] bg-[#0F1521]/90'
      }`}
    >
      {/* Player 2 Personal Dice Station sits at the TOP (diagonal top-right) */}
      {isP2 && diceStation}

      {/* Clickable Hero Portrait Header -> Opens Hero Attack & XP Inspector */}
      <button
        type="button"
        data-testid={`inspect-hero-p${player.slot + 1}`}
        onClick={() => onInspectHero(player.slot)}
        aria-label={`Inspect ${hero.name} attacks and XP (${player.xp} of ${player.maxXp} XP)`}
        className="group flex w-full items-center gap-3 rounded-lg p-1 -m-1 text-left transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
      >
        <div
          className="relative h-13 w-13 shrink-0 overflow-hidden rounded-lg border-2 bg-[#090D14] transition-transform duration-150 group-hover:scale-105"
          style={{ borderColor: isTurn ? hero.accentHex : 'rgba(148,163,184,0.28)' }}
        >
          <img
            src={hero.image}
            alt={hero.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top"
          />
          {player.frozenTurns > 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-cyan-500/45 text-[9px] font-bold tracking-wider text-white">
              STUN
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display truncate text-xl font-bold leading-none tracking-wide text-white group-hover:text-amber-300 transition-colors">
              {hero.name}
            </h2>
            <span
              className="font-mono-num shrink-0 text-xs font-bold whitespace-nowrap"
              style={{ color: isP2 ? '#38BDF8' : '#F59E0B' }}
            >
              TILE {player.position}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <span className="truncate">
              {player.slot === 0 ? 'Player 1' : player.isAi ? 'CPU' : 'Player 2'}
              {isTurn ? (
                <span className="font-semibold text-amber-300"> · Your Turn</span>
              ) : null}
            </span>
            <span className="flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-slate-400 group-hover:text-amber-300 whitespace-nowrap">
              <Info className="h-3 w-3" />
              Moves
            </span>
          </div>
        </div>
      </button>

      {/* Vitality + Power XP Bars */}
      <div className="space-y-2.5">
        {/* Vitality HP Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-400">
              VITALITY ·{' '}
              <strong
                className={
                  player.hp <= 25
                    ? 'text-red-400'
                    : player.hp <= 55
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }
              >
                {hpStateLabel}
              </strong>
            </span>
            <span className="font-mono-num font-bold text-slate-100">
              {player.hp}
              <span className="text-slate-500">/{player.maxHp} HP</span>
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className={`h-full rounded-full transition-all duration-300 ${hpBarColor}`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>

        {/* Power XP Charge Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 font-semibold text-amber-300">
              <Zap className="h-3 w-3" />
              POWER XP
            </span>
            <span
              data-testid={`xp-readout-p${player.slot + 1}`}
              className="font-mono-num font-bold text-white"
            >
              {player.xp}
              <span className="text-slate-500">/{player.maxXp}</span>
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-sky-400 transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>
              {readyAttacks > 0 ? (
                <strong className="text-emerald-300">
                  {readyAttacks} Attack{readyAttacks > 1 ? 's' : ''} Unlocked
                </strong>
              ) : (
                'Roll dice to unlock attacks'
              )}
            </span>
            {nextLockedMove && (
              <span className="font-mono-num text-slate-500">
                Next: {nextLockedMove.xpCost} XP
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Attacks Accordion (Collapsed by default!) */}
      <div className="rounded-lg border border-white/[0.08] bg-[#0B101A]/90 overflow-hidden">
        <button
          type="button"
          data-testid={`toggle-attacks-p${player.slot + 1}`}
          aria-expanded={attacksOpen}
          onClick={() => setAttacksOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3 py-2 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
        >
          <span className="flex items-center gap-1.5 text-xs font-bold text-red-300">
            <Swords className="h-3.5 w-3.5" />
            Attacks
          </span>
          <span className="flex items-center gap-2">
            <span
              className={`font-mono-num text-[11px] font-bold ${
                readyAttacks > 0 ? 'text-amber-300' : 'text-slate-500'
              }`}
            >
              {readyAttacks} Ready
            </span>
            {attacksOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            )}
          </span>
        </button>

        {attacksOpen && (
          <div className="space-y-1.5 border-t border-white/[0.06] p-2">
            <div className="px-1 text-[10px] text-slate-400">
              {canAttackNow
                ? 'Tap an unlocked attack BEFORE rolling dice:'
                : isTurn && match.hasAttackedThisTurn
                ? 'Attacked this turn — tap your 3D die to roll!'
                : 'Use unlocked attacks before rolling on your turn.'}
            </div>

            {/* Hero XP-Tiered Moveset */}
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
                  onMouseEnter={() =>
                    clickable && onHoverAttack({ source: 'hero', attackId: move.id })
                  }
                  onMouseLeave={() => onHoverAttack(null)}
                  onClick={() =>
                    clickable &&
                    onSelectAttack(
                      selected ? null : { source: 'hero', attackId: move.id }
                    )
                  }
                  aria-label={`Select attack ${move.name} (${move.xpCost} XP)`}
                  className={`flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-all ${
                    selected
                      ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50 cursor-pointer'
                      : clickable
                      ? 'border-red-500/45 bg-red-950/25 hover:border-amber-400/80 hover:bg-red-950/40 cursor-pointer'
                      : unlocked
                      ? 'border-emerald-400/25 bg-emerald-950/15 opacity-80 cursor-default'
                      : 'border-white/[0.06] bg-[#090D14]/80 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <PowerSticker id={move.sticker} className="h-6 w-6 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-[11px] font-bold text-slate-100">
                        {move.name}
                      </span>
                      <span
                        className={`font-mono-num shrink-0 text-[10px] font-bold ${
                          unlocked ? 'text-emerald-300' : 'text-slate-500'
                        }`}
                      >
                        {unlocked ? (
                          `${move.xpCost} XP`
                        ) : (
                          <span className="inline-flex items-center gap-0.5">
                            <Lock className="h-2.5 w-2.5" />+{needed}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="font-mono-num truncate text-[10px] text-slate-400">
                      -{effDmg} HP
                      {move.knockback > 0 ? ` · -${move.knockback} tiles` : ''}
                      {move.freezeTurns > 0 ? ' · Skip 1 Turn' : ''}
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Bonus Free Board Attack Cards */}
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
                  onMouseEnter={() =>
                    canAttackNow &&
                    onHoverAttack({ source: 'vault', vaultIndex: idx, attackId: atk.id })
                  }
                  onMouseLeave={() => onHoverAttack(null)}
                  onClick={() =>
                    canAttackNow &&
                    onSelectAttack(
                      selected
                        ? null
                        : { source: 'vault', vaultIndex: idx, attackId: atk.id }
                    )
                  }
                  aria-label={`Select bonus attack ${atk.name} (0 XP)`}
                  className={`flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-all ${
                    selected
                      ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50 cursor-pointer'
                      : canAttackNow
                      ? 'border-amber-400/40 bg-amber-950/20 hover:border-amber-300 cursor-pointer'
                      : 'border-white/10 bg-[#090D14]/80 opacity-65 cursor-default'
                  }`}
                >
                  <PowerSticker id={atk.sticker} className="h-6 w-6 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-[11px] font-bold text-amber-100">
                        {atk.name}
                      </span>
                      <span className="font-mono-num shrink-0 text-[10px] font-bold text-emerald-300">
                        FREE
                      </span>
                    </div>
                    <div className="font-mono-num truncate text-[10px] text-slate-400">
                      -{effDmg} HP
                      {atk.knockback > 0 ? ` · -${atk.knockback} tiles` : ''}
                      {atk.freezeTurns > 0 ? ' · Skip 1 Turn' : ''}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Collapsible Auto-Defenses Accordion (Collapsed by default!) */}
      <div className="rounded-lg border border-white/[0.08] bg-[#0B101A]/90 overflow-hidden">
        <button
          type="button"
          data-testid={`toggle-defenses-p${player.slot + 1}`}
          aria-expanded={defensesOpen}
          onClick={() => setDefensesOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3 py-2 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
        >
          <span className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
            <Shield className="h-3.5 w-3.5" />
            Defenses (Auto)
          </span>
          <span className="flex items-center gap-2">
            <span className="font-mono-num text-[11px] font-bold text-slate-400">
              {player.defenses.length}/{MAX_DEFENSE_SLOTS}
            </span>
            {defensesOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            )}
          </span>
        </button>

        {defensesOpen && (
          <div className="space-y-1.5 border-t border-white/[0.06] p-2">
            <div className="px-1 text-[10px] text-slate-400">
              Best defense triggers automatically when attacked.
            </div>
            {player.defenses.length === 0 ? (
              <div className="rounded-md border border-dashed border-white/[0.08] py-2 text-center text-[11px] text-slate-500">
                No auto-defenses equipped
              </div>
            ) : (
              player.defenses.map((defId, idx) => {
                const def = DEFENSE_POWERS[defId];
                if (!def) return null;
                return (
                  <div
                    key={`${defId}-${idx}`}
                    className="flex items-center gap-2 rounded-lg border border-sky-400/30 bg-sky-950/20 px-2 py-1.5"
                  >
                    <PowerSticker id={def.sticker} className="h-6 w-6 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11px] font-bold text-slate-100">
                        {def.name}
                      </div>
                      <div className="truncate text-[10px] text-sky-300/85">
                        {def.reflectsAttack
                          ? 'Auto-Reflects 50% back'
                          : def.counterLeap
                          ? 'Auto-Dodge +3 tiles'
                          : `Auto-Blocks ${Math.round(def.damageReduction * 100)}%`}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* 1-Per-Match Hero Signature Move */}
      <button
        type="button"
        disabled={!canUseSignature}
        onClick={onUseSignature}
        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-all ${
          canUseSignature
            ? 'border-amber-400/70 bg-amber-500/12 text-amber-100 hover:bg-amber-500/20 cursor-pointer'
            : 'border-white/[0.07] bg-slate-900/50 text-slate-500 cursor-not-allowed'
        }`}
      >
        <div className="min-w-0">
          <div className="truncate text-[11px] font-bold">
            Signature · {hero.signatureName}
          </div>
          <div className="truncate text-[10px] opacity-80">{hero.signatureDesc}</div>
        </div>
        <span className="font-mono-num shrink-0 text-[10px] font-bold whitespace-nowrap">
          {player.signatureUsed ? 'USED' : '1X'}
        </span>
      </button>

      {/* Player 1 Personal Dice Station sits at the BOTTOM (diagonal bottom-left) */}
      {!isP2 && diceStation}
    </aside>
  );
};
