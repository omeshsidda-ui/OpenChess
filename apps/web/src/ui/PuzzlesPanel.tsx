import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Flame,
  Lightbulb,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Trophy,
  X,
} from 'lucide-react';
import {
  PUZZLE_THEME_FILTERS,
  type PuzzleThemeFilter,
} from '../puzzles';
import type { PuzzleMode, PuzzlesControl, PuzzleStatus } from '../usePuzzles';
import { BoardSoundsButton, type BoardSoundsControl } from './BoardSoundsButton';
import { CoachAvatar } from './Coach';
import { Piece } from './Piece';
import { usePlayBoardInteraction } from './PlayBotsSetup';
import { ReviewBoard } from './ReviewBoard';
import type { Visuals } from './VisualCoaching';
import './puzzles.css';

function usePuzzleBoardHelpers(puzzles: PuzzlesControl) {
  const board = usePlayBoardInteraction(
    puzzles.currentFen,
    puzzles.boardLocked,
    puzzles.playMove,
  );

  const visuals: Visuals | undefined = useMemo(() => {
    if (!puzzles.hintSquare) return undefined;
    return {
      layers: { coach: true, best: false },
      toggle: () => {},
      focus: puzzles.hintSquare,
      select: () => {},
      marks: [],
    };
  }, [puzzles.hintSquare]);

  const badge = useMemo(() => {
    if (puzzles.viewCursor !== puzzles.steps.length - 1) return null;
    if (puzzles.status === 'wrong') {
      return <X size={14} strokeWidth={3} />;
    }
    if (puzzles.status === 'solved') {
      return <Check size={14} strokeWidth={3} />;
    }
    return null;
  }, [puzzles.status, puzzles.viewCursor, puzzles.steps.length]);

  const verdictKey =
    puzzles.status === 'wrong'
      ? 'blunder'
      : puzzles.status === 'solved'
        ? 'best'
        : undefined;

  return { board, visuals, badge, verdictKey };
}

function statusHeading(status: PuzzleStatus, solverColor: 'w' | 'b'): string {
  if (status === 'loading') return 'Loading puzzles…';
  if (status === 'wrong') return 'Incorrect move';
  if (status === 'solved') return 'Puzzle solved!';
  if (status === 'solution') return 'Solution';
  if (status === 'replying') return 'Opponent replying…';
  return solverColor === 'w' ? 'White to move' : 'Black to move';
}

function activeThemeLabel(filter: PuzzleThemeFilter): string {
  return (
    PUZZLE_THEME_FILTERS.find((item) => item.id === filter)?.label ?? 'All'
  );
}

