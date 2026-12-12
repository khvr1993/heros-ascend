import React from 'react';
import { HEROES } from '../game/catalog';
import { HeroId, StickerId } from '../game/types';
import { PowerSticker } from './PowerStickers';

export type ClashOutcomeKind = 'hit' | 'blocked' | 'reflected' | 'dodged' | 'collapse' | 'clash';

export interface AttackClashFX {
  id: number;
  attackerSlot: 0 | 1;
  defenderSlot: 0 | 1;
  attackerHeroId: HeroId;
  defenderHeroId: HeroId;
  fromTile: number;
  toTile: number;
  powerName: string;
  attackSticker: StickerId;
  defenseSticker?: StickerId;
  outcome: ClashOutcomeKind;
  headline: string;
  subline: string;
  boardCallout: string;
  beamColor: string;
}

interface AttackClashOverlayProps {
  fx: AttackClashFX | null;
  onDismiss: () => void;
}

const OUTCOME_RING: Record<ClashOutcomeKind, string> = {
  hit: 'border-red-500/70 shadow-[0_20px_60px_rgba(239,68,68,0.28)]',
  collapse: 'border-amber-400/80 shadow-[0_20px_60px_rgba(245,158,11,0.34)]',
  blocked: 'border-sky-400/70 shadow-[0_20px_60px_rgba(56,189,248,0.28)]',
  reflected: 'border-indigo-400/75 shadow-[0_20px_60px_rgba(129,140,248,0.32)]',
  dodged: 'border-emerald-400/70 shadow-[0_20px_60px_rgba(52,211,153,0.28)]',
  clash: 'border-amber-400/70 shadow-[0_20px_60px_rgba(245,158,11,0.28)]',
};

const OUTCOME_ACCENT_TEXT: Record<ClashOutcomeKind, string> = {
  hit: 'text-red-300',
  collapse: 'text-amber-300',
  blocked: 'text-sky-300',
  reflected: 'text-indigo-300',
  dodged: 'text-emerald-300',
  clash: 'text-amber-300',
};

const IMPACT_WORD: Record<ClashOutcomeKind, string> = {
  hit: 'DIRECT HIT!',
  collapse: '50% COLLAPSE!',
  blocked: 'BLOCKED!',
  reflected: 'REFLECTED!',
  dodged: 'DODGED!',
  clash: 'HERO CLASH!',
};

