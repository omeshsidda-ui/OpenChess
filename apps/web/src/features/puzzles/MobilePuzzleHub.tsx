import { lazy, Suspense } from 'react';
import type { LibraryPage } from '@/app/useMobileFlow';
import type { PuzzlesControl } from './usePuzzles';
import { MOBILE_TABS } from '@/app/navConfig';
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
  onNavigateTab,
}: {
  puzzles: PuzzlesControl;
  theme: 'dark' | 'light';
  onNavigateTab: (page: LibraryPage) => void;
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
            <PuzzlePathView puzzles={puzzles} theme={theme} variant="mobile" />
          )}
        </Suspense>
      </div>

      <footer className="library-footer">
        <nav aria-label="Main">
          {MOBILE_TABS.map(([target, label, Icon]) => (
            <button
              key={target}
              type="button"
              aria-current={target === 'puzzles' ? 'page' : undefined}
              onClick={() => {
                if (target === 'puzzles') {
                  puzzles.setView('path');
                } else {
                  puzzles.stopStormClock();
                  onNavigateTab(target);
                }
              }}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
      </footer>
    </div>
  );
}
