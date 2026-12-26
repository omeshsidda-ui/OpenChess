import { lazy, Suspense } from 'react';
import type { PuzzlesControl } from './usePuzzles';
import './puzzles.css';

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

export function MobilePuzzleHub({
  puzzles,
  theme,
  arrivalToken,
  isActive = true,
}: {
  puzzles: PuzzlesControl;
  theme: 'dark' | 'light';
  arrivalToken?: number;
  isActive?: boolean;
}) {
  return (
    <div className={`mobile-puzzle-hub ${theme}`}>
      <div className="mobile-puzzle-hub-content">
        <Suspense fallback={null}>
          {puzzles.view === 'browse' && (
            <PuzzleBrowseView
              puzzles={puzzles}
              theme={theme}
              variant="mobile"
            />
          )}
          {puzzles.view === 'themes' && (
            <PuzzleThemesView
              puzzles={puzzles}
              theme={theme}
              variant="mobile"
            />
          )}
          {puzzles.view === 'history' && (
            <PuzzleHistoryView
              puzzles={puzzles}
              theme={theme}
              variant="mobile"
            />
          )}
          {puzzles.view === 'path' && (
            <PuzzlePathView
              puzzles={puzzles}
              theme={theme}
              variant="mobile"
              arrivalToken={arrivalToken}
              isActive={isActive}
            />
          )}
        </Suspense>
      </div>
    </div>
  );
}
