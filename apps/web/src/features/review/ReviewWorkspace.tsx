import React, {
  lazy,
  Suspense,
  useCallback,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { Chess, type Square } from 'chess.js';
import type { ReviewReport } from '@openchess/review-engine';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Star,
  Upload,
} from 'lucide-react';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { PlayerAvatar } from '@/shared/icons';
import { PromotionOverlay } from '@/shared/board/PromotionOverlay';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import { renderSanWithFigurine } from '@/shared/board/renderSanFigurine';
import { CoachAvatar, CoachVoiceButton, useLesson } from '@/shared/coach/Coach';
import { CoachText, type Visuals } from '@/shared/coach/VisualCoaching';
import { ReviewStrengthSelect } from '@/shared/lib/ReviewStrengthSelect';
import { GUIDED_TOOL_ICONS } from '@/shared/lib/appCatalog';
import { LineControls, LineText, type ReplayControls } from './LineControls';
import { PhaseAccuracy } from './PhaseAccuracy';
import { useReviewPreferences } from './reviewPreferences';
import { SkillMarker, Takeaways } from './Skills';
import { SummaryComparison } from './SummaryComparison';
import {
  MOVE_LABELS,
  getMoveLabelMeta,
  isHighlightLabel,
  isMistakeLabel,
  normalizeMoveLabel,
  renderMoveLabelIcon,
  type ReviewMoveLabel,
} from './moveLabels';
import type { SkillsProgress } from './useSkills';
import { useResolvedReviewWorkspace } from './ReviewWorkspaceContext';
import './review.css';

const EvalChart = lazy(() =>
  import('./EvalChart').then((m) => ({ default: m.EvalChart })),
);

export type MoveNode = {
  id: string;
  parentId: string | null;
  children: readonly string[];
  fen: string;
  san: string | null;
  uci: string | null;
};
export type MoveReview = {
  label: string;
  coach: string;
  bestMove: string | null;
  loss: number | null;
};
export type ReviewData = {
  rating?: ReviewReport['rating'];
  phases: ReviewReport['phases'];
  moves: Readonly<Record<string, MoveReview>>;
  turningPoints: readonly string[];
  accuracy: { white: number | null; black: number | null };
};
export type ReviewWorkspaceProps = {
  boardSounds?: BoardSoundsControl;
  visuals?: Visuals;
  flipped?: boolean;
  nodes: Readonly<Record<string, MoveNode>>;
  currentId: string;
  mainline: readonly string[];
  review: ReviewData;
  evaluation?: {
    cp: number | null;
    mate: number | null;
    pv?: readonly string[];
  };
  evaluations?: Readonly<
    Record<string, { cp: number | null; mate: number | null }>
  >;
  white?: string;
  black?: string;
  opening?: string;
  recap?: string;
  skills: SkillsProgress;
  notice?: string;
  isRetrying?: boolean;
  isReplaying?: boolean;
  coachingActions: readonly {
    kind: 'played' | 'alternative';
    label: string;
    onClick: () => void;
  }[];
  coachingReplay?: ReplayControls;
  retryAction: { label: string; onClick: () => void };
  onExitRetry: () => void;
  onHint?: () => void;
  onRevealRetry?: () => void;
  analysisStatus?: string;
  analysisProgress?: number;
  analysisError?: string | null;
  onExplore?: () => void;
  onAnalyze?: () => void;
  onCancel?: () => void;
  theme: 'dark' | 'light';
  onNavigate: (id: string) => void;
  onMove: (uci: string) => boolean;
  onRetry: () => void;
  onThemeChange: () => void;
  onImport: () => void;
  onShare: () => void;
};

type MoveFilter =
  'All moves' | 'Key moves' | 'Highlights' | 'Mistakes' | ReviewMoveLabel;

const PRESET_FILTERS = [
  'All moves',
  'Key moves',
  'Highlights',
  'Mistakes',
] as const;

