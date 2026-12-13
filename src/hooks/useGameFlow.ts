import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AttackClashVisual } from '../components/AttackClashOverlay';
import { ActiveDiceThrow } from '../components/DiceThrowOverlay';
import { ActiveBeam, MovementTrail } from '../components/HeroBoard';
import { soundEngine } from '../game/audio';
import { ATTACK_POWERS, HEROES } from '../game/catalog';
import {
  activateHeroSignature,
  createInitialMatch,
  initiateAttack,
  previewAttackOutcome,
  resolveDiceMove,
  setDiceMode,
} from '../game/engine';
import { PausableScheduler } from '../game/scheduler';
import {
  SAVE_SCHEMA_VERSION,
  SavedMatchSnapshot,
  clearMatchProgress,
  loadMatchProgress,
  saveMatchProgress,
} from '../game/storage';
import {
  AttackSelection,
  DiceMode,
  GameMode,
  HeroId,
  MatchState,
} from '../game/types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const MATCH_STATE_WINDOW_KEY = '__HERO_ASCENT_STATE__';
const AUTOSAVE_DEBOUNCE_MS = 500;

export function useGameFlow() {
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
  const clashDismissActionRef = useRef<(() => void) | null>(null);
  const beamIdRef = useRef(1);
  const clashIdRef = useRef(1);
  const throwIdRef = useRef(1);
  const trailIdRef = useRef(1);

  const isModalPaused =
    screen === 'game' &&
    (pauseMenuOpen || codexOpen || inspectedPlayerIndex !== null || mobileDrawerPlayer !== null);

  const isModalPausedRef = useRef(isModalPaused);
  isModalPausedRef.current = isModalPaused;

  // The attack drawer is a modal, but it holds the Launch button. Launching
  // from it must work, so only the other modals block an attack.
  const isAttackBlocked =
    screen === 'game' &&
    (pauseMenuOpen || codexOpen || inspectedPlayerIndex !== null);
  const isAttackBlockedRef = useRef(isAttackBlocked);
  isAttackBlockedRef.current = isAttackBlocked;

  const schedule = useCallback((fn: () => void, ms: number) => {
    return schedulerRef.current.schedule(fn, ms);
  }, []);

  const cancelTask = useCallback((taskId: number) => {
    schedulerRef.current.cancel(taskId);
  }, []);

  const clearTimers = useCallback(() => {
    schedulerRef.current.clearAll();
    diceSkipActionRef.current = null;
    clashDismissActionRef.current = null;
  }, []);

  // Unlock Web Audio on first user gesture
  useEffect(() => {
    const unlock = () => {
      soundEngine.unlockAudio();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  // Pause scheduler cleanly whenever Pause Menu, Codex, Inspector, or Drawer is open during gameplay
  useEffect(() => {
    if (isModalPaused) {
      schedulerRef.current.pause();
    } else {
      schedulerRef.current.resume();
    }
  }, [isModalPaused]);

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

  // Debounced IndexedDB autosave (500ms) + immediate victory cleanup + pagehide flush
  const pendingSnapshotRef = useRef<Omit<SavedMatchSnapshot, 'id' | 'savedAt' | 'schemaVersion'> | null>(
    null
  );
  const saveTimerRef = useRef<number | null>(null);

  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingSnapshotRef.current;
    if (!pending) return;
    pendingSnapshotRef.current = null;
    void saveMatchProgress(pending).then(() => {
      setSavedMatch({
        id: 'active_match',
        schemaVersion: SAVE_SCHEMA_VERSION,
        savedAt: Date.now(),
        ...pending,
      });
    });
  }, []);

  useEffect(() => {
    if (screen !== 'game') return;

    if (match.phase === 'victory') {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      pendingSnapshotRef.current = null;
      window.dispatchEvent(new CustomEvent('hero-ascent:match-ended'));
      void clearMatchProgress().then(() => setSavedMatch(null));
      return;
    }

    pendingSnapshotRef.current = {
      match,
      p1Hero,
      p2Hero,
      gameMode,
      diceModesEnabled,
      flipP2Tabletop,
    };

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      flushPendingSave();
    }, AUTOSAVE_DEBOUNCE_MS);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [screen, match, p1Hero, p2Hero, gameMode, diceModesEnabled, flipP2Tabletop, flushPendingSave]);

  useEffect(() => {
    const onPageHide = () => {
      flushPendingSave();
    };
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      flushPendingSave();
    };
  }, [flushPendingSave]);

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
        : isModalPaused
        ? 'paused'
        : 'playing';
  }, [screen, match.phase, isModalPaused]);

  // Expose live state for automated browser checks
  useEffect(() => {
    (window as unknown as Record<string, unknown>)[MATCH_STATE_WINDOW_KEY] = {
      screen,
      paused: isModalPaused,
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
  }, [screen, isModalPaused, match]);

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
    void clearMatchProgress().then(() => setSavedMatch(null));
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
    if (isModalPausedRef.current) return;
    setMatch((prev) => setDiceMode(prev, mode));
  }, []);

  const skipDiceThrow = useCallback(() => {
    if (isModalPausedRef.current) return;
    diceSkipActionRef.current?.();
  }, []);

  const dismissAttackClash = useCallback(() => {
    if (isModalPausedRef.current) return;
    clashDismissActionRef.current?.();
  }, []);

  const handleRollDice = useCallback(() => {
    if (isAnimating || match.phase !== 'idle' || isModalPausedRef.current) return;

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
    const { nextState, movePath, clashTriggered, clashDamage, rawRoll } = result;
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
              if (nextState.players[oppIdx].tile !== opp.tile) {
                triggerMovementTrail(
                  opp.tile,
                  nextState.players[oppIdx].tile,
                  opp.name,
                  '#f59e0b',
                  'drop'
                );
              }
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
                damageDealt: clashDamage,
                knockbackApplied: Math.max(0, opp.tile - nextState.players[oppIdx].tile),
                defenderStartTile: opp.tile,
                defenderEndTile: nextState.players[oppIdx].tile,
              });
              const dismissClash = () => {
                clashDismissActionRef.current = null;
                setAttackClash((prev) => (prev?.id === clashId ? null : prev));
              };
              const clashTaskId = schedule(dismissClash, 1150);
              clashDismissActionRef.current = () => {
                cancelTask(clashTaskId);
                dismissClash();
              };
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
      cancelTask(settleTaskId);
      settleAndMove();
    };
  }, [
    isAnimating,
    match,
    schedule,
    cancelTask,
    animateStepSequence,
    triggerShake,
    triggerHit,
    triggerMovementTrail,
  ]);

  const handleLaunchAttack = useCallback(
    (selection: AttackSelection) => {
      if (isAnimating || match.phase !== 'idle' || isAttackBlockedRef.current) return;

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

      const resolveDefenderKnockback = () => {
        clashDismissActionRef.current = null;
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
      };

      const clashTaskId = schedule(resolveDefenderKnockback, 1300);
      clashDismissActionRef.current = () => {
        cancelTask(clashTaskId);
        resolveDefenderKnockback();
      };
    },
    [
      isAnimating,
      match,
      showNotice,
      triggerBeam,
      schedule,
      cancelTask,
      triggerHit,
      triggerShake,
      triggerMovementTrail,
      animateStepSequence,
    ]
  );

  const handleActivateSignature = useCallback(() => {
    if (isAnimating || match.phase !== 'idle' || isModalPausedRef.current) return;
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

  const handleBackToTitle = useCallback(() => {
    clearTimers();
    soundEngine.stopVoiceover();
    setPauseMenuOpen(false);
    setScreen('title');
  }, [clearTimers]);

  const handleEndGame = useCallback(() => {
    clearTimers();
    soundEngine.stopVoiceover();
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    pendingSnapshotRef.current = null;
    setPauseMenuOpen(false);
    setInspectedPlayerIndex(null);
    setMobileDrawerPlayer(null);
    void clearMatchProgress();
    setSavedMatch(null);
    window.dispatchEvent(new CustomEvent('hero-ascent:match-ended'));
    setScreen('title');
  }, [clearTimers]);

  // Keyboard shortcuts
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
        } else if (activeDiceThrow || attackClash) {
          return;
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
        !isModalPaused &&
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
    isModalPaused,
    inspectedPlayerIndex,
    mobileDrawerPlayer,
    activeDiceThrow,
    attackClash,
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

  const attackPreview = useMemo(() => {
    if (!selectedAttack || match.phase !== 'idle') return null;
    return previewAttackOutcome(match, selectedAttack);
  }, [match, selectedAttack]);

  return {
    screen,
    p1Hero,
    setP1Hero,
    p2Hero,
    setP2Hero,
    gameMode,
    setGameMode,
    diceModesEnabled,
    setDiceModesEnabled,
    match,
    setMatch,
    displayTiles,
    hoppingPlayer,
    hitPlayer,
    isAnimating,
    isRollingDie,
    rollingPlayerIndex,
    playerDieValues,
    activeDiceThrow,
    selectedAttack,
    setSelectedAttack,
    attackBeam,
    movementTrail,
    attackClash,
    highlightTiles,
    shaking,
    muted,
    codexOpen,
    setCodexOpen,
    pauseMenuOpen,
    setPauseMenuOpen,
    isModalPaused,
    flipP2Tabletop,
    setFlipP2Tabletop,
    inspectedPlayerIndex,
    setInspectedPlayerIndex,
    mobileDrawerPlayer,
    setMobileDrawerPlayer,
    savedMatch,
    pwaPrompt,
    updateWaiting,
    toastNotice,
    attackPreview,
    schedule,
    cancelTask,
    startNewMatch,
    handleResumeSavedMatch,
    handleDiscardSavedMatch,
    handleInstallPwa,
    handleApplySwUpdate,
    handleToggleMute,
    handleSelectDiceMode,
    handleRollDice,
    handleLaunchAttack,
    handleActivateSignature,
    handleBackToTitle,
    handleEndGame,
    skipDiceThrow,
    dismissAttackClash,
  };
}
