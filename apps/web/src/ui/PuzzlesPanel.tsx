import { useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Flame,
  Lightbulb,
  List,
  RefreshCw,
  RotateCcw,
  Settings,
  SkipForward,
  Timer,
  Trophy,
  Wind,
  X,
  Check,
} from 'lucide-react';
import {
  PUZZLE_THEME_FILTERS,
  type PuzzleMode,
} from '../puzzles';
import type { PuzzlesControl, PuzzleStatus } from '../usePuzzles';
import { BoardSoundsButton, type BoardSoundsControl } from './BoardSoundsButton';
import { CoachAvatar } from './Coach';
import { Piece } from './Piece';
import { usePlayBoardInteraction } from './PlayBotsSetup';
import { TierBadge } from './PuzzlePath';
import { ReviewBoard } from './ReviewBoard';
import type { Visuals } from './VisualCoaching';
import './puzzles.css';

function formatStormClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${String(sec).padStart(2, '0')}`;
}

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
    if (puzzles.status === 'wrong' || puzzles.status === 'streak_over') {
      return <X size={14} strokeWidth={3} />;
    }
    if (puzzles.status === 'solved') {
      return <Check size={14} strokeWidth={3} />;
    }
    return null;
  }, [puzzles.status, puzzles.viewCursor, puzzles.steps.length]);

  const verdictKey =
    puzzles.status === 'wrong' || puzzles.status === 'streak_over'
      ? 'blunder'
      : puzzles.status === 'solved'
        ? 'best'
        : undefined;

  return { board, visuals, badge, verdictKey };
}

function solveHeading(
  mode: PuzzleMode,
  themeFilter: PuzzlesControl['themeFilter'],
): string {
  if (mode === 'daily') return 'Daily Puzzle';
  if (mode === 'streak') return 'Puzzle Streak';
  if (mode === 'storm') return 'Puzzle Storm';
  if (mode === 'rated') return 'Healthy Mix';
  if (mode === 'theme') {
    return (
      PUZZLE_THEME_FILTERS.find((item) => item.id === themeFilter)?.label ??
      'Themes'
    );
  }
  return 'Puzzle Path';
}

function statusHeading(status: PuzzleStatus, solverColor: 'w' | 'b'): string {
  const side = solverColor === 'w' ? 'White' : 'Black';
  if (status === 'loading') return 'Loading puzzles…';
  if (status === 'wrong') return 'Not quite — Try another move';
  if (status === 'solved') return 'Puzzle solved!';
  if (status === 'solution') return 'Solution';
  if (status === 'replying') return 'Good move — Watch the reply';
  if (status === 'streak_over') return 'Streak ended';
  if (status === 'storm_over') return "Time's up!";
  return `${side} to move — Find the winning tactic`;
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
  const isStorm = puzzles.mode === 'storm';
  const isStreak = puzzles.mode === 'streak';
  const solvedOrSolution =
    puzzles.status === 'solved' || puzzles.status === 'solution';
  const streakEnded =
    isStreak &&
    (puzzles.status === 'streak_over' || puzzles.status === 'solution');
  const showMovesReview = solvedOrSolution || streakEnded;
  const canHint =
    puzzles.status === 'playing' || puzzles.status === 'wrong';
  const stormLow = isStorm && puzzles.stormRemainingMs <= 20_000;
  const solutionSteps = puzzles.steps.slice(1);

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
        <header className="desktop-review-header puzzle-desktop-header">
          <button aria-label="Back" onClick={onBack}>
            <ArrowLeft size={19} />
          </button>
          <h1 id="desktop-puzzles-title" tabIndex={-1} ref={reviewTitleRef}>
            {solveHeading(puzzles.mode, puzzles.themeFilter)}
          </h1>
          <button
            type="button"
            aria-label="Browse puzzle modes"
            onClick={() => puzzles.setView('browse')}
          >
            <List size={18} />
          </button>
          {boardSounds && <BoardSoundsButton sounds={boardSounds} />}
          <button aria-label="Puzzle settings" onClick={onOpenSettings}>
            <Settings size={18} />
          </button>
        </header>

        <div
          className={`desktop-puzzles-panel ${theme}`}
          data-puzzle-id={puzzles.puzzle?.id}
          data-status={puzzles.status}
          data-mode={puzzles.mode}
          data-step-count={puzzles.steps.length}
        >
          {isStorm ? (
            <div className="puzzle-storm-hud" aria-label="Puzzle Storm HUD">
              <div className={`puzzle-storm-clock${stormLow ? ' low' : ''}`} data-testid="storm-clock">
                <Timer size={18} aria-hidden="true" />
                <span>{formatStormClock(puzzles.stormRemainingMs)}</span>
                {puzzles.stormFlash && (
                  <em
                    key={puzzles.stormFlash.id}
                    className={`puzzle-storm-flash ${puzzles.stormFlash.kind}`}
                  >
                    {puzzles.stormFlash.text}
                  </em>
                )}
              </div>
              <div className="puzzle-storm-metrics">
                <div>
                  <span>Solved</span>
                  <strong data-testid="storm-score">{puzzles.stormScore}</strong>
                </div>
                <div>
                  <span>Combo</span>
                  <strong>{puzzles.stormCombo}</strong>
                </div>
              </div>
              <div className="puzzle-combo-track">
                <div className="puzzle-combo-label">
                  <span>
                    Combo {puzzles.stormCombo}/{puzzles.stormComboState.nextMilestone}
                  </span>
                  <span>+{puzzles.stormComboState.nextBonus}s bonus</span>
                </div>
                <div className="puzzle-combo-bar">
                  <div
                    className="puzzle-combo-fill"
                    style={{
                      width: `${Math.round(puzzles.stormComboState.fraction * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          ) : isStreak ? (
            <div className="puzzle-stats-grid" aria-label="Puzzle Streak stats">
              <div className="puzzle-stat-box">
                <span className="puzzle-stat-label">Streak</span>
                <strong className="puzzle-stat-value" data-testid="streak-run">
                  <Flame size={15} aria-hidden="true" />
                  {puzzles.streakRun}
                </strong>
              </div>
              <div className="puzzle-stat-box">
                <span className="puzzle-stat-label">Best</span>
                <strong className="puzzle-stat-value">
                  <Trophy size={15} aria-hidden="true" />
                  {puzzles.stats.bestStreakRun}
                </strong>
              </div>
              <div className="puzzle-stat-box">
                <span className="puzzle-stat-label">Skips</span>
                <strong className="puzzle-stat-value">
                  {puzzles.streakSkipsLeft} left
                </strong>
              </div>
            </div>
          ) : (
            <div className="puzzle-stats-grid" aria-label="Puzzle stats">
              <div className="puzzle-stat-box">
                <span className="puzzle-stat-label">Tier</span>
                <strong className="puzzle-stat-value">
                  <TierBadge
                    tier={puzzles.pathProgress.tier}
                    level={puzzles.pathProgress.level}
                    size="sm"
                  />
                  {puzzles.pathProgress.tier.name}
                </strong>
              </div>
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
                <span className="puzzle-stat-label">Points</span>
                <strong className="puzzle-stat-value" data-testid="puzzle-points">
                  <Trophy size={15} aria-hidden="true" />
                  {puzzles.stats.points}
                  {puzzles.pointsEarned !== null && puzzles.pointsEarned > 0 && (
                    <em className="puzzle-rating-delta pos">
                      +{puzzles.pointsEarned}
                    </em>
                  )}
                </strong>
              </div>
            </div>
          )}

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
                {puzzles.puzzle && showMovesReview && (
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
              {puzzles.levelUpBanner && (
                <div className="puzzle-levelup-chip">{puzzles.levelUpBanner}</div>
              )}
            </div>
          )}

          {puzzles.status === 'storm_over' && (
            <div className="puzzle-run-summary" data-testid="storm-summary">
              <div className="puzzle-run-summary-head">
                <Wind size={20} aria-hidden="true" />
                <strong>Storm Complete</strong>
              </div>
              <div className="puzzle-run-summary-grid">
                <div>
                  <span>Solved</span>
                  <strong>{puzzles.stormScore}</strong>
                </div>
                <div>
                  <span>Best Combo</span>
                  <strong>{puzzles.stormBestCombo}</strong>
                </div>
                <div>
                  <span>Mistakes</span>
                  <strong>{puzzles.stormMistakes}</strong>
                </div>
                <div>
                  <span>Best Score</span>
                  <strong>{puzzles.stats.bestStormScore}</strong>
                </div>
              </div>
              <div className="puzzle-run-summary-actions">
                <button
                  type="button"
                  className="desktop-primary"
                  onClick={() => void puzzles.launchMode('storm')}
                >
                  Play Again
                </button>
                <button
                  type="button"
                  className="desktop-secondary"
                  onClick={() => puzzles.setView('browse')}
                >
                  Browse Modes
                </button>
              </div>
            </div>
          )}

          {streakEnded && (
            <div className="puzzle-run-summary" data-testid="streak-summary">
              <div className="puzzle-run-summary-head">
                <Flame size={20} aria-hidden="true" />
                <strong>Streak Complete</strong>
              </div>
              <div className="puzzle-run-summary-grid">
                <div>
                  <span>Final Streak</span>
                  <strong>{puzzles.streakRun}</strong>
                </div>
                <div>
                  <span>Best Streak</span>
                  <strong>{puzzles.stats.bestStreakRun}</strong>
                </div>
              </div>
              <div className="puzzle-run-summary-actions">
                <button
                  type="button"
                  className="desktop-primary"
                  onClick={() => void puzzles.launchMode('streak')}
                >
                  Play Again
                </button>
                <button
                  type="button"
                  className="desktop-secondary"
                  onClick={() => puzzles.setView('browse')}
                >
                  Browse Modes
                </button>
              </div>
            </div>
          )}

          {showMovesReview && solutionSteps.length > 0 && (
            <div className="puzzle-moves-card" aria-label="Solution moves">
              <div className="puzzle-moves-header">
                <span>Line</span>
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
                {solutionSteps.map((step, idx) => {
                  const cursorIndex = idx + 1;
                  return (
                    <button
                      key={`${step.uci}-${cursorIndex}`}
                      type="button"
                      className={`puzzle-move-chip${cursorIndex === puzzles.viewCursor ? ' active' : ''}${step.role === 'wrong' ? ' wrong' : ''}`}
                      onClick={() => puzzles.seekStep(cursorIndex)}
                    >
                      {cursorIndex}. {step.san}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="puzzle-controls-footer">
            {!isStorm && !isStreak && (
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
                  disabled={
                    !puzzles.puzzle ||
                    solvedOrSolution ||
                    puzzles.status === 'replying' ||
                    puzzles.status === 'setup'
                  }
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
                  className={`puzzle-tool-btn${solvedOrSolution ? ' primary-action' : ''}`}
                  disabled={puzzles.status === 'loading'}
                  onClick={puzzles.nextPuzzle}
                >
                  <ChevronRight size={17} aria-hidden="true" />
                  <span>Next Puzzle</span>
                </button>
              </div>
            )}

            {isStreak && !streakEnded && (
              <div className="puzzle-next-row">
                <button
                  type="button"
                  className="desktop-secondary puzzle-flip-btn"
                  onClick={puzzles.flipBoard}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  <span>Flip</span>
                </button>
                <button
                  type="button"
                  className="desktop-primary puzzle-next-btn"
                  disabled={puzzles.streakSkipsLeft <= 0 || puzzles.status !== 'playing'}
                  onClick={puzzles.nextPuzzle}
                >
                  <SkipForward size={17} aria-hidden="true" />
                  <span>
                    Skip ({puzzles.streakSkipsLeft} left)
                  </span>
                </button>
              </div>
            )}

            {isStorm && puzzles.status !== 'storm_over' && (
              <div className="puzzle-next-row">
                <button
                  type="button"
                  className="desktop-secondary puzzle-flip-btn"
                  onClick={puzzles.flipBoard}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  <span>Flip</span>
                </button>
                <button
                  type="button"
                  className="desktop-secondary puzzle-next-btn"
                  onClick={() => {
                    puzzles.stopStormClock();
                    puzzles.setView('browse');
                  }}
                >
                  <span>End Storm</span>
                </button>
              </div>
            )}

            {showMovesReview && (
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
                  className="desktop-secondary puzzle-next-btn"
                  disabled={!puzzles.puzzle}
                  onClick={onExplorePosition}
                >
                  <Compass size={17} aria-hidden="true" />
                  <span>Explore Position</span>
                </button>
              </div>
            )}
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
  const stripRef = useRef<HTMLDivElement>(null);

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
  const isStorm = puzzles.mode === 'storm';
  const isStreak = puzzles.mode === 'streak';
  const streakEnded =
    isStreak &&
    (puzzles.status === 'streak_over' || puzzles.status === 'solution');
  const showReviewStrip = solvedOrSolution || streakEnded;
  const canHint =
    puzzles.status === 'playing' || puzzles.status === 'wrong';
  const stormLow = isStorm && puzzles.stormRemainingMs <= 20_000;
  const solutionSteps = puzzles.steps.slice(1);

  return (
    <div
      className={`guided mobile-puzzles ${theme}`}
      data-verdict={verdictKey}
      data-status={puzzles.status}
      data-mode={puzzles.mode}
      data-puzzle-id={puzzles.puzzle?.id}
      data-step-count={puzzles.steps.length}
      data-flipped={puzzles.flipped}
    >
      <header className="guided-header">
        <button aria-label="Back" onClick={onBack}>
          <ArrowLeft size={20} />
        </button>
        <strong>{solveHeading(puzzles.mode, puzzles.themeFilter)}</strong>
        <button
          type="button"
          aria-label="Browse puzzle modes"
          onClick={() => puzzles.setView('browse')}
        >
          <List size={19} />
        </button>
        <BoardSoundsButton sounds={boardSounds} />
      </header>

      <div className="guided-eval puzzle-mobile-stats">
        {isStorm ? (
          <span className="puzzle-mobile-stats-row">
            <span
              className={`puzzle-mobile-stat storm-timer${stormLow ? ' low' : ''}`}
              data-testid="storm-clock"
            >
              <Timer size={13} aria-hidden="true" />
              <b>{formatStormClock(puzzles.stormRemainingMs)}</b>
            </span>
            <span className="puzzle-mobile-stat" data-testid="storm-score">
              Score <b>{puzzles.stormScore}</b>
            </span>
            <span className="puzzle-mobile-stat">
              Combo <b>{puzzles.stormCombo}/{puzzles.stormComboState.nextMilestone}</b>
            </span>
            {puzzles.stormFlash && (
              <em
                key={puzzles.stormFlash.id}
                className={`puzzle-storm-flash ${puzzles.stormFlash.kind}`}
              >
                {puzzles.stormFlash.text}
              </em>
            )}
          </span>
        ) : isStreak ? (
          <span className="puzzle-mobile-stats-row">
            <span className="puzzle-mobile-stat" data-testid="streak-run">
              <Flame size={13} aria-hidden="true" />
              Streak <b>{puzzles.streakRun}</b>
            </span>
            <span className="puzzle-mobile-stat">
              <Trophy size={13} aria-hidden="true" />
              Best <b>{puzzles.stats.bestStreakRun}</b>
            </span>
            <span className="puzzle-mobile-tier-pill">
              Skips: {puzzles.streakSkipsLeft}
            </span>
          </span>
        ) : (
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
            <span className="puzzle-mobile-stat" data-testid="puzzle-points">
              <Trophy size={13} aria-hidden="true" />
              <b>{puzzles.stats.points}</b> pts
              {puzzles.pointsEarned !== null && puzzles.pointsEarned > 0 && (
                <em className="puzzle-rating-delta pos">
                  +{puzzles.pointsEarned}
                </em>
              )}
            </span>
            <span className="puzzle-mobile-tier-pill">
              {puzzles.pathProgress.tier.name} Lv {puzzles.pathProgress.level}
            </span>
          </span>
        )}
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
            {showReviewStrip && puzzles.puzzle && <b>{puzzles.puzzle.rating}</b>}
            {showReviewStrip && puzzles.themes[0] && (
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

      {showReviewStrip ? (
        <div className="guided-scrubber puzzle-mobile-strip-row">
          <button
            type="button"
            aria-label="Previous puzzle move"
            disabled={puzzles.viewCursor <= 0}
            onClick={() => puzzles.seekStep(puzzles.viewCursor - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <div className="guided-strip" ref={stripRef} aria-label="Solution moves">
            {solutionSteps.map((step, idx) => {
              const cursorIndex = idx + 1;
              return (
                <button
                  key={`${step.uci}-${cursorIndex}`}
                  type="button"
                  className={cursorIndex === puzzles.viewCursor ? 'active' : undefined}
                  onClick={() => puzzles.seekStep(cursorIndex)}
                >
                  {cursorIndex}. <span>{step.san}</span>
                </button>
              );
            })}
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
      ) : (
        <div
          className="guided-scrubber puzzle-mobile-strip-spacer"
          aria-hidden={puzzles.status !== 'storm_over' || undefined}
        >
          {puzzles.status === 'storm_over' && (
            <div className="puzzle-mobile-storm-summary">
              <span>
                Final: <b>{puzzles.stormScore}</b> · Best:{' '}
                <b>{puzzles.stats.bestStormScore}</b>
              </span>
            </div>
          )}
        </div>
      )}

      {isStorm ? (
        <nav className="guided-controls puzzle-mobile-controls" aria-label="Puzzle Storm controls">
          {puzzles.status === 'storm_over' ? (
            <>
              <button
                type="button"
                className="guided-tool"
                onClick={() => puzzles.setView('browse')}
              >
                <List size={20} aria-hidden="true" />
                <span>Browse</span>
              </button>
              <button
                type="button"
                className="guided-primary"
                onClick={() => void puzzles.launchMode('storm')}
              >
                <RotateCcw size={20} aria-hidden="true" />
                <span>Play Again</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="guided-tool"
                onClick={puzzles.flipBoard}
              >
                <RefreshCw size={20} aria-hidden="true" />
                <span>Flip</span>
              </button>
              <button
                type="button"
                className="guided-tool"
                onClick={() => {
                  puzzles.stopStormClock();
                  puzzles.setView('browse');
                }}
              >
                <X size={20} aria-hidden="true" />
                <span>End Storm</span>
              </button>
            </>
          )}
        </nav>
      ) : isStreak ? (
        <nav className="guided-controls puzzle-mobile-controls" aria-label="Puzzle Streak controls">
          {streakEnded ? (
            <>
              <button
                type="button"
                className="guided-tool"
                disabled={!puzzles.puzzle || puzzles.status === 'solution'}
                onClick={puzzles.showSolution}
              >
                <Eye size={20} aria-hidden="true" />
                <span>Solution</span>
              </button>
              <button
                type="button"
                className="guided-primary"
                onClick={() => void puzzles.launchMode('streak')}
              >
                <RotateCcw size={20} aria-hidden="true" />
                <span>Play Again</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="guided-tool"
                onClick={puzzles.flipBoard}
              >
                <RefreshCw size={20} aria-hidden="true" />
                <span>Flip</span>
              </button>
              <button
                type="button"
                className="guided-tool"
                disabled={puzzles.streakSkipsLeft <= 0 || puzzles.status !== 'playing'}
                onClick={puzzles.nextPuzzle}
              >
                <SkipForward size={20} aria-hidden="true" />
                <span>Skip ({puzzles.streakSkipsLeft})</span>
              </button>
            </>
          )}
        </nav>
      ) : (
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
              puzzles.status === 'wrong'
                ? 'guided-secondary puzzle-retry-btn'
                : 'guided-tool'
            }
            disabled={
              !puzzles.puzzle ||
              solvedOrSolution ||
              puzzles.status === 'replying' ||
              puzzles.status === 'setup'
            }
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
            <span>Next Puzzle</span>
          </button>
        </nav>
      )}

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
    </div>
  );
}
