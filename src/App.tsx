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
  clearSavedMatchFromIndexedDB,
  loadMatchFromIndexedDB,
  SavedMatchSnapshot,
  saveMatchToIndexedDB,
} from './game/storage';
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
import { HeroBoard, MoveTrailFX } from './components/HeroBoard';
import { HeroInspectorModal } from './components/HeroInspectorModal';
import { MobilePowerDrawer } from './components/MobilePowerDrawer';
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
  diceModesEnabled: boolean;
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
          diceModesEnabled: parsed.diceModesEnabled === true,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { p1Hero: 'thor', p2Hero: 'goku', mode: '2p', diceModesEnabled: false };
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
  const [diceModesEnabled, setDiceModesEnabled] = useState<boolean>(
    initialPrefs.diceModesEnabled
  );

  const [screen, setScreen] = useState<AppScreenState>(autoStart ? 'playing' : 'title');
  const [match, setMatch] = useState<MatchState>(() =>
    createInitialMatch(
      initialPrefs.p1Hero,
      initialPrefs.p2Hero,
      initialPrefs.mode,
      initialPrefs.diceModesEnabled
    )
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
  const [mobileDrawer, setMobileDrawer] = useState<{
    slot: 0 | 1;
    tab: 'attacks' | 'defenses';
  } | null>(null);
  const [impactSlot, setImpactSlot] = useState<0 | 1 | null>(null);
  const [clashFx, setClashFx] = useState<AttackClashFX | null>(null);
  const [moveTrailFx, setMoveTrailFx] = useState<MoveTrailFX | null>(null);
  const [diceThrowFx, setDiceThrowFx] = useState<DiceThrowFX | null>(null);
  const [savedMatch, setSavedMatch] = useState<SavedMatchSnapshot | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [codexOpen, setCodexOpen] = useState<boolean>(false);

  const timersRef = useRef<number[]>([]);
  const clashIdRef = useRef<number>(1);
  const trailIdRef = useRef<number>(1);
  const throwIdRef = useRef<number>(1);
  const matchRef = useRef<MatchState>(match);
  matchRef.current = match;
  const pendingAfterClashRef = useRef<(() => void) | null>(null);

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
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ p1Hero, p2Hero, mode, diceModesEnabled })
      );
    } catch {
      // ignore
    }
  }, [p1Hero, p2Hero, mode, diceModesEnabled]);

  // Sync game state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Load any saved in-progress match from IndexedDB on initial load
  useEffect(() => {
    let active = true;
    loadMatchFromIndexedDB().then((snapshot) => {
      if (active && snapshot) {
        setSavedMatch(snapshot);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-save ongoing match progress to IndexedDB so page reloads never lose progress
  useEffect(() => {
    if ((screen === 'playing' || screen === 'paused') && match.phase !== 'victory') {
      const snapshot: SavedMatchSnapshot = {
        match,
        diceValues,
        rollCounts,
        flipP2Tabletop,
        savedAt: Date.now(),
      };
      setSavedMatch(snapshot);
      void saveMatchToIndexedDB(snapshot);
    }
  }, [diceValues, flipP2Tabletop, match, rollCounts, screen]);

  // Sync display positions whenever match finishes non-step position changes (warps, knockbacks, collapses)
  useEffect(() => {
    if (match.phase !== 'animating') {
      setDisplayPositions([match.players[0].position, match.players[1].position]);
    }
    if (match.phase === 'victory' && screen === 'playing') {
      soundEngine.playVictory();
      setSavedMatch(null);
      void clearSavedMatchFromIndexedDB();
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

  const activeClashIdRef = useRef<number | null>(null);

  const dismissClashOverlay = useCallback(() => {
    activeClashIdRef.current = null;
    setClashFx(null);
    const nextStep = pendingAfterClashRef.current;
    pendingAfterClashRef.current = null;
    if (nextStep) {
      nextStep();
    }
  }, []);

  const triggerClashAnimation = useCallback(
    (fxData: Omit<AttackClashFX, 'id'>, onAfterClash?: () => void, durationMs = 1400) => {
      const id = clashIdRef.current++;
      activeClashIdRef.current = id;
      pendingAfterClashRef.current = onAfterClash ?? null;
      setClashFx({ ...fxData, id });
      schedule(() => {
        if (activeClashIdRef.current === id) {
          activeClashIdRef.current = null;
          setClashFx(null);
          const nextStep = pendingAfterClashRef.current;
          pendingAfterClashRef.current = null;
          if (nextStep) {
            schedule(nextStep, 20);
          }
        }
      }, durationMs);
    },
    [schedule]
  );

  // Smooth tile-by-tile movement animation with visible Tile X -> Tile Y trail on the board
  const animateBoardShift = useCallback(
    (
      slot: 0 | 1,
      heroName: string,
      fromTile: number,
      toTile: number,
      tone: MoveTrailFX['tone'],
      onDone: () => void
    ) => {
      if (fromTile === toTile) {
        onDone();
        return;
      }

      const trailId = trailIdRef.current++;
      setMoveTrailFx({
        id: trailId,
        slot,
        fromTile,
        toTile,
        tone,
        label: `${heroName}: Tile ${fromTile} → ${toTile}`,
      });

      const dist = Math.abs(toTile - fromTile);
      const dir = toTile > fromTile ? 1 : -1;
      const steps: number[] = [];
      if (dist <= 8) {
        for (let i = 1; i <= dist; i++) {
          steps.push(fromTile + dir * i);
        }
      } else {
        const hopCount = 8;
        for (let i = 1; i <= hopCount; i++) {
          const tile =
            i === hopCount
              ? toTile
              : Math.round(fromTile + ((toTile - fromTile) * i) / hopCount);
          if (steps[steps.length - 1] !== tile) {
            steps.push(tile);
          }
        }
      }

      const stepMs = dist <= 8 ? 220 : 145;
      const startDelay = 160;

      steps.forEach((tile, idx) => {
        schedule(() => {
          soundEngine.playStepHop(idx + 1);
          setDisplayPositions((prev) =>
            slot === 0 ? [tile, prev[1]] : [prev[0], tile]
          );
        }, startDelay + idx * stepMs);
      });

      const landingMs = startDelay + steps.length * stepMs;
      schedule(() => {
        if (tone !== 'boost') {
          triggerImpactFlash(slot);
        }
      }, landingMs);

      // Keep the Tile X -> Y trail visible briefly after landing so movement is unmistakable
      schedule(() => {
        setMoveTrailFx((curr) => (curr?.id === trailId ? null : curr));
        onDone();
      }, landingMs + 850);
    },
    [schedule, triggerImpactFlash]
  );

  const startNewMatch = useCallback(
    (
      nextP1 = p1Hero,
      nextP2 = p2Hero,
      nextMode = mode,
      nextDiceModes = diceModesEnabled
    ) => {
      clearAllTimers();
      activeClashIdRef.current = null;
      pendingAfterClashRef.current = null;
      soundEngine.stopVoiceover();
      const fresh = createInitialMatch(nextP1, nextP2, nextMode, nextDiceModes);
      setMatch(fresh);
      setDisplayPositions([1, 1]);
      setStance('standard');
      setSelectedAttack(null);
      setHoveredAttack(null);
      setInspectedSlot(null);
      setMobileDrawer(null);
      setClashFx(null);
      setMoveTrailFx(null);
      setDiceThrowFx(null);
      setDiceRolling(false);
      setCodexOpen(false);
      setScreen('playing');
      document.body.dataset.state = 'playing';
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [clearAllTimers, diceModesEnabled, mode, p1Hero, p2Hero]
  );

  const handleResumeSavedMatch = useCallback(() => {
    if (!savedMatch) return;
    clearAllTimers();
    activeClashIdRef.current = null;
    pendingAfterClashRef.current = null;
    soundEngine.stopVoiceover();

    const restored = savedMatch.match;
    setP1Hero(restored.players[0].heroId);
    setP2Hero(restored.players[1].heroId);
    setMode(restored.mode);
    setDiceModesEnabled(restored.diceModesEnabled);
    setMatch(restored);
    setDisplayPositions([restored.players[0].position, restored.players[1].position]);
    setDiceValues(savedMatch.diceValues);
    setRollCounts(savedMatch.rollCounts);
    setFlipP2Tabletop(savedMatch.flipP2Tabletop);
    setStance('standard');
    setSelectedAttack(null);
    setHoveredAttack(null);
    setInspectedSlot(null);
    setMobileDrawer(null);
    setClashFx(null);
    setMoveTrailFx(null);
    setDiceThrowFx(null);
    setDiceRolling(false);
    setCodexOpen(false);
    setScreen('playing');
    document.body.dataset.state = 'playing';
  }, [clearAllTimers, savedMatch]);

  const handleDiscardSavedMatch = useCallback(() => {
    setSavedMatch(null);
    void clearSavedMatchFromIndexedDB();
  }, []);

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
      const chosenStance = match.diceModesEnabled ? forcedStance ?? stance : 'standard';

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

      // Synchronized superhero landing impact sound as the 3D die slams onto the board
      schedule(() => {
        soundEngine.playDiceBounce(activePlayer.heroId);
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

        // After hops finish, resolve XP charge + tile effect / clash and animate any secondary push/warp
        schedule(() => {
          const latest = matchRef.current;
          const next = resolveDiceMove(latest, effectiveStance, dieFace, steps, hpCost, xpGain);
          const tone = next.banner?.tone;
          const oppSlot: 0 | 1 = latest.activeSlot === 0 ? 1 : 0;
          const oppBefore = latest.players[oppSlot].position;
          const oppAfter = next.players[oppSlot].position;
          const activeAfter = next.players[latest.activeSlot].position;
          const finalPhase = next.phase;

          setStance('standard');

          if (tone === 'clash') {
            soundEngine.playAttackHit();
            soundEngine.announceClash(
              HEROES[latest.players[latest.activeSlot].heroId].name,
              latest.players[latest.activeSlot].heroId,
              HEROES[latest.players[oppSlot].heroId].name
            );
            // Hold phase as 'animating' so rival stays at pre-knockback tile during clash overlay
            setMatch({ ...next, phase: 'animating' });
            triggerClashAnimation(
              {
                attackerSlot: latest.activeSlot,
                defenderSlot: oppSlot,
                attackerHeroId: latest.players[latest.activeSlot].heroId,
                defenderHeroId: latest.players[oppSlot].heroId,
                fromTile: endPos,
                toTile: endPos,
                powerName: 'Head-to-Head Hero Clash',
                attackSticker: 'storm_surge',
                outcome: 'clash',
                headline: `${HEROES[latest.players[latest.activeSlot].heroId].name} Slams ${HEROES[latest.players[oppSlot].heroId].name}!`,
                subline:
                  next.banner?.detail ?? 'Dealt 10 HP bump damage and pushed rival back 2 tiles!',
                boardCallout:
                  oppBefore !== oppAfter
                    ? `TILE ${oppBefore} → ${oppAfter}`
                    : 'CLASH -10 HP!',
                beamColor: '#F59E0B',
              },
              () => {
                if (oppBefore !== oppAfter) {
                  animateBoardShift(
                    oppSlot,
                    HEROES[latest.players[oppSlot].heroId].name,
                    oppBefore,
                    oppAfter,
                    'knockback',
                    () => setMatch((curr) => ({ ...curr, phase: finalPhase }))
                  );
                } else {
                  triggerImpactFlash(oppSlot);
                  setMatch((curr) => ({ ...curr, phase: finalPhase }));
                }
              }
            );
            return;
          }

          if (tone === 'self') soundEngine.playPowerUp();
          else if (tone === 'hazard') soundEngine.playHazard();
          else if (tone === 'collapse') soundEngine.playCollapse();

          // If landing on a self-boost, hazard, or collapse moved the active hero further, animate Tile X -> Y!
          if (activeAfter !== endPos) {
            setMatch({ ...next, phase: 'animating' });
            animateBoardShift(
              latest.activeSlot,
              HEROES[latest.players[latest.activeSlot].heroId].name,
              endPos,
              activeAfter,
              tone === 'collapse'
                ? 'collapse'
                : activeAfter > endPos
                ? 'boost'
                : 'knockback',
              () => setMatch((curr) => ({ ...curr, phase: finalPhase }))
            );
            return;
          }

          if (tone === 'collapse') {
            triggerImpactFlash(latest.activeSlot);
          }
          setMatch(next);
        }, totalHops * stepMs + 90);
      }, tumbleMs);
    },
    [
      animateBoardShift,
      diceRolling,
      match.activeSlot,
      match.diceModesEnabled,
      match.phase,
      match.players,
      schedule,
      screen,
      stance,
      triggerClashAnimation,
      triggerImpactFlash,
    ]
  );

  // Confirm & launch Pre-Roll Attack:
  // Step 1: Announce attack + comic clash overlay (board tokens stay at pre-attack positions!)
  // Step 2: After overlay closes, visibly hop moved character tile-by-tile from Tile X -> Tile Y with trail!
  const handleLaunchAttack = useCallback(
    (selection: AttackSelection) => {
      if (
        match.phase !== 'pre_roll' ||
        match.hasAttackedThisTurn ||
        match.players[match.activeSlot].attackCooldownTurns > 0 ||
        diceRolling ||
        clashFx
      ) {
        return;
      }

      setSelectedAttack(null);
      setHoveredAttack(null);

      const prev = match;
      const prePositions: [number, number] = [
        prev.players[0].position,
        prev.players[1].position,
      ];
      const next = initiateAttack(prev, selection);
      const res = next.lastAttackOutcome;

      if (!res || res.id === prev.lastAttackOutcome?.id) {
        setMatch(next);
        return;
      }

      const attackDef = ATTACK_POWERS[res.attackId];
      const defenseDef = res.defenseUsedId ? DEFENSE_POWERS[res.defenseUsedId] : null;
      const attacker = prev.players[res.attackerSlot];
      const defender = prev.players[res.defenderSlot];
      const finalPhase = next.phase;

      // Determine which hero moved on the board (defender knockback/dodge/collapse, or attacker on reflect)
      const movedSlot: 0 | 1 | null =
        next.players[res.defenderSlot].position !== prePositions[res.defenderSlot]
          ? res.defenderSlot
          : next.players[res.attackerSlot].position !== prePositions[res.attackerSlot]
          ? res.attackerSlot
          : null;
      const moveFrom = movedSlot !== null ? prePositions[movedSlot] : null;
      const moveTo = movedSlot !== null ? next.players[movedSlot].position : null;

      let clashKind: ClashOutcomeKind = 'hit';
      let beamColor = ATTACK_BEAM_COLORS[res.attackId] ?? '#EF4444';

      // Play this specific attack's unique superhero sound effect!
      soundEngine.playAttackSound(res.attackId);

      if (res.outcome === 'reflected') {
        clashKind = 'reflected';
        beamColor = '#818CF8';
        schedule(() => soundEngine.playShieldBlock(), 180);
      } else if (res.outcome === 'dodged') {
        clashKind = 'dodged';
        beamColor = '#34D399';
        schedule(() => soundEngine.playShieldBlock(), 180);
      } else if (res.outcome === 'blocked' || res.outcome === 'mitigated') {
        clashKind = 'blocked';
        beamColor = '#38BDF8';
        schedule(() => soundEngine.playShieldBlock(), 180);
      } else if (res.outcome === 'collapse') {
        clashKind = 'collapse';
        schedule(() => soundEngine.playCollapse(), 240);
      } else {
        clashKind = 'hit';
      }

      // Hold tokens at pre-attack positions while Step 1 (Attack Announcement) plays
      setDisplayPositions(prePositions);
      setMatch({ ...next, phase: 'animating' });

      const runPostAnnouncementMove = () => {
        if (movedSlot !== null && moveFrom !== null && moveTo !== null && moveFrom !== moveTo) {
          const movedHeroName = HEROES[next.players[movedSlot].heroId].name;
          const moveTone: MoveTrailFX['tone'] =
            res.outcome === 'collapse'
              ? 'collapse'
              : moveTo > moveFrom
              ? 'boost'
              : 'knockback';
          animateBoardShift(movedSlot, movedHeroName, moveFrom, moveTo, moveTone, () => {
            setMatch((curr) => ({ ...curr, phase: finalPhase }));
          });
        } else {
          if (res.outcome === 'reflected') {
            triggerImpactFlash(res.attackerSlot);
          } else if (res.outcome === 'hit' || res.outcome === 'collapse' || res.outcome === 'frozen') {
            triggerImpactFlash(res.defenderSlot);
          }
          setMatch((curr) => ({ ...curr, phase: finalPhase }));
        }
      };

      if (attackDef) {
        soundEngine.announceAttack({
          attackerName: HEROES[attacker.heroId].name,
          attackerHeroId: attacker.heroId,
          attackName: attackDef.name,
          outcome: res.outcome,
          defenseName: defenseDef?.name ?? null,
        });

        const moveSuffix =
          movedSlot !== null && moveFrom !== null && moveTo !== null && moveFrom !== moveTo
            ? ` · Tile ${moveFrom} → ${moveTo}`
            : '';

        triggerClashAnimation(
          {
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
            subline: `${res.subline}${moveSuffix}`,
            boardCallout:
              movedSlot !== null && moveFrom !== null && moveTo !== null && moveFrom !== moveTo
                ? `TILE ${moveFrom} → ${moveTo}`
                : res.boardCallout,
            beamColor,
          },
          runPostAnnouncementMove,
          1350
        );
      } else {
        runPostAnnouncementMove();
      }
    },
    [
      animateBoardShift,
      clashFx,
      diceRolling,
      match,
      schedule,
      triggerClashAnimation,
      triggerImpactFlash,
    ]
  );

  const handleUseSignature = useCallback(() => {
    if (match.phase !== 'pre_roll' || diceRolling || clashFx) return;
    const prev = match;
    const activeSlot = prev.activeSlot;
    const current = prev.players[activeSlot];
    const hero = HEROES[current.heroId];
    const fromTile = current.position;

    soundEngine.playPowerUp();
    soundEngine.announceSignature(hero.name, current.heroId, hero.signatureName);
    setSelectedAttack(null);

    const next = activateHeroSignature(prev);
    const toTile = next.players[activeSlot].position;
    const finalPhase = next.phase;

    if (fromTile !== toTile) {
      setDisplayPositions([prev.players[0].position, prev.players[1].position]);
      setMatch({ ...next, phase: 'animating' });
      // Brief pause so the signature name voiceover leads into the on-board tile-by-tile movement!
      schedule(() => {
        animateBoardShift(activeSlot, hero.name, fromTile, toTile, 'boost', () => {
          setMatch((curr) => ({ ...curr, phase: finalPhase }));
        });
      }, 360);
    } else {
      setMatch(next);
    }
  }, [animateBoardShift, clashFx, diceRolling, match, schedule]);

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
        if (mobileDrawer !== null) {
          setMobileDrawer(null);
        } else if (inspectedSlot !== null) {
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
    mobileDrawer,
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
      activePlayer.attackCooldownTurns > 0 ||
      match.phase !== 'pre_roll'
    ) {
      return null;
    }
    return previewAttackOutcome(match, match.activeSlot, previewSelection);
  }, [activePlayer.attackCooldownTurns, activePlayer.isAi, match, previewSelection]);

  if (screen === 'title') {
    return (
      <>
        <TitleScreen
          p1Hero={p1Hero}
          p2Hero={p2Hero}
          mode={mode}
          diceModesEnabled={diceModesEnabled}
          savedMatch={savedMatch}
          onSelectP1={setP1Hero}
          onSelectP2={setP2Hero}
          onSelectMode={setMode}
          onToggleDiceModes={setDiceModesEnabled}
          onResumeSavedMatch={handleResumeSavedMatch}
          onDiscardSavedMatch={handleDiscardSavedMatch}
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
    <div className="tabletop-surface flex h-[100dvh] w-full flex-col overflow-hidden px-2 py-1.5 sm:px-4 sm:py-2.5 lg:px-5 lg:py-3 touch-manipulation">
      {/* Compact Game Arena Top HUD Strip */}
      <div className="mx-auto mb-1.5 lg:mb-2 flex w-full max-w-[1400px] shrink-0 items-center justify-between gap-2 lg:gap-4">
        <div className="flex shrink-0 items-baseline gap-2 lg:gap-3">
          <span className="font-display text-lg sm:text-2xl font-extrabold tracking-wider text-white whitespace-nowrap">
            HERO ASCENT
          </span>
          <span className="text-[11px] sm:text-xs text-slate-400 whitespace-nowrap">
            <span className="sm:hidden font-mono-num">
              T{match.turnNumber} ·{' '}
              <strong className={match.activeSlot === 1 ? 'text-sky-300' : 'text-amber-300'}>
                {HEROES[activePlayer.heroId].name}
              </strong>
            </span>
            <span className="hidden sm:inline">
              Turn <strong className="font-mono-num text-slate-100">{match.turnNumber}</strong>
              {' · '}
              <strong className={match.activeSlot === 1 ? 'text-sky-300' : 'text-amber-300'}>
                {activePlayer.name}
              </strong>
            </span>
          </span>
        </div>

        {/* Desktop Live Action Event Banner */}
        {match.banner && (
          <div
            data-testid="event-banner"
            className={`hidden md:flex min-w-0 max-w-xl flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${
              bannerToneClass[match.banner.tone]
            }`}
          >
            {match.banner.sticker && (
              <PowerSticker id={match.banner.sticker} className="h-5 w-5 shrink-0" />
            )}
            <span className="shrink-0 font-semibold">{match.banner.title}</span>
            <span aria-hidden="true" className="opacity-50">
              ·
            </span>
            <span className="min-w-0 truncate opacity-85">{match.banner.detail}</span>
          </div>
        )}

        {/* Compact Utility Controls (Streamlined on mobile; Codex & Restart live in Pause menu) */}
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
              className={`flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border px-2 sm:px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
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
            className="hidden lg:flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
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
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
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
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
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
            className="hidden lg:flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Ultra-Slim 1-Line Mobile Event Strip */}
      {match.banner && (
        <div
          className={`mb-1.5 flex shrink-0 md:hidden items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] leading-tight ${
            bannerToneClass[match.banner.tone]
          }`}
        >
          {match.banner.sticker && (
            <PowerSticker id={match.banner.sticker} className="h-4 w-4 shrink-0" />
          )}
          <span className="shrink-0 font-bold">{match.banner.title}</span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <span className="min-w-0 flex-1 truncate opacity-85">{match.banner.detail}</span>
        </div>
      )}

      {/* Zero-Scroll Tabletop Arena (Mobile, Portrait Tablet, Landscape Tablet & Desktop):
          Desktop / Landscape Tablet (lg): P1 Dock (Left, Dice Bottom-Left) | Center 10x10 Board | P2 Dock (Right, Dice Top-Right)
          Mobile / Portrait Tablet (<lg): P2 Compact Bar (Top, Die Top-Right) -> Auto-Fit 10x10 Board -> P1 Compact Bar (Bottom, Die Bottom-Left) */}
      <div className="mx-auto flex w-full max-w-[1420px] min-h-0 flex-1 flex-col justify-between gap-1.5 lg:grid lg:grid-cols-[248px_minmax(0,1fr)_248px] xl:grid-cols-[295px_minmax(0,1fr)_295px] lg:items-start lg:gap-3 xl:gap-3.5">
        {/* Player 1 Dock */}
        <div className="order-3 shrink-0 lg:order-1 lg:flex lg:h-full lg:min-h-0 lg:flex-col">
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
            onOpenMobileDrawer={(slot, tab) => setMobileDrawer({ slot, tab })}
          />
        </div>

        {/* Center: Auto-Fit 10x10 Hero Board + Pre-Roll Tactical Attack Confirm Bar */}
        <div className="order-2 flex min-h-0 flex-1 flex-col items-center justify-center gap-2 lg:h-full lg:justify-start lg:gap-2.5">
          <HeroBoard
            match={match}
            displayPositions={displayPositions}
            attackPreview={attackPreview}
            impactSlot={impactSlot}
            clashFx={clashFx}
            moveTrailFx={moveTrailFx}
          />

          {/* Pre-Roll Tactical Attack Preview & Confirm Bar (desktop / non-drawer flow) */}
          {attackPreview && selectedAttack && !mobileDrawer && (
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
        <div className="order-1 shrink-0 lg:order-3 lg:flex lg:h-full lg:min-h-0 lg:flex-col">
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
            onOpenMobileDrawer={(slot, tab) => setMobileDrawer({ slot, tab })}
          />
        </div>
      </div>

      {/* Mobile Slide-Up Power Drawer (Attacks + Auto-Defenses) */}
      {mobileDrawer !== null && (
        <MobilePowerDrawer
          player={match.players[mobileDrawer.slot]}
          match={match}
          tab={mobileDrawer.tab}
          selectedAttack={match.activeSlot === mobileDrawer.slot ? selectedAttack : null}
          onChangeTab={(tab) =>
            setMobileDrawer((curr) => (curr ? { ...curr, tab } : null))
          }
          onSelectAttack={(sel) => {
            if (match.activeSlot === mobileDrawer.slot) {
              setSelectedAttack(sel);
            }
          }}
          onLaunchAttack={handleLaunchAttack}
          onClose={() => setMobileDrawer(null)}
        />
      )}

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
          onOpenCodex={() => {
            setScreen('playing');
            setCodexOpen(true);
          }}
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
      <AttackClashOverlay fx={clashFx} onDismiss={dismissClashOverlay} />

      {/* Power Codex & Rules Modal */}
      {codexOpen && <CodexModal onClose={() => setCodexOpen(false)} />}

      {/* Offline Status Pill */}
      <OfflineIndicator />
    </div>
  );
}
