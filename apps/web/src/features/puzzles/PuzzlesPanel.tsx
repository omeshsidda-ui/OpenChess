import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Lightbulb,
  List,
  RotateCcw,
  Settings,
  SkipForward,
  Trophy,
  Wind,
  X,
} from 'lucide-react';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { getScrollBehavior } from '@/shared/board/boardPreferences';
import { PlayerAvatar, PuzzleStormIcon, StreakFlameIcon } from '@/shared/icons';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import { CoachAvatar } from '@/shared/coach/Coach';
import { MobileSettingsSheet } from '@/shared/components/AppSettings';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import '@/shared/styles/mobile-guided.css';
import {
  PuzzleActionFooter,
  PuzzleHud,
  PuzzleMovesStrip,
  PuzzlePromotionOverlay,
  PuzzleRunSummary,
  solveHeading,
  statusHeading,
  usePuzzleSolveState,
} from './PuzzleSolverChrome';
import type { PuzzlesControl } from './usePuzzles';
import './puzzles.css';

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
  reviewTitleRef: RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onOpenSettings: () => void;
  onExplorePosition: () => void;
}) {
  const state = usePuzzleSolveState(puzzles, boardSounds);
  const {
    board,
    visuals,
    badge,
    verdictKey,
    isStorm,
    isStreak,
    solvedOrSolution,
    streakEnded,
    showMovesReview,
    canHint,
    retryDisabled,
    solutionDisabled,
    skipDisabled,
    stormLow,
    solutionSteps,
    requestEndStorm,
    playAgain,
  } = state;
  const topColor: 'w' | 'b' = puzzles.flipped ? 'w' : 'b';
  const bottomColor: 'w' | 'b' = puzzles.flipped ? 'b' : 'w';
  const solverAtBottom = bottomColor === puzzles.solverColor;
  const accuracyPct =
    puzzles.stats.attemptedCount > 0
      ? Math.round(
          (puzzles.stats.solvedCount / puzzles.stats.attemptedCount) * 100,
        )
      : null;

  return (
    <main className="desktop-workspace puzzle-desktop-workspace">
      <section className="board-column" aria-label="Puzzle board">
        <div className="player play-player">
          <span
            className={`desktop-player-icon side-${topColor}`}
            aria-hidden="true"
          >
            <PlayerAvatar size={40} radius={3} />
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
            <PlayerAvatar size={40} radius={3} />
          </span>
          <strong>{solverAtBottom ? 'You' : 'Opponent'}</strong>
          {solverAtBottom && puzzles.status === 'playing' && (
            <small>Your move</small>
          )}
        </div>
        <PuzzlePromotionOverlay board={board} />
      </section>

      <section
        className="desktop-review-card"
        aria-labelledby="desktop-puzzles-title"
      >
        <header className="desktop-review-header puzzle-desktop-header">
          <button type="button" aria-label="Back" onClick={onBack}>
            <ArrowLeft size={19} aria-hidden="true" />
          </button>
          <h1 id="desktop-puzzles-title" tabIndex={-1} ref={reviewTitleRef}>
            {solveHeading(puzzles.mode, puzzles.themeFilter)}
          </h1>
          <button
            type="button"
            aria-label="Browse puzzle modes"
            onClick={() => puzzles.setView('browse')}
          >
            <List size={18} aria-hidden="true" />
          </button>
          {boardSounds && <BoardSoundsButton sounds={boardSounds} />}
          <button
            type="button"
            aria-label="Puzzle settings"
            onClick={onOpenSettings}
          >
            <Settings size={18} aria-hidden="true" />
          </button>
        </header>

        <div
          className={`desktop-puzzles-panel ${theme}`}
          data-puzzle-id={puzzles.puzzle?.id}
          data-status={puzzles.status}
          data-mode={puzzles.mode}
          data-step-count={puzzles.steps.length}
        >
          <PuzzleHud puzzles={puzzles} stormLow={stormLow} variant="desktop" />

          {puzzles.error ? (
            <div className="puzzle-feedback" data-status="wrong" role="status">
              <strong>Could not load puzzles</strong>
              <p>{puzzles.error}</p>
              <button
                type="button"
                className="puzzle-action-btn"
                onClick={() =>
                  void puzzles.launchMode(puzzles.mode, puzzles.themeFilter)
                }
              >
                Retry
              </button>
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
                <div className="puzzle-levelup-chip">
                  {puzzles.levelUpBanner}
                </div>
              )}
            </div>
          )}

          {puzzles.status === 'storm_over' && (
            <PuzzleRunSummary
              testId="storm-summary"
              icon={<PuzzleStormIcon size={24} />}
              title="Storm Complete"
              metrics={[
                ['Solved', puzzles.stormScore],
                ['Best Combo', puzzles.stormBestCombo],
                ['Mistakes', puzzles.stormMistakes],
                ['Best Score', puzzles.stats.bestStormScore],
              ]}
              onPlayAgain={() => playAgain('storm')}
              onBrowse={() => puzzles.setView('browse')}
            />
          )}

          {streakEnded && (
            <PuzzleRunSummary
              testId="streak-summary"
              icon={
                <StreakFlameIcon
                  active
                  streak={Math.max(1, puzzles.streakRun)}
                  size={24}
                />
              }
              title="Streak Complete"
              metrics={[
                ['Final Streak', puzzles.streakRun],
                ['Best Streak', puzzles.stats.bestStreakRun],
              ]}
              onPlayAgain={() => playAgain('streak')}
              onBrowse={() => puzzles.setView('browse')}
            />
          )}

          {showMovesReview && solutionSteps.length > 0 ? (
            <PuzzleMovesStrip
              puzzles={puzzles}
              solutionSteps={solutionSteps}
              variant="desktop"
            />
          ) : (
            puzzles.status !== 'storm_over' &&
            !streakEnded && (
              <>
                <div
                  className="puzzle-session-card"
                  aria-label="Session progress"
                >
                  <div className="puzzle-session-row">
                    <span>Solved</span>
                    <strong>{puzzles.stats.solvedCount}</strong>
                  </div>
                  <div className="puzzle-session-row">
                    <span>Accuracy</span>
                    <strong>
                      {accuracyPct !== null ? `${accuracyPct}%` : '—'}
                    </strong>
                  </div>
                  <div className="puzzle-session-row">
                    <span>Best Streak</span>
                    <strong>{puzzles.stats.bestStreakRun}</strong>
                  </div>
                  <div className="puzzle-session-row">
                    <span>Level</span>
                    <strong>
                      {puzzles.pathProgress.level}/
                      {puzzles.pathProgress.tier.levels}
                    </strong>
                  </div>
                </div>

                <div className="puzzle-info-card" aria-label="Puzzle details">
                  <div className="puzzle-info-head">
                    <span>Tactical Checklist</span>
                    <span className="puzzle-info-pill">
                      {puzzles.solverColor === 'w' ? 'White' : 'Black'} to move
                    </span>
                  </div>
                  <ul className="puzzle-checklist">
                    <li>Look for forcing checks first.</li>
                    <li>Spot undefended pieces &amp; captures.</li>
                    <li>Check threats, forks, pins &amp; skewers.</li>
                  </ul>
                  <div className="puzzle-tier-progress">
                    <div className="puzzle-tier-progress-label">
                      <span>{puzzles.pathProgress.tier.name} Tier</span>
                      <span>
                        Level {puzzles.pathProgress.level} of{' '}
                        {puzzles.pathProgress.tier.levels}
                      </span>
                    </div>
                    <div className="puzzle-tier-progress-track">
                      <div
                        className="puzzle-tier-progress-fill"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (puzzles.pathProgress.level /
                                Math.max(1, puzzles.pathProgress.tier.levels)) *
                                100,
                            ),
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </>
            )
          )}

          <div className="puzzle-controls-footer">
            {!isStorm && !isStreak && (
              <>
                <div className="puzzle-tool-row">
                  <button
                    type="button"
                    className="puzzle-tool-btn"
                    disabled={!canHint}
                    onClick={puzzles.requestHint}
                  >
                    <Lightbulb size={15} aria-hidden="true" />
                    <span>Hint</span>
                  </button>
                  <button
                    type="button"
                    className={`puzzle-tool-btn${puzzles.status === 'wrong' ? ' emphasize' : ''}`}
                    disabled={retryDisabled}
                    onClick={puzzles.retry}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                  <button
                    type="button"
                    className="puzzle-tool-btn"
                    disabled={solutionDisabled}
                    onClick={puzzles.showSolution}
                  >
                    <Eye size={15} aria-hidden="true" />
                    <span>Solution</span>
                  </button>
                  <button
                    type="button"
                    className="puzzle-tool-btn"
                    aria-label="Flip board"
                    onClick={puzzles.flipBoard}
                  >
                    <ArrowUpDown size={15} aria-hidden="true" />
                    <span>Flip</span>
                  </button>
                </div>

                <button
                  type="button"
                  className={`puzzle-next-cta${solvedOrSolution ? ' is-ready' : ''}`}
                  disabled={puzzles.status === 'loading'}
                  onClick={puzzles.nextPuzzle}
                >
                  <span>Next Puzzle</span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>

                {showMovesReview && (
                  <button
                    type="button"
                    className="puzzle-explore-btn"
                    disabled={!puzzles.puzzle}
                    onClick={onExplorePosition}
                  >
                    <Compass size={16} aria-hidden="true" />
                    <span>Explore Position</span>
                  </button>
                )}
              </>
            )}

            {isStorm && puzzles.status !== 'storm_over' && (
              <div className="puzzle-next-row">
                <button
                  type="button"
                  className="puzzle-tool-btn puzzle-flip-btn"
                  aria-label="Flip board"
                  onClick={puzzles.flipBoard}
                >
                  <ArrowUpDown size={15} aria-hidden="true" />
                  <span>Flip</span>
                </button>
                <button
                  type="button"
                  className="puzzle-tool-btn puzzle-next-btn"
                  onClick={requestEndStorm}
                >
                  <X size={15} aria-hidden="true" />
                  <span>End Storm</span>
                </button>
              </div>
            )}

            {isStreak && !streakEnded && (
              <div className="puzzle-next-row">
                <button
                  type="button"
                  className="puzzle-tool-btn puzzle-flip-btn"
                  aria-label="Flip board"
                  onClick={puzzles.flipBoard}
                >
                  <ArrowUpDown size={15} aria-hidden="true" />
                  <span>Flip</span>
                </button>
                <button
                  type="button"
                  className="puzzle-next-cta puzzle-next-btn"
                  disabled={skipDisabled}
                  onClick={puzzles.nextPuzzle}
                >
                  <SkipForward size={16} aria-hidden="true" />
                  <span>Skip ({puzzles.streakSkipsLeft} left)</span>
                </button>
              </div>
            )}

            {isStreak && streakEnded && (
              <div className="puzzle-next-row">
                <button
                  type="button"
                  className="puzzle-tool-btn puzzle-flip-btn"
                  aria-label="Flip board"
                  onClick={puzzles.flipBoard}
                >
                  <ArrowUpDown size={15} aria-hidden="true" />
                  <span>Flip</span>
                </button>
                {!solutionDisabled && (
                  <button
                    type="button"
                    className="puzzle-tool-btn puzzle-flip-btn"
                    onClick={puzzles.showSolution}
                  >
                    <Eye size={15} aria-hidden="true" />
                    <span>Solution</span>
                  </button>
                )}
                <button
                  type="button"
                  className="puzzle-explore-btn puzzle-next-btn"
                  disabled={!puzzles.puzzle}
                  onClick={onExplorePosition}
                >
                  <Compass size={16} aria-hidden="true" />
                  <span>Explore Position</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
      <ConfirmActionDialog
        open={
          state.confirmEndStorm &&
          state.isStorm &&
          puzzles.status !== 'storm_over'
        }
        title="End Puzzle Storm?"
        message="End your current 3-minute Storm run and return to puzzle modes?"
        confirmLabel="End Storm"
        danger
        onConfirm={state.endStorm}
        onCancel={state.cancelEndStorm}
      />
    </main>
  );
}