export function DesktopPuzzlesWorkspace({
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
  reviewTitleRef: React.RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onOpenSettings: () => void;
  onExplorePosition: () => void;
}) {
  const { board, visuals, badge, verdictKey } = usePuzzleBoardHelpers(puzzles);
  const topColor: 'w' | 'b' = puzzles.flipped ? 'w' : 'b';
  const bottomColor: 'w' | 'b' = puzzles.flipped ? 'b' : 'w';
  const solverAtBottom = bottomColor === puzzles.solverColor;
  const solvedOrSolution =
    puzzles.status === 'solved' || puzzles.status === 'solution';
  const canHint =
    puzzles.status === 'playing' || puzzles.status === 'wrong';

  return (
    <main className="desktop-workspace">
      <section className="board-column" aria-label="Puzzle board">
        <div className="player play-player">
          <span
            className={`desktop-player-icon side-${topColor}`}
            aria-hidden="true"
          >
            <Piece color={topColor} type="p" />
          </span>
          <strong>{solverAtBottom ? 'Opponent' : 'You'}</strong>
          {puzzles.puzzle && (
            <small className="puzzle-player-rating">
              #{puzzles.puzzle.id} · {puzzles.puzzle.rating}
            </small>
          )}
        </div>
        <div className="board-wrap play-no-rail">
          <div className="board-area" data-verdict={verdictKey}>
            <ReviewBoard
              flipped={puzzles.flipped}
              showRanks
              className="chessboard puzzle-board"
              chess={board.chess}
              move={puzzles.lastMoveUci}
              parentFen={puzzles.lastParentFen}
              badge={badge}
              visuals={visuals}
              locked={puzzles.boardLocked || Boolean(board.promotion)}
              selected={board.selected}
              destinations={board.destinations}
              onSquare={board.clickSquare}
              onDrop={board.attemptMove}
            />
          </div>
        </div>
        <div className="player play-player white-player">
          <span
            className={`desktop-player-icon side-${bottomColor}`}
            aria-hidden="true"
          >
            <Piece color={bottomColor} type="p" />
          </span>
          <strong>{solverAtBottom ? 'You' : 'Opponent'}</strong>
          {solverAtBottom && puzzles.status === 'playing' && (
            <small>Your move</small>
          )}
        </div>
        {board.promotion && (
          <div
            className="promotion-overlay"
            role="dialog"
            aria-label="Choose promotion piece"
          >
            <div className="promotion-box">
              <strong>Promote pawn</strong>
              <div>
                {['q', 'r', 'b', 'n'].map((piece) => (
                  <button
                    key={piece}
                    aria-label={`Promote to ${{ q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[piece]}`}
                    onClick={() => board.choosePromotion(piece)}
                  >
                    <Piece type={piece} color={board.chess.turn()} />
                  </button>
                ))}
              </div>
              <button onClick={board.cancelPromotion}>Cancel</button>
            </div>
          </div>
        )}
      </section>

      <section
        className="desktop-review-card"
        aria-labelledby="desktop-puzzles-title"
      >
        <header className="desktop-review-header">
          <button aria-label="Back" onClick={onBack}>
            <ArrowLeft size={19} />
          </button>
          <h1 id="desktop-puzzles-title" tabIndex={-1} ref={reviewTitleRef}>
            {puzzles.mode === 'daily' ? 'Daily Puzzle' : 'Puzzles'}
          </h1>
          {boardSounds && <BoardSoundsButton sounds={boardSounds} />}
          <button aria-label="Puzzle settings" onClick={onOpenSettings}>
            <Settings size={18} />
          </button>
        </header>

        <div
          className={`desktop-puzzles-panel ${theme}`}
          data-puzzle-id={puzzles.puzzle?.id}
        >
          <div className="puzzle-stats-grid" aria-label="Puzzle stats">
            <div className="puzzle-stat-box">
              <span className="puzzle-stat-label">Rating</span>
              <strong className="puzzle-stat-value" data-testid="puzzle-rating">
                {puzzles.stats.rating}
                {puzzles.ratingDelta !== null && puzzles.ratingDelta !== 0 && (
                  <em
                    className={`puzzle-rating-delta${puzzles.ratingDelta > 0 ? ' pos' : ' neg'}`}
                  >
                    {puzzles.ratingDelta > 0
                      ? `+${puzzles.ratingDelta}`
                      : puzzles.ratingDelta}
                  </em>
                )}
              </strong>
            </div>
            <div className="puzzle-stat-box">
              <span className="puzzle-stat-label">Streak</span>
              <strong className="puzzle-stat-value" data-testid="puzzle-streak">
                <Flame size={15} aria-hidden="true" />
                {puzzles.stats.dailyStreak}d
              </strong>
            </div>
            <div className="puzzle-stat-box">
              <span className="puzzle-stat-label">Solved</span>
              <strong className="puzzle-stat-value" data-testid="puzzle-solved">
                <Trophy size={15} aria-hidden="true" />
                {puzzles.stats.solvedCount}
              </strong>
            </div>
          </div>

          <div
            className="puzzle-mode-tabs"
            role="tablist"
            aria-label="Puzzle mode"
          >
            {(
              [
                ['rated', 'Rated', Puzzle],
                ['daily', 'Daily Puzzle', Calendar],
                ['theme', 'By Theme', SlidersHorizontal],
              ] as const
            ).map(([modeId, label, Icon]) => (
              <button
                key={modeId}
                type="button"
                role="tab"
                aria-selected={puzzles.mode === modeId}
                className={puzzles.mode === modeId ? 'active' : undefined}
                onClick={() => puzzles.selectMode(modeId)}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="puzzle-theme-section">
            <span className="puzzle-section-label">Theme</span>
            <div
              className="puzzle-theme-pills"
              role="group"
              aria-label="Puzzle theme"
            >
              {PUZZLE_THEME_FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={puzzles.themeFilter === item.id}
                  className={`puzzle-theme-pill${puzzles.themeFilter === item.id ? ' active' : ''}`}
                  onClick={() => puzzles.selectTheme(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {puzzles.error ? (
            <div className="puzzle-feedback" data-status="wrong" role="status">
              <strong>Could not load puzzles</strong>
              <p>{puzzles.error}</p>
            </div>
          ) : (
            <div
              className="puzzle-feedback"
              data-status={puzzles.status}
              role="status"
            >
              <div className="puzzle-feedback-top">
                <span className="puzzle-feedback-turn">
                  {statusHeading(puzzles.status, puzzles.solverColor)}
                </span>
                {puzzles.puzzle && (
                  <div className="puzzle-motif-tags">
                    <span className="puzzle-rating-pill">
                      {puzzles.puzzle.rating}
                    </span>
                    {puzzles.themes.map((label) => (
                      <span className="puzzle-motif-pill" key={label}>
                        {label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <p>{puzzles.feedback || 'Loading puzzle pack…'}</p>
            </div>
          )}

          <div className="puzzle-moves-card" aria-label="Puzzle moves">
            <div className="puzzle-moves-header">
              <span>Moves</span>
              <div className="puzzle-step-btns">
                <button
                  type="button"
                  aria-label="Previous puzzle move"
                  disabled={puzzles.viewCursor <= 0}
                  onClick={() => puzzles.seekStep(puzzles.viewCursor - 1)}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Next puzzle move"
                  disabled={puzzles.viewCursor >= puzzles.steps.length - 1}
                  onClick={() => puzzles.seekStep(puzzles.viewCursor + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
            <div className="puzzle-moves-list">
              {puzzles.steps.map((step, idx) => (
                <button
                  key={`${step.uci}-${idx}`}
                  type="button"
                  className={`puzzle-move-chip${idx === puzzles.viewCursor ? ' active' : ''}${step.role === 'wrong' ? ' wrong' : ''}`}
                  onClick={() => puzzles.seekStep(idx)}
                >
                  {idx === 0 ? 'Setup: ' : `${idx}. `}
                  {step.san}
                </button>
              ))}
            </div>
          </div>

          <div className="puzzle-controls-footer">
            <div className="puzzle-tool-row">
              <button
                type="button"
                className="puzzle-tool-btn"
                disabled={!canHint}
                onClick={puzzles.requestHint}
              >
                <Lightbulb size={17} aria-hidden="true" />
                <span>Hint</span>
              </button>
              <button
                type="button"
                className={`puzzle-tool-btn${puzzles.status === 'wrong' ? ' emphasize' : ''}`}
                disabled={!puzzles.puzzle || puzzles.status === 'replying'}
                onClick={puzzles.retry}
              >
                <RotateCcw size={17} aria-hidden="true" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                className="puzzle-tool-btn"
                disabled={!puzzles.puzzle || solvedOrSolution}
                onClick={puzzles.showSolution}
              >
                <Eye size={17} aria-hidden="true" />
                <span>Solution</span>
              </button>
              <button
                type="button"
                className="puzzle-tool-btn"
                disabled={!puzzles.puzzle}
                onClick={onExplorePosition}
              >
                <Compass size={17} aria-hidden="true" />
                <span>Explore Position</span>
              </button>
            </div>
            <div className="puzzle-next-row">
              <button
                type="button"
                className="desktop-secondary puzzle-flip-btn"
                aria-label="Flip board"
                onClick={puzzles.flipBoard}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>Flip</span>
              </button>
              <button
                type="button"
                className={
                  solvedOrSolution
                    ? 'desktop-primary puzzle-next-btn'
                    : 'desktop-secondary puzzle-next-btn'
                }
                disabled={puzzles.status === 'loading'}
                onClick={puzzles.nextPuzzle}
              >
                <span>Next Puzzle</span>
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export function MobilePuzzles({
  puzzles,
  boardSounds,
  theme,
  onBack,
  onExplorePosition,
}: {
  puzzles: PuzzlesControl;
  boardSounds: BoardSoundsControl;
  theme: 'dark' | 'light';
  onBack: () => void;
  onExplorePosition: () => void;
}) {
  const { board, visuals, badge, verdictKey } = usePuzzleBoardHelpers(puzzles);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = sheetRef.current;
    if (!dialog) return;
    if (optionsOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [optionsOpen]);

  useEffect(() => {
    const strip = stripRef.current;
    const active = strip?.querySelector<HTMLElement>('.active');
    if (!strip || !active) return;
    strip.scrollTo({
      left: active.offsetLeft - (strip.clientWidth - active.clientWidth) / 2,
      behavior: 'smooth',
    });
  }, [puzzles.viewCursor, puzzles.steps.length]);

  const solvedOrSolution =
    puzzles.status === 'solved' || puzzles.status === 'solution';
  const canHint =
    puzzles.status === 'playing' || puzzles.status === 'wrong';

  const handleSelectMode = (nextMode: PuzzleMode) => {
    puzzles.selectMode(nextMode);
    setOptionsOpen(false);
  };

  const handleSelectTheme = (nextTheme: PuzzleThemeFilter) => {
    puzzles.selectTheme(nextTheme);
    setOptionsOpen(false);
  };

  return (
    <div
      className={`guided mobile-puzzles ${theme}`}
      data-verdict={verdictKey}
      data-status={puzzles.status}
      data-puzzle-id={puzzles.puzzle?.id}
      data-flipped={puzzles.flipped}
    >
      <header className="guided-header">
        <button aria-label="Back" onClick={onBack}>
          <ArrowLeft size={20} />
        </button>
        <strong>
          {puzzles.mode === 'daily' ? 'Daily Puzzle' : 'Puzzles'}
        </strong>
        <button
          type="button"
          aria-label="Filter puzzles"
          onClick={() => setOptionsOpen(true)}
        >
          <SlidersHorizontal size={19} />
        </button>
        <BoardSoundsButton sounds={boardSounds} />
      </header>

      <div className="guided-eval puzzle-mobile-stats">
        <span className="puzzle-mobile-stats-row">
          <span className="puzzle-mobile-stat" data-testid="puzzle-rating">
            Rating <b>{puzzles.stats.rating}</b>
            {puzzles.ratingDelta !== null && puzzles.ratingDelta !== 0 && (
              <em
                className={`puzzle-rating-delta${puzzles.ratingDelta > 0 ? ' pos' : ' neg'}`}
              >
                {puzzles.ratingDelta > 0
                  ? `+${puzzles.ratingDelta}`
                  : puzzles.ratingDelta}
              </em>
            )}
          </span>
          <span className="puzzle-mobile-stat" data-testid="puzzle-streak">
            <Flame size={13} aria-hidden="true" />
            <b>{puzzles.stats.dailyStreak}d</b>
          </span>
          <span className="puzzle-mobile-stat" data-testid="puzzle-solved">
            <Trophy size={13} aria-hidden="true" />
            <b>{puzzles.stats.solvedCount}</b>
          </span>
          <button
            type="button"
            className="puzzle-mobile-filter-chip"
            onClick={() => setOptionsOpen(true)}
          >
            {puzzles.mode === 'daily'
              ? 'Daily'
              : activeThemeLabel(puzzles.themeFilter)}
          </button>
        </span>
      </div>

      <section className="guided-coach puzzle-mobile-coach">
        <CoachAvatar />
        <div
          className="coach-bubble puzzle-mobile-bubble"
          data-status={puzzles.status}
          tabIndex={0}
        >
          <div className="guided-coach-title">
            <strong className="puzzle-mobile-status-title">
              {statusHeading(puzzles.status, puzzles.solverColor)}
            </strong>
            {puzzles.puzzle && <b>{puzzles.puzzle.rating}</b>}
            {puzzles.themes[0] && (
              <span className="puzzle-mobile-motif">{puzzles.themes[0]}</span>
            )}
          </div>
          <p role="status" aria-live="polite">
            {puzzles.error || puzzles.feedback || 'Loading puzzles…'}
          </p>
        </div>
      </section>

      <ReviewBoard
        className="guided-board puzzle-board"
        chess={board.chess}
        move={puzzles.lastMoveUci}
        parentFen={puzzles.lastParentFen}
        badge={badge}
        flipped={puzzles.flipped}
        visuals={visuals}
        locked={puzzles.boardLocked || Boolean(board.promotion)}
        selected={board.selected}
        destinations={board.destinations}
        onSquare={board.clickSquare}
        onDrop={board.attemptMove}
        showRanks
      />

      <div className="guided-scrubber puzzle-mobile-strip-row">
        <button
          type="button"
          aria-label="Previous puzzle move"
          disabled={puzzles.viewCursor <= 0}
          onClick={() => puzzles.seekStep(puzzles.viewCursor - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        <div className="guided-strip" ref={stripRef} aria-label="Puzzle moves">
          {puzzles.steps.map((step, idx) => (
            <button
              key={`${step.uci}-${idx}`}
              type="button"
              className={idx === puzzles.viewCursor ? 'active' : undefined}
              onClick={() => puzzles.seekStep(idx)}
            >
              {idx === 0 ? 'Setup ' : `${idx}. `}
              <span>{step.san}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Next puzzle move"
          disabled={puzzles.viewCursor >= puzzles.steps.length - 1}
          onClick={() => puzzles.seekStep(puzzles.viewCursor + 1)}
        >
          <ChevronRight size={18} />
        </button>
        <button
          type="button"
          className="puzzle-mobile-explore"
          aria-label="Explore Position"
          disabled={!puzzles.puzzle}
          onClick={onExplorePosition}
        >
          <Compass size={16} aria-hidden="true" />
          <span>Explore</span>
        </button>
      </div>

      <nav className="guided-controls puzzle-mobile-controls" aria-label="Puzzle controls">
        <button
          type="button"
          className="guided-tool"
          disabled={!canHint}
          onClick={puzzles.requestHint}
        >
          <Lightbulb size={20} aria-hidden="true" />
          <span>Hint</span>
        </button>
        <button
          type="button"
          className={
            puzzles.status === 'wrong' ? 'guided-secondary puzzle-retry-btn' : 'guided-tool'
          }
          disabled={!puzzles.puzzle || puzzles.status === 'replying'}
          onClick={puzzles.retry}
        >
          <RotateCcw size={20} aria-hidden="true" />
          <span>Retry</span>
        </button>
        <button
          type="button"
          className="guided-tool"
          disabled={!puzzles.puzzle || solvedOrSolution}
          onClick={puzzles.showSolution}
        >
          <Eye size={20} aria-hidden="true" />
          <span>Solution</span>
        </button>
        <button
          type="button"
          className={solvedOrSolution ? 'guided-primary' : 'guided-tool'}
          disabled={puzzles.status === 'loading'}
          onClick={puzzles.nextPuzzle}
        >
          <ChevronRight size={20} aria-hidden="true" />
          <span>Next</span>
        </button>
      </nav>

      {board.promotion && (
        <div
          className="promotion-overlay"
          role="dialog"
          aria-label="Choose promotion piece"
        >
          <div className="promotion-box">
            <strong>Promote pawn</strong>
            <div>
              {['q', 'r', 'b', 'n'].map((piece) => (
                <button
                  key={piece}
                  aria-label={`Promote to ${{ q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[piece]}`}
                  onClick={() => board.choosePromotion(piece)}
                >
                  <Piece type={piece} color={board.chess.turn()} />
                </button>
              ))}
            </div>
            <button onClick={board.cancelPromotion}>Cancel</button>
          </div>
        </div>
      )}

      <dialog
        ref={sheetRef}
        className={`mobile-sheet puzzle-options-sheet ${theme}`}
        aria-labelledby="mobile-puzzle-options-title"
        onCancel={(event) => {
          event.preventDefault();
          setOptionsOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOptionsOpen(false);
        }}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        <div className="mobile-sheet-header">
          <strong id="mobile-puzzle-options-title">Puzzle Mode &amp; Theme</strong>
          <button
            type="button"
            aria-label="Close puzzle options"
            onClick={() => setOptionsOpen(false)}
          >
            <X />
          </button>
        </div>

        <div className="puzzle-sheet-section">
          <span className="puzzle-section-label">Mode</span>
          <div className="puzzle-sheet-grid">
            <button
              type="button"
              className={`puzzle-theme-pill${puzzles.mode !== 'daily' ? ' active' : ''}`}
              onClick={() => handleSelectMode('rated')}
            >
              Rated Puzzles
            </button>
            <button
              type="button"
              className={`puzzle-theme-pill${puzzles.mode === 'daily' ? ' active' : ''}`}
              onClick={() => handleSelectMode('daily')}
            >
              Daily Puzzle{puzzles.dailySolvedToday ? ' ✓' : ''}
            </button>
          </div>
        </div>

        <div className="puzzle-sheet-section">
          <span className="puzzle-section-label">Theme</span>
          <div className="puzzle-sheet-grid">
            {PUZZLE_THEME_FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={puzzles.themeFilter === item.id}
                className={`puzzle-theme-pill${puzzles.themeFilter === item.id ? ' active' : ''}`}
                onClick={() => handleSelectTheme(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="puzzle-sheet-section">
          <button
            type="button"
            className="puzzle-sheet-action"
            onClick={() => {
              puzzles.flipBoard();
              setOptionsOpen(false);
            }}
          >
            <RefreshCw size={17} aria-hidden="true" />
            <span>Flip board</span>
          </button>
        </div>
      </dialog>
    </div>
  );
}
