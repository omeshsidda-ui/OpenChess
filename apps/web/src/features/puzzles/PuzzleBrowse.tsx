import { useMemo } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Play,
  X,
} from 'lucide-react';
import {
  DailyPuzzleCalendarIcon,
  GameHistoryArchiveIcon,
  PuzzleRatedTargetIcon,
  PuzzleStormIcon,
  PuzzleThemesGridIcon,
  StreakFlameIcon,
} from '@/shared/icons';
import {
  PUZZLE_THEME_FILTERS,
  applyPuzzleSetup,
  matchesPuzzleTheme,
  type PuzzleEntry,
} from './puzzles';
import type { PuzzlesControl } from './usePuzzles';
import { Piece } from '@/shared/board/Piece';
import { puzzleAccuracyPct } from './PuzzlePath';
import './puzzles.css';
import { TierBadge } from './PuzzlePathScenery';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

function MiniChessBoard({
  puzzle,
  label,
}: {
  puzzle: PuzzleEntry | null;
  label: string;
}) {
  const boardState = useMemo(() => {
    if (!puzzle) return null;
    try {
      const setup = applyPuzzleSetup(puzzle);
      const chess = new Chess(setup.fen);
      const from = setup.setupMove.slice(0, 2);
      const to = setup.setupMove.slice(2, 4);
      const flipped = setup.solverColor === 'b';
      const ranks = flipped
        ? [1, 2, 3, 4, 5, 6, 7, 8]
        : [8, 7, 6, 5, 4, 3, 2, 1];
      const files = flipped ? [...FILES].reverse() : [...FILES];

      const squares: {
        sq: string;
        dark: boolean;
        last: boolean;
        piece: { type: string; color: string } | null;
      }[] = [];

      for (const r of ranks) {
        for (const f of files) {
          const sq = `${f}${r}`;
          const fileIdx = f.charCodeAt(0) - 97;
          const dark = (fileIdx + r) % 2 === 0;
          const p = chess.get(sq as Square);
          squares.push({
            sq,
            dark,
            last: sq === from || sq === to,
            piece: p ? { type: p.type, color: p.color } : null,
          });
        }
      }
      return { squares, solverColor: setup.solverColor };
    } catch {
      return null;
    }
  }, [puzzle]);

  if (!boardState) {
    return (
      <div className="puzzle-mini-board placeholder" aria-label={label}>
        <div className="puzzle-mini-board-loading" />
      </div>
    );
  }

  return (
    <div className="puzzle-mini-board" aria-label={label}>
      {boardState.squares.map((cell) => (
        <span
          key={cell.sq}
          className={`puzzle-mini-sq${cell.dark ? ' dark' : ''}${cell.last ? ' last' : ''}`}
        >
          {cell.piece && (
            <Piece type={cell.piece.type} color={cell.piece.color} />
          )}
        </span>
      ))}
    </div>
  );
}

function previewSolverSide(puzzle: PuzzleEntry | null): string {
  if (!puzzle) return 'White to play';
  try {
    return applyPuzzleSetup(puzzle).solverColor === 'w'
      ? 'White to play'
      : 'Black to play';
  } catch {
    return 'White to play';
  }
}

