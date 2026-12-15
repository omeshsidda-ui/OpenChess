import { lazy, Suspense, type RefObject } from 'react';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { puzzleBackView, type PuzzlesControl } from './usePuzzles';

const PuzzleBrowseView = lazy(() =>
  import('./PuzzleBrowse').then((m) => ({ default: m.PuzzleBrowseView })),
);
const PuzzleHistoryView = lazy(() =>
  import('./PuzzleBrowse').then((m) => ({ default: m.PuzzleHistoryView })),
);
const PuzzleThemesView = lazy(() =>
  import('./PuzzleBrowse').then((m) => ({ default: m.PuzzleThemesView })),
);
const PuzzlePathView = lazy(() =>
  import('./PuzzlePath').then((m) => ({ default: m.PuzzlePathView })),
);
const DesktopPuzzlesWorkspace = lazy(() =>
  import('./PuzzlesPanel').then((m) => ({
    default: m.DesktopPuzzlesWorkspace,
  })),
);

export function DesktopPuzzlesRouter({
  puzzles,
  boardSounds,
  theme,
  reviewTitleRef,
  onBack,
  onOpenSettings,
  onExplorePosition,
}: {
  puzzles: PuzzlesControl;
  boardSounds?: BoardSoundsControl;
  theme: 'dark' | 'light';
  reviewTitleRef: RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onOpenSettings: () => void;
  onExplorePosition: () => void;
}) {
  if (puzzles.view === 'solve') {
    return (
      <Suspense fallback={null}>
        <DesktopPuzzlesWorkspace
          puzzles={puzzles}
          boardSounds={boardSounds}
          theme={theme}
          reviewTitleRef={reviewTitleRef}
          onBack={() => {
            puzzles.stopStormClock();
            puzzles.setView(puzzleBackView(puzzles.mode));
          }}
          onOpenSettings={onOpenSettings}
          onExplorePosition={onExplorePosition}
        />
      </Suspense>
    );
  }
  if (puzzles.view === 'browse') {
    return (
      <Suspense fallback={null}>
        <PuzzleBrowseView puzzles={puzzles} theme={theme} variant="desktop" />
      </Suspense>
    );
  }
  if (puzzles.view === 'themes') {
    return (
      <Suspense fallback={null}>
        <PuzzleThemesView puzzles={puzzles} theme={theme} variant="desktop" />
      </Suspense>
    );
  }
  if (puzzles.view === 'history') {
    return (
      <Suspense fallback={null}>
        <PuzzleHistoryView puzzles={puzzles} theme={theme} variant="desktop" />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={null}>
      <PuzzlePathView
        puzzles={puzzles}
        theme={theme}
        variant="desktop"
        onBack={onBack}
      />
    </Suspense>
  );
}
