import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Flame,
  Lightbulb,
  List,
  RotateCcw,
  Settings,
  SkipForward,
  Timer,
  Trophy,
  Wind,
  X,
} from 'lucide-react';
import { PUZZLE_THEME_FILTERS, type PuzzleMode } from './puzzles';
import type { PuzzlesControl, PuzzleStatus, StormFlash } from './usePuzzles';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { getScrollBehavior } from '@/shared/board/boardPreferences';
import { MobileSettingsSheet } from '@/shared/components/AppSettings';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import { CoachAvatar } from '@/shared/coach/Coach';
import { Piece } from '@/shared/board/Piece';
import { usePlayBoardInteraction } from '@/shared/board/playBoardShared';
import { TierBadge } from './PuzzlePathScenery';
import { PromotionOverlay } from '@/shared/board/PromotionOverlay';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import type { Visuals } from '@/shared/coach/VisualCoaching';
import '@/shared/styles/mobile-guided.css';
import './puzzles.css';

function formatStormClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;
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

function usePuzzleSolveState(puzzles: PuzzlesControl) {
  const board = usePlayBoardInteraction(
    puzzles.currentFen,
    puzzles.boardLocked,
    puzzles.playMove,
  );
  const [confirmEndStormOpen, setConfirmEndStormOpen] = useState(false);
  const stormActive =
    puzzles.mode === 'storm' && puzzles.status !== 'storm_over';
  if (!stormActive && confirmEndStormOpen) {
    setConfirmEndStormOpen(false);
  }
  const confirmEndStorm = stormActive && confirmEndStormOpen;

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
    if (puzzles.status === 'wrong' || puzzles.status === 'streak_over')
      return <X size={14} strokeWidth={3} />;
    if (puzzles.status === 'solved') return <Check size={14} strokeWidth={3} />;
    return null;
  }, [puzzles.status, puzzles.viewCursor, puzzles.steps.length]);

  const verdictKey =
    puzzles.status === 'wrong' || puzzles.status === 'streak_over'
      ? 'blunder'
      : puzzles.status === 'solved'
        ? 'best'
        : undefined;

  const isStorm = puzzles.mode === 'storm';
  const isStreak = puzzles.mode === 'streak';
  const solvedOrSolution =
    puzzles.status === 'solved' || puzzles.status === 'solution';
  const streakEnded =
    isStreak &&
    (puzzles.status === 'streak_over' || puzzles.status === 'solution');

  return {
    board,
    visuals,
    badge,
    verdictKey,
    isStorm,
    isStreak,
    solvedOrSolution,
    streakEnded,
    showMovesReview: solvedOrSolution || streakEnded,
    canHint: puzzles.status === 'playing' || puzzles.status === 'wrong',
    retryDisabled:
      !puzzles.puzzle ||
      solvedOrSolution ||
      puzzles.status === 'replying' ||
      puzzles.status === 'setup',
    solutionDisabled: !puzzles.puzzle || solvedOrSolution,
    skipDisabled: puzzles.streakSkipsLeft <= 0 || puzzles.status !== 'playing',
    stormLow: isStorm && puzzles.stormRemainingMs <= 20_000,
    solutionSteps: puzzles.steps.slice(1),
    confirmEndStorm,
    requestEndStorm: () => setConfirmEndStormOpen(true),
    cancelEndStorm: () => setConfirmEndStormOpen(false),
    endStorm: () => {
      setConfirmEndStormOpen(false);
      puzzles.stopStormClock();
      puzzles.setView('browse');
    },
    playAgain: (mode: 'storm' | 'streak') => void puzzles.launchMode(mode),
  };
}

type SolveState = ReturnType<typeof usePuzzleSolveState>;

function PuzzlePromotionOverlay({ board }: { board: SolveState['board'] }) {
  return (
    <PromotionOverlay
      promotion={board.promotion}
      turnColor={board.chess.turn()}
      onChoose={board.choosePromotion}
      onCancel={board.cancelPromotion}
    />
  );
}

