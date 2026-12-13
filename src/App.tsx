import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  FlipVertical2,
  Pause,
  RefreshCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AttackClashOverlay,
  AttackClashVisual,
} from './components/AttackClashOverlay';
import {
  ActiveDiceThrow,
  DiceThrowOverlay,
} from './components/DiceThrowOverlay';
import { ActiveBeam, HeroBoard, MovementTrail } from './components/HeroBoard';
import { HeroInspectorModal } from './components/HeroInspectorModal';
import { MobilePowerDrawer } from './components/MobilePowerDrawer';
import { CodexModal, VictoryModal } from './components/Modals';
import { PlayerDock } from './components/PlayerDock';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio';
import { ATTACK_POWERS, HEROES } from './game/catalog';
import {
  activateHeroSignature,
  chooseAiAttackSelection,
  chooseAiDiceMode,
  createInitialMatch,
  initiateAttack,
  previewAttackOutcome,
  resolveDiceMove,
  setDiceMode,
  shouldAiUseSignature,
} from './game/engine';
import { PausableScheduler } from './game/scheduler';
import {
  SavedMatchSnapshot,
  clearMatchProgress,
  loadMatchProgress,
  saveMatchProgress,
} from './game/storage';
import {
  AttackSelection,
  DiceMode,
  GameMode,
  HeroId,
  MatchState,
} from './game/types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const MATCH_STATE_WINDOW_KEY = '__HERO_ASCENT_STATE__';

