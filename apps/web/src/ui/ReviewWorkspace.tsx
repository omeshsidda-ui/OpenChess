import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from './BoardSoundsButton';
import { CoachAvatar, CoachSettings, useLesson } from './Coach';
import { LayerOptions, CoachText, type Visuals } from './VisualCoaching';
import { LineText, LineControls, type ReplayControls } from './LineControls';
import React, { useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { PhaseAccuracy } from './PhaseAccuracy';
import type { ReviewReport } from '@openchess/review-engine';
import { ReviewBoard } from './ReviewBoard';
import { Piece } from './Piece';
import { ReviewStrengthSelect } from './ReviewStrengthSelect';
import {
  ArrowLeft,
  ArrowRight,
  ChartNoAxesCombined,
  Compass,
  House,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Moon,
  Play,
  RotateCcw,
  Share2,
  Star,
  Sun,
  Upload,
} from 'lucide-react';
import {
  MOVE_LABELS,
  countMoveLabels,
  getMoveLabelMeta,
  isHighlightLabel,
  isMistakeLabel,
  normalizeMoveLabel,
  renderMoveLabelIcon,
  type ReviewMoveLabel,
} from './moveLabels';
import { MobileSheet } from './MobileSheet';
import { SkillMarker, Takeaways } from './Skills';
import type { SkillsProgress } from '../useSkills';
import type { DesktopScreen } from '../useDesktopFlow';
import knight from './openchess-knight.webp';
import wordmark from './openchess-wordmark.webp';
import './review.css';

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
type DesktopWorkspaceProps = ReviewWorkspaceProps & {
  screen: DesktopScreen;
  gameId: string;
  importOpen?: boolean;
  home: React.ReactNode;
  onHome: () => void;
  onReview: () => void;
  onBack: () => void;
  onStart: () => void;
  onGuidedMove: (id: string) => void;
  onNextKey: () => void;
  hasNextKey: boolean;
  onFlip: () => void;
  settings: (dismiss: () => void) => React.ReactNode;
  showTakeaways: boolean;
};

export function ReviewWorkspace(p: DesktopWorkspaceProps) {
  const guided = p.screen === 'guided';
  const home = p.screen === 'home';
  const [promotion, setPromotion] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [selected, setSelected] = useState<string | null>(null),
    [filter, setFilter] = useState<MoveFilter>('All moves'),
    [playing, setPlaying] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  const settings = useRef<HTMLDialogElement>(null);
  const reviewTitle = useRef<HTMLHeadingElement>(null);
  const shouldFocusTitle = useRef(false);
  React.useEffect(() => {
    setShowSkills(false);
    settings.current?.close();
  }, [p.screen]);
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
  const move = p.review.moves[p.currentId];
  const lesson = useLesson(
    move?.coach || (index === 0 ? p.recap : undefined),
    p.currentId,
    !guided || playing || !!promotion,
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
  const navigate = (i: number) =>
    p.onNavigate(p.mainline[Math.min(p.mainline.length - 1, Math.max(0, i))]);
  React.useEffect(() => {
    if (!playing) return;
    if (!guided || p.coachingReplay || p.isRetrying) {
      setPlaying(false);
      return;
    }
    if (index >= p.mainline.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => navigate(index + 1), 900);
    return () => clearTimeout(timer);
  }, [playing, guided, index, p.mainline, p.coachingReplay, p.isRetrying]);
  const attemptMove = (from: string, to: string) => {
    if (p.isReplaying || promotion) return false;
    const moves = chess.moves({ square: from as Square, verbose: true });
    const move = moves.find((candidate) => candidate.to === to);
    if (!move) return false;
    setSelected(null);
    if (move.promotion) {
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
    setSelected(null);
    setPromotion(null);
  }, [p.currentId, p.coachingReplay?.explore !== undefined]);
  React.useEffect(() => {
    if (!guided || p.importOpen) return;
    const handle = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.defaultPrevented ||
        p.coachingReplay ||
        target?.closest(
          'input, textarea, select, [contenteditable=true], [role=dialog]',
        ) ||
        document.querySelector('dialog[open], [role=dialog]')
      )
        return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        p.onNavigate(node?.parentId || p.mainline[Math.max(0, index - 1)]);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        p.onNavigate(node.children[0] || node.id);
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
  }, [guided, p.importOpen, p.currentId, p.mainline, p.coachingReplay, node]);
  const line = useMemo(
    () =>
      p.mainline
        .slice(1)
        .map((id) => p.nodes[id])
        .filter(Boolean),
    [p.mainline, p.nodes],
  );
  const graph = line.map((n, i) => {
    const e = p.evaluations?.[n.id];
    if (!e || (e.cp == null && e.mate == null)) return null;
    const y = Math.max(
      -3,
      Math.min(
        3,
        e.mate != null
          ? e.mate > 0 || (e.mate === 0 && n.fen.split(' ')[1] === 'b')
            ? 3
            : -3
          : (e.cp || 0) / 100,
      ),
    );
    return {
      x: 10 + (i / Math.max(1, line.length - 1)) * 380,
      y: 64 - y * 17,
      grade: getMoveLabelMeta(p.review.moves[n.id]?.label),
      id: n.id,
    };
  });
  const graphPath = graph
    .map((q, i) => (q ? `${i && graph[i - 1] ? 'L' : 'M'}${q.x} ${q.y}` : ''))
    .join(' ');
  const currentPoint = graph.find((point) => point?.id === p.currentId);
  const graphSegments: NonNullable<(typeof graph)[number]>[][] = [];
  graph.forEach((point, i) => {
    if (!point) return;
    if (!i || !graph[i - 1]) graphSegments.push([]);
    graphSegments.at(-1)!.push(point);
  });
  const moveNumbers = [
    ...new Set(
      line.map((node) => Number(p.nodes[node.parentId!].fen.split(' ')[5])),
    ),
  ];
  const ticks =
    moveNumbers.length <= 5
      ? moveNumbers
      : Array.from(
          { length: 5 },
          (_, i) => moveNumbers[Math.round((i * (moveNumbers.length - 1)) / 4)],
        );
  const sideCounts = useMemo(() => {
    const bySide = {
      w: [] as (string | undefined)[],
      b: [] as (string | undefined)[],
    };
    for (const n of line) {
      const side = n.parentId ? p.nodes[n.parentId]?.fen.split(' ')[1] : null;
      if (side === 'w' || side === 'b')
        bySide[side].push(p.review.moves[n.id]?.label);
    }
    return {
      w: countMoveLabels(bySide.w),
      b: countMoveLabels(bySide.b),
    };
  }, [line, p.nodes, p.review.moves]);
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
  const openSettings = () => settings.current?.showModal();
  const dismissSettings = () => settings.current?.close();
  const changeScreen = (action: () => void) => {
    shouldFocusTitle.current = true;
    action();
  };
  React.useEffect(() => {
    if (!shouldFocusTitle.current) return;
    shouldFocusTitle.current = false;
    reviewTitle.current?.focus();
  }, [p.screen]);
  const playerName = (color: 'w' | 'b') =>
    color === 'w' ? p.white || 'White' : p.black || 'Black';
  const playerBadge = (color: 'w' | 'b') => (
    <span className={`desktop-player-icon side-${color}`} aria-hidden="true">
      <Piece color={color} type="p" />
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
  const chart = (
    <div className="desktop-chart" inert={Boolean(p.coachingReplay)}>
      <div className="graph">
        <div className="graph-labels">
          <span>+3.0</span>
          <span>+1.5</span>
          <span>0.0</span>
          <span>−1.5</span>
          <span>−3.0</span>
        </div>
        <svg
          viewBox="0 0 400 128"
          preserveAspectRatio="none"
          role="img"
          aria-label="Game evaluation graph"
        >
          <defs>
            <linearGradient id="desktop-eval-fill" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="var(--accent-ink)" stopOpacity=".35" />
              <stop offset="1" stopColor="var(--accent-ink)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[13, 38, 64, 90, 115].map((y) => (
            <line
              key={y}
              x1="10"
              y1={y}
              x2="390"
              y2={y}
              stroke="currentColor"
              opacity=".14"
            />
          ))}
          {graphPath && (
            <>
              {graphSegments
                .filter((segment) => segment.length > 1)
                .map((segment) => (
                  <path
                    key={segment[0].id}
                    d={`M${segment[0].x} 115 ${segment.map((q) => `L${q.x} ${q.y}`).join(' ')} L${segment.at(-1)!.x} 115 Z`}
                    fill="url(#desktop-eval-fill)"
                  />
                ))}
              {currentPoint && (
                <line
                  x1={currentPoint.x}
                  x2={currentPoint.x}
                  y1="13"
                  y2="115"
                  stroke="currentColor"
                  strokeDasharray="3 4"
                  opacity=".4"
                />
              )}
              <path
                d={graphPath}
                fill="none"
                stroke="var(--accent-ink)"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
              {graph.map(
                (q) =>
                  q && (
                    <circle
                      key={q.id}
                      cx={q.x}
                      cy={q.y}
                      data-verdict={q.grade?.key}
                      r={
                        q.id === p.currentId ? 5 : q.grade?.chartMarked ? 3 : 7
                      }
                      pointerEvents="all"
                      stroke={q.id === p.currentId ? 'var(--ink)' : 'none'}
                      fill={
                        q.id === p.currentId || q.grade?.chartMarked
                          ? 'var(--grade, var(--accent-ink))'
                          : 'transparent'
                      }
                      onClick={() => p.onGuidedMove(q.id)}
                      style={{ cursor: 'pointer' }}
                    />
                  ),
              )}
            </>
          )}
        </svg>
        {!graphPath && (
          <span className="desktop-chart-empty">
            Evaluation appears after analysis
          </span>
        )}
      </div>
      <div className="graph-axis">
        {ticks.map((tick) => (
          <span key={tick}>{tick}</span>
        ))}
      </div>
    </div>
  );
  const status = (
    <div className="analysis-status">
      <span role="status" aria-live="polite">
        {p.analysisError ||
          (p.analysisStatus
            ? `${p.analysisStatus}${p.analysisProgress != null ? ` · ${Math.round(p.analysisProgress * 100)}%` : ''}`
            : '')}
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
  return (
    <div className={`review-app desktop-shell ${p.theme}`} inert={p.importOpen}>
      <aside className="desktop-sidebar" aria-label="Sidebar">
        <button
          className="desktop-brand"
          aria-label="OpenChess home"
          onClick={p.onHome}
        >
          <img
            className="desktop-wordmark"
            src={wordmark}
            width={128}
            height={38}
            alt=""
          />
          <img
            className="desktop-knight"
            src={knight}
            width={30}
            height={30}
            alt=""
          />
        </button>
        <nav aria-label="Main navigation">
          <button
            aria-label="Home"
            aria-current={home ? 'page' : undefined}
            onClick={p.onHome}
          >
            <House size={19} />
            <span>Home</span>
          </button>
          <button aria-label="Import game" onClick={p.onImport}>
            <Upload size={19} />
            <span>Import game</span>
          </button>
          <button
            aria-label="Game Review"
            aria-current={!home ? 'page' : undefined}
            onClick={p.onReview}
          >
            <ChartNoAxesCombined size={19} />
            <span>Game Review</span>
          </button>
        </nav>
        <div className="desktop-preferences">
          <button aria-label="Settings" onClick={openSettings}>
            <Settings size={19} />
            <span>Settings</span>
          </button>
          <button
            className="theme-btn"
            aria-label={
              p.theme === 'dark'
                ? 'Switch to light theme'
                : 'Switch to dark theme'
            }
            onClick={p.onThemeChange}
          >
            {p.theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            <span>{p.theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
        </div>
      </aside>
      <dialog
        ref={settings}
        className="desktop-settings"
        aria-labelledby="desktop-settings-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) dismissSettings();
        }}
      >
        <div className="desktop-settings-body">
          <header>
            <h2 id="desktop-settings-title">Settings</h2>
            <button onClick={dismissSettings}>Done</button>
          </header>
          <div className="desktop-settings-options">
            {!home && <button onClick={p.onFlip}>Flip board</button>}
            {p.boardSounds && (
              <BoardSoundsButton sounds={p.boardSounds} showLabel />
            )}
            <ReviewStrengthSelect className="review-strength" />
            <CoachSettings />
            {p.visuals && <LayerOptions visuals={p.visuals} />}
          </div>
          {p.settings(dismissSettings)}
        </div>
      </dialog>
      {showSkills && (
        <MobileSheet
          {...p}
          desktop
          kind="skills"
          onClose={() => setShowSkills(false)}
        />
      )}
      {home ? (
        <main className="desktop-library">
          {p.notice && <p role="status">{p.notice}</p>}
          {p.home}
        </main>
      ) : (
        <main className="desktop-workspace">
          <section className="board-column" aria-label="Chess board">
            {playerBar(p.flipped ? 'w' : 'b')}
            <div className="board-wrap">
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
                    style={{
                      bottom: `${Math.max(7, Math.min(93, whiteShare))}%`,
                    }}
                  >
                    {evalLabel}
                  </b>
                </div>
              </div>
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
                      ? renderMoveLabelIcon(moveMeta.key, 11)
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
            {promotion && (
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
                        onClick={() => {
                          p.onMove(promotion.from + promotion.to + piece);
                          setPromotion(null);
                        }}
                      >
                        <Piece type={piece} color={chess.turn()} />
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setPromotion(null)}>Cancel</button>
                </div>
              </div>
            )}
          </section>
          <section
            className="desktop-review-card"
            aria-labelledby="desktop-review-title"
          >
            <header className="desktop-review-header">
              <button aria-label="Back" onClick={p.onBack}>
                <ArrowLeft size={19} />
              </button>
              <h1 id="desktop-review-title" tabIndex={-1} ref={reviewTitle}>
                Game Review
              </h1>
              {p.boardSounds && <BoardSoundsButton sounds={p.boardSounds} />}
              <button aria-label="Review settings" onClick={openSettings}>
                <Settings size={18} />
              </button>
            </header>
            {guided ? (
              <div className="desktop-guided">
                <div className="desktop-guided-top">
                  <div
                    className="desktop-coach"
                    data-verdict={!p.coachingReplay ? moveMeta?.key : undefined}
                  >
                    <CoachAvatar />
                    <div className="desktop-coach-bubble">
                      <div className="desktop-coach-title">
                        {moveMeta && !p.coachingReplay && !p.isRetrying && (
                          <i className="move-label-badge" aria-hidden="true">
                            {renderMoveLabelIcon(moveMeta.key, 12)}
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
                          <strong className="desktop-eval-pill">
                            {evalLabel}
                          </strong>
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
                          <LineText
                            line={p.coachingReplay}
                            visuals={p.visuals}
                          />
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
                          retryAvailable
                            ? 'desktop-secondary'
                            : 'desktop-primary'
                        }
                        onClick={p.onNextKey}
                      >
                        <ArrowRight size={16} />
                        {p.hasNextKey ? 'Next' : 'Finish review'}
                      </button>
                    </div>
                  )}
                </div>
                <div
                  className="desktop-notation"
                  inert={Boolean(p.coachingReplay)}
                >
                  <div className="moves-heading">
                    <h2>Moves</h2>
                    <details className="desktop-move-filters">
                      <summary>Filter moves</summary>
                      <div className="filters">{renderFilterControls()}</div>
                    </details>
                  </div>
                  <div
                    className="move-list"
                    ref={moveList}
                    aria-label="Game moves"
                  >
                    {movePairs.size ? (
                      [...movePairs].map(([number, pair]) => (
                        <div className="move-pair" key={number}>
                          <span className="move-number">{number}.</span>
                          {pair.map((item) => {
                            const color =
                              p.nodes[item.parentId!].fen.split(' ')[1];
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
                                <strong>{item.san}</strong>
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
                      onClick={() =>
                        p.onNavigate(node.parentId || p.mainline[0])
                      }
                    >
                      <ChevronLeft />
                    </button>
                    <button
                      aria-label={playing ? 'Pause' : 'Play moves'}
                      onClick={() => setPlaying(!playing)}
                    >
                      {playing ? (
                        <span aria-hidden="true">Ⅱ</span>
                      ) : (
                        <Play fill="currentColor" size={16} />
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
                      return (
                        <button
                          key={kind}
                          aria-label={action?.label}
                          disabled={
                            !action || p.isRetrying || Boolean(p.coachingReplay)
                          }
                          onClick={action?.onClick}
                        >
                          {kind === 'played' ? 'Show' : 'Best'}
                        </button>
                      );
                    })}
                    <button onClick={() => setShowSkills(true)}>
                      <Star size={14} /> Skills
                    </button>
                    <button onClick={p.onShare}>
                      <Share2 size={14} /> Share
                    </button>
                    <button
                      aria-label="Explore position"
                      onClick={p.onExplore}
                      disabled={p.isRetrying || Boolean(p.coachingReplay)}
                    >
                      <Compass size={14} />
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
                      <div className="desktop-coach-title">
                        <h2>Game summary</h2>
                      </div>
                      <div className="desktop-coach-copy">
                        <p className="game-recap">
                          {p.recap ||
                            'Analyze this game to see how the position changed and where each player had chances.'}
                        </p>
                      </div>
                    </div>
                  </div>
                  {chart}
                  <div className="desktop-comparison">
                    <div className="desktop-grade-row desktop-comparison-players">
                      <span>Players</span>
                      {playerBadge('w')}
                      <span />
                      {playerBadge('b')}
                      {(['w', 'b'] as const).map((color) => (
                        <strong key={color} title={playerName(color)}>
                          {playerName(color)}
                        </strong>
                      ))}
                    </div>
                    <div className="desktop-grade-row desktop-comparison-accuracy">
                      <span>Accuracy</span>
                      <strong>
                        {p.review.accuracy.white?.toFixed(1) ?? '—'}
                      </strong>
                      <span />
                      <strong>
                        {p.review.accuracy.black?.toFixed(1) ?? '—'}
                      </strong>
                    </div>
                    <div className="desktop-skill-total">
                      <button onClick={() => setShowSkills(true)}>
                        <Star size={17} /> Skills
                        <span>{p.skills.ready ? skillsCount : '—'}</span>
                      </button>
                    </div>
                    <div className="desktop-grades" aria-label="Move grades">
                      {MOVE_LABELS.map((label) => (
                        <div
                          key={label.key}
                          className="desktop-grade-row"
                          data-verdict={label.key}
                        >
                          <span>{label.label}</span>
                          <b>
                            {sideCounts.w.scored
                              ? sideCounts.w.counts[label.key]
                              : '—'}
                          </b>
                          <i aria-hidden="true">
                            {renderMoveLabelIcon(label.key, 12)}
                          </i>
                          <b>
                            {sideCounts.b.scored
                              ? sideCounts.b.counts[label.key]
                              : '—'}
                          </b>
                        </div>
                      ))}
                    </div>
                    <div className="desktop-phase-stats">
                      <PhaseAccuracy
                        phases={p.review.phases}
                        rating={p.review.rating}
                        desktop
                      />
                    </div>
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
      )}
    </div>
  );
}