export function MobilePuzzles({
  puzzles,
  boardSounds,
  theme,
  onThemeChange,
  onBack,
  onExplorePosition,
}: {
  puzzles: PuzzlesControl;
  boardSounds: BoardSoundsControl;
  theme: 'dark' | 'light';
  onThemeChange?: () => void;
  onBack: () => void;
  onExplorePosition: () => void;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const state = usePuzzleSolveState(puzzles, boardSounds);
  const {
    board,
    visuals,
    badge,
    verdictKey,
    isStorm,
    showMovesReview,
    stormLow,
    solutionSteps,
  } = state;
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const strip = stripRef.current;
    const active = strip?.querySelector<HTMLElement>('.active');
    if (!strip || !active) return;
    strip.scrollTo({
      left: active.offsetLeft - (strip.clientWidth - active.clientWidth) / 2,
      behavior: getScrollBehavior(),
    });
  }, [puzzles.viewCursor, puzzles.steps.length]);

  const stormComboPct = Math.round(puzzles.stormComboState.fraction * 100);

  return (
    <main
      className={`guided mobile-puzzles ${theme}`}
      data-verdict={verdictKey}
      data-status={puzzles.status}
      data-mode={puzzles.mode}
      data-puzzle-id={puzzles.puzzle?.id}
      data-step-count={puzzles.steps.length}
      data-flipped={puzzles.flipped}
    >
      <header className="guided-header">
        <button type="button" aria-label="Back" onClick={onBack}>
          <ChevronLeft size={26} strokeWidth={2.3} aria-hidden="true" />
        </button>
        <h1>{solveHeading(puzzles.mode, puzzles.themeFilter)}</h1>
        <button
          type="button"
          aria-label="Browse puzzle modes"
          onClick={() => puzzles.setView('browse')}
        >
          <List size={19} aria-hidden="true" />
        </button>
        <BoardSoundsButton sounds={boardSounds} />
        <button
          type="button"
          aria-label="Settings"
          onClick={() => setSettingsOpen(true)}
        >
          <Settings size={18} aria-hidden="true" />
        </button>
      </header>

      <div className="guided-eval puzzle-mobile-stats">
        <PuzzleHud puzzles={puzzles} stormLow={stormLow} variant="mobile" />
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
            {showMovesReview && puzzles.puzzle && (
              <b>{puzzles.puzzle.rating}</b>
            )}
            {showMovesReview && puzzles.themes[0] && (
              <span className="puzzle-mobile-motif">{puzzles.themes[0]}</span>
            )}
          </div>
          <p role="status" aria-live="polite">
            {puzzles.error || puzzles.feedback || 'Loading puzzles…'}
          </p>
          {puzzles.levelUpBanner && (
            <p className="puzzle-levelup-chip" role="status">
              <Trophy size={13} aria-hidden="true" /> {puzzles.levelUpBanner}
            </p>
          )}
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

      {showMovesReview ? (
        <PuzzleMovesStrip
          puzzles={puzzles}
          solutionSteps={solutionSteps}
          variant="mobile"
          stripRef={stripRef}
          onExplorePosition={onExplorePosition}
        />
      ) : isStorm && puzzles.status !== 'storm_over' ? (
        <div className="guided-scrubber puzzle-mobile-storm-bar">
          <span className="puzzle-mobile-storm-pace">
            <Wind size={14} aria-hidden="true" />
            <span>
              +{puzzles.stormComboState.nextBonus}s at{' '}
              {puzzles.stormComboState.nextMilestone}
            </span>
          </span>
          <div
            className="puzzle-combo-bar puzzle-mobile-storm-meter"
            aria-hidden="true"
          >
            <div
              className="puzzle-combo-fill"
              style={{ width: `${stormComboPct}%` }}
            />
          </div>
          <span className="puzzle-mobile-storm-best">
            Best <b>{puzzles.stats.bestStormScore}</b>
          </span>
        </div>
      ) : (
        <div
          className="guided-scrubber puzzle-mobile-strip-spacer"
          aria-hidden={puzzles.status !== 'storm_over' || undefined}
        >
          {puzzles.status === 'storm_over' && (
            <div className="puzzle-mobile-storm-summary">
              <span>
                Final: <b>{puzzles.stormScore}</b> · Combo:{' '}
                <b>{puzzles.stormBestCombo}</b> · Mistakes:{' '}
                <b>{puzzles.stormMistakes}</b> · Best:{' '}
                <b>{puzzles.stats.bestStormScore}</b>
              </span>
            </div>
          )}
        </div>
      )}

      <PuzzleActionFooter
        puzzles={puzzles}
        state={state}
        variant="mobile"
        onExplorePosition={onExplorePosition}
      />

      <PuzzlePromotionOverlay board={board} />
      <ConfirmActionDialog
        open={
          state.confirmEndStorm &&
          state.isStorm &&
          puzzles.status !== 'storm_over'
        }
        title="End Puzzle Storm?"
        message="End your current 3-minute Storm run and return to puzzle modes?"
        confirmLabel="End Storm"
        danger
        onConfirm={state.endStorm}
        onCancel={state.cancelEndStorm}
      />
      <MobileSettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        boardSounds={boardSounds}
        theme={theme}
        onThemeChange={onThemeChange}
        extra={
          <button
            type="button"
            className="oc-settings-row"
            style={{
              width: '100%',
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              borderRadius: 12,
            }}
            onClick={() => {
              puzzles.flipBoard();
              setSettingsOpen(false);
            }}
          >
            <span>Flip board</span>
            <ArrowUpDown size={16} aria-hidden="true" />
          </button>
        }
      />
    </main>
  );
}
