import type { LibraryPage } from '../useMobileFlow';
import type { PuzzlesControl } from '../usePuzzles';
import { MOBILE_TABS } from './navConfig';
import {
  PuzzleBrowseView,
  PuzzleHistoryView,
  PuzzleThemesView,
} from './PuzzleBrowse';
import { PuzzlePathView } from './PuzzlePath';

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
        {puzzles.view === 'browse' && (
          <PuzzleBrowseView puzzles={puzzles} theme={theme} variant="mobile" />
        )}
        {puzzles.view === 'themes' && (
          <PuzzleThemesView puzzles={puzzles} theme={theme} variant="mobile" />
        )}
        {puzzles.view === 'history' && (
          <PuzzleHistoryView puzzles={puzzles} theme={theme} variant="mobile" />
        )}
        {(puzzles.view === 'path' || puzzles.view === 'solve') && (
          <PuzzlePathView puzzles={puzzles} theme={theme} variant="mobile" />
        )}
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