export function App() {
  const [screen, setScreen] = useState<'title' | 'game'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'game';
    }
    return 'title';
  });
  const [p1Hero, setP1Hero] = useState<HeroId>('thor');
  const [p2Hero, setP2Hero] = useState<HeroId>('goku');
  const [gameMode, setGameMode] = useState<GameMode>('pvp');
  const [diceModesEnabled, setDiceModesEnabled] = useState<boolean>(false);

  const [match, setMatch] = useState<MatchState>(() =>
    createInitialMatch('thor', 'goku', 'pvp', false)
  );
  const [displayTiles, setDisplayTiles] = useState<[number, number]>([1, 1]);
  const [hoppingPlayer, setHoppingPlayer] = useState<0 | 1 | null>(null);
  const [hitPlayer, setHitPlayer] = useState<0 | 1 | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isRollingDie, setIsRollingDie] = useState(false);
  const [rollingPlayerIndex, setRollingPlayerIndex] = useState<0 | 1 | null>(null);
  const [playerDieValues, setPlayerDieValues] = useState<[number, number]>([6, 6]);
  const [activeDiceThrow, setActiveDiceThrow] = useState<ActiveDiceThrow | null>(null);
  const [selectedAttack, setSelectedAttack] = useState<AttackSelection | null>(null);
  const [attackBeam, setAttackBeam] = useState<ActiveBeam | null>(null);
  const [movementTrail, setMovementTrail] = useState<MovementTrail | null>(null);
  const [attackClash, setAttackClash] = useState<AttackClashVisual | null>(null);
  const [highlightTiles, setHighlightTiles] = useState<number[]>([]);
  const [shaking, setShaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [pauseMenuOpen, setPauseMenuOpen] = useState(false);
  const [flipP2Tabletop, setFlipP2Tabletop] = useState(false);
  const [inspectedPlayerIndex, setInspectedPlayerIndex] = useState<0 | 1 | null>(null);
  const [mobileDrawerPlayer, setMobileDrawerPlayer] = useState<0 | 1 | null>(null);
  const [savedMatch, setSavedMatch] = useState<SavedMatchSnapshot | null>(null);
  const [pwaPrompt, setPwaPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [updateWaiting, setUpdateWaiting] = useState(false);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const schedulerRef = useRef<PausableScheduler>(new PausableScheduler());
  const diceSkipActionRef = useRef<(() => void) | null>(null);
  const beamIdRef = useRef(1);
  const clashIdRef = useRef(1);
  const throwIdRef = useRef(1);
  const trailIdRef = useRef(1);

  const schedule = useCallback((fn: () => void, ms: number) => {
    return schedulerRef.current.schedule(fn, ms);
  }, []);

  const clearTimers = useCallback(() => {
    schedulerRef.current.clearAll();
    diceSkipActionRef.current = null;
  }, []);

  // Unlock Web Audio on first user gesture
  useEffect(() => {
    const unlock = () => {
      soundEngine.unlockAudio();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  // Pause scheduler whenever Pause Menu or Codex modal is open during gameplay
  useEffect(() => {
    if (screen === 'game' && (pauseMenuOpen || codexOpen)) {
      schedulerRef.current.pause();
    } else {
      schedulerRef.current.resume();
    }
  }, [screen, pauseMenuOpen, codexOpen]);

  // Listen for PWA install prompt & deferred SW update
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setPwaPrompt(e as BeforeInstallPromptEvent);
    };
    const handleSwUpdate = () => {
      setUpdateWaiting(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('hero-ascent-sw-update', handleSwUpdate);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('hero-ascent-sw-update', handleSwUpdate);
    };
  }, []);

  // Load any previously saved match from IndexedDB on initial mount
  useEffect(() => {
    let active = true;
    loadMatchProgress().then((snapshot) => {
      if (active && snapshot) {
        setSavedMatch(snapshot);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-save ongoing match progress into IndexedDB whenever state updates
  useEffect(() => {
    if (screen !== 'game') return;

    if (match.phase === 'victory') {
      clearMatchProgress().then(() => setSavedMatch(null));
      return;
    }

    const snapshotPayload = {
      match,
      p1Hero,
      p2Hero,
      gameMode,
      diceModesEnabled,
      flipP2Tabletop,
    };

    saveMatchProgress(snapshotPayload).then(() => {
      setSavedMatch({
        id: 'active_match',
        savedAt: Date.now(),
        ...snapshotPayload,
      });
    });
  }, [screen, match, p1Hero, p2Hero, gameMode, diceModesEnabled, flipP2Tabletop]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Mirror game state machine on document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state =
      screen === 'title'
        ? 'title'
        : match.phase === 'victory'
        ? 'gameover'
        : pauseMenuOpen
        ? 'paused'
        : 'playing';
  }, [screen, match.phase, pauseMenuOpen]);

  // Expose live state for automated browser checks
  useEffect(() => {
    (window as unknown as Record<string, unknown>)[MATCH_STATE_WINDOW_KEY] = {
      screen,
      turnNumber: match.turnNumber,
      activePlayerIndex: match.activePlayerIndex,
      turnHasRolled: match.turnHasRolled,
      phase: match.phase,
      diceModesEnabled: match.diceModesEnabled,
      p1: {
        hero: match.players[0].heroId,
        tile: match.players[0].tile,
        hp: match.players[0].hp,
        xp: match.players[0].xp,
        attackCooldown: match.players[0].attackCooldown,
      },
      p2: {
        hero: match.players[1].heroId,
        tile: match.players[1].tile,
        hp: match.players[1].hp,
        xp: match.players[1].xp,
        attackCooldown: match.players[1].attackCooldown,
      },
    };
  }, [screen, match]);

  const showNotice = useCallback(
    (msg: string) => {
      setToastNotice(msg);
      schedule(() => setToastNotice(null), 2400);
    },
    [schedule]
  );

  const triggerShake = useCallback(() => {
    setShaking(true);
    schedule(() => setShaking(false), 380);
  }, [schedule]);

  const triggerHit = useCallback(
    (playerIndex: 0 | 1) => {
      setHitPlayer(playerIndex);
      schedule(() => setHitPlayer(null), 500);
    },
    [schedule]
  );

  const triggerBeam = useCallback(
    (fromTile: number, toTile: number, color: string, label: string) => {
      const id = beamIdRef.current++;
      setAttackBeam({ fromTile, toTile, color, label, id });
      schedule(() => {
        setAttackBeam((prev) => (prev?.id === id ? null : prev));
      }, 650);
    },
    [schedule]
  );

  const triggerMovementTrail = useCallback(
    (
      fromTile: number,
      toTile: number,
      heroName: string,
      color: string,
      tone: 'drop' | 'collapse' | 'boost'
    ) => {
      if (fromTile === toTile) return;
      const id = trailIdRef.current++;
      setMovementTrail({ fromTile, toTile, heroName, color, tone, id });
      schedule(() => {
        setMovementTrail((prev) => (prev?.id === id ? null : prev));
      }, 1500);
    },
    [schedule]
  );

  const animateStepSequence = useCallback(
    (
      playerIndex: 0 | 1,
      steps: number[],
      finalTiles: [number, number],
      onComplete: () => void,
      stepDelayMs = 180
    ) => {
      if (steps.length === 0) {
        setDisplayTiles(finalTiles);
        onComplete();
        return;
      }

      let effectiveSteps = steps;
      if (steps.length > 10) {
        const sampled: number[] = [];
        const stride = Math.ceil(steps.length / 8);
        for (let i = 0; i < steps.length - 1; i += stride) {
          sampled.push(steps[i]);
        }
        sampled.push(steps[steps.length - 1]);
        effectiveSteps = sampled;
      }

      setHighlightTiles(effectiveSteps);
      effectiveSteps.forEach((tile, idx) => {
        schedule(() => {
          setHoppingPlayer(playerIndex);
          soundEngine.playStepHop(idx);
          setDisplayTiles((prev) =>
            playerIndex === 0 ? [tile, prev[1]] : [prev[0], tile]
          );
          schedule(() => setHoppingPlayer(null), Math.min(220, stepDelayMs + 25));
        }, idx * stepDelayMs);
      });

      schedule(() => {
        setDisplayTiles(finalTiles);
        setHighlightTiles([]);
        onComplete();
      }, effectiveSteps.length * stepDelayMs + 140);
    },
    [schedule]
  );

  const startNewMatch = useCallback(
    (hero1: HeroId, hero2: HeroId, mode: GameMode, extraDice = diceModesEnabled) => {
      clearTimers();
      soundEngine.stopVoiceover();
      const fresh = createInitialMatch(hero1, hero2, mode, extraDice);
      setMatch(fresh);
      setDisplayTiles([1, 1]);
      setSelectedAttack(null);
      setIsAnimating(false);
      setIsRollingDie(false);
      setRollingPlayerIndex(null);
      setActiveDiceThrow(null);
      setPlayerDieValues([6, 6]);
      setHighlightTiles([]);
      setAttackBeam(null);
      setMovementTrail(null);
      setAttackClash(null);
      setPauseMenuOpen(false);
      setInspectedPlayerIndex(null);
      setMobileDrawerPlayer(null);
      setScreen('game');
      soundEngine.playPowerUp();
    },
    [clearTimers, diceModesEnabled]
  );

  const handleResumeSavedMatch = useCallback(() => {
    if (!savedMatch) return;
    clearTimers();
    soundEngine.stopVoiceover();
    setP1Hero(savedMatch.p1Hero);
    setP2Hero(savedMatch.p2Hero);
    setGameMode(savedMatch.gameMode);
    setDiceModesEnabled(savedMatch.diceModesEnabled);
    setFlipP2Tabletop(savedMatch.flipP2Tabletop);
    setMatch(savedMatch.match);
    setDisplayTiles([
      savedMatch.match.players[0].tile,
      savedMatch.match.players[1].tile,
    ]);
    setSelectedAttack(null);
    setIsAnimating(false);
    setIsRollingDie(false);
    setRollingPlayerIndex(null);
    setActiveDiceThrow(null);
    setHighlightTiles([]);
    setAttackBeam(null);
    setMovementTrail(null);
    setAttackClash(null);
    setPauseMenuOpen(false);
    setInspectedPlayerIndex(null);
    setMobileDrawerPlayer(null);
    setScreen('game');
    soundEngine.playPowerUp();
  }, [savedMatch, clearTimers]);

  const handleDiscardSavedMatch = useCallback(() => {
    clearMatchProgress().then(() => setSavedMatch(null));
  }, []);

  const handleInstallPwa = useCallback(async () => {
    if (!pwaPrompt) return;
    try {
      await pwaPrompt.prompt();
      await pwaPrompt.userChoice;
      setPwaPrompt(null);
    } catch {
      // ignore cancelled prompt
    }
  }, [pwaPrompt]);

  const handleApplySwUpdate = useCallback(() => {
    const reg = (window as unknown as { __HERO_ASCENT_SW_REG__?: ServiceWorkerRegistration })
      .__HERO_ASCENT_SW_REG__;
    if (reg?.waiting) {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    window.location.reload();
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleSelectDiceMode = useCallback((mode: DiceMode) => {
    setMatch((prev) => setDiceMode(prev, mode));
  }, []);

  const handleRollDice = useCallback(() => {
    if (isAnimating || match.phase !== 'idle') return;

    const actorIdx = match.activePlayerIndex;
    const actor = match.players[actorIdx];
    const oppIdx: 0 | 1 = actorIdx === 0 ? 1 : 0;
    const opp = match.players[oppIdx];

    setSelectedAttack(null);
    setMobileDrawerPlayer(null);

    if (actor.skipTurns > 0) {
      setIsAnimating(true);
      const { nextState } = resolveDiceMove(match);
      soundEngine.playHazard();
      setMatch(nextState);
      schedule(() => setIsAnimating(false), 600);
      return;
    }

    const diceMode: DiceMode = match.diceModesEnabled ? match.selectedDiceMode : 'standard';
    const result = resolveDiceMove(match);
    const { nextState, movePath, clashTriggered, rawRoll } = result;
    const effective = nextState.lastRoll?.effective ?? rawRoll;

    setIsAnimating(true);
    setIsRollingDie(true);
    setRollingPlayerIndex(actorIdx);
    soundEngine.playHeroDiceRoll(actor.heroId);

    const throwId = throwIdRef.current++;
    setActiveDiceThrow({
      id: throwId,
      playerIndex: actorIdx,
      heroId: actor.heroId,
      value: rawRoll,
      effective,
      mode: diceMode,
      settled: false,
    });

    const settleAndMove = () => {
      diceSkipActionRef.current = null;
      setIsRollingDie(false);
      setRollingPlayerIndex(null);
      setPlayerDieValues((prev) =>
        actorIdx === 0 ? [rawRoll, prev[1]] : [prev[0], rawRoll]
      );
      setActiveDiceThrow((prev) =>
        prev?.id === throwId ? { ...prev, settled: true } : prev
      );
      soundEngine.playDiceBounce(actor.heroId);

      schedule(() => {
        setActiveDiceThrow((prev) => (prev?.id === throwId ? null : prev));

        const finalTiles: [number, number] = [
          nextState.players[0].tile,
          nextState.players[1].tile,
        ];

        animateStepSequence(
          actorIdx,
          movePath,
          finalTiles,
          () => {
            setMatch(nextState);

            if (clashTriggered) {
              soundEngine.playAttackHit();
              soundEngine.announceClash(actor.name, actor.heroId, opp.name);
              triggerShake();
              triggerHit(oppIdx);
              const clashId = clashIdRef.current++;
              setAttackClash({
                id: clashId,
                attackerHeroId: actor.heroId,
                defenderHeroId: opp.heroId,
                attackName: 'Hero Clash',
                attackIcon: '💥',
                outcome: 'clash',
                headline: 'HERO CLASH!',
                detail: `${actor.name} collided with ${opp.name} and knocked them back to Tile ${nextState.players[oppIdx].tile}!`,
                damageDealt: 10,
                knockbackApplied: Math.max(0, opp.tile - nextState.players[oppIdx].tile),
                defenderStartTile: opp.tile,
                defenderEndTile: nextState.players[oppIdx].tile,
              });
              schedule(() => {
                setAttackClash((prev) => (prev?.id === clashId ? null : prev));
              }, 1150);
            }

            const tone = nextState.lastEventBanner?.tone;
            if (tone === 'victory') {
              soundEngine.playVictory();
            } else if (tone === 'boost') {
              soundEngine.playPowerUp();
              if (nextState.players[actorIdx].tile - actor.tile >= 8) {
                triggerMovementTrail(
                  actor.tile,
                  nextState.players[actorIdx].tile,
                  actor.name,
                  '#34d399',
                  'boost'
                );
              }
            } else if (tone === 'collapse') {
              soundEngine.playCollapse();
              triggerShake();
              triggerHit(actorIdx);
              triggerMovementTrail(
                actor.tile,
                nextState.players[actorIdx].tile,
                actor.name,
                '#ef4444',
                'collapse'
              );
            } else if (tone === 'hazard') {
              soundEngine.playHazard();
              triggerShake();
              triggerHit(actorIdx);
            }

            setIsAnimating(false);
          },
          200
        );
      }, 850);
    };

    const settleTaskId = schedule(settleAndMove, 1050);
    diceSkipActionRef.current = () => {
      schedulerRef.current.cancel(settleTaskId);
      settleAndMove();
    };
  }, [
    isAnimating,
    match,
    schedule,
    animateStepSequence,
    triggerShake,
    triggerHit,
    triggerMovementTrail,
  ]);

  const handleLaunchAttack = useCallback(
    (selection: AttackSelection) => {
      if (isAnimating || match.phase !== 'idle') return;

      const attackerIdx = match.activePlayerIndex;
      const defenderIdx: 0 | 1 = attackerIdx === 0 ? 1 : 0;
      const attacker = match.players[attackerIdx];
      const defender = match.players[defenderIdx];

      if (match.turnHasRolled) {
        showNotice('🎲 Already rolled this turn — either Attack or Roll Dice, not both!');
        return;
      }
      if (attacker.skipTurns > 0) {
        showNotice('❄️ Stunned! Skip your roll before attacking.');
        return;
      }
      if (attacker.attackCooldown > 0) {
        showNotice(
          `⏳ Cooldown active — wait ${attacker.attackCooldown} more turn${
            attacker.attackCooldown > 1 ? 's' : ''
          } to attack!`
        );
        return;
      }

      const nextState = initiateAttack(match, selection);
      if (nextState === match || !nextState.lastAttackOutcome) {
        showNotice('Not enough Power XP for that attack yet.');
        return;
      }

      const outcome = nextState.lastAttackOutcome;
      const atkDef = ATTACK_POWERS[outcome.attackId];
      const attackerHero = HEROES[attacker.heroId];

      setIsAnimating(true);
      setSelectedAttack(null);
      setMobileDrawerPlayer(null);

      // Step 1: Announce ONLY the attack name + unique attack sound + Clash Overlay
      soundEngine.playAttackSound(outcome.attackId);
      soundEngine.announceAttack({
        attackerName: attacker.name,
        attackerHeroId: attacker.heroId,
        attackName: atkDef?.name ?? outcome.headline,
        outcome: outcome.outcome,
      });

      triggerBeam(
        attacker.tile,
        outcome.defenderStartTile,
        attackerHero.accentHex,
        atkDef?.name ?? 'Attack'
      );

      const clashId = clashIdRef.current++;
      setAttackClash({
        id: clashId,
        attackerHeroId: attacker.heroId,
        defenderHeroId: defender.heroId,
        attackName: atkDef?.name ?? 'Hero Attack',
        attackIcon: atkDef?.icon ?? '⚡',
        outcome: outcome.outcome,
        headline: outcome.headline,
        detail: outcome.detail,
        damageDealt: outcome.damageDealt,
        knockbackApplied: outcome.knockbackApplied,
        defenderStartTile: outcome.defenderStartTile,
        defenderEndTile: outcome.defenderEndTile,
      });

      // Step 2: AFTER announcement clears, animate defender visibly moving Tile X -> Tile Y
      schedule(() => {
        setAttackClash((prev) => (prev?.id === clashId ? null : prev));

        const startTile = outcome.defenderStartTile;
        const endTile = outcome.defenderEndTile;
        const finalTiles: [number, number] = [
          nextState.players[0].tile,
          nextState.players[1].tile,
        ];

        triggerHit(defenderIdx);
        triggerShake();
        if (outcome.outcome === 'collapse') {
          soundEngine.playCollapse();
        }

        if (startTile !== endTile) {
          const dropSteps: number[] = [];
          if (endTile < startTile) {
            for (let t = startTile - 1; t >= endTile; t--) {
              dropSteps.push(t);
            }
          } else {
            for (let t = startTile + 1; t <= endTile; t++) {
              dropSteps.push(t);
            }
          }

          triggerMovementTrail(
            startTile,
            endTile,
            defender.name,
            outcome.outcome === 'collapse' ? '#ef4444' : '#f59e0b',
            outcome.outcome === 'collapse' ? 'collapse' : 'drop'
          );

          animateStepSequence(
            defenderIdx,
            dropSteps,
            finalTiles,
            () => {
              setMatch(nextState);
              setIsAnimating(false);
            },
            150
          );
        } else {
          setDisplayTiles(finalTiles);
          setMatch(nextState);
          setIsAnimating(false);
        }
      }, 1300);
    },
    [
      isAnimating,
      match,
      showNotice,
      triggerBeam,
      schedule,
      triggerHit,
      triggerShake,
      triggerMovementTrail,
      animateStepSequence,
    ]
  );

  const handleActivateSignature = useCallback(() => {
    if (isAnimating || match.phase !== 'idle') return;
    const actorIdx = match.activePlayerIndex;
    const actor = match.players[actorIdx];
    const oppIdx: 0 | 1 = actorIdx === 0 ? 1 : 0;
    const hero = HEROES[actor.heroId];

    if (actor.signatureUsed || actor.skipTurns > 0) return;

    const { nextState, movePath } = activateHeroSignature(match);
    if (nextState === match) return;

    setIsAnimating(true);
    setSelectedAttack(null);
    setMobileDrawerPlayer(null);
    soundEngine.playPowerUp();
    soundEngine.announceSignature(actor.name, actor.heroId, hero.signatureName);

    const finalTiles: [number, number] = [
      nextState.players[0].tile,
      nextState.players[1].tile,
    ];

    if (actor.heroId === 'batman') {
      const prevOppTile = match.players[oppIdx].tile;
      const newOppTile = nextState.players[oppIdx].tile;
      triggerBeam(actor.tile, prevOppTile, hero.accentHex, hero.signatureName);
      triggerHit(oppIdx);
      triggerShake();
      const dropSteps: number[] = [];
      for (let t = prevOppTile - 1; t >= newOppTile; t--) dropSteps.push(t);
      if (prevOppTile !== newOppTile) {
        triggerMovementTrail(
          prevOppTile,
          newOppTile,
          match.players[oppIdx].name,
          '#f59e0b',
          'drop'
        );
      }
      animateStepSequence(
        oppIdx,
        dropSteps,
        finalTiles,
        () => {
          setMatch(nextState);
          setIsAnimating(false);
        },
        140
      );
      return;
    }

    if (movePath.length > 0) {
      triggerMovementTrail(
        actor.tile,
        nextState.players[actorIdx].tile,
        actor.name,
        '#34d399',
        'boost'
      );
    }

    animateStepSequence(
      actorIdx,
      movePath,
      finalTiles,
      () => {
        setMatch(nextState);
        if (nextState.phase === 'victory') {
          soundEngine.playVictory();
        }
        setIsAnimating(false);
      },
      140
    );
  }, [
    isAnimating,
    match,
    triggerBeam,
    triggerHit,
    triggerShake,
    triggerMovementTrail,
    animateStepSequence,
  ]);

  // Keyboard shortcuts matching khvr1993.github.io/heros-ladder
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();

      if (key === 'm') {
        handleToggleMute();
        return;
      }
      if (key === 'h') {
        setCodexOpen((prev) => !prev);
        return;
      }
      if (key === 'escape') {
        if (codexOpen) {
          setCodexOpen(false);
        } else if (inspectedPlayerIndex !== null) {
          setInspectedPlayerIndex(null);
        } else if (mobileDrawerPlayer !== null) {
          setMobileDrawerPlayer(null);
        } else if (screen === 'game') {
          setPauseMenuOpen((prev) => !prev);
        }
        return;
      }
      if (screen === 'title' && !codexOpen && (e.key === 'Enter' || e.key === ' ')) {
        if (!(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          startNewMatch(p1Hero, p2Hero, gameMode, diceModesEnabled);
        }
        return;
      }
      if (
        screen === 'game' &&
        !pauseMenuOpen &&
        !codexOpen &&
        key === 'r' &&
        !isAnimating &&
        match.phase === 'idle' &&
        !match.players[match.activePlayerIndex].isAI
      ) {
        e.preventDefault();
        handleRollDice();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    codexOpen,
    pauseMenuOpen,
    inspectedPlayerIndex,
    mobileDrawerPlayer,
    p1Hero,
    p2Hero,
    gameMode,
    diceModesEnabled,
    isAnimating,
    match,
    startNewMatch,
    handleToggleMute,
    handleRollDice,
  ]);

  // Tactical AI Turn Driver
  useEffect(() => {
    if (screen !== 'game') return;
    if (isAnimating || pauseMenuOpen || codexOpen) return;
    if (match.phase !== 'idle') return;

    const active = match.players[match.activePlayerIndex];
    if (!active.isAI) return;

    const taskId = schedule(() => {
      if (active.skipTurns > 0) {
        handleRollDice();
        return;
      }

      if (shouldAiUseSignature(match)) {
        handleActivateSignature();
        return;
      }

      const aiAttack = chooseAiAttackSelection(match);
      if (aiAttack) {
        handleLaunchAttack(aiAttack);
        return;
      }

      const desiredDice = chooseAiDiceMode(match);
      if (desiredDice !== match.selectedDiceMode) {
        setMatch((prev) => setDiceMode(prev, desiredDice));
        schedule(() => handleRollDice(), 240);
      } else {
        handleRollDice();
      }
    }, 680);

    return () => schedulerRef.current.cancel(taskId);
  }, [
    screen,
    isAnimating,
    pauseMenuOpen,
    codexOpen,
    match,
    schedule,
    handleRollDice,
    handleActivateSignature,
    handleLaunchAttack,
  ]);

  // Attack preview memo
  const attackPreview = useMemo(() => {
    if (!selectedAttack || match.phase !== 'idle') return null;
    return previewAttackOutcome(match, selectedAttack);
  }, [match, selectedAttack]);

  if (screen === 'title') {
    return (
      <>
        <TitleScreen
          p1Hero={p1Hero}
          p2Hero={p2Hero}
          mode={gameMode}
          diceModesEnabled={diceModesEnabled}
          onSelectP1={setP1Hero}
          onSelectP2={setP2Hero}
          onSelectMode={setGameMode}
          onToggleDiceModes={() => setDiceModesEnabled((prev) => !prev)}
          onStartMatch={() => startNewMatch(p1Hero, p2Hero, gameMode, diceModesEnabled)}
          onOpenCodex={() => setCodexOpen(true)}
          savedMatch={savedMatch}
          onResumeMatch={handleResumeSavedMatch}
          onDiscardSavedMatch={handleDiscardSavedMatch}
          canInstallPwa={Boolean(pwaPrompt)}
          onInstallPwa={handleInstallPwa}
        />
        <CodexModal open={codexOpen} onClose={() => setCodexOpen(false)} />
      </>
    );
  }

  const activePlayer = match.players[match.activePlayerIndex];
  const activeHero = HEROES[activePlayer.heroId];
  const isP1Turn = match.activePlayerIndex === 0;
  const banner = match.lastEventBanner;

  const bannerStyle =
    banner?.tone === 'boost'
      ? 'border-emerald-400/35 bg-emerald-950/45 text-emerald-100'
      : banner?.tone === 'attack'
      ? 'border-rose-400/35 bg-rose-950/45 text-rose-100'
      : banner?.tone === 'hazard'
      ? 'border-fuchsia-400/35 bg-fuchsia-950/45 text-fuchsia-100'
      : banner?.tone === 'collapse'
      ? 'border-red-400/50 bg-red-950/60 text-red-100'
      : banner?.tone === 'victory'
      ? 'border-amber-400/50 bg-amber-950/50 text-amber-100'
      : 'border-white/10 bg-[#121926] text-slate-100';

  return (
    <div className="tabletop-surface flex h-[100dvh] w-full flex-col overflow-hidden px-2 py-1.5 sm:px-3 sm:py-2 touch-manipulation safe-top safe-bottom">
      {/* Slim Top Bar */}
      <div className="mx-auto mb-1.5 flex w-full max-w-[1600px] shrink-0 items-center justify-between gap-2 md:gap-3">
        <div className="flex shrink-0 items-baseline gap-2 xl:gap-3">
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-wider text-white whitespace-nowrap">
            HERO ASCENT
          </span>
          <span className="text-[11px] sm:text-xs text-slate-400 whitespace-nowrap">
            <span className="sm:hidden font-mono-num">
              T{match.turnNumber} ·{' '}
              <strong className={isP1Turn ? 'text-amber-300' : 'text-sky-300'}>
                {activeHero.name.split(' ')[0]}
              </strong>
            </span>
            <span className="hidden sm:inline">
              Turn <strong className="font-mono-num text-slate-100">{match.turnNumber}</strong> ·{' '}
              <strong className={isP1Turn ? 'text-amber-300' : 'text-sky-300'}>
                {activePlayer.isAI ? 'AI' : `P${match.activePlayerIndex + 1}`} · {activeHero.name}
              </strong>
            </span>
          </span>
        </div>

        {/* Center Event Banner (md+) */}
        {banner && (
          <div
            data-testid="event-banner"
            className={`hidden md:flex min-w-0 max-w-2xl flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-1 text-xs ${bannerStyle}`}
          >
            <span className="shrink-0 font-semibold">{banner.title}</span>
            <span aria-hidden="true" className="opacity-50">
              ·
            </span>
            <span className="min-w-0 truncate opacity-85">{banner.detail}</span>
          </div>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {updateWaiting && (
            <button
              type="button"
              onClick={handleApplySwUpdate}
              className="flex h-8 items-center gap-1 rounded-lg bg-emerald-400 px-2.5 text-xs font-extrabold text-slate-950 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Update
            </button>
          )}

          {gameMode === 'pvp' && (
            <button
              type="button"
              onClick={() => setFlipP2Tabletop((prev) => !prev)}
              aria-label="Flip Player 2 panel 180 degrees for face-to-face tablet play"
              aria-pressed={flipP2Tabletop}
              title="Tabletop 180° Flip for Player 2"
              className={`hidden md:flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                flipP2Tabletop
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                  : 'border-white/12 bg-[#121926] text-slate-300 hover:border-amber-400/50 hover:text-white'
              }`}
            >
              <FlipVertical2 className="h-3.5 w-3.5" />
              <span>Flip P2</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleMute}
            data-testid="mute-btn"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute Sound (M)' : 'Mute Sound (M)'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setCodexOpen(true)}
            title="Power Codex & Rules (H)"
            className="flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#121926] px-2.5 text-xs font-semibold text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Codex</span>
          </button>

          <button
            type="button"
            onClick={() => setPauseMenuOpen(true)}
            data-testid="menu-btn"
            aria-label="Open pause menu"
            title="Pause Menu (Esc)"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#121926] text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white cursor-pointer"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Compact Mobile Event Strip (< md) */}
      {banner && (
        <div
          className={`mb-1.5 flex shrink-0 md:hidden items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] leading-tight ${bannerStyle}`}
        >
          <span className="shrink-0 font-semibold">{banner.title}</span>
          <span aria-hidden="true" className="opacity-50">
            ·
          </span>
          <span className="min-w-0 truncate opacity-85">{banner.detail}</span>
        </div>
      )}

      {/* Main Responsive Arena Grid: Slim Left Player Rail (md+) + Expanded Full-Height Board */}
      <div className="mx-auto flex-1 min-h-0 w-full max-w-[1600px] flex flex-col md:grid md:grid-cols-[236px_minmax(0,1fr)] lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)] gap-1.5 sm:gap-2 md:gap-3 overflow-hidden">
        {/* Mobile Portrait Top P2 Dock (< md) */}
        <div className="md:hidden shrink-0">
          <PlayerDock
            variant="mobile"
            player={match.players[1]}
            match={match}
            isActive={match.activePlayerIndex === 1}
            isAnimating={isAnimating}
            isRollingDie={isRollingDie && rollingPlayerIndex === 1}
            dieValue={playerDieValues[1]}
            onSelectDiceMode={handleSelectDiceMode}
            onRollDice={handleRollDice}
            onActivateSignature={handleActivateSignature}
            onInspectHero={setInspectedPlayerIndex}
            onOpenAttackDrawer={setMobileDrawerPlayer}
          />
        </div>

        {/* Left-Side Combined Player Column (md+) — Keeps Full Right Area & Height Free for Board */}
        <div
          data-testid="left-player-sidebar"
          className="hidden md:flex flex-col gap-2 min-h-0 overflow-hidden"
        >
          <PlayerDock
            variant="sidebar"
            player={match.players[0]}
            match={match}
            isActive={match.activePlayerIndex === 0}
            isAnimating={isAnimating}
            isRollingDie={isRollingDie && rollingPlayerIndex === 0}
            dieValue={playerDieValues[0]}
            onSelectDiceMode={handleSelectDiceMode}
            onRollDice={handleRollDice}
            onActivateSignature={handleActivateSignature}
            onInspectHero={setInspectedPlayerIndex}
            onOpenAttackDrawer={setMobileDrawerPlayer}
          />

          <PlayerDock
            variant="sidebar"
            player={match.players[1]}
            match={match}
            isActive={match.activePlayerIndex === 1}
            isAnimating={isAnimating}
            isRollingDie={isRollingDie && rollingPlayerIndex === 1}
            dieValue={playerDieValues[1]}
            flipTabletop={gameMode === 'pvp' && flipP2Tabletop}
            onSelectDiceMode={handleSelectDiceMode}
            onRollDice={handleRollDice}
            onActivateSignature={handleActivateSignature}
            onInspectHero={setInspectedPlayerIndex}
            onOpenAttackDrawer={setMobileDrawerPlayer}
          />

          {/* Compact Board Tile Legend inside Left Rail Footer */}
          <div className="shrink-0 flex items-center justify-between gap-2 px-2 py-1 rounded-lg border border-white/[0.06] bg-[#0B1019]/80 text-[10px] font-medium text-slate-400">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className="h-2 w-2 rounded-[2px] bg-emerald-400" />
              Boost / Heal
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className="h-2 w-2 rounded-[2px] bg-fuchsia-400" />
              Hazard Trap
            </span>
          </div>
        </div>

        {/* Expanded Board Area (Maximized Height & Width) */}
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center relative">
          {/* Floating Attack Preview Strip (does not shrink board height) */}
          {attackPreview && (
            <div
              className="hidden md:flex absolute top-2 left-1/2 -translate-x-1/2 z-35 items-center gap-3 px-3.5 py-1.5 rounded-lg bg-rose-950/92 border border-rose-400/60 text-xs shadow-2xl whitespace-nowrap pointer-events-none"
              data-testid="attack-preview-banner"
            >
              <span className="font-bold text-white">
                {attackPreview.attack.icon} {attackPreview.attack.name}:
              </span>
              <span className="font-mono-num font-bold text-rose-200">
                -{attackPreview.projectedDamage} HP · T{attackPreview.defenderStartTile} → T
                {attackPreview.defenderEndTile}
              </span>
              {attackPreview.advantageText && (
                <span className="font-semibold text-emerald-300">
                  {attackPreview.advantageText}
                </span>
              )}
              {attackPreview.warningText && (
                <span className="font-semibold text-amber-300">
                  ⚠️ {attackPreview.warningText}
                </span>
              )}
            </div>
          )}

          {/* Toast Feedback Notice */}
          {toastNotice && (
            <div className="absolute top-2 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-lg bg-[#1A1510]/95 border border-amber-400/60 text-amber-100 text-xs font-bold shadow-2xl whitespace-nowrap">
              {toastNotice}
            </div>
          )}

          <HeroBoard
            match={match}
            displayTiles={displayTiles}
            hoppingPlayer={hoppingPlayer}
            hitPlayer={hitPlayer}
            attackBeam={attackBeam}
            movementTrail={movementTrail}
            attackPreview={attackPreview}
            highlightTiles={highlightTiles}
            shaking={shaking}
          />
        </div>

        {/* Mobile Portrait Bottom P1 Dock (< md) */}
        <div className="md:hidden shrink-0">
          <PlayerDock
            variant="mobile"
            player={match.players[0]}
            match={match}
            isActive={match.activePlayerIndex === 0}
            isAnimating={isAnimating}
            isRollingDie={isRollingDie && rollingPlayerIndex === 0}
            dieValue={playerDieValues[0]}
            onSelectDiceMode={handleSelectDiceMode}
            onRollDice={handleRollDice}
            onActivateSignature={handleActivateSignature}
            onInspectHero={setInspectedPlayerIndex}
            onOpenAttackDrawer={setMobileDrawerPlayer}
          />
        </div>
      </div>

      {/* Overlays & Modals */}
      <DiceThrowOverlay
        throwData={activeDiceThrow}
        onSkip={() => diceSkipActionRef.current?.()}
      />

      <AttackClashOverlay clash={attackClash} />

      {mobileDrawerPlayer !== null && (
        <MobilePowerDrawer
          open={true}
          player={match.players[mobileDrawerPlayer]}
          match={match}
          isActive={match.activePlayerIndex === mobileDrawerPlayer}
          isAnimating={isAnimating}
          selectedAttack={
            match.activePlayerIndex === mobileDrawerPlayer ? selectedAttack : null
          }
          attackPreview={
            match.activePlayerIndex === mobileDrawerPlayer ? attackPreview : null
          }
          onClose={() => setMobileDrawerPlayer(null)}
          onSelectAttack={setSelectedAttack}
          onLaunchAttack={handleLaunchAttack}
        />
      )}

      <HeroInspectorModal
        player={inspectedPlayerIndex !== null ? match.players[inspectedPlayerIndex] : null}
        onClose={() => setInspectedPlayerIndex(null)}
      />

      <VictoryModal
        match={match}
        onRematch={() => startNewMatch(p1Hero, p2Hero, gameMode, diceModesEnabled)}
        onBackToTitle={() => {
          clearTimers();
          soundEngine.stopVoiceover();
          setScreen('title');
        }}
      />

      <CodexModal open={codexOpen} onClose={() => setCodexOpen(false)} />

      {/* Pause Menu Modal */}
      {pauseMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
          onClick={() => setPauseMenuOpen(false)}
          data-testid="pause-modal"
        >
          <div
            className="w-full max-w-sm rounded-xl border border-white/15 bg-[#111826] p-5 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-wide text-white">
                  GAME PAUSED
                </h2>
                <p className="font-mono-num text-xs text-slate-400">
                  Turn {match.turnNumber} · {activeHero.name}&apos;s turn
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPauseMenuOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#172030] text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => setPauseMenuOpen(false)}
                className="w-full min-h-[46px] rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm uppercase tracking-wider cursor-pointer"
              >
                Resume Battle
              </button>

              {gameMode === 'pvp' && (
                <button
                  type="button"
                  onClick={() => setFlipP2Tabletop((prev) => !prev)}
                  className="w-full min-h-[44px] rounded-lg border border-white/12 bg-[#161F30] hover:border-amber-400/50 text-slate-200 font-semibold text-xs cursor-pointer"
                >
                  Flip P2 Tabletop Panel: {flipP2Tabletop ? 'ON' : 'OFF'}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setPauseMenuOpen(false);
                  startNewMatch(p1Hero, p2Hero, gameMode, diceModesEnabled);
                }}
                className="w-full min-h-[44px] rounded-lg border border-white/12 bg-[#161F30] hover:border-amber-400/50 text-amber-200 font-semibold text-xs cursor-pointer"
              >
                Restart Match
              </button>

              <button
                type="button"
                onClick={() => {
                  clearTimers();
                  soundEngine.stopVoiceover();
                  setPauseMenuOpen(false);
                  setScreen('title');
                }}
                className="w-full min-h-[44px] rounded-lg border border-white/12 bg-[#0D131F] hover:border-white/25 text-slate-300 font-semibold text-xs cursor-pointer"
              >
                Hero Select (Progress Saved)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