export const AttackClashOverlay: React.FC<AttackClashOverlayProps> = ({ fx, onDismiss }) => {
  if (!fx) return null;

  const attackerHero = HEROES[fx.attackerHeroId];
  const defenderHero = HEROES[fx.defenderHeroId];
  const isReflected = fx.outcome === 'reflected';
  const isBlocked = fx.outcome === 'blocked';
  const isDodged = fx.outcome === 'dodged';
  const isHit = fx.outcome === 'hit' || fx.outcome === 'collapse' || fx.outcome === 'clash';

  return (
    <div
      data-testid="attack-clash-overlay"
      role="status"
      aria-live="assertive"
      onClick={onDismiss}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4 cursor-pointer"
    >
      <div
        className={`animate-clash-enter relative w-full max-w-[600px] overflow-hidden rounded-2xl border-2 bg-[#0D1320] px-5 py-5 ${OUTCOME_RING[fx.outcome]}`}
      >
        {/* Dynamic Comic Speed-Lines Backdrop SVG */}
        <svg
          viewBox="0 0 600 220"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        >
          <defs>
            <linearGradient id="clashBeamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={fx.beamColor} stopOpacity="0.1" />
              <stop offset="50%" stopColor={fx.beamColor} stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          <line x1="0" y1="32" x2="600" y2="32" stroke={fx.beamColor} strokeWidth="1" strokeDasharray="18 28" />
          <line x1="0" y1="76" x2="600" y2="76" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="34 22" />
          <line x1="0" y1="146" x2="600" y2="146" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="24 30" />
          <line x1="0" y1="188" x2="600" y2="188" stroke={fx.beamColor} strokeWidth="1" strokeDasharray="14 26" />
          {/* Energy beam connecting attacker -> defender */}
          <rect x="135" y="96" width="330" height="14" rx="7" fill="url(#clashBeamGrad)" />
        </svg>

        {/* Top Headline */}
        <div className="relative z-10 text-center">
          <div className={`font-display text-sm font-bold tracking-[0.18em] ${OUTCOME_ACCENT_TEXT[fx.outcome]}`}>
            {IMPACT_WORD[fx.outcome]}
          </div>
          <h3 className="font-display mt-0.5 text-3xl font-extrabold leading-none tracking-wide text-white sm:text-4xl">
            {fx.headline}
          </h3>
        </div>

        {/* Hero vs Hero Animated Stage */}
        <div className="relative z-10 mt-4 grid grid-cols-[120px_1fr_120px] items-center gap-2 sm:grid-cols-[144px_1fr_144px]">
          {/* Left: Attacker Figurine Lunging */}
          <div
            className={`flex flex-col items-center ${
              isReflected ? 'animate-defender-hit' : 'animate-attacker-lunge'
            }`}
          >
            <div className="relative h-24 w-24 overflow-hidden rounded-xl border-2 border-amber-400/80 bg-[#080B12] shadow-xl sm:h-28 sm:w-28">
              <img
                src={attackerHero.image}
                alt={attackerHero.name}
                referrerPolicy="no-referrer"
                className="h-full w-full scale-110 object-cover object-top"
              />
            </div>
            <span className="font-display mt-1.5 text-lg font-extrabold tracking-wide text-amber-300">
              {attackerHero.name}
            </span>
          </div>

          {/* Center: Animated Flying Power Projectile & Impact Burst */}
          <div className="relative flex h-28 flex-col items-center justify-center">
            {/* Energy streak */}
            <div
              className="h-2 w-full rounded-full opacity-90"
              style={{
                background: `linear-gradient(90deg, transparent, ${fx.beamColor}, #FFFFFF, ${fx.beamColor}, transparent)`,
              }}
            />

            {/* Animated Power Sticker flying across */}
            <div
              className={`absolute ${
                isReflected ? 'animate-projectile-reflect' : 'animate-projectile-fly'
              }`}
            >
              <PowerSticker
                id={fx.attackSticker}
                className="h-14 w-14 drop-shadow-[0_0_16px_rgba(255,255,255,0.65)]"
              />
            </div>

            {/* Comic Impact Starburst / Defense Emblem */}
            <div className="mt-8 text-center">
              <div className="font-mono-num text-sm font-bold text-white drop-shadow">
                {fx.boardCallout}
              </div>
              <div className="text-[11px] font-semibold text-slate-300">{fx.powerName}</div>
            </div>
          </div>

          {/* Right: Defender Figurine Reacting */}
          <div
            className={`relative flex flex-col items-center ${
              isHit ? 'animate-defender-hit' : isDodged ? 'animate-defender-dodge' : ''
            }`}
          >
            <div className="relative h-24 w-24 overflow-hidden rounded-xl border-2 border-sky-400/75 bg-[#080B12] shadow-xl sm:h-28 sm:w-28">
              <img
                src={defenderHero.image}
                alt={defenderHero.name}
                referrerPolicy="no-referrer"
                className="h-full w-full scale-110 object-cover object-top"
              />
              {isHit && (
                <div className="pointer-events-none absolute inset-0 bg-red-500/25 mix-blend-screen" />
              )}
            </div>

            {/* Protective Shield / Reflector Overlay when blocked or reflected */}
            {(isBlocked || isReflected) && fx.defenseSticker && (
              <div className="animate-shield-dome pointer-events-none absolute -left-3 top-3 flex h-20 w-20 items-center justify-center rounded-full border-2 border-sky-300 bg-sky-500/25 shadow-[0_0_24px_rgba(56,189,248,0.65)]">
                <PowerSticker id={fx.defenseSticker} className="h-12 w-12" />
              </div>
            )}

            <span className="font-display mt-1.5 text-lg font-extrabold tracking-wide text-sky-300">
              {defenderHero.name}
            </span>
          </div>
        </div>

        {/* Bottom Result Detail */}
        <p className="relative z-10 mt-3 border-t border-white/10 pt-2.5 text-center text-xs font-medium text-slate-200">
          {fx.subline}
        </p>
      </div>
    </div>
  );
};
