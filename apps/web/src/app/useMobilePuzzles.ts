import { useLayoutEffect } from 'react';
import type { PuzzlesControl } from '@/features/puzzles/usePuzzles';
import type { useMobileFlow } from './useMobileFlow';

export function useMobilePuzzles(
  flow: ReturnType<typeof useMobileFlow>,
  puzzles: PuzzlesControl,
): PuzzlesControl {
  const active = flow.mobile && flow.route.screen === 'puzzles';
  const route = flow.route.puzzle;
  const view = route?.view ?? 'path';
  const mode = route && 'mode' in route ? route.mode : undefined;
  const theme = route && 'theme' in route ? route.theme : undefined;
  const replayId = route && 'replayId' in route ? route.replayId : undefined;
  const { openPuzzles, replayHistoryPuzzle, launchMode } = puzzles;

  useLayoutEffect(() => {
    if (!active) return;
    // An Explore overlay keeps the solver route. Only a hub or solver
    // transition should start a puzzle or cancel its timers.
    if (replayId) void replayHistoryPuzzle(replayId);
    else void openPuzzles(view, mode, theme);
  }, [active, view, mode, theme, replayId, openPuzzles, replayHistoryPuzzle]);

  const openSolver: PuzzlesControl['launchMode'] = async (mode, theme) => {
    if (view === 'solve') return launchMode(mode, theme);
    flow.visit({ screen: 'puzzles', puzzle: { view: 'solve', mode, theme } });
  };

  return {
    ...puzzles,
    setView(next) {
      if (next !== 'solve' && next !== view) {
        flow.visit({ screen: 'puzzles', puzzle: { view: next } }, true);
      }
    },
    launchMode: openSolver,
    selectTheme(next) {
      void openSolver('theme', next);
    },
    async replayHistoryPuzzle(replayId) {
      flow.visit({ screen: 'puzzles', puzzle: { view: 'solve', replayId } });
    },
  };
}