const formatEval = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`;

export type DesktopReviewWorkspaceProps = Partial<ReviewWorkspaceProps> & {
  screen: 'summary' | 'guided';
  gameId: string;
  importOpen?: boolean;
  reviewTitleRef?: RefObject<HTMLHeadingElement | null>;
  onOpenSettings?: () => void;
  onShowSkills?: () => void;
  onBack: () => void;
  onStart: () => void;
  onGuidedMove: (id: string) => void;
  onNextKey: () => void;
  hasNextKey: boolean;
  showTakeaways: boolean;
};

export function ReviewWorkspace(props: DesktopReviewWorkspaceProps) {
  const ws = useResolvedReviewWorkspace(props);
  return <ReviewWorkspaceContent {...props} {...ws} />;
}

function ReviewWorkspaceContent(
  p: DesktopReviewWorkspaceProps & ReviewWorkspaceProps,
) {
  const guided = p.screen === 'guided';
  const isExploringReplay = p.coachingReplay?.explore !== undefined;
  const boardKey = `${p.currentId}:${isExploringReplay ? '1' : '0'}`;
  const [promotionState, setPromotionState] = useState<{
    key: string;
    value: { from: string; to: string };
  } | null>(null);
  const [selectionState, setSelectionState] = useState<{
    key: string;
    square: string | null;
  }>({ key: boardKey, square: null });
  const promotion =
    promotionState?.key === boardKey ? promotionState.value : null;
  const selected =
    selectionState.key === boardKey ? selectionState.square : null;
  const setPromotion = (next: { from: string; to: string } | null) =>
    setPromotionState(next ? { key: boardKey, value: next } : null);
  const setSelected = (square: string | null) =>
    setSelectionState({ key: boardKey, square });
  const [filter, setFilter] = useState<MoveFilter>('All moves');
  const [playing, setPlaying] = useState(false);
  const internalTitleRef = useRef<HTMLHeadingElement>(null);
  const titleRef = p.reviewTitleRef ?? internalTitleRef;
  const shouldFocusTitle = useRef(false);
  const moveList = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const list = moveList.current;
    const active = list?.querySelector<HTMLElement>('.current');
    if (!list || !active) return;
    const frame = list.getBoundingClientRect();
    const row = active.getBoundingClientRect();
    if (row.bottom > frame.bottom)
      list.scrollTop += row.bottom - frame.bottom + 4;
    if (row.top < frame.top) list.scrollTop += row.top - frame.top - 4;
  }, [p.currentId, filter, guided]);

  const node = p.nodes[p.currentId] || p.nodes[p.mainline[0]];
  const chess = useMemo(() => {
    try {
      return new Chess(node?.fen);
    } catch {
      return new Chess();
    }
  }, [node?.fen]);
  const index = Math.max(0, p.mainline.indexOf(p.currentId));
  const canAutoplay =
    guided &&
    !p.coachingReplay &&
    !p.isRetrying &&
    !p.importOpen &&
    index < p.mainline.length - 1;
  if (!canAutoplay && playing) {
    setPlaying(false);
  }
  const isAutoplaying = playing && canAutoplay;
  const move = p.review.moves[p.currentId];
  const nextMoveId =
    index + 1 < p.mainline.length ? p.mainline[index + 1] : undefined;
  const nextCoachText = nextMoveId
    ? p.review.moves[nextMoveId]?.coach
    : undefined;
  const headlineMeta = getMoveLabelMeta(move?.label);
  const spokenHeadline =
    move?.coach &&
    headlineMeta &&
    node.san &&
    !p.coachingReplay &&
    !p.isRetrying
      ? `${node.san} is ${headlineMeta.verdict}`
      : undefined;
  const lesson = useLesson(
    move?.coach || (index === 0 ? p.recap : undefined),
    p.currentId,
    !guided || isAutoplaying || !!promotion,
    nextCoachText,
    spokenHeadline,
  );
  const moveMeta = getMoveLabelMeta(move?.label);
  const alternative = useMemo(() => {
    const uci = move?.bestMove;
    const parent = node.parentId && p.nodes[node.parentId];
    if (!uci || !parent || uci === node.uci) return null;
    try {
      return new Chess(parent.fen).move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4],
      }).san;
    } catch {
      return null;
    }
  }, [move?.bestMove, node, p.nodes]);
  const evalValue =
    p.evaluation?.mate != null
      ? p.evaluation.mate > 0 ||
        (p.evaluation.mate === 0 && chess.turn() === 'b')
        ? 3
        : -3
      : (p.evaluation?.cp || 0) / 100;
  const whiteShare = Math.max(0, Math.min(100, 50 + (evalValue / 6) * 100));
  const evalLabel =
    p.evaluation?.mate != null
      ? `#${p.evaluation.mate}`
      : p.evaluation?.cp != null
        ? formatEval(evalValue)
        : '—';
  const destinations = selected
    ? chess
        .moves({ square: selected as Square, verbose: true })
        .map((m) => m.to)
    : [];
  const { onNavigate } = p;
  const navigate = useCallback(
    (i: number) =>
      onNavigate(p.mainline[Math.min(p.mainline.length - 1, Math.max(0, i))]),
    [onNavigate, p.mainline],
  );

  React.useEffect(() => {
    if (!isAutoplaying) return;
    const stopIfHidden = () => {
      if (document.hidden || document.querySelector('dialog[open]')) {
        setPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', stopIfHidden);
    const timer = setTimeout(() => {
      if (document.hidden || document.querySelector('dialog[open]')) {
        setPlaying(false);
        return;
      }
      navigate(index + 1);
    }, 900);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', stopIfHidden);
    };
  }, [isAutoplaying, index, navigate]);

  const attemptMove = (from: string, to: string) => {
    if (p.isReplaying || promotion) return false;
    const moves = chess.moves({ square: from as Square, verbose: true });
    const candidate = moves.find((item) => item.to === to);
    if (!candidate) return false;
    setSelected(null);
    if (candidate.promotion) {
      setPromotion({ from, to });
      return false;
    }
    return p.onMove(from + to);
  };
  const clickSquare = (square: string) => {
    if (p.isReplaying || promotion) return;
    if (selected && destinations.includes(square as Square)) {
      attemptMove(selected, square);
    } else {
      const piece = chess.get(square as Square);
      setSelected(piece?.color === chess.turn() ? square : null);
    }
  };

  React.useEffect(() => {
    if (!guided || p.importOpen) return;
    const handle = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.defaultPrevented ||
        p.isRetrying ||
        p.coachingReplay ||
        promotion ||
        target?.closest(
          'input, textarea, select, [contenteditable=true], [role=dialog]',
        ) ||
        document.querySelector('dialog[open], [role=dialog]')
      )
        return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onNavigate(node?.parentId || p.mainline[Math.max(0, index - 1)]);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onNavigate(node.children[0] || node.id);
      } else if (event.key === 'Home') {
        event.preventDefault();
        navigate(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        navigate(p.mainline.length - 1);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [
    guided,
    p.importOpen,
    p.isRetrying,
    p.coachingReplay,
    p.mainline,
    promotion,
    index,
    node,
    onNavigate,
    navigate,
  ]);

  const line = useMemo(
    () =>
      p.mainline
        .slice(1)
        .map((id) => p.nodes[id])
        .filter(Boolean),
    [p.mainline, p.nodes],
  );
  const displayed = line.filter((n) => {
    const label = p.review.moves[n.id]?.label;
    if (filter === 'All moves') return true;
    if (filter === 'Key moves')
      return p.review.turningPoints.includes(n.id) || isHighlightLabel(label);
    if (filter === 'Highlights') return isHighlightLabel(label);
    if (filter === 'Mistakes') return isMistakeLabel(label);
    return normalizeMoveLabel(label) === filter;
  });
  const movePairs = new Map<string, MoveNode[]>();
  for (const item of displayed) {
    const number = p.nodes[item.parentId!].fen.split(' ')[5];
    const pair = movePairs.get(number) ?? [];
    pair.push(item);
    movePairs.set(number, pair);
  }
  const selectedLabelFilter = normalizeMoveLabel(filter) ?? '';
  const renderFilterControls = () => (
    <>
      {PRESET_FILTERS.map((f) => (
        <button
          key={f}
          type="button"
          onClick={() => setFilter(f)}
          className={filter === f ? 'active' : ''}
        >
          {f}
        </button>
      ))}
      <select
        aria-label="Filter by move type"
        className={selectedLabelFilter ? 'active' : ''}
        value={selectedLabelFilter}
        onChange={(event) =>
          setFilter((event.target.value as ReviewMoveLabel | '') || 'All moves')
        }
      >
        <option value="">All types</option>
        {MOVE_LABELS.map((item) => (
          <option key={item.key} value={item.key}>
            {item.label}
          </option>
        ))}
      </select>
    </>
  );

  const changeScreen = (action: () => void) => {
    shouldFocusTitle.current = true;
    action();
  };
  React.useEffect(() => {
    if (!shouldFocusTitle.current) return;
    shouldFocusTitle.current = false;
    titleRef.current?.focus();
  }, [p.screen, titleRef]);

  const playerName = (color: 'w' | 'b') =>
    color === 'w' ? p.white || 'White' : p.black || 'Black';
  const playerBadge = (color: 'w' | 'b') => (
    <span className={`desktop-player-icon side-${color}`} aria-hidden="true">
      <PlayerAvatar size={30} radius={6} />
    </span>
  );
  const playerBar = (color: 'w' | 'b', bottom = false) => (
    <div className={`player${bottom ? ' white-player' : ''}`}>
      {playerBadge(color)}
      <strong title={playerName(color)}>{playerName(color)}</strong>
      {playerName(color) !== (color === 'w' ? 'White' : 'Black') && (
        <small>{color === 'w' ? 'White' : 'Black'}</small>
      )}
    </div>
  );

  const retryAvailable =
    move?.bestMove &&
    move.loss != null &&
    move.loss >= 7 &&
    move.label !== 'book';
  const skillsCount = new Set(p.skills.moments.map((moment) => moment.skill))
    .size;
  const currentNotation = !p.mainline.includes(p.currentId)
    ? `Variation · ${node.san || 'move'}`
    : index
      ? `${p.nodes[node.parentId!].fen.split(' ')[5]}${p.nodes[node.parentId!].fen.split(' ')[1] === 'w' ? '.' : '...'} ${node.san}`
      : 'Start';
  const summaryMoments = p.review.turningPoints
    .filter((id) => p.mainline.includes(id))
    .slice(0, 3);
  const chart = (
    <Suspense fallback={<div className="eval-chart" aria-hidden="true" />}>
      <EvalChart
        variant="desktop"
        mainline={p.mainline}
        nodes={p.nodes}
        evaluations={p.evaluations}
        review={p.review}
        currentId={guided ? p.currentId : undefined}
        moments={summaryMoments}
        onSelect={guided ? p.onNavigate : p.onGuidedMove}
        inert={Boolean(p.coachingReplay)}
        emptyText="Evaluation appears after analysis"
      />
    </Suspense>
  );
  const progressSuffix =
    p.analysisProgress != null
      ? ` · ${Math.round(p.analysisProgress * 100)}%`
      : '';
  const statusText = p.analysisError
    ? p.analysisError
    : p.analysisStatus === 'sweeping'
      ? `Analyzing…${progressSuffix}`
      : p.analysisStatus === 'refining'
        ? `Refining…${progressSuffix}`
        : p.analysisStatus === 'complete'
          ? `Complete${progressSuffix}`
          : p.analysisStatus === 'cancelled'
            ? 'Cancelled'
            : '';
  const status = (
    <div className="analysis-status">
      <span role="status" aria-live="polite">
        {statusText}
      </span>
      <div className="analysis-actions">
        {['sweeping', 'refining'].includes(p.analysisStatus || '') ? (
          <button onClick={p.onCancel}>Cancel</button>
        ) : (
          p.onAnalyze && (
            <>
              <ReviewStrengthSelect className="review-strength" />
              <button onClick={p.onAnalyze}>Analyze game</button>
            </>
          )
        )}
      </div>
    </div>
  );

  const { prefs: reviewPrefs } = useReviewPreferences();
  const hideEvalBar = reviewPrefs.evalBarLocation === 'off';

  return (
    <main className="desktop-workspace">
      <section className="board-column" aria-label="Chess board">
        {playerBar(p.flipped ? 'w' : 'b')}
        <div className={hideEvalBar ? 'board-wrap play-no-rail' : 'board-wrap'}>
          {!hideEvalBar && (
            <div
              className="eval-rail"
              aria-label={`White evaluation ${evalLabel}`}
            >
              <div className={p.flipped ? 'rail flipped' : 'rail'}>
                <div
                  className="rail-white"
                  style={{
                    height: `${whiteShare}%`,
                  }}
                />
                <b
                  data-black={evalValue < 0}
                  style={{
                    bottom: `${Math.max(7, Math.min(93, whiteShare))}%`,
                  }}
                >
                  {evalLabel}
                </b>
              </div>
            </div>
          )}
          <div
            className="board-area"
            data-verdict={
              !p.isRetrying && !p.coachingReplay ? moveMeta?.key : undefined
            }
          >
            <ReviewBoard
              flipped={p.flipped}
              showRanks
              className="chessboard"
              chess={chess}
              move={node.uci}
              parentFen={
                node.parentId ? p.nodes[node.parentId]?.fen : undefined
              }
              badge={
                !p.isRetrying && !p.coachingReplay && moveMeta
                  ? renderMoveLabelIcon(moveMeta.key, 15)
                  : node.uci
                    ? '•'
                    : null
              }
              visuals={p.isRetrying ? undefined : p.visuals}
              arrow={
                guided && !p.isRetrying && !selected
                  ? p.evaluation?.pv?.[0]
                  : undefined
              }
              locked={Boolean(p.isReplaying || promotion)}
              selected={selected}
              destinations={destinations}
              onSquare={clickSquare}
              onDrop={attemptMove}
            />
          </div>
        </div>

        {playerBar(p.flipped ? 'b' : 'w', true)}
        <PromotionOverlay
          promotion={promotion}
          turnColor={chess.turn()}
          onChoose={(piece) => {
            p.onMove(promotion!.from + promotion!.to + piece);
            setPromotion(null);
          }}
          onCancel={() => setPromotion(null)}
        />
      </section>
      <section
        className="desktop-review-card"
        aria-labelledby="desktop-review-title"
      >
        <header className="desktop-review-header has-import">
          <button type="button" aria-label="Back" onClick={p.onBack}>
            <ArrowLeft size={19} aria-hidden="true" />
          </button>
          <h1 id="desktop-review-title" tabIndex={-1} ref={titleRef}>
            Game Review
          </h1>
          <button
            type="button"
            aria-label="Import game"
            title="Import game"
            onClick={p.onImport}
          >
            <Upload size={18} aria-hidden="true" />
          </button>
          {p.boardSounds && <BoardSoundsButton sounds={p.boardSounds} />}
          <button
            type="button"
            aria-label="Review settings"
            onClick={p.onOpenSettings}
          >
            <Settings size={18} aria-hidden="true" />
          </button>
        </header>
        {guided ? (
          <div className="desktop-guided">
            <div className="desktop-guided-top">
              <div
                className="desktop-coach"
                data-verdict={!p.coachingReplay ? moveMeta?.key : undefined}
              >
                <CoachAvatar interactive />
                <div className="desktop-coach-bubble">
                  <div className="desktop-coach-title">
                    {moveMeta && !p.coachingReplay && !p.isRetrying && (
                      <i className="move-label-badge" aria-hidden="true">
                        {renderMoveLabelIcon(moveMeta.key, 14)}
                      </i>
                    )}
                    <h2>
                      {p.coachingReplay?.title ??
                        (p.isRetrying
                          ? 'Try the position again'
                          : moveMeta
                            ? `${node.san} · ${moveMeta.label}`
                            : 'Move insight')}
                    </h2>
                    {!p.coachingReplay && (
                      <strong className="desktop-eval-pill">{evalLabel}</strong>
                    )}
                    {!p.coachingReplay && !p.isRetrying && (
                      <CoachVoiceButton
                        text={lesson}
                        headline={spokenHeadline}
                      />
                    )}
                  </div>
                  <p className="current-move">{currentNotation}</p>
                  <div className="desktop-coach-copy">
                    {p.notice && !p.coachingReplay?.explore && (
                      <p className="notice" role="status">
                        {p.notice}
                      </p>
                    )}
                    {p.coachingReplay ? (
                      <LineText line={p.coachingReplay} visuals={p.visuals} />
                    ) : (
                      <>
                        <p>
                          {lesson && !p.isRetrying ? (
                            <CoachText text={lesson} visuals={p.visuals} />
                          ) : (
                            move?.coach ||
                            'Step through the game to see how the position changed.'
                          )}
                        </p>
                        {!p.isRetrying &&
                        alternative &&
                        move?.loss &&
                        move.loss >= 5 &&
                        move.label !== 'book' ? (
                          <p>
                            Try <strong>{alternative}</strong> instead.
                          </p>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>
              </div>
              {p.coachingReplay ? (
                <LineControls line={p.coachingReplay} />
              ) : p.isRetrying ? (
                <div className="desktop-retry-actions">
                  <button
                    className="desktop-primary"
                    onClick={p.retryAction.onClick}
                  >
                    {p.retryAction.label}
                  </button>
                  {p.onHint && <button onClick={p.onHint}>Hint</button>}
                  {p.onRevealRetry && (
                    <button onClick={p.onRevealRetry}>Reveal move</button>
                  )}
                  <button onClick={p.onExitRetry}>Exit retry</button>
                </div>
              ) : (
                <div className="desktop-next">
                  {retryAvailable && (
                    <button className="desktop-primary" onClick={p.onRetry}>
                      <RotateCcw size={16} /> Retry mistake
                    </button>
                  )}
                  <button
                    className={
                      retryAvailable ? 'desktop-secondary' : 'desktop-primary'
                    }
                    onClick={p.onNextKey}
                  >
                    <ArrowRight size={16} />
                    {p.hasNextKey ? 'Next' : 'Finish review'}
                  </button>
                </div>
              )}
            </div>
            <div className="desktop-notation" inert={Boolean(p.coachingReplay)}>
              <div className="moves-heading">
                <h2>Moves</h2>
                <details className="desktop-move-filters">
                  <summary>Filter moves</summary>
                  <div className="filters">{renderFilterControls()}</div>
                </details>
              </div>
              <div className="move-list" ref={moveList} aria-label="Game moves">
                {movePairs.size ? (
                  [...movePairs].map(([number, pair]) => (
                    <div className="move-pair" key={number}>
                      <span className="move-number">{number}.</span>
                      {pair.map((item) => {
                        const color = p.nodes[item.parentId!].fen.split(' ')[1];
                        const grade = getMoveLabelMeta(
                          p.review.moves[item.id]?.label,
                        );
                        return (
                          <button
                            key={item.id}
                            className={`move-row move-${color}${item.id === p.currentId ? ' current' : ''}`}
                            aria-current={
                              item.id === p.currentId ? 'step' : undefined
                            }
                            data-verdict={grade?.key}
                            title={grade?.label}
                            onClick={() => p.onNavigate(item.id)}
                          >
                            {grade && (
                              <i
                                className="move-label-badge"
                                role="img"
                                aria-label={grade.label}
                              >
                                {renderMoveLabelIcon(grade.key, 10)}
                              </i>
                            )}
                            <strong>
                              {item.san
                                ? renderSanWithFigurine(item.san, p.theme)
                                : item.san}
                            </strong>
                            <SkillMarker progress={p.skills} id={item.id} />
                          </button>
                        );
                      })}
                    </div>
                  ))
                ) : (
                  <p className="empty">No moves in this view.</p>
                )}
              </div>
            </div>
            {chart}
            <div className="desktop-review-footer">
              {!p.coachingReplay && node.children.length > 1 && (
                <div className="variations" aria-label="Available lines">
                  {node.children.map((id, branch) => (
                    <button key={id} onClick={() => p.onNavigate(id)}>
                      {branch === 0 ? 'Main line' : 'Variation'} ·{' '}
                      {p.nodes[id].san}
                    </button>
                  ))}
                </div>
              )}
              <div className="controls" inert={Boolean(p.coachingReplay)}>
                <button aria-label="First move" onClick={() => navigate(0)}>
                  <ChevronsLeft />
                </button>
                <button
                  aria-label="Previous move"
                  onClick={() => p.onNavigate(node.parentId || p.mainline[0])}
                >
                  <ChevronLeft />
                </button>
                <button
                  aria-label={isAutoplaying ? 'Pause' : 'Play moves'}
                  onClick={() => setPlaying(!isAutoplaying)}
                >
                  {isAutoplaying ? (
                    <Pause size={16} aria-hidden="true" />
                  ) : (
                    <Play fill="currentColor" size={16} aria-hidden="true" />
                  )}
                </button>
                <button
                  aria-label="Next move"
                  onClick={() => p.onNavigate(node.children[0] || node.id)}
                >
                  <ChevronRight />
                </button>
                <button
                  aria-label="Last move"
                  onClick={() => navigate(p.mainline.length - 1)}
                >
                  <ChevronsRight />
                </button>
              </div>
              <div className="desktop-review-tools">
                {(['played', 'alternative'] as const).map((kind) => {
                  const action = p.coachingActions.find(
                    (item) => item.kind === kind,
                  );
                  const Icon = GUIDED_TOOL_ICONS[kind];
                  return (
                    <button
                      key={kind}
                      aria-label={action?.label}
                      disabled={
                        !action || p.isRetrying || Boolean(p.coachingReplay)
                      }
                      onClick={action?.onClick}
                    >
                      <Icon size={17} />
                      <span>{kind === 'played' ? 'Show' : 'Best'}</span>
                    </button>
                  );
                })}
                <button onClick={p.onShowSkills}>
                  <GUIDED_TOOL_ICONS.skills size={17} fill="currentColor" />
                  <span>Skills</span>
                </button>
                <button onClick={p.onShare}>
                  <GUIDED_TOOL_ICONS.share size={17} />
                  <span>Share</span>
                </button>
                <button
                  aria-label="Explore position"
                  onClick={p.onExplore}
                  disabled={p.isRetrying || Boolean(p.coachingReplay)}
                >
                  <GUIDED_TOOL_ICONS.explore size={17} />
                  <span>Explore</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="desktop-summary" key={p.gameId}>
              {p.showTakeaways && <Takeaways {...p} />}
              <div className="desktop-coach">
                <CoachAvatar />
                <div className="desktop-coach-bubble">
                  <div className="desktop-coach-copy">
                    <p className="game-recap">
                      {p.recap ||
                        'Analyze this game to see how the position changed and where each player had chances.'}
                    </p>
                  </div>
                </div>
              </div>
              {chart}
              <SummaryComparison
                nodes={p.nodes}
                mainline={p.mainline}
                review={p.review}
                white={p.white}
                black={p.black}
                variant="desktop"
                skillsSlot={
                  <div className="desktop-skill-total">
                    <button onClick={p.onShowSkills}>
                      <Star size={17} fill="currentColor" /> Skills
                      <span>{p.skills.ready ? skillsCount : '—'}</span>
                    </button>
                  </div>
                }
              />
              {(() => {
                const moments = p.review.turningPoints
                  .filter((id) => p.mainline.includes(id))
                  .slice(0, 3);
                if (!moments.length) return null;
                const notation = (id: string) => {
                  const target = p.nodes[id];
                  const parent = target?.parentId
                    ? p.nodes[target.parentId]
                    : undefined;
                  const fenParts = parent?.fen.split(' ');
                  return `${fenParts?.[5] ?? ''}${fenParts?.[1] === 'b' ? '...' : '.'} ${target?.san ?? ''}`;
                };
                return (
                  <section
                    className="desktop-key-moments"
                    aria-label="Key moments"
                  >
                    <h3>Key moments</h3>
                    {moments.map((id) => {
                      const meta = getMoveLabelMeta(p.review.moves[id]?.label);
                      const key =
                        meta?.key ?? p.review.moves[id]?.label.toLowerCase();
                      return (
                        <button
                          key={id}
                          type="button"
                          className={`desktop-moment-row ${key ?? ''}`}
                          onClick={() => changeScreen(() => p.onNavigate(id))}
                        >
                          <i aria-hidden="true">
                            {meta ? renderMoveLabelIcon(meta.key, 14) : null}
                          </i>
                          <strong>{notation(id)}</strong>
                          <span>{meta?.label ?? key}</span>
                          <ChevronRight size={15} aria-hidden="true" />
                        </button>
                      );
                    })}
                  </section>
                );
              })()}
              {(() => {
                const playedMoves = p.mainline
                  .slice(1)
                  .map((id) => p.nodes[id])
                  .filter(Boolean);
                const sides = (['w', 'b'] as const).map((side) => ({
                  side,
                  played: playedMoves.filter(
                    (entry) =>
                      entry.parentId &&
                      p.nodes[entry.parentId]?.fen.split(' ')[1] === side,
                  ),
                }));
                const statRows = [
                  { label: 'Moves', matches: () => true },
                  {
                    label: 'Captures',
                    matches: (san: string) => san.includes('x'),
                  },
                  {
                    label: 'Checks',
                    matches: (san: string) => /[+#]$/.test(san),
                  },
                ];
                return (
                  <section
                    className="desktop-game-stats"
                    aria-label="Game stats"
                  >
                    <h3>Game stats</h3>
                    {statRows.map((row) => (
                      <div key={row.label} className="desktop-stat-row">
                        <span>{row.label}</span>
                        {sides.map(({ played, side }) => (
                          <b key={side}>
                            {
                              played.filter((entry) =>
                                row.matches(entry.san ?? ''),
                              ).length
                            }
                          </b>
                        ))}
                      </div>
                    ))}
                  </section>
                );
              })()}
              <div className="desktop-phase-stats">
                <PhaseAccuracy
                  phases={p.review.phases}
                  rating={p.review.rating}
                  desktop
                />
              </div>
              {p.opening && <p className="opening">{p.opening}</p>}
              {!p.showTakeaways && <Takeaways {...p} />}
            </div>
            <div className="desktop-summary-footer">
              {status}
              <button
                className="desktop-primary"
                onClick={() => changeScreen(p.onStart)}
              >
                Start review <ArrowRight size={18} />
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