function PuzzleDelta({ value }: { value: number | null }) {
  if (value === null || value === 0) return null;
  return (
    <em className={`puzzle-rating-delta${value > 0 ? ' pos' : ' neg'}`}>
      {value > 0 ? `+${value}` : value}
    </em>
  );
}

function StormFlashBadge({ flash }: { flash: StormFlash | null }) {
  if (!flash) return null;
  return (
    <em key={flash.id} className={`puzzle-storm-flash ${flash.kind}`}>
      {flash.text}
    </em>
  );
}

function PuzzleStatItem({
  variant,
  label,
  value,
  testId,
  pill,
}: {
  variant: 'desktop' | 'mobile';
  label: string;
  value: ReactNode;
  testId?: string;
  pill?: boolean;
}) {
  if (variant === 'mobile') {
    if (pill) return <span className="puzzle-mobile-tier-pill">{value}</span>;
    return (
      <span className="puzzle-mobile-stat" data-testid={testId}>
        {value}
      </span>
    );
  }
  return (
    <div className="puzzle-stat-box">
      <span className="puzzle-stat-label">{label}</span>
      <strong className="puzzle-stat-value" data-testid={testId}>
        {value}
      </strong>
    </div>
  );
}

function PuzzleHud({
  puzzles,
  stormLow,
  variant,
}: {
  puzzles: PuzzlesControl;
  stormLow: boolean;
  variant: 'desktop' | 'mobile';
}) {
  if (puzzles.mode === 'storm') {
    const comboPct = Math.round(puzzles.stormComboState.fraction * 100);
    if (variant === 'mobile') {
      return (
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
            Combo{' '}
            <b>
              {puzzles.stormCombo}/{puzzles.stormComboState.nextMilestone}
            </b>
          </span>
          <StormFlashBadge flash={puzzles.stormFlash} />
        </span>
      );
    }
    return (
      <div className="puzzle-storm-hud" aria-label="Puzzle Storm HUD">
        <div
          className={`puzzle-storm-clock${stormLow ? ' low' : ''}`}
          data-testid="storm-clock"
        >
          <Timer size={18} aria-hidden="true" />
          <span>{formatStormClock(puzzles.stormRemainingMs)}</span>
          <StormFlashBadge flash={puzzles.stormFlash} />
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
              style={{ width: `${comboPct}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  const isMobile = variant === 'mobile';
  const iconSize = isMobile ? 13 : 15;

  if (puzzles.mode === 'streak') {
    const Wrapper = isMobile ? 'span' : 'div';
    return (
      <Wrapper
        className={isMobile ? 'puzzle-mobile-stats-row' : 'puzzle-stats-grid'}
        aria-label={isMobile ? undefined : 'Puzzle Streak stats'}
      >
        <PuzzleStatItem
          variant={variant}
          label="Streak"
          testId="streak-run"
          value={
            <>
              <Flame size={iconSize} aria-hidden="true" />
              {isMobile ? (
                <>
                  Streak <b>{puzzles.streakRun}</b>
                </>
              ) : (
                puzzles.streakRun
              )}
            </>
          }
        />
        <PuzzleStatItem
          variant={variant}
          label="Best"
          value={
            <>
              <Trophy size={iconSize} aria-hidden="true" />
              {isMobile ? (
                <>
                  Best <b>{puzzles.stats.bestStreakRun}</b>
                </>
              ) : (
                puzzles.stats.bestStreakRun
              )}
            </>
          }
        />
        <PuzzleStatItem
          variant={variant}
          label="Skips"
          pill
          value={
            isMobile
              ? `Skips: ${puzzles.streakSkipsLeft}`
              : `${puzzles.streakSkipsLeft} left`
          }
        />
      </Wrapper>
    );
  }

  const tierValue = isMobile ? (
    `${puzzles.pathProgress.tier.name} Lv ${puzzles.pathProgress.level}`
  ) : (
    <>
      <TierBadge
        tier={puzzles.pathProgress.tier}
        level={puzzles.pathProgress.level}
        size="sm"
      />
      {puzzles.pathProgress.tier.name}
    </>
  );

  const ratingValue = (
    <>
      {isMobile ? (
        <>
          Rating <b>{puzzles.stats.rating}</b>
        </>
      ) : (
        puzzles.stats.rating
      )}
      <PuzzleDelta value={puzzles.ratingDelta} />
    </>
  );

  const pointsValue = (
    <>
      <Trophy size={iconSize} aria-hidden="true" />
      {isMobile ? (
        <>
          <b>{puzzles.stats.points}</b> pts
        </>
      ) : (
        puzzles.stats.points
      )}
      <PuzzleDelta value={puzzles.pointsEarned} />
    </>
  );

  const Wrapper = isMobile ? 'span' : 'div';
  return (
    <Wrapper
      className={isMobile ? 'puzzle-mobile-stats-row' : 'puzzle-stats-grid'}
      aria-label={isMobile ? undefined : 'Puzzle stats'}
    >
      {!isMobile && (
        <PuzzleStatItem variant={variant} label="Tier" value={tierValue} />
      )}
      <PuzzleStatItem
        variant={variant}
        label="Rating"
        testId="puzzle-rating"
        value={ratingValue}
      />
      <PuzzleStatItem
        variant={variant}
        label="Points"
        testId="puzzle-points"
        value={pointsValue}
      />
      {isMobile && (
        <PuzzleStatItem variant={variant} label="Tier" pill value={tierValue} />
      )}
    </Wrapper>
  );
}

function PuzzleRunSummary({
  testId,
  icon,
  title,
  metrics,
  onPlayAgain,
  onBrowse,
}: {
  testId: string;
  icon: ReactNode;
  title: string;
  metrics: readonly [string, number][];
  onPlayAgain: () => void;
  onBrowse: () => void;
}) {
  return (
    <div className="puzzle-run-summary" data-testid={testId}>
      <div className="puzzle-run-summary-head">
        {icon}
        <strong>{title}</strong>
      </div>
      <div className="puzzle-run-summary-grid">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="puzzle-run-summary-actions">
        <button type="button" className="desktop-primary" onClick={onPlayAgain}>
          Play Again
        </button>
        <button type="button" className="desktop-secondary" onClick={onBrowse}>
          Browse Modes
        </button>
      </div>
    </div>
  );
}

function PuzzleMovesStrip({
  puzzles,
  solutionSteps,
  variant,
  stripRef,
  onExplorePosition,
}: {
  puzzles: PuzzlesControl;
  solutionSteps: SolveState['solutionSteps'];
  variant: 'desktop' | 'mobile';
  stripRef?: React.RefObject<HTMLDivElement | null>;
  onExplorePosition?: () => void;
}) {
  const prevBtn = (
    <button
      type="button"
      aria-label="Previous puzzle move"
      disabled={puzzles.viewCursor <= 0}
      onClick={() => puzzles.seekStep(puzzles.viewCursor - 1)}
    >
      <ChevronLeft size={variant === 'mobile' ? 18 : 16} />
    </button>
  );
  const nextBtn = (
    <button
      type="button"
      aria-label="Next puzzle move"
      disabled={puzzles.viewCursor >= puzzles.steps.length - 1}
      onClick={() => puzzles.seekStep(puzzles.viewCursor + 1)}
    >
      <ChevronRight size={variant === 'mobile' ? 18 : 16} />
    </button>
  );

  const chips = solutionSteps.map((step, idx) => {
    const cursorIndex = idx + 1;
    const active = cursorIndex === puzzles.viewCursor;
    return (
      <button
        key={`${step.uci}-${cursorIndex}`}
        type="button"
        className={
          variant === 'mobile'
            ? active
              ? 'active'
              : undefined
            : `puzzle-move-chip${active ? ' active' : ''}${step.role === 'wrong' ? ' wrong' : ''}`
        }
        onClick={() => puzzles.seekStep(cursorIndex)}
      >
        {cursorIndex}.{' '}
        {variant === 'mobile' ? <span>{step.san}</span> : step.san}
      </button>
    );
  });

  if (variant === 'mobile') {
    return (
      <div className="guided-scrubber puzzle-mobile-strip-row">
        {prevBtn}
        <div
          className="guided-strip"
          ref={stripRef}
          aria-label="Solution moves"
        >
          {chips}
        </div>
        {nextBtn}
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
    );
  }

  return (
    <div className="puzzle-moves-card" aria-label="Solution moves">
      <div className="puzzle-moves-header">
        <span>Line</span>
        <div className="puzzle-step-btns">
          {prevBtn}
          {nextBtn}
        </div>
      </div>
      <div className="puzzle-moves-list">{chips}</div>
    </div>
  );
}

function PuzzleActionFooter({
  puzzles,
  state,
  variant,
  onExplorePosition,
}: {
  puzzles: PuzzlesControl;
  state: SolveState;
  variant: 'desktop' | 'mobile';
  onExplorePosition: () => void;
}) {
  const {
    isStorm,
    isStreak,
    solvedOrSolution,
    streakEnded,
    showMovesReview,
    canHint,
    retryDisabled,
    solutionDisabled,
    skipDisabled,
    requestEndStorm,
    playAgain,
  } = state;

  const isMobile = variant === 'mobile';
  const iconSize = isMobile ? 20 : 17;
  const standardTools = [
    {
      label: 'Hint',
      icon: <Lightbulb size={iconSize} aria-hidden="true" />,
      disabled: !canHint,
      onClick: puzzles.requestHint,
      desktopCls: 'puzzle-tool-btn',
      mobileCls: 'guided-tool',
    },
    {
      label: 'Retry',
      icon: <RotateCcw size={iconSize} aria-hidden="true" />,
      disabled: retryDisabled,
      onClick: puzzles.retry,
      desktopCls: `puzzle-tool-btn${puzzles.status === 'wrong' ? ' emphasize' : ''}`,
      mobileCls:
        puzzles.status === 'wrong'
          ? 'guided-secondary puzzle-retry-btn'
          : 'guided-tool',
    },
    {
      label: 'Solution',
      icon: <Eye size={iconSize} aria-hidden="true" />,
      disabled: solutionDisabled,
      onClick: puzzles.showSolution,
      desktopCls: 'puzzle-tool-btn',
      mobileCls: 'guided-tool',
    },
    {
      label: 'Next Puzzle',
      icon: <ChevronRight size={iconSize} aria-hidden="true" />,
      disabled: puzzles.status === 'loading',
      onClick: puzzles.nextPuzzle,
      desktopCls: `puzzle-tool-btn${solvedOrSolution ? ' primary-action' : ''}`,
      mobileCls: solvedOrSolution ? 'guided-primary' : 'guided-tool',
    },
  ];

  const activeRunButtons = isStorm
    ? [
        {
          label: 'Flip',
          icon: <ArrowUpDown size={isMobile ? 20 : 16} aria-hidden="true" />,
          disabled: false,
          onClick: puzzles.flipBoard,
          primary: false,
        },
        {
          label: 'End Storm',
          icon: isMobile ? <X size={20} aria-hidden="true" /> : null,
          disabled: false,
          onClick: requestEndStorm,
          primary: false,
        },
      ]
    : [
        {
          label: 'Flip',
          icon: <ArrowUpDown size={isMobile ? 20 : 16} aria-hidden="true" />,
          disabled: false,
          onClick: puzzles.flipBoard,
          primary: false,
        },
        {
          label: isMobile
            ? `Skip (${puzzles.streakSkipsLeft})`
            : `Skip (${puzzles.streakSkipsLeft} left)`,
          icon: <SkipForward size={isMobile ? 20 : 17} aria-hidden="true" />,
          disabled: skipDisabled,
          onClick: puzzles.nextPuzzle,
          primary: true,
        },
      ];

  const renderRunButtons = () =>
    activeRunButtons.map((btn, idx) => (
      <button
        key={btn.label}
        type="button"
        className={
          isMobile
            ? 'guided-tool'
            : `${btn.primary ? 'desktop-primary' : 'desktop-secondary'} ${idx === 0 ? 'puzzle-flip-btn' : 'puzzle-next-btn'}`
        }
        disabled={btn.disabled}
        onClick={btn.onClick}
      >
        {btn.icon}
        <span>{btn.label}</span>
      </button>
    ));

  if (isMobile) {
    if (isStorm) {
      return (
        <nav
          className="guided-controls puzzle-mobile-controls"
          aria-label="Puzzle Storm controls"
        >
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
                onClick={() => playAgain('storm')}
              >
                <RotateCcw size={20} aria-hidden="true" />
                <span>Play Again</span>
              </button>
            </>
          ) : (
            renderRunButtons()
          )}
        </nav>
      );
    }

    if (isStreak) {
      return (
        <nav
          className="guided-controls puzzle-mobile-controls"
          aria-label="Puzzle Streak controls"
        >
          {streakEnded ? (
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
                onClick={() => playAgain('streak')}
              >
                <RotateCcw size={20} aria-hidden="true" />
                <span>Play Again</span>
              </button>
            </>
          ) : (
            renderRunButtons()
          )}
        </nav>
      );
    }

    return (
      <nav
        className="guided-controls puzzle-mobile-controls"
        aria-label="Puzzle controls"
      >
        {standardTools.map((btn) => (
          <button
            key={btn.label}
            type="button"
            className={btn.mobileCls}
            disabled={btn.disabled}
            onClick={btn.onClick}
          >
            {btn.icon}
            <span>{btn.label}</span>
          </button>
        ))}
      </nav>
    );
  }

  return (
    <div className="puzzle-controls-footer">
      {!isStorm && !isStreak && (
        <div className="puzzle-tool-row">
          {standardTools.map((btn) => (
            <button
              key={btn.label}
              type="button"
              className={btn.desktopCls}
              disabled={btn.disabled}
              onClick={btn.onClick}
            >
              {btn.icon}
              <span>{btn.label}</span>
            </button>
          ))}
        </div>
      )}

      {((isStreak && !streakEnded) ||
        (isStorm && puzzles.status !== 'storm_over')) && (
        <div className="puzzle-next-row">{renderRunButtons()}</div>
      )}

      {!isStorm && !isStreak && !showMovesReview && (
        <div className="puzzle-next-row">
          <button
            type="button"
            className="desktop-secondary puzzle-flip-btn"
            aria-label="Flip board"
            onClick={puzzles.flipBoard}
          >
            <ArrowUpDown size={16} aria-hidden="true" />
            <span>Flip</span>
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
            <ArrowUpDown size={16} aria-hidden="true" />
            <span>Flip</span>
          </button>
          {isStreak && !solutionDisabled && (
            <button
              type="button"
              className="desktop-secondary puzzle-flip-btn"
              onClick={puzzles.showSolution}
            >
              <Eye size={16} aria-hidden="true" />
              <span>Solution</span>
            </button>
          )}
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
  const state = usePuzzleSolveState(puzzles);
  const {
    board,
    visuals,
    badge,
    verdictKey,
    streakEnded,
    showMovesReview,
    stormLow,
    solutionSteps,
    playAgain,
  } = state;
  const topColor: 'w' | 'b' = puzzles.flipped ? 'w' : 'b';
  const bottomColor: 'w' | 'b' = puzzles.flipped ? 'b' : 'w';
  const solverAtBottom = bottomColor === puzzles.solverColor;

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
              icon={<Wind size={20} aria-hidden="true" />}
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
              icon={<Flame size={20} aria-hidden="true" />}
              title="Streak Complete"
              metrics={[
                ['Final Streak', puzzles.streakRun],
                ['Best Streak', puzzles.stats.bestStreakRun],
              ]}
              onPlayAgain={() => playAgain('streak')}
              onBrowse={() => puzzles.setView('browse')}
            />
          )}

          {showMovesReview && solutionSteps.length > 0 && (
            <PuzzleMovesStrip
              puzzles={puzzles}
              solutionSteps={solutionSteps}
              variant="desktop"
            />
          )}

          <PuzzleActionFooter
            puzzles={puzzles}
            state={state}
            variant="desktop"
            onExplorePosition={onExplorePosition}
          />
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
  const state = usePuzzleSolveState(puzzles);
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
