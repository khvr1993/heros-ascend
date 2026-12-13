import React, { useState } from 'react';
import { BookOpen, Download, Flame, Play, RotateCcw, Sparkles, Swords, Trash2 } from 'lucide-react';
import { HEROES, HERO_LIST } from '../game/catalog';
import { getHeroAvatar } from '../game/heroAssets';
import { SavedMatchSnapshot } from '../game/storage';
import { GameMode, HeroId } from '../game/types';

interface TitleScreenProps {
  p1Hero: HeroId;
  p2Hero: HeroId;
  mode: GameMode;
  diceModesEnabled: boolean;
  onSelectP1: (hero: HeroId) => void;
  onSelectP2: (hero: HeroId) => void;
  onSelectMode: (mode: GameMode) => void;
  onToggleDiceModes: () => void;
  onStartMatch: () => void;
  onOpenCodex: () => void;
  savedMatch: SavedMatchSnapshot | null;
  onResumeMatch: () => void;
  onDiscardSavedMatch: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
}

const UNIVERSE_LABEL: Record<HeroId, string> = {
  thor: 'Marvel',
  captain: 'Marvel',
  spider: 'Marvel',
  batman: 'DC Comics',
  goku: 'Dragon Ball',
};

const SHORT_NAME: Record<HeroId, string> = {
  thor: 'Thor',
  captain: 'Captain',
  spider: 'Spidey',
  batman: 'Batman',
  goku: 'Goku',
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  p1Hero,
  p2Hero,
  mode,
  diceModesEnabled,
  onSelectP1,
  onSelectP2,
  onSelectMode,
  onToggleDiceModes,
  onStartMatch,
  onOpenCodex,
  savedMatch,
  onResumeMatch,
  onDiscardSavedMatch,
  canInstallPwa,
  onInstallPwa,
}) => {
  const hero1 = HEROES[p1Hero];
  const hero2 = HEROES[p2Hero];
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const savedP1 = savedMatch ? HEROES[savedMatch.match.players[0].heroId] : null;
  const savedP2 = savedMatch ? HEROES[savedMatch.match.players[1].heroId] : null;

  return (
    <main className="tabletop-surface flex min-h-screen w-full flex-col justify-between px-4 py-6 sm:px-8 lg:px-12 overflow-x-hidden">
      {/* Main 2-Column Editorial Arena Layout */}
      <div className="mx-auto my-auto grid w-full max-w-[1260px] grid-cols-1 items-center gap-8 lg:grid-cols-[1.02fr_1fr] lg:gap-12">
        {/* LEFT COLUMN: Emblem, Pitch, 3 Pillars, Controls, CTA */}
        <div className="flex flex-col items-start gap-5">
          {/* Emblem Header */}
          <div className="flex items-center gap-3.5" aria-label="Hero Ascent">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-gradient-to-br from-amber-400/20 via-[#151E2E] to-[#0B1019] shadow-[0_0_24px_rgba(245,158,11,0.22)]">
              <svg
                viewBox="0 0 36 36"
                className="h-8 w-8 text-amber-400"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M18 4L30 14L25 14L18 8.5L11 14L6 14L18 4Z"
                  fill="currentColor"
                />
                <path
                  d="M18 13L30 23L24 23L18 18L12 23L6 23L18 13Z"
                  fill="currentColor"
                  opacity="0.72"
                />
                <path
                  d="M18 22L26 29H10L18 22Z"
                  fill="currentColor"
                  opacity="0.45"
                />
              </svg>
            </div>
            <div>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-none tracking-wider text-white">
                HERO ASCENT
              </h1>
              <div className="mt-1 font-mono-num text-[11px] font-bold tracking-[0.22em] text-amber-400/90 uppercase">
                TACTICAL MULTIVERSE BOARD ARENA
              </div>
            </div>
          </div>

          {/* Lead Copy */}
          <p className="max-w-lg text-sm sm:text-[15px] leading-relaxed text-slate-300">
            Race across 100 tactical tiles with iconic Marvel, DC, and anime heroes. Hit{' '}
            <strong className="text-emerald-300 font-semibold">+20 warps &amp; health wells</strong>,
            dodge hazards, and charge Power XP to unleash Hero Attacks that drain rival HP and knock
            them down the board—or trigger a 20-tile Health Collapse.
          </p>

          {/* Saved Match Resume Card (IndexedDB) */}
          {savedMatch && savedP1 && savedP2 && (
            <div
              className="flex w-full max-w-md flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-emerald-400/45 bg-[#101D1E] px-3.5 py-2.5 shadow-[0_8px_24px_rgba(16,185,129,0.14)]"
              data-testid="resume-match-card"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex -space-x-2 shrink-0">
                  <img
                    src={getHeroAvatar(savedP1.id)}
                    alt={savedP1.name}
                    draggable={false}
                    className="h-9 w-9 rounded-md object-cover object-top border border-amber-400/80"
                  />
                  <img
                    src={getHeroAvatar(savedP2.id)}
                    alt={savedP2.name}
                    draggable={false}
                    className="h-9 w-9 rounded-md object-cover object-top border border-sky-400/80"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    <span>Saved Game</span>
                    <span className="font-mono-num text-slate-400">
                      · T{savedMatch.match.turnNumber} · {savedMatch.gameMode === 'ai' ? 'vs AI' : '2P'}
                    </span>
                  </div>
                  <p className="truncate text-xs font-semibold text-slate-100 mt-0.5">
                    {savedP1.name} (T{savedMatch.match.players[0].tile}) vs {savedP2.name} (T
                    {savedMatch.match.players[1].tile})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onResumeMatch}
                  data-testid="resume-match-btn"
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 transition-colors hover:bg-emerald-300 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Resume
                </button>
                {confirmDiscard ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDiscard(false);
                        onDiscardSavedMatch();
                      }}
                      data-testid="confirm-discard-btn"
                      className="rounded-md bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                    >
                      Erase?
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDiscard(false)}
                      className="rounded-md border border-white/15 bg-[#121926] px-2 py-1.5 text-xs font-semibold text-slate-300 cursor-pointer"
                    >
                      Keep
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(true)}
                    data-testid="discard-match-btn"
                    aria-label="Discard saved match"
                    title="Discard saved match"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#121926] text-slate-400 hover:border-rose-400/50 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 3 Editorial Mechanics Pillars (Zero Defenses) */}
          <div className="grid w-full max-w-md grid-cols-3 gap-2.5">
            <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#111826] px-3 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-100 leading-tight">Boosts</div>
                <div className="text-[11px] text-slate-400 truncate">+20 &amp; +HP</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#111826] px-3 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-400/25">
                <Flame className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-100 leading-tight">Hazards</div>
                <div className="text-[11px] text-slate-400 truncate">-HP &amp; Drop</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#111826] px-3 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-rose-500/15 text-rose-300 border border-rose-400/25">
                <Swords className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-100 leading-tight">Attacks</div>
                <div className="text-[11px] text-slate-400 truncate">XP Powered</div>
              </div>
            </div>
          </div>

          {/* Mode Toggle Segmented Control */}
          <div className="inline-flex rounded-lg border border-white/10 bg-[#111826] p-1">
            <button
              type="button"
              onClick={() => onSelectMode('pvp')}
              data-testid="mode-pvp-btn"
              className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'pvp'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              2 Players Local
            </button>
            <button
              type="button"
              onClick={() => onSelectMode('ai')}
              data-testid="mode-ai-btn"
              className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'ai'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              1 Player vs AI
            </button>
          </div>

          {/* Extra Dice Modes Switch Card */}
          <button
            type="button"
            role="switch"
            aria-checked={diceModesEnabled}
            onClick={onToggleDiceModes}
            data-testid="toggle-dice-modes-btn"
            className="flex w-full max-w-md items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#111826] px-3.5 py-2.5 text-left transition-colors hover:border-white/25 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-100">
                <span>Extra Dice Modes</span>
                <span
                  className={`font-mono-num text-[10px] font-extrabold ${
                    diceModesEnabled ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  {diceModesEnabled ? 'ON · Dash & Precision' : 'OFF · Classic 1–6'}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                Adds Power Dash (+2 tiles, -5 HP) &amp; Precision Step (1–3). Keep off for simpler
                classic rolls.
              </p>
            </div>
            <span
              aria-hidden="true"
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                diceModesEnabled ? 'bg-amber-400' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-slate-950 shadow transition-transform ${
                  diceModesEnabled ? 'translate-x-[19px]' : 'translate-x-[3px]'
                }`}
              />
            </span>
          </button>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onStartMatch}
              data-start="true"
              data-testid="start-match-btn"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-7 py-3.5 text-sm font-extrabold tracking-wide text-slate-950 shadow-[0_6px_24px_rgba(245,158,11,0.3)] transition-all hover:bg-amber-300 active:scale-[0.98] cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Match
            </button>

            <button
              type="button"
              onClick={onOpenCodex}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#121926] px-5 py-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-amber-400" />
              Power Codex &amp; Rules
            </button>

            {canInstallPwa && (
              <button
                type="button"
                onClick={onInstallPwa}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-[#121926] px-4 py-3.5 text-sm font-semibold text-amber-300 transition-colors hover:border-amber-300 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Install
              </button>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Stacked Player 1 (Amber) & Player 2 (Sky) Hero Selectors */}
        <div className="flex flex-col gap-4">
          {[
            {
              side: 0 as const,
              roleLabel: 'Player 1',
              selected: p1Hero,
              hero: hero1,
              onSelect: onSelectP1,
              accentText: 'text-amber-400',
              borderActive:
                'border-amber-400 ring-1 ring-amber-400/60 shadow-[0_0_16px_rgba(245,158,11,0.22)]',
              figurineBorder: 'border-amber-400/60',
              testPrefix: 'p1',
            },
            {
              side: 1 as const,
              roleLabel: mode === 'ai' ? 'Rival AI' : 'Player 2',
              selected: p2Hero,
              hero: hero2,
              onSelect: onSelectP2,
              accentText: 'text-sky-400',
              borderActive:
                'border-sky-400 ring-1 ring-sky-400/60 shadow-[0_0_16px_rgba(56,189,248,0.22)]',
              figurineBorder: 'border-sky-400/60',
              testPrefix: 'p2',
            },
          ].map((card) => (
            <section
              key={card.testPrefix}
              className="rounded-xl border border-white/10 bg-[#111826]/95 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.45)]"
            >
              {/* Selected Hero Spotlight */}
              <div className="flex items-center gap-4">
                <div
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-[#090D14] ${card.figurineBorder}`}
                >
                  <img
                    src={getHeroAvatar(card.hero.id)}
                    alt={`${card.hero.name} 3D figurine`}
                    draggable={false}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className={`font-mono-num text-[11px] font-bold uppercase tracking-wider ${card.accentText}`}
                  >
                    {card.roleLabel} · {UNIVERSE_LABEL[card.hero.id]} · {card.hero.maxHp} HP
                  </div>
                  <h2 className="font-display mt-0.5 text-2xl font-extrabold leading-tight tracking-wide text-white">
                    {card.hero.name}
                  </h2>
                  <p className="mt-1 text-xs leading-snug text-slate-300">
                    <span className="font-semibold text-slate-100">{card.hero.passiveName}:</span>{' '}
                    {card.hero.passiveDesc}
                  </p>
                </div>
              </div>

              {/* 5-Hero Picker Strip */}
              <div className="mt-3.5">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Choose {card.roleLabel} Hero
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {HERO_LIST.map((h) => {
                    const isPicked = card.selected === h.id;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        aria-label={`Select ${h.name} for ${card.roleLabel}`}
                        aria-pressed={isPicked}
                        data-testid={`select-${card.testPrefix}-${h.id}`}
                        onClick={() => card.onSelect(h.id)}
                        className={`group relative overflow-hidden rounded-lg border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 aspect-square bg-[#0B1019] ${
                          isPicked
                            ? card.borderActive
                            : 'border-white/10 opacity-65 hover:opacity-100 hover:border-white/25'
                        }`}
                      >
                        <img
                          src={getHeroAvatar(h.id)}
                          alt={h.name}
                          draggable={false}
                          className="h-full w-full object-cover object-top"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/65 to-transparent px-1 py-1 text-center">
                          <span className="block truncate text-[10px] font-bold text-white">
                            {SHORT_NAME[h.id]}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* Bottom Keyboard Shortcuts Hint Bar */}
      <footer className="mx-auto mt-6 w-full max-w-[1260px] text-center font-mono-num text-[11px] text-slate-500">
        Enter / Space Start Match · R Roll Dice · H Power Codex · M Mute Audio · Esc Pause
      </footer>
    </main>
  );
};
