import React, { useRef } from 'react';
import { Swords, X } from 'lucide-react';
import { ATTACK_COOLDOWN_TURNS, HEROES, getHeroAttacks } from '../game/catalog';
import { getHeroAvatar } from '../game/heroAssets';
import { AttackPreview, AttackSelection, MatchState, PlayerState } from '../game/types';
import { useDialogFocusTrap } from '../hooks/useDialogFocusTrap';

interface MobilePowerDrawerProps {
  open: boolean;
  player: PlayerState;
  match: MatchState;
  isActive: boolean;
  isAnimating: boolean;
  selectedAttack: AttackSelection | null;
  attackPreview: AttackPreview | null;
  onClose: () => void;
  onSelectAttack: (selection: AttackSelection | null) => void;
  onLaunchAttack: (selection: AttackSelection) => void;
}

function sameSelection(a: AttackSelection | null, b: AttackSelection): boolean {
  return Boolean(a && a.source === b.source && a.attackId === b.attackId);
}

export const MobilePowerDrawer: React.FC<MobilePowerDrawerProps> = ({
  open,
  player,
  match,
  isActive,
  isAnimating,
  selectedAttack,
  attackPreview,
  onClose,
  onSelectAttack,
  onLaunchAttack,
}) => {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useDialogFocusTrap({
    open,
    containerRef: drawerRef,
    initialFocusRef: closeBtnRef,
    onClose,
    restoreFocus: true,
  });

  if (!open) return null;

  const hero = HEROES[player.heroId];
  const heroAttacks = getHeroAttacks(player.heroId);
  const totalAttacks = heroAttacks.length;
  const readyCount = heroAttacks.filter((a) => player.xp >= a.xpCost).length;
  const isCooldownActive = player.attackCooldown > 0;
  const isFrozen = player.skipTurns > 0;
  const hasRolledThisTurn = isActive && match.turnHasRolled;
  const isP1 = player.index === 0;
  const canLaunch =
    isActive &&
    !player.isAI &&
    !isAnimating &&
    match.phase === 'idle' &&
    !isCooldownActive &&
    !isFrozen &&
    !hasRolledThisTurn;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-stretch md:justify-start bg-black/75 md:bg-black/50 animate-fade-in"
      onClick={onClose}
      data-testid="mobile-attacks-drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="attacks-drawer-title"
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="w-full max-w-lg md:max-w-[350px] max-h-[82vh] md:max-h-full md:h-full flex flex-col rounded-t-2xl md:rounded-t-none md:rounded-r-2xl border-t-2 border-x md:border-t-0 md:border-l-0 md:border-r-2 border-white/15 bg-[#0C111C] shadow-[0_-16px_60px_rgba(0,0,0,0.85)] md:shadow-[18px_0_54px_rgba(0,0,0,0.85)] overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-[#111826]">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={getHeroAvatar(player.heroId)}
              alt={hero.name}
              draggable={false}
              className={`h-10 w-10 rounded-lg object-cover object-top border-2 shrink-0 ${
                isP1 ? 'border-amber-400' : 'border-sky-400'
              }`}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3
                  id="attacks-drawer-title"
                  className="font-display text-lg font-bold tracking-wide text-white truncate"
                >
                  {hero.name} Attacks
                </h3>
                <span className="rounded bg-rose-500/20 border border-rose-400/35 px-2 py-0.5 font-mono-num text-[10px] font-bold text-rose-200">
                  {readyCount}/{totalAttacks} Ready
                </span>
              </div>
              <p
                className={`font-mono-num text-[11px] font-bold ${
                  isP1 ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                Power XP: {player.xp} / {player.maxXp}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#172030] text-slate-300 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            aria-label="Close attacks drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Status Warning / Turn Rule Banner */}
        {!isActive || isCooldownActive || isFrozen || hasRolledThisTurn ? (
          <div className="px-4 py-2 bg-amber-950/50 border-b border-amber-400/30 text-xs font-semibold text-amber-200">
            {isFrozen
              ? '❄️ Stunned! Skip your next roll before attacking.'
              : hasRolledThisTurn
              ? '🎲 You already rolled this turn — complete your Bonus Roll (Attack or Roll only).'
              : isCooldownActive
              ? `⏳ Attack Cooldown active (${player.attackCooldown}/${ATTACK_COOLDOWN_TURNS} turns remaining).`
              : `Wait for ${hero.name}'s turn to launch an attack.`}
          </div>
        ) : (
          <div className="px-4 py-2 bg-rose-950/40 border-b border-rose-400/25 text-xs font-semibold text-rose-200">
            ⚔️ Turn Rule: You can either Attack OR Roll Dice each turn — attacking ends your turn.
          </div>
        )}

        {/* Hero Attacks List */}
        <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
          {heroAttacks.map((atk) => {
            const unlocked = player.xp >= atk.xpCost;
            const sel: AttackSelection = { source: 'hero', attackId: atk.id };
            const isSelected = sameSelection(selectedAttack, sel);
            const usable = canLaunch && unlocked;

            return (
              <button
                key={atk.id}
                type="button"
                disabled={!usable}
                onClick={() => onSelectAttack(isSelected ? null : sel)}
                data-testid={`drawer-attack-${atk.id}`}
                className={`w-full rounded-xl border p-3 text-left transition-all ${
                  isSelected
                    ? 'bg-rose-950/60 border-rose-400'
                    : unlocked
                    ? 'bg-[#121926] border-white/12 hover:border-rose-400/50'
                    : 'bg-[#0A0F18] border-white/[0.06] opacity-55'
                } ${usable ? 'cursor-pointer' : 'cursor-not-allowed'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xl shrink-0">{atk.icon}</span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{atk.name}</div>
                      <div className="mt-0.5 flex items-center gap-2 font-mono-num text-xs font-semibold">
                        <span className="text-rose-300">-{atk.damage} HP</span>
                        <span className="text-amber-300">-{atk.knockback} Tiles</span>
                        {atk.skipTurn && <span className="text-cyan-300">❄️ Stun</span>}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`rounded-md px-2 py-1 font-mono-num text-xs font-bold shrink-0 ${
                      unlocked
                        ? 'bg-amber-400/20 text-amber-200 border border-amber-400/35'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {atk.xpCost} XP
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1.5 leading-snug">{atk.description}</p>
              </button>
            );
          })}
        </div>

        {/* Live Preview & Launch Footer */}
        {selectedAttack && attackPreview && canLaunch && (
          <div className="p-4 border-t border-white/10 bg-[#111826] space-y-2.5">
            <div className="rounded-lg bg-[#090D14] border border-white/10 p-2.5 text-xs">
              <div className="flex items-center justify-between font-bold text-white">
                <span>
                  {attackPreview.attack.icon} {attackPreview.attack.name}
                </span>
                <span className="font-mono-num text-rose-300">
                  -{attackPreview.projectedDamage} HP · T{attackPreview.defenderStartTile} → T
                  {attackPreview.defenderEndTile}
                </span>
              </div>
              {attackPreview.advantageText && (
                <p className="text-emerald-300 font-semibold mt-1">{attackPreview.advantageText}</p>
              )}
              {attackPreview.warningText && (
                <p className="text-amber-300 font-semibold mt-1">⚠️ {attackPreview.warningText}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onLaunchAttack(selectedAttack);
                onClose();
              }}
              data-testid="drawer-launch-attack-btn"
              className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-sm uppercase tracking-wider cursor-pointer"
            >
              <Swords className="h-4 w-4" />
              Launch {attackPreview.attack.name} · Ends Turn
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
