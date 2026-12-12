import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, FlipVertical2, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from './game/audio';
import { ATTACK_POWERS, DEFENSE_POWERS, HEROES, WIN_TILE } from './game/catalog';
import {
  activateHeroSignature,
  calculateRollXpGain,
  chooseAiAttackSelection,
  chooseAiStance,
  createInitialMatch,
  initiateAttack,
  previewAttackOutcome,
  resolveDiceMove,
  resolveInventorySwap,
  rollDiceForStance,
} from './game/engine';
import {
  AppScreenState,
  AttackSelection,
  GameMode,
  HeroId,
  MatchState,
  MoveStance,
} from './game/types';
import { AttackClashFX, AttackClashOverlay, ClashOutcomeKind } from './components/AttackClashOverlay';
import { DiceThrowFX, DiceThrowOverlay } from './components/DiceThrowOverlay';
import { HeroBoard } from './components/HeroBoard';
import { HeroInspectorModal } from './components/HeroInspectorModal';
import { CodexModal, InventorySwapModal, PauseModal, VictoryModal } from './components/Modals';
import { PlayerDock } from './components/PlayerDock';
import { PowerSticker } from './components/PowerStickers';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { TitleScreen } from './components/TitleScreen';

const ATTACK_BEAM_COLORS: Record<string, string> = {
  stormbreaker: '#38BDF8',
  thor_mjolnir_toss: '#38BDF8',
  thor_thunder_shock: '#67E8F9',
  thor_stormbreaker_cleave: '#38BDF8',
  thor_bifrost_overdrive: '#818CF8',
  repulsor: '#F59E0B',
  cap_shield_ricochet: '#EF4444',
  cap_concussion_bash: '#38BDF8',
  cap_vibranium_slam: '#EF4444',
  cap_assemble_strike: '#F59E0B',
  spider_web_yank: '#F43F5E',
  spider_web_cocoon: '#E2E8F0',
  spider_iron_barrage: '#F59E0B',
  spider_symbiote_slam: '#C084FC',
  bat_twin_batarangs: '#FBBF24',
  bat_cryo_emp: '#38BDF8',
  bat_missile_strike: '#F59E0B',
  bat_knight_protocol: '#94A3B8',
  goku_ki_volley: '#FBBF24',
  goku_solar_flare: '#FEF08A',
  goku_kamehameha_wave: '#0EA5E9',
  goku_spirit_bomb: '#38BDF8',
  kamehameha: '#0EA5E9',
  time_freeze: '#34D399',
  web_snare: '#F87171',
  batarang_emp: '#FBBF24',
};

const STORAGE_KEY = 'hero_ascent_prefs_v1';

interface SavedPrefs {
  p1Hero: HeroId;
  p2Hero: HeroId;
  mode: GameMode;
}

function loadSavedPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
      if (parsed.p1Hero && parsed.p2Hero && parsed.mode) {
        return {
          p1Hero: parsed.p1Hero in HEROES ? parsed.p1Hero : 'thor',
          p2Hero: parsed.p2Hero in HEROES ? parsed.p2Hero : 'goku',
          mode: parsed.mode === 'ai' ? 'ai' : '2p',
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { p1Hero: 'thor', p2Hero: 'goku', mode: '2p' };
}

export default function App() {
  const initialPrefs = useMemo(() => loadSavedPrefs(), []);
  const autoStart = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('autostart') === '1';
    } catch {
      return false;
    }
  }, []);

  const [p1Hero, setP1Hero] = useState<HeroId>(initialPrefs.p1Hero);
  const [p2Hero, setP2Hero] = useState<HeroId>(initialPrefs.p2Hero);
  const [mode, setMode] = useState<GameMode>(initialPrefs.mode);

  const [screen, setScreen] = useState<AppScreenState>(autoStart ? 'playing' : 'title');
  const [match, setMatch] = useState<MatchState>(() =>
    createInitialMatch(initialPrefs.p1Hero, initialPrefs.p2Hero, initialPrefs.mode)
  );
  const [displayPositions, setDisplayPositions] = useState<[number, number]>([1, 1]);
  const [stance, setStance] = useState<MoveStance>('standard');
  const [diceValues, setDiceValues] = useState<[number, number]>([6, 6]);
  const [diceRolling, setDiceRolling] = useState<boolean>(false);
  const [rollCounts, setRollCounts] = useState<[number, number]>([0, 0]);
  const [flipP2Tabletop, setFlipP2Tabletop] = useState<boolean>(false);

  const [selectedAttack, setSelectedAttack] = useState<AttackSelection | null>(null);
  const [hoveredAttack, setHoveredAttack] = useState<AttackSelection | null>(null);
  const [inspectedSlot, setInspectedSlot] = useState<0 | 1 | null>(null);
  const [impactSlot, setImpactSlot] = useState<0 | 1 | null>(null);
  const [clashFx, setClashFx] = useState<AttackClashFX | null>(null);
  const [diceThrowFx, setDiceThrowFx] = useState<DiceThrowFX | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [codexOpen, setCodexOpen] = useState<boolean>(false);

  const timersRef = useRef<number[]>([]);
  const clashIdRef = useRef<number>(1);
  const throwIdRef = useRef<number>(1);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // Persist user hero/mode preferences locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ p1Hero, p2Hero, mode }));
    } catch {
      // ignore
    }
  }, [p1Hero, p2Hero, mode]);

  // Sync game state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Sync display positions whenever match finishes non-step position changes (warps, knockbacks, collapses)
  useEffect(() => {
    if (match.phase !== 'animating') {
      setDisplayPositions([match.players[0].position, match.players[1].position]);
    }
    if (match.phase === 'victory' && screen === 'playing') {
      soundEngine.playVictory();
      setScreen('gameover');
    }
  }, [match, screen]);

  const triggerImpactFlash = useCallback(
    (slot: 0 | 1) => {
      setImpactSlot(slot);
      schedule(() => setImpactSlot(null), 520);
    },
    [schedule]
  );

  const triggerClashAnimation = useCallback(
    (fxData: Omit<AttackClashFX, 'id'>) => {
      const id = clashIdRef.current++;
      setClashFx({ ...fxData, id });
      schedule(() => {
        setClashFx((current) => (current?.id === id ? null : current));
      }, 1650);
    },
    [schedule]
  );

  const startNewMatch = useCallback(
    (nextP1 = p1Hero, nextP2 = p2Hero, nextMode = mode) => {
      clearAllTimers();
      const fresh = createInitialMatch(nextP1, nextP2, nextMode);
      setMatch(fresh);
      setDisplayPositions([1, 1]);
      setStance('standard');
      setSelectedAttack(null);
      setHoveredAttack(null);
      setInspectedSlot(null);
      setClashFx(null);
      setDiceThrowFx(null);
      setDiceRolling(false);
      setCodexOpen(false);
      setScreen('playing');
      document.body.dataset.state = 'playing';
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [clearAllTimers, mode, p1Hero, p2Hero]
  );

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  // Execute Dice Roll -> Pop-out 3D Die + XP Charge -> Step-by-Step 3D Figurine Hop -> Pass Turn
  const handleRollDice = useCallback(
    (forcedStance?: MoveStance) => {
      if (screen !== 'playing' || match.phase !== 'pre_roll' || diceRolling) return;
      const activeSlot = match.activeSlot;
      const rivalSlot: 0 | 1 = activeSlot === 0 ? 1 : 0;
      const activePlayer = match.players[activeSlot];
      const rivalPlayer = match.players[rivalSlot];
      const chosenStance = forcedStance ?? stance;

      const effectiveStance: MoveStance =
        chosenStance === 'power_dash' && activePlayer.hp <= 15 ? 'standard' : chosenStance;

      setSelectedAttack(null);
      setHoveredAttack(null);

      // If frozen/stunned, resolve thaw cleanly without hopping
      if (activePlayer.frozenTurns > 0) {
        soundEngine.playHazard();
        setMatch((prev) => resolveDiceMove(prev, effectiveStance, 0, 0, 0, 0));
        return;
      }

      const { dieFace, steps, hpCost } = rollDiceForStance(effectiveStance);
      const startPos = activePlayer.position;
      const endPos = Math.min(WIN_TILE, startPos + steps);
      const xpGain = calculateRollXpGain(dieFace, startPos, rivalPlayer.position);

      const throwId = throwIdRef.current++;
      soundEngine.playHeroDiceRoll(activePlayer.heroId);
      setDiceValues((prev) => (activeSlot === 0 ? [dieFace, prev[1]] : [prev[0], dieFace]));
      setRollCounts((prev) =>
        activeSlot === 0 ? [prev[0] + 1, prev[1]] : [prev[0], prev[1] + 1]
      );
      setDiceRolling(true);
      setDiceThrowFx({
        id: throwId,
        slot: activeSlot,
        heroId: activePlayer.heroId,
        dieFace,
        steps,
        xpGain,
        stance: effectiveStance,
      });
      setMatch((prev) => ({ ...prev, phase: 'animating' }));

      // Synchronized tabletop impact sound as the 3D die slams onto the sheet
      schedule(() => {
        soundEngine.playDiceBounce();
      }, 490);

      // Wait for pop-out 3D die throw, bounce, and standing readout, then hop tile-by-tile
      const tumbleMs = 1120;
      const stepMs = 205;

      schedule(() => {
        setDiceRolling(false);
        setDiceThrowFx((current) => (current?.id === throwId ? null : current));
        const totalHops = Math.max(1, endPos - startPos);
        for (let i = 1; i <= totalHops; i++) {
          const hopTile = Math.min(WIN_TILE, startPos + i);
          schedule(() => {
            soundEngine.playStepHop(i);
            setDisplayPositions((prev) =>
              activeSlot === 0 ? [hopTile, prev[1]] : [prev[0], hopTile]
            );
          }, (i - 1) * stepMs);
        }

        // After hops finish, resolve XP charge + tile effect / clash and auto-pass turn
        schedule(() => {
          setMatch((prev) => {
            const next = resolveDiceMove(prev, effectiveStance, dieFace, steps, hpCost, xpGain);
            const tone = next.banner?.tone;
            const oppSlot: 0 | 1 = prev.activeSlot === 0 ? 1 : 0;
            if (tone === 'self') soundEngine.playPowerUp();
            else if (tone === 'hazard') soundEngine.playHazard();
            else if (tone === 'collapse') {
              soundEngine.playCollapse();
              triggerImpactFlash(prev.activeSlot);
            } else if (tone === 'clash') {
              soundEngine.playAttackHit();
              triggerImpactFlash(oppSlot);
              triggerClashAnimation({
                attackerSlot: prev.activeSlot,
                defenderSlot: oppSlot,
                attackerHeroId: prev.players[prev.activeSlot].heroId,
                defenderHeroId: prev.players[oppSlot].heroId,
                fromTile: endPos,
                toTile: endPos,
                powerName: 'Head-to-Head Hero Clash',
                attackSticker: 'storm_surge',
                outcome: 'clash',
                headline: `${HEROES[prev.players[prev.activeSlot].heroId].name} Slams ${HEROES[prev.players[oppSlot].heroId].name}!`,
                subline:
                  next.banner?.detail ?? 'Dealt 10 HP bump damage and pushed rival back 2 tiles!',
                boardCallout: 'CLASH -10 HP!',
                beamColor: '#F59E0B',
              });
            }
            return next;
          });
          setStance('standard');
        }, totalHops * stepMs + 90);
      }, tumbleMs);
    },
    [
      diceRolling,
      match.activeSlot,
      match.phase,
      match.players,
      schedule,
      screen,
      stance,
      triggerClashAnimation,
      triggerImpactFlash,
    ]
  );

  // Confirm & launch Pre-Roll Attack (Auto-Defense applies best shield immediately!)
  const handleLaunchAttack = useCallback(
    (selection: AttackSelection) => {
      if (match.phase !== 'pre_roll' || match.hasAttackedThisTurn) return;

      setSelectedAttack(null);
      setHoveredAttack(null);

      setMatch((prev) => {
        const next = initiateAttack(prev, selection);
        const res = next.lastAttackOutcome;
        if (res && res.id !== prev.lastAttackOutcome?.id) {
          const attackDef = ATTACK_POWERS[res.attackId];
          const defenseDef = res.defenseUsedId ? DEFENSE_POWERS[res.defenseUsedId] : null;
          const attacker = prev.players[res.attackerSlot];
          const defender = prev.players[res.defenderSlot];

          let clashKind: ClashOutcomeKind = 'hit';
          let beamColor = ATTACK_BEAM_COLORS[res.attackId] ?? '#EF4444';

          if (res.outcome === 'reflected') {
            clashKind = 'reflected';
            beamColor = '#818CF8';
            soundEngine.playShieldBlock();
            triggerImpactFlash(res.attackerSlot);
          } else if (res.outcome === 'dodged') {
            clashKind = 'dodged';
            beamColor = '#34D399';
            soundEngine.playShieldBlock();
          } else if (res.outcome === 'blocked' || res.outcome === 'mitigated') {
            clashKind = 'blocked';
            beamColor = '#38BDF8';
            soundEngine.playShieldBlock();
          } else if (res.outcome === 'collapse') {
            clashKind = 'collapse';
            soundEngine.playCollapse();
            triggerImpactFlash(res.defenderSlot);
          } else {
            clashKind = 'hit';
            soundEngine.playAttackHit();
            triggerImpactFlash(res.defenderSlot);
          }

          if (attackDef) {
            triggerClashAnimation({
              attackerSlot: res.attackerSlot,
              defenderSlot: res.defenderSlot,
              attackerHeroId: attacker.heroId,
              defenderHeroId: defender.heroId,
              fromTile: res.fromTile,
              toTile: res.toTile,
              powerName: defenseDef
                ? `${attackDef.name} vs Auto ${defenseDef.name}`
                : `${attackDef.name}${attackDef.xpCost > 0 ? ` (${attackDef.xpCost} XP)` : ''}`,
              attackSticker: attackDef.sticker,
              defenseSticker: defenseDef?.sticker,
              outcome: clashKind,
              headline: res.headline,
              subline: res.subline,
              boardCallout: res.boardCallout,
              beamColor,
            });
          }
        }
        return next;
      });
    },
    [match.hasAttackedThisTurn, match.phase, triggerClashAnimation, triggerImpactFlash]
  );

  const handleUseSignature = useCallback(() => {
    if (match.phase !== 'pre_roll') return;
    soundEngine.playPowerUp();
    setSelectedAttack(null);
    setMatch((prev) => activateHeroSignature(prev));
  }, [match.phase]);

  const handleInventorySwap = useCallback((replaceIdx: number | null) => {
    setMatch((prev) => resolveInventorySwap(prev, replaceIdx));
  }, []);

  // Automated Tactical AI Turn Runner (1P vs AI mode: attacks pre-roll, then rolls dice!)
  useEffect(() => {
    if (screen !== 'playing' || codexOpen || inspectedSlot !== null || clashFx) return;

    const active = match.players[match.activeSlot];
    if (!active.isAi) return;

    if (match.phase === 'pre_roll' && !diceRolling) {
      const id = schedule(() => {
        // AI considers firing an unlocked Hero XP Attack or Bonus card BEFORE rolling!
        const aiAtk = chooseAiAttackSelection(match);
        if (aiAtk !== null) {
          handleLaunchAttack(aiAtk);
          return;
        }
        // AI considers Hero Signature when mid/late game
        if (!active.signatureUsed && active.position >= 30 && active.frozenTurns === 0) {
          handleUseSignature();
          return;
        }
        const aiStance = chooseAiStance(match);
        handleRollDice(aiStance);
      }, 650);
      return () => window.clearTimeout(id);
    }
  }, [
    clashFx,
    codexOpen,
    diceRolling,
    handleLaunchAttack,
    handleRollDice,
    handleUseSignature,
    inspectedSlot,
    match,
    schedule,
    screen,
  ]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (screen === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && !codexOpen) {
          e.preventDefault();
          startNewMatch();
        }
        return;
      }

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (inspectedSlot !== null) {
          setInspectedSlot(null);
        } else if (codexOpen) {
          setCodexOpen(false);
        } else if (screen === 'playing') {
          setScreen('paused');
        } else if (screen === 'paused') {
          setScreen('playing');
        }
        return;
      }

      if (e.key.toLowerCase() === 'm') {
        toggleMute();
        return;
      }

      if (e.key.toLowerCase() === 'h' && screen === 'playing') {
        setCodexOpen((v) => !v);
        return;
      }

      if (
        e.key.toLowerCase() === 'r' &&
        screen === 'playing' &&
        !codexOpen &&
        inspectedSlot === null &&
        match.phase === 'pre_roll' &&
        !match.players[match.activeSlot].isAi
      ) {
        e.preventDefault();
        handleRollDice();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    codexOpen,
    handleRollDice,
    inspectedSlot,
    match.activeSlot,
    match.phase,
    match.players,
    screen,
    startNewMatch,
    toggleMute,
  ]);

  // Compute active pre-roll attack preview for hover or selected move
  const activePlayer = match.players[match.activeSlot];
  const previewSelection = selectedAttack ?? hoveredAttack;
  const attackPreview = useMemo(() => {
    if (
      !previewSelection ||
      activePlayer.isAi ||
      match.hasAttackedThisTurn ||
      match.phase !== 'pre_roll'
    ) {
      return null;
    }
    return previewAttackOutcome(match, match.activeSlot, previewSelection);
  }, [activePlayer.isAi, match, previewSelection]);

  if (screen === 'title') {
    return (
      <>
        <TitleScreen
          p1Hero={p1Hero}
          p2Hero={p2Hero}
          mode={mode}
          onSelectP1={setP1Hero}
          onSelectP2={setP2Hero}
          onSelectMode={setMode}
          onStart={() => startNewMatch()}
          onOpenCodex={() => setCodexOpen(true)}
        />
        {codexOpen && <CodexModal onClose={() => setCodexOpen(false)} />}
        <OfflineIndicator />
      </>
    );
  }

  const bannerToneClass: Record<string, string> = {
    attack: 'border-red-500/40 bg-red-950/35 text-red-100',
    defense: 'border-sky-400/40 bg-sky-950/35 text-sky-100',
    self: 'border-emerald-400/40 bg-emerald-950/35 text-emerald-100',
    hazard: 'border-fuchsia-500/40 bg-fuchsia-950/35 text-fuchsia-100',
    collapse: 'border-red-500/70 bg-red-950/60 text-red-100',
    clash: 'border-amber-400/50 bg-amber-950/40 text-amber-100',
    info: 'border-white/10 bg-[#121926] text-slate-100',
  };

  return (
    <div className="tabletop-surface flex min-h-screen w-full flex-col px-3 py-3 sm:px-5 lg:px-6">
      {/* Compact Game Arena Top HUD Strip */}
      <div className="mx-auto mb-2.5 flex w-full max-w-[1400px] items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-2xl font-extrabold tracking-wider text-white whitespace-nowrap">
            HERO ASCENT
          </span>
          <span className="hidden sm:inline text-xs text-slate-400">
            Turn <strong className="font-mono-num text-slate-100">{match.turnNumber}</strong>
            {' · '}
            <strong className="text-amber-300">{activePlayer.name}</strong>
          </span>
        </div>

        {/* Live Action Event Banner */}
        {match.banner && (
          <div
            data-testid="event-banner"
            className={`hidden md:flex max-w-xl flex-1 items-center justify-center gap-2.5 rounded-lg border px-3 py-1.5 text-xs ${
              bannerToneClass[match.banner.tone]
            }`}
          >
            {match.banner.sticker && (
              <PowerSticker id={match.banner.sticker} className="h-5 w-5 shrink-0" />
            )}
            <span className="truncate font-semibold">{match.banner.title}</span>
            <span aria-hidden="true" className="opacity-50">
              ·
            </span>
            <span className="truncate opacity-85">{match.banner.detail}</span>
          </div>
        )}

        {/* Compact Square Utility Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton variant="toolbar" />
          {mode === '2p' && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setFlipP2Tabletop((v) => !v);
              }}
              aria-label={
                flipP2Tabletop
                  ? 'Disable tabletop face-to-face flip for Player 2'
                  : 'Flip Player 2 panel 180 degrees for face-to-face tablet play'
              }
              aria-pressed={flipP2Tabletop}
              title="Tabletop 180° Flip for Player 2"
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                flipP2Tabletop
                  ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                  : 'border-white/12 bg-[#121926] text-slate-300 hover:border-amber-400/50 hover:text-white'
              }`}
            >
              <FlipVertical2 className="h-4 w-4" />
              <span className="hidden sm:inline">Flip P2</span>
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setCodexOpen(true);
            }}
            aria-label="Open Power Codex and Rules (H)"
            title="Power Codex [H]"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            <BookOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              toggleMute();
            }}
            aria-label={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
            title={muted ? 'Unmute [M]' : 'Mute [M]'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setScreen('paused');
            }}
            aria-label="Pause Match (P)"
            title="Pause [P]"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            <Pause className="h-4 w-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              startNewMatch();
            }}
            aria-label="Restart Match"
            title="Restart Match"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile-only Event Banner */}
      {match.banner && (
        <div
          className={`mb-2.5 flex md:hidden items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
            bannerToneClass[match.banner.tone]
          }`}
        >
          {match.banner.sticker && (
            <PowerSticker id={match.banner.sticker} className="h-5 w-5 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate font-bold">{match.banner.title}</div>
            <div className="truncate opacity-85">{match.banner.detail}</div>
          </div>
        </div>
      )}

      {/* Three-Column Tabletop Arena:
          Desktop (lg): P1 Dock (Left, Dice Bottom-Left) | Center 10x10 Board | P2 Dock (Right, Dice Top-Right)
          Mobile / Tablet (<lg): P2 Dock (Top) -> Center Board -> P1 Dock (Bottom) */}
      <div className="mx-auto grid w-full max-w-[1420px] flex-1 grid-cols-1 items-start gap-3.5 lg:grid-cols-[305px_minmax(0,1fr)_305px]">
        {/* Player 1 Dock */}
        <div className="order-3 lg:order-1">
          <PlayerDock
            player={match.players[0]}
            match={match}
            diceValue={diceValues[0]}
            diceRolling={diceRolling}
            rollCount={rollCounts[0]}
            stance={stance}
            selectedAttack={match.activeSlot === 0 ? selectedAttack : null}
            onSelectStance={setStance}
            onTapDice={() => handleRollDice()}
            onSelectAttack={setSelectedAttack}
            onHoverAttack={setHoveredAttack}
            onUseSignature={handleUseSignature}
            onInspectHero={setInspectedSlot}
          />
        </div>

        {/* Center: 10x10 Hero Board + Pre-Roll Tactical Attack Confirm Bar */}
        <div className="order-2 flex flex-col gap-3">
          <HeroBoard
            match={match}
            displayPositions={displayPositions}
            attackPreview={attackPreview}
            impactSlot={impactSlot}
            clashFx={clashFx}
          />

          {/* Pre-Roll Tactical Attack Preview & Confirm Bar */}
          {attackPreview && selectedAttack && (
            <div
              data-testid="attack-confirm-bar"
              className="mx-auto flex w-full max-w-[650px] flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/60 bg-[#171622] px-4 py-3 shadow-lg"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <PowerSticker id={attackPreview.attack.sticker} className="h-10 w-10 shrink-0" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-white">{attackPreview.attack.name}</span>
                    <span className="font-mono-num font-bold text-amber-300">
                      {attackPreview.xpCost > 0 ? `-${attackPreview.xpCost} XP` : 'FREE CARD'}
                    </span>
                    <span className="font-mono-num font-bold text-red-300">
                      -{attackPreview.effectiveDamage} HP
                    </span>
                    {attackPreview.attack.knockback > 0 && (
                      <span className="font-mono-num text-slate-300">
                        Tile {attackPreview.currentTargetPos} → {attackPreview.projectedTargetPos}
                      </span>
                    )}
                    {attackPreview.attack.freezeTurns > 0 && (
                      <span className="font-semibold text-cyan-300">Skip 1 Turn</span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs">
                    {attackPreview.landingWarning ? (
                      <span className="font-semibold text-amber-300">
                        {attackPreview.landingWarning}
                      </span>
                    ) : attackPreview.landingAdvantage ? (
                      <span className="font-semibold text-emerald-300">
                        {attackPreview.landingAdvantage}
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        Clean pre-roll strike on Tile {attackPreview.projectedTargetPos}
                        {attackPreview.defenderDefenseCount > 0
                          ? ` · Rival has ${attackPreview.defenderDefenseCount} auto-defense${
                              attackPreview.defenderDefenseCount > 1 ? 's' : ''
                            }`
                          : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleLaunchAttack(selectedAttack)}
                  className="rounded-lg bg-red-500 px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-red-400 whitespace-nowrap cursor-pointer"
                >
                  Launch Attack
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAttack(null)}
                  className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Player 2 / CPU Dock */}
        <div className="order-1 lg:order-3">
          <PlayerDock
            player={match.players[1]}
            match={match}
            diceValue={diceValues[1]}
            diceRolling={diceRolling}
            rollCount={rollCounts[1]}
            stance={stance}
            selectedAttack={match.activeSlot === 1 ? selectedAttack : null}
            flippedForTabletop={mode === '2p' && flipP2Tabletop}
            onSelectStance={setStance}
            onTapDice={() => handleRollDice()}
            onSelectAttack={setSelectedAttack}
            onHoverAttack={setHoveredAttack}
            onUseSignature={handleUseSignature}
            onInspectHero={setInspectedSlot}
          />
        </div>
      </div>

      {/* Hero Character Attack & XP Inspector Modal */}
      {inspectedSlot !== null && (
        <HeroInspectorModal
          player={match.players[inspectedSlot]}
          match={match}
          onSelectAttack={(sel) => {
            if (match.activeSlot === inspectedSlot) {
              setSelectedAttack(sel);
            }
          }}
          onClose={() => setInspectedSlot(null)}
        />
      )}

      {/* Full Inventory Replacement Modal */}
      {match.phase === 'inventory_full' && (
        <InventorySwapModal match={match} onSwap={handleInventorySwap} />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          onResume={() => setScreen('playing')}
          onRestart={() => startNewMatch()}
          onReturnTitle={() => {
            clearAllTimers();
            setScreen('title');
          }}
        />
      )}

      {/* Victory Modal */}
      {screen === 'gameover' && (
        <VictoryModal
          match={match}
          onPlayAgain={() => startNewMatch()}
          onReturnTitle={() => {
            clearAllTimers();
            setScreen('title');
          }}
        />
      )}

      {/* Pop-Out 3D Tabletop Dice Throw Overlay */}
      <DiceThrowOverlay fx={diceThrowFx} />

      {/* Hero vs Hero Attack Clash Animation Overlay */}
      <AttackClashOverlay fx={clashFx} onDismiss={() => setClashFx(null)} />

      {/* Power Codex & Rules Modal */}
      {codexOpen && <CodexModal onClose={() => setCodexOpen(false)} />}

      {/* Offline Status Pill */}
      <OfflineIndicator />
    </div>
  );
}
