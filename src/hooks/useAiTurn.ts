import { Dispatch, SetStateAction, useEffect } from 'react';
import {
  chooseAiAttackSelection,
  chooseAiDiceMode,
  setDiceMode,
  shouldAiUseSignature,
} from '../game/engine';
import { AttackSelection, MatchState } from '../game/types';

interface UseAiTurnOptions {
  screen: 'title' | 'game';
  isAnimating: boolean;
  isModalPaused: boolean;
  match: MatchState;
  setMatch: Dispatch<SetStateAction<MatchState>>;
  schedule: (fn: () => void, ms: number) => number;
  cancelTask: (taskId: number) => void;
  onRollDice: () => void;
  onActivateSignature: () => void;
  onLaunchAttack: (selection: AttackSelection) => void;
}

/**
 * Coordinates tactical AI decision making through the pausable game scheduler
 * so opening Pause or Codex cleanly freezes AI turn thinking.
 */
export function useAiTurn({
  screen,
  isAnimating,
  isModalPaused,
  match,
  setMatch,
  schedule,
  cancelTask,
  onRollDice,
  onActivateSignature,
  onLaunchAttack,
}: UseAiTurnOptions): void {
  useEffect(() => {
    if (screen !== 'game') return;
    if (isAnimating || isModalPaused) return;
    if (match.phase !== 'idle') return;

    const active = match.players[match.activePlayerIndex];
    if (!active.isAI) return;

    let followUpTaskId: number | null = null;

    const taskId = schedule(() => {
      if (active.skipTurns > 0) {
        onRollDice();
        return;
      }

      if (shouldAiUseSignature(match)) {
        onActivateSignature();
        return;
      }

      const aiAttack = chooseAiAttackSelection(match);
      if (aiAttack) {
        onLaunchAttack(aiAttack);
        return;
      }

      const desiredDice = chooseAiDiceMode(match);
      if (desiredDice !== match.selectedDiceMode) {
        setMatch((prev) => setDiceMode(prev, desiredDice));
        followUpTaskId = schedule(() => onRollDice(), 240);
      } else {
        onRollDice();
      }
    }, 680);

    return () => {
      cancelTask(taskId);
      if (followUpTaskId !== null) {
        cancelTask(followUpTaskId);
      }
    };
  }, [
    screen,
    isAnimating,
    isModalPaused,
    match,
    setMatch,
    schedule,
    cancelTask,
    onRollDice,
    onActivateSignature,
    onLaunchAttack,
  ]);
}
