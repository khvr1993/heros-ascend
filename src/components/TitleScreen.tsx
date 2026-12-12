import React from 'react';
import { Play, Trash2 } from 'lucide-react';
import { HERO_LIST, HEROES } from '../game/catalog';
import { SavedMatchSnapshot } from '../game/storage';
import { GameMode, HeroId } from '../game/types';
import { HeroAscentEmblem, PowerSticker } from './PowerStickers';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  p1Hero: HeroId;
  p2Hero: HeroId;
  mode: GameMode;
  diceModesEnabled: boolean;
  savedMatch: SavedMatchSnapshot | null;
  onSelectP1: (hero: HeroId) => void;
  onSelectP2: (hero: HeroId) => void;
  onSelectMode: (mode: GameMode) => void;
  onToggleDiceModes: (enabled: boolean) => void;
  onResumeSavedMatch: () => void;
  onDiscardSavedMatch: () => void;
  onStart: () => void;
  onOpenCodex: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  p1Hero,
  p2Hero,
  mode,
  diceModesEnabled,
  savedMatch,
  onSelectP1,
  onSelectP2,
  onSelectMode,
  onToggleDiceModes,
  onResumeSavedMatch,
  onDiscardSavedMatch,
  onStart,
  onOpenCodex,
}) => {
  const h1 = HEROES[p1Hero];
  const h2 = HEROES[p2Hero];

  return (
    <main className="tabletop-surface flex min-h-screen w-full flex-col justify-between px-4 py-6 sm:px-8 lg:px-12">
      {/* Main Centered Arena Showcase */}
      <div className="mx-auto flex w-full max-w-[1220px] flex-1 flex-col justify-center gap-7">
        {/* Top Split: Emblem & Controls Left, Live Matchup 3D Figurine Showcase Right */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Column: Title Crest, Mode Switch, Primary CTA */}
          <div className="flex flex-col items-start gap-5 lg:col-span-5">
            <HeroAscentEmblem className="h-14 w-auto sm:h-16" />

            <p className="max-w-md text-sm leading-relaxed text-slate-300 sm:text-[15px]">
              Race across 100 tactical tiles with iconic Marvel, DC, and anime heroes.
              Collect attacks, intercept with reactive shields, and outthink your rival—every
              knockback could hand them a power-up or trigger a 50% Health Collapse.
            </p>

            {/* Three Power Pillar Highlights (Clean unboxed metadata) */}
            <div className="grid w-full max-w-md grid-cols-3 gap-3 border-y border-white/10 py-3">
              <div className="flex items-center gap-2">
                <PowerSticker id="stormbreaker" className="h-7 w-7 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-red-300">Attacks</div>
                  <div className="text-[11px] text-slate-400">Hold up to 3</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <PowerSticker id="vibranium_shield" className="h-7 w-7 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-sky-300">Defenses</div>
                  <div className="text-[11px] text-slate-400">Instant block</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <PowerSticker id="bifrost" className="h-7 w-7 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-emerald-300">Boosts</div>
                  <div className="text-[11px] text-slate-400">Warp +10</div>
                </div>
              </div>
            </div>

            {/* Mode Segmented Toggle */}
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#111826] p-1">
              <button
                type="button"
                onClick={() => onSelectMode('2p')}
                className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === '2p'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                2 Players Local
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('ai')}
                className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'ai'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                1 Player vs AI
              </button>
            </div>

            {/* Optional Extra Dice Modes Toggle (Off by default for simple 1–6 play) */}
            <button
              type="button"
              role="switch"
              aria-checked={diceModesEnabled}
              data-testid="toggle-dice-modes"
              onClick={() => onToggleDiceModes(!diceModesEnabled)}
              className={`flex w-full max-w-md items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                diceModesEnabled
                  ? 'border-amber-400/60 bg-amber-500/12'
                  : 'border-white/10 bg-[#111826] hover:border-white/25'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-100">
                  <span>Extra Dice Modes</span>
                  <span
                    className={`font-mono-num text-[10px] font-extrabold ${
                      diceModesEnabled ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {diceModesEnabled ? 'ON · Dash +2 & Step 1–3' : 'OFF · Classic 1–6'}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                  Adds Power Dash (+2 tiles, -10 HP) &amp; Precision Step (1–3). Keep off for simpler classic rolls.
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
                    diceModesEnabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
                  }`}
                />
              </span>
            </button>

            {/* Saved Match Resume Card (loaded from IndexedDB) */}
            {savedMatch && (
              <div
                data-testid="saved-match-card"
                className="flex w-full max-w-md flex-col gap-2.5 rounded-xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-950/55 via-[#111C28] to-[#0E1622] p-3.5 shadow-[0_8px_28px_rgba(16,185,129,0.18)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold tracking-wider text-emerald-300 uppercase">
                    Saved Match In Progress · Turn {savedMatch.match.turnNumber}
                  </span>
                  <span className="font-mono-num text-[10px] font-semibold text-slate-400">
                    {savedMatch.match.mode === 'ai' ? '1P vs AI' : '2P Local'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-200">
                  <span className="truncate font-semibold">
                    <span className="text-amber-300">
                      {HEROES[savedMatch.match.players[0].heroId].name}
                    </span>{' '}
                    <span className="font-mono-num text-slate-400">
                      (T{savedMatch.match.players[0].position})
                    </span>
                    {' vs '}
                    <span className="text-sky-300">
                      {HEROES[savedMatch.match.players[1].heroId].name}
                    </span>{' '}
                    <span className="font-mono-num text-slate-400">
                      (T{savedMatch.match.players[1].position})
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="resume-match-btn"
                    onClick={onResumeSavedMatch}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-xs font-extrabold tracking-wide text-slate-950 shadow-[0_4px_16px_rgba(52,211,153,0.3)] transition-colors hover:bg-emerald-300 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Resume Match
                  </button>
                  <button
                    type="button"
                    data-testid="discard-save-btn"
                    onClick={onDiscardSavedMatch}
                    aria-label="Discard saved match"
                    title="Discard saved match"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#0C1320] text-slate-400 transition-colors hover:border-red-400/50 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Primary CTA + Secondary Codex Button */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                data-start="true"
                onClick={onStart}
                className="rounded-lg bg-amber-400 px-7 py-3.5 text-sm font-extrabold tracking-wide text-slate-950 shadow-[0_6px_24px_rgba(245,158,11,0.3)] transition-transform duration-150 hover:bg-amber-300 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D14]"
              >
                {savedMatch ? 'Start New Match' : 'Start Match'}
              </button>
              <button
                type="button"
                onClick={onOpenCodex}
                className="rounded-lg border border-white/15 bg-[#121926] px-5 py-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                Power Codex & Rules
              </button>
              <PWAInstallButton variant="hero" />
            </div>
          </div>

          {/* Right Column: Interactive 3D Hero Figurine Duel Showcase */}
          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Player 1 Selected Hero Showcase */}
              <div className="overflow-hidden rounded-xl border border-amber-400/40 bg-[#0F1522] shadow-2xl">
                <div className="relative aspect-[4/3.6] w-full overflow-hidden bg-[#080B12]">
                  <img
                    src={h1.image}
                    alt={`${h1.name} 3D figurine`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top transition-transform duration-300 hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F1522] via-[#0F1522]/75 to-transparent p-4 pt-12">
                    <div className="text-xs font-semibold text-amber-400">
                      Player 1 · {h1.universe}
                    </div>
                    <h2 className="font-display text-3xl font-extrabold leading-none tracking-wide text-white">
                      {h1.name}
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">
                      <span className="font-semibold text-slate-100">{h1.passiveName}:</span>{' '}
                      {h1.passiveDesc}
                    </p>
                  </div>
                </div>
                <div className="border-t border-white/10 p-3">
                  <div className="mb-2 text-[11px] font-semibold text-slate-400">
                    Choose Player 1 Hero
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {HERO_LIST.map((hero) => {
                      const active = hero.id === p1Hero;
                      return (
                        <button
                          key={hero.id}
                          type="button"
                          onClick={() => onSelectP1(hero.id)}
                          aria-label={`Select ${hero.name} for Player 1`}
                          aria-pressed={active}
                          className={`group relative overflow-hidden rounded-lg border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                            active
                              ? 'border-amber-400 ring-1 ring-amber-400'
                              : 'border-white/10 opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={hero.image}
                            alt={hero.name}
                            referrerPolicy="no-referrer"
                            className="aspect-square w-full object-cover object-top"
                          />
                          <span className="block truncate bg-[#090D14]/90 py-0.5 text-center text-[10px] font-semibold text-slate-200">
                            {hero.id === 'spider' ? 'Spidey' : hero.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Player 2 / AI Selected Hero Showcase */}
              <div className="overflow-hidden rounded-xl border border-sky-400/40 bg-[#0F1522] shadow-2xl">
                <div className="relative aspect-[4/3.6] w-full overflow-hidden bg-[#080B12]">
                  <img
                    src={h2.image}
                    alt={`${h2.name} 3D figurine`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top transition-transform duration-300 hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F1522] via-[#0F1522]/75 to-transparent p-4 pt-12">
                    <div className="text-xs font-semibold text-sky-400">
                      {mode === 'ai' ? 'CPU Rival' : 'Player 2'} · {h2.universe}
                    </div>
                    <h2 className="font-display text-3xl font-extrabold leading-none tracking-wide text-white">
                      {h2.name}
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">
                      <span className="font-semibold text-slate-100">{h2.passiveName}:</span>{' '}
                      {h2.passiveDesc}
                    </p>
                  </div>
                </div>
                <div className="border-t border-white/10 p-3">
                  <div className="mb-2 text-[11px] font-semibold text-slate-400">
                    Choose {mode === 'ai' ? 'CPU Rival' : 'Player 2'} Hero
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {HERO_LIST.map((hero) => {
                      const active = hero.id === p2Hero;
                      return (
                        <button
                          key={hero.id}
                          type="button"
                          onClick={() => onSelectP2(hero.id)}
                          aria-label={`Select ${hero.name} for ${mode === 'ai' ? 'CPU Rival' : 'Player 2'}`}
                          aria-pressed={active}
                          className={`group relative overflow-hidden rounded-lg border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                            active
                              ? 'border-sky-400 ring-1 ring-sky-400'
                              : 'border-white/10 opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={hero.image}
                            alt={hero.name}
                            referrerPolicy="no-referrer"
                            className="aspect-square w-full object-cover object-top"
                          />
                          <span className="block truncate bg-[#090D14]/90 py-0.5 text-center text-[10px] font-semibold text-slate-200">
                            {hero.id === 'spider' ? 'Spidey' : hero.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Flat borderless control hint in bottom safe margin */}
      <footer className="mx-auto mt-6 w-full max-w-[1220px] text-center text-xs text-slate-500">
        Enter / Space Start Match · R Roll Dice · H Power Codex · M Mute Audio · Esc Pause
      </footer>
    </main>
  );
};