export function PuzzleBrowseView({
  puzzles,
  theme,
  variant,
}: {
  puzzles: PuzzlesControl;
  theme: 'dark' | 'light';
  variant: 'mobile' | 'desktop';
}) {
  const { stats, dailyPreviewPuzzle, ratedPreviewPuzzle } = puzzles;
  const accuracy = puzzleAccuracyPct(stats.solvedCount, stats.attemptedCount);

  const dailySide = previewSolverSide(dailyPreviewPuzzle);
  const ratedSide = previewSolverSide(ratedPreviewPuzzle);

  return (
    <div className={`puzzle-browse-root puzzle-browse-${variant} ${theme}`}>
      <header className="puzzle-browse-header">
        <button
          type="button"
          className="puzzle-subview-back"
          aria-label="Back to Puzzle Path"
          onClick={() => puzzles.setView('path')}
        >
          {variant === 'mobile' ? (
            <ChevronLeft size={26} strokeWidth={2.3} aria-hidden="true" />
          ) : (
            <ArrowLeft size={19} aria-hidden="true" />
          )}
        </button>
        <h1>Puzzles</h1>
        <span className="puzzle-header-spacer" aria-hidden="true" />
      </header>

      <div className="puzzle-browse-scroll">
        <div
          className="puzzle-browse-group"
          role="group"
          aria-label="Puzzle trainer modes"
        >
          <button
            type="button"
            className="puzzle-browse-row"
            onClick={() => puzzles.setView('themes')}
          >
            <span className="puzzle-browse-icon tone-themes" aria-hidden="true">
              <PuzzleThemesGridIcon size={24} />
            </span>
            <span className="puzzle-browse-copy">
              <strong>Puzzle Themes</strong>
              <span>Mate, Forks, Pins, Skewers, and Endgames.</span>
            </span>
            <ChevronRight
              size={18}
              className="puzzle-browse-chevron"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            className="puzzle-browse-row"
            onClick={() => void puzzles.launchMode('streak')}
          >
            <span className="puzzle-browse-icon tone-streak" aria-hidden="true">
              <StreakFlameIcon active size={24} />
            </span>
            <span className="puzzle-browse-copy">
              <strong>Puzzle Streak</strong>
              <span>Solve escalating puzzles until your 1st mistake.</span>
            </span>
            {stats.bestStreakRun > 0 && (
              <span className="puzzle-browse-badge">
                Best {stats.bestStreakRun}
              </span>
            )}
            <ChevronRight
              size={18}
              className="puzzle-browse-chevron"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            className="puzzle-browse-row"
            onClick={() => void puzzles.launchMode('storm')}
          >
            <span className="puzzle-browse-icon tone-storm" aria-hidden="true">
              <PuzzleStormIcon size={24} />
            </span>
            <span className="puzzle-browse-copy">
              <strong>Puzzle Storm</strong>
              <span>3-minute timed blitz sprint with combo bonuses.</span>
            </span>
            {stats.bestStormScore > 0 && (
              <span className="puzzle-browse-badge">
                Best {stats.bestStormScore}
              </span>
            )}
            <ChevronRight
              size={18}
              className="puzzle-browse-chevron"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            className="puzzle-browse-row"
            onClick={() => puzzles.setView('history')}
          >
            <span
              className="puzzle-browse-icon tone-history"
              aria-hidden="true"
            >
              <GameHistoryArchiveIcon size={24} />
            </span>
            <span className="puzzle-browse-copy">
              <strong>Puzzle History</strong>
              <span>Review past attempts, accuracy, and tier progress.</span>
            </span>
            {accuracy !== null && (
              <span className="puzzle-browse-badge">{accuracy}%</span>
            )}
            <ChevronRight
              size={18}
              className="puzzle-browse-chevron"
              aria-hidden="true"
            />
          </button>
        </div>

        <section
          className="puzzle-trainer-section"
          aria-label="Chess tactics trainer"
        >
          <h2>Chess tactics trainer</h2>

          <div className="puzzle-trainer-cards">
            <button
              type="button"
              className="puzzle-trainer-card"
              onClick={() => void puzzles.launchMode('daily')}
            >
              <MiniChessBoard
                puzzle={dailyPreviewPuzzle}
                label="Daily Puzzle preview board"
              />
              <div className="puzzle-trainer-card-body">
                <strong>Daily Puzzle</strong>
                <p>
                  {puzzles.dailySolvedToday
                    ? 'Solved today! Replay or explore the tactic.'
                    : "Today's shared tactical challenge."}
                </p>
                <span className="puzzle-trainer-side">
                  <DailyPuzzleCalendarIcon size={18} />
                  <span>{dailySide}</span>
                </span>
              </div>
            </button>

            <button
              type="button"
              className="puzzle-trainer-card"
              onClick={() => void puzzles.launchMode('rated')}
            >
              <MiniChessBoard
                puzzle={ratedPreviewPuzzle}
                label="Healthy Mix Rated preview board"
              />
              <div className="puzzle-trainer-card-body">
                <strong>Healthy Mix (Rated)</strong>
                <p>
                  Rating-matched tactics from every motif, just like real games.
                </p>
                <span className="puzzle-trainer-side">
                  <PuzzleRatedTargetIcon size={18} />
                  <span>{ratedSide}</span>
                </span>
              </div>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

const THEME_TONES: Record<string, string> = {
  all: 'tone-themes',
  mate: 'tone-streak',
  fork: 'tone-themes',
  pin: 'tone-storm',
  skewer: 'tone-history',
  discoveredAttack: 'tone-streak',
  endgame: 'tone-storm',
};

export function PuzzleThemesView({
  puzzles,
  theme,
  variant,
}: {
  puzzles: PuzzlesControl;
  theme: 'dark' | 'light';
  variant: 'mobile' | 'desktop';
}) {
  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of PUZZLE_THEME_FILTERS) {
      map[item.id] = puzzles.pack
        ? puzzles.pack.filter((p) => matchesPuzzleTheme(p, item.id)).length
        : 0;
    }
    return map;
  }, [puzzles.pack]);

  return (
    <div className={`puzzle-browse-root puzzle-browse-${variant} ${theme}`}>
      <header className="puzzle-browse-header">
        <button
          type="button"
          className="puzzle-subview-back"
          aria-label="Back to Browse"
          onClick={() => puzzles.setView('browse')}
        >
          {variant === 'mobile' ? (
            <ChevronLeft size={26} strokeWidth={2.3} aria-hidden="true" />
          ) : (
            <ArrowLeft size={19} aria-hidden="true" />
          )}
        </button>
        <h1>Puzzle Themes</h1>
        <span className="puzzle-header-spacer" aria-hidden="true" />
      </header>

      <div className="puzzle-browse-scroll">
        <div className="puzzle-browse-group">
          {PUZZLE_THEME_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="puzzle-browse-row"
              onClick={() => puzzles.selectTheme(item.id)}
            >
              <span
                className={`puzzle-browse-icon ${THEME_TONES[item.id] ?? 'tone-themes'}`}
                aria-hidden="true"
              >
                <PuzzleThemesGridIcon size={22} />
              </span>
              <span className="puzzle-browse-copy">
                <strong>{item.label}</strong>
                <span>{item.description}</span>
              </span>
              {counts[item.id] > 0 && (
                <span className="puzzle-browse-badge">{counts[item.id]}</span>
              )}
              <ChevronRight
                size={18}
                className="puzzle-browse-chevron"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PuzzleHistoryView({
  puzzles,
  theme,
  variant,
}: {
  puzzles: PuzzlesControl;
  theme: 'dark' | 'light';
  variant: 'mobile' | 'desktop';
}) {
  const { stats, pathProgress } = puzzles;
  const accuracy =
    stats.attemptedCount > 0
      ? Math.round((stats.solvedCount / stats.attemptedCount) * 100)
      : 0;

  return (
    <div className={`puzzle-browse-root puzzle-browse-${variant} ${theme}`}>
      <header className="puzzle-browse-header">
        <button
          type="button"
          className="puzzle-subview-back"
          aria-label="Back to Browse"
          onClick={() => puzzles.setView('browse')}
        >
          {variant === 'mobile' ? (
            <ChevronLeft size={26} strokeWidth={2.3} aria-hidden="true" />
          ) : (
            <ArrowLeft size={19} aria-hidden="true" />
          )}
        </button>
        <h1>Puzzle History</h1>
        <span className="puzzle-header-spacer" aria-hidden="true" />
      </header>

      <div className="puzzle-browse-scroll">
        <div className="puzzle-history-summary">
          <div className="puzzle-history-stat">
            <span>Rating</span>
            <strong>{stats.rating}</strong>
          </div>
          <div className="puzzle-history-stat">
            <span>Accuracy</span>
            <strong>{stats.attemptedCount > 0 ? `${accuracy}%` : '—'}</strong>
          </div>
          <div className="puzzle-history-stat">
            <span>Best Streak</span>
            <strong>{stats.bestStreakRun}</strong>
          </div>
          <div className="puzzle-history-stat">
            <span>Best Storm</span>
            <strong>{stats.bestStormScore}</strong>
          </div>
        </div>

        <div className="puzzle-history-tier-card">
          <TierBadge
            tier={pathProgress.tier}
            level={pathProgress.level}
            size="md"
          />
          <div className="puzzle-history-tier-copy">
            <strong>
              {pathProgress.tier.name} Tier · Level {pathProgress.level}/
              {pathProgress.tier.levels}
            </strong>
            <span>{stats.points} total Puzzle Points earned</span>
          </div>
          <button
            type="button"
            className="puzzle-history-path-btn"
            onClick={() => puzzles.setView('path')}
          >
            View Path
          </button>
        </div>

        <section
          className="puzzle-trainer-section"
          aria-label="Recent puzzle attempts"
        >
          <h2>Recent attempts</h2>
          {stats.history.length === 0 ? (
            <div className="puzzle-history-empty">
              <p>
                No puzzle attempts recorded yet. Solve a puzzle to see your
                history here.
              </p>
              <button
                type="button"
                className="puzzle-path-solve-btn"
                onClick={() => void puzzles.launchMode('path')}
              >
                <Play size={16} aria-hidden="true" />
                <span>Start Solving</span>
              </button>
            </div>
          ) : (
            <div className="puzzle-browse-group">
              {stats.history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="puzzle-browse-row puzzle-history-row"
                  onClick={() =>
                    void puzzles.replayHistoryPuzzle(item.puzzleId)
                  }
                >
                  <span
                    className={`puzzle-history-outcome ${item.outcome}`}
                    aria-hidden="true"
                  >
                    {item.outcome === 'solved' ? (
                      <Check size={16} strokeWidth={3} />
                    ) : (
                      <X size={16} strokeWidth={3} />
                    )}
                  </span>
                  <span className="puzzle-browse-copy">
                    <strong>
                      #{item.puzzleId} · {item.rating}
                    </strong>
                    <span>
                      {item.themes.join(', ') || item.mode}
                      {item.pointsEarned > 0
                        ? ` · +${item.pointsEarned} pts`
                        : ''}
                    </span>
                  </span>
                  <span className="puzzle-browse-badge">
                    {item.outcome === 'solved' ? 'Solved' : 'Missed'}
                  </span>
                  <ChevronRight
                    size={18}
                    className="puzzle-browse-chevron"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
