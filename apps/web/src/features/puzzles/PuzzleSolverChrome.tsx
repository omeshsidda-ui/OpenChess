import { useMemo, useState, type ReactNode, type RefObject } from 'react';
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Lightbulb,
  List,
  RotateCcw,
  SkipForward,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { PromotionOverlay } from '@/shared/board/PromotionOverlay';
import { usePlayBoardInteraction } from '@/shared/board/playBoardShared';
import type { Visuals } from '@/shared/coach/VisualCoaching';
import { StreakFlameIcon } from '@/shared/icons';
import { triggerHaptic } from '@/shared/lib/nativeMotion';
import { TierBadge } from './PuzzlePathScenery';
import { PUZZLE_THEME_FILTERS, type PuzzleMode } from './puzzles';
import type { PuzzlesControl, PuzzleStatus, StormFlash } from './usePuzzles';

function formatStormClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;
}

export function solveHeading(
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

export function statusHeading(
  status: PuzzleStatus,
  solverColor: 'w' | 'b',
): string {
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

export function usePuzzleSolveState(
  puzzles: PuzzlesControl,
  boardSounds?: BoardSoundsControl,
) {
  const board = usePlayBoardInteraction(
    puzzles.currentFen,
    puzzles.boardLocked,
    puzzles.playMove,
    {
      onIllegalDrop: () => {
        boardSounds?.play?.('illegal');
        triggerHaptic('error');
      },
    },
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

export type PuzzleSolveState = ReturnType<typeof usePuzzleSolveState>;

export function PuzzlePromotionOverlay({
  board,
}: {
  board: PuzzleSolveState['board'];
}) {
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

export function PuzzleHud({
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
              <StreakFlameIcon
                streak={puzzles.streakRun}
                size={isMobile ? 16 : 18}
              />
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

export function PuzzleRunSummary({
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

export function PuzzleMovesStrip({
  puzzles,
  solutionSteps,
  variant,
  stripRef,
  onExplorePosition,
}: {
  puzzles: PuzzlesControl;
  solutionSteps: PuzzleSolveState['solutionSteps'];
  variant: 'desktop' | 'mobile';
  stripRef?: RefObject<HTMLDivElement | null>;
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

export function PuzzleActionFooter({
  puzzles,
  state,
  variant,
  onExplorePosition,
}: {
  puzzles: PuzzlesControl;
  state: PuzzleSolveState;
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
