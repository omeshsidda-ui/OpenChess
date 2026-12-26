import { useLayoutEffect, useRef } from 'react';
import type { PuzzlesControl } from '@/features/puzzles/usePuzzles';
import type { useDesktopFlow } from './useDesktopFlow';

export function useDesktopPuzzles(
  mobile: boolean,
  desktop: ReturnType<typeof useDesktopFlow>,
  puzzles: PuzzlesControl,
): PuzzlesControl {
  const active = !mobile && desktop.screen === 'puzzles';
  const view = desktop.puzzleView ?? 'path';
  const mode = desktop.puzzleMode;
  const theme = desktop.puzzleTheme;
  const replayId = desktop.puzzleReplayId;
  const { openPuzzles, replayHistoryPuzzle, launchMode } = puzzles;
  const lastSolverKey = useRef<string | null>(null);
  const puzzlesStateRef = useRef({
    view: puzzles.view,
    puzzle: puzzles.puzzle,
  });

  useLayoutEffect(() => {
    puzzlesStateRef.current = {
      view: puzzles.view,
      puzzle: puzzles.puzzle,
    };
  }, [puzzles.view, puzzles.puzzle]);

  useLayoutEffect(() => {
    if (mobile) return;
    if (!active) {
      if (desktop.screen !== 'guided') {
        lastSolverKey.current = null;
      }
      return;
    }
    const key = `${view}:${mode ?? ''}:${theme ?? ''}:${replayId ?? ''}`;
    if (
      view === 'solve' &&
      lastSolverKey.current === key &&
      puzzlesStateRef.current.view === 'solve' &&
      puzzlesStateRef.current.puzzle
    ) {
      return;
    }
    lastSolverKey.current = view === 'solve' ? key : null;
    if (replayId) void replayHistoryPuzzle(replayId);
    else void openPuzzles(view, mode, theme);
  }, [
    mobile,
    active,
    desktop.screen,
    view,
    mode,
    theme,
    replayId,
    openPuzzles,
    replayHistoryPuzzle,
  ]);

  const openSolver: PuzzlesControl['launchMode'] = async (
    nextMode,
    nextTheme,
  ) => {
    if (view === 'solve') return launchMode(nextMode, nextTheme);
    lastSolverKey.current = null;
    desktop.visit('puzzles', {
      puzzleView: 'solve',
      puzzleMode: nextMode,
      puzzleTheme: nextTheme,
    });
  };

  return {
    ...puzzles,
    setView(next) {
      if (next !== 'solve' && next !== view) {
        desktop.visit('puzzles', { puzzleView: next });
      }
    },
    launchMode: openSolver,
    selectTheme(next) {
      void openSolver('theme', next);
    },
    async replayHistoryPuzzle(nextReplayId) {
      lastSolverKey.current = null;
      desktop.visit('puzzles', {
        puzzleView: 'solve',
        puzzleReplayId: nextReplayId,
      });
    },
  };
}
