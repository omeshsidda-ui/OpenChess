import { BoardSoundsButton, type BoardSoundsControl } from './BoardSoundsButton';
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
  ChevronDown,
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
  recent?: React.ReactNode;
  toggleRecent?: () => void;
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
export function ReviewWorkspace(p: ReviewWorkspaceProps) {
  const [promotion, setPromotion] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [selected, setSelected] = useState<string | null>(null),
    [filter, setFilter] = useState<MoveFilter>('All moves'),
    [expanded, setExpanded] = useState(true),
    [playing, setPlaying] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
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
  }, [p.currentId, filter, expanded]);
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
    playing || !!promotion,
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
    if (p.coachingReplay || p.isRetrying) {
      setPlaying(false);
      return;
    }
    if (index >= p.mainline.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => navigate(index + 1), 900);
    return () => clearTimeout(timer);
  }, [playing, index, p.mainline, p.coachingReplay, p.isRetrying]);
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
  }, [p.currentId, p.mainline, p.coachingReplay, node]);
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
  return (
    <div className={`review-app ${p.theme}`}>
      <header className="topbar">
        <img className="brand" src={wordmark} width={128} height={38} alt="OpenChess" />
        <div className="top-actions">
          {p.toggleRecent && (
            <button
              className="plain"
              aria-expanded={Boolean(p.recent)}
              onClick={p.toggleRecent}
            >
              Recent games
            </button>
          )}
          <button
            className="outline"
            aria-label="Import game"
            onClick={p.onImport}
          >
            <Upload size={16} /> <span>Import game</span>
          </button>
          <button className="plain" aria-label="Skills" onClick={() => setShowSkills(true)}>
            <Star size={17} />
            <span>Skills</span>
          </button>
          <button className="plain" aria-label="Share" onClick={p.onShare}>
            <Share2 size={17} />
            <span>Share</span>
          </button>
          {p.boardSounds && <BoardSoundsButton sounds={p.boardSounds} className="plain" />}
          <button
            className="theme-btn"
            aria-label={
              p.theme === 'dark'
                ? 'Switch to light theme'
                : 'Switch to dark theme'
            }
            onClick={p.onThemeChange}
          >
            {p.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            <span>{p.theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
        </div>
      </header>
      {showSkills && <MobileSheet {...p} desktop kind="skills" onClose={() => setShowSkills(false)} />}
      <main>
        {p.recent}
        <div className="page-title">
          <h1>Game Review</h1>
          {p.opening && <div className="opening">{p.opening}</div>}
        </div>
        <div className="workspace">
          <section
            className="board-column"
            aria-label="Chess board and controls"
          >
            <div className="player">
              <span
                className={
                  p.flipped ? 'avatar white-avatar' : 'avatar black-avatar'
                }
              />
              <div>
                <strong>{p.flipped ? p.white : p.black || 'Black'}</strong>
                <small>{p.flipped ? 'White' : 'Black'} pieces</small>
              </div>
            </div>
            <div className="board-wrap">
              <div className="eval-rail">
                <span>+3.0</span>
                <div className="rail">
                  <div
                    className="rail-white"
                    style={{
                      height: `${Math.max(4, Math.min(96, 50 + (evalValue / 6) * 100))}%`,
                    }}
                  />
                  <b
                    style={{
                      bottom: `${Math.max(4, Math.min(96, 50 + (evalValue / 6) * 100))}%`,
                    }}
                  >
                    {evalLabel}
                  </b>
                </div>
                <span>−3.0</span>
              </div>
              <div
                className="board-area"
                data-verdict={
                  !p.isRetrying && !p.coachingReplay ? moveMeta?.key : undefined
                }
              >
                <div className="ranks">
                  {(p.flipped
                    ? [1, 2, 3, 4, 5, 6, 7, 8]
                    : [8, 7, 6, 5, 4, 3, 2, 1]
                  ).map((x) => (
                    <span key={x}>{x}</span>
                  ))}
                </div>
                <ReviewBoard
                  flipped={p.flipped}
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
                    !p.isRetrying && !selected
                      ? p.evaluation?.pv?.[0]
                      : undefined
                  }
                  locked={Boolean(p.isReplaying || promotion)}
                  selected={selected}
                  destinations={destinations}
                  onSquare={clickSquare}
                  onDrop={attemptMove}
                />
                <div className="files">
                  {(p.flipped ? 'hgfedcba' : 'abcdefgh').split('').map((x) => (
                    <span key={x}>{x}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="player white-player">
              <span
                className={
                  p.flipped ? 'avatar black-avatar' : 'avatar white-avatar'
                }
              />
              <div>
                <strong>{p.flipped ? p.black : p.white || 'White'}</strong>
                <small>{p.flipped ? 'Black' : 'White'} pieces</small>
              </div>
            </div>
            <div className="controls" inert={Boolean(p.coachingReplay)}>
              <button aria-label="First move" onClick={() => navigate(0)}>
                <ChevronsLeft />
              </button>
              <button
                aria-label="Previous move"
                onClick={() =>
                  p.onNavigate(
                    node?.parentId || p.mainline[Math.max(0, index - 1)],
                  )
                }
              >
                <ChevronLeft />
              </button>
              <button
                className="play"
                aria-label={playing ? 'Pause' : 'Play moves'}
                onClick={() => setPlaying(!playing)}
              >
                {playing ? (
                  <span className="pause-icon">Ⅱ</span>
                ) : (
                  <Play fill="currentColor" size={19} />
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
              <span className="control-divider" />
              <span className="current-move">
                {!p.mainline.includes(p.currentId)
                  ? `Variation · ${node?.san || 'move'}`
                  : index
                    ? `${p.nodes[node.parentId!].fen.split(' ')[5]}${p.nodes[node.parentId!].fen.split(' ')[1] === 'w' ? '.' : '...'} ${node.san}`
                    : 'Start'}
              </span>
            </div>
            {!p.coachingReplay && node.children.length > 1 && (
              <div className="variations" aria-label="Available lines">
                {node.children.map((id, branch) => (
                  <button
                    type="button"
                    key={id}
                    onClick={() => p.onNavigate(id)}
                  >
                    {branch === 0 ? 'Main line' : 'Variation'} ·{' '}
                    {p.nodes[id].san}
                  </button>
                ))}
              </div>
            )}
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
          <section className="analysis-column">
            <div
              className="panel graph-panel"
              inert={Boolean(p.coachingReplay)}
            >
              <div className="panel-heading">
                <div>
                  <h2>Evaluation</h2>
                </div>
                <div className="accuracy">
                  <div>
                    <small>White</small>
                    <strong>
                      {p.review.accuracy.white == null
                        ? '—'
                        : Number(p.review.accuracy.white).toFixed(1) + '%'}
                    </strong>
                  </div>
                  <div>
                    <small>Black</small>
                    <strong>
                      {p.review.accuracy.black == null
                        ? '—'
                        : Number(p.review.accuracy.black).toFixed(1) + '%'}
                    </strong>
                  </div>
                </div>
              </div>
              <PhaseAccuracy
                phases={p.review.phases}
                rating={p.review.rating}
              />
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
                    <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
                      <stop stopColor="var(--accent-ink)" stopOpacity=".5" />
                      <stop
                        offset="1"
                        stopColor="var(--accent-ink)"
                        stopOpacity="0"
                      />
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
                            fill="url(#area)"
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
                                q.id === p.currentId
                                  ? 5
                                  : q.grade?.chartMarked
                                    ? 3
                                    : 7
                              }
                              pointerEvents="all"
                              stroke={
                                q.id === p.currentId ? 'var(--ink)' : 'none'
                              }
                              fill={
                                q.id === p.currentId || q.grade?.chartMarked
                                  ? 'var(--grade, var(--accent-ink))'
                                  : 'transparent'
                              }
                              onClick={() => p.onNavigate(q.id)}
                              style={{ cursor: 'pointer' }}
                            />
                          ),
                      )}
                    </>
                  )}
                </svg>
              </div>
              <div className="graph-axis">
                {ticks.map((tick) => (
                  <span key={tick}>{tick}</span>
                ))}
              </div>
              <details className="desktop-grades">
                <summary>
                  All move types <ChevronDown size={15} />
                </summary>
                {p.recap && <p className="game-recap">{p.recap}</p>}
                <div className="desktop-grades-head">
                  <span>Move types</span>
                  <span>White</span>
                  <span aria-hidden="true" />
                  <span>Black</span>
                </div>
                {MOVE_LABELS.map((c) => (
                  <div
                    key={c.key}
                    className="desktop-grade-row"
                    data-verdict={c.key}
                  >
                    <span>{c.label}</span>
                    <b>
                      {sideCounts.w.scored ? sideCounts.w.counts[c.key] : '—'}
                    </b>
                    <i aria-hidden="true">{renderMoveLabelIcon(c.key, 12)}</i>
                    <b>
                      {sideCounts.b.scored ? sideCounts.b.counts[c.key] : '—'}
                    </b>
                  </div>
                ))}
              </details>
              <Takeaways {...p} />
            </div>
            <div
              className="panel coach-panel"
              data-verdict={!p.coachingReplay ? moveMeta?.key : undefined}
            >
              {p.coachingReplay ? (
                <>
                  <h2>{p.coachingReplay.title}</h2>
                  <LineText line={p.coachingReplay} visuals={p.visuals} />
                  <LineControls line={p.coachingReplay} />
                </>
              ) : (
                <>
                  <div className="coach-heading">
                    <CoachAvatar />
                    <span className="coach-icon" aria-hidden="true">
                      {moveMeta ? renderMoveLabelIcon(moveMeta.key, 17) : '!'}
                    </span>
                    <div>
                      <h2>
                        {moveMeta
                          ? moveMeta.label
                          : move
                            ? 'Move insight'
                            : 'Your game, at a glance'}
                        {node?.san ? ` — ${node.san}` : ''}
                      </h2>
                    </div>
                    {move?.loss != null &&
                      move.loss > 0 &&
                      move.label !== 'book' && (
                        <span className="loss">
                          −{Math.abs(move.loss || 0).toFixed(1)} pp
                        </span>
                      )}
                  </div>
                  {p.notice && (
                    <p className="notice" role="status" aria-live="polite">
                      {p.notice}
                    </p>
                  )}
                  <p>
                    {lesson && !p.isRetrying ? (
                      <CoachText text={lesson} visuals={p.visuals} />
                    ) : (
                      move?.coach ||
                      (index === 0 && p.recap) ||
                      'Explore your game move by move to see where the position shifted.'
                    )}
                  </p>
                  {alternative &&
                  move?.loss &&
                  move.loss >= 5 &&
                  move.label !== 'book' ? (
                    <p className="best-move">
                      Try <strong>{alternative}</strong> instead.
                    </p>
                  ) : null}
                  {!p.isRetrying && p.onExplore && (
                    <div className="coaching-actions">
                      <button onClick={p.onExplore}>Explore position</button>
                    </div>
                  )}
                  {!p.isRetrying && <CoachSettings />}
                  {!p.isRetrying && p.visuals && (
                    <LayerOptions visuals={p.visuals} />
                  )}
                  {!p.isRetrying && p.coachingActions.length > 0 && (
                    <div className="coaching-actions">
                      {p.coachingActions.map(({ label, onClick }) => (
                        <button key={label} onClick={onClick}>
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                  {p.isRetrying && (
                    <div className="desktop-retry-actions">
                      <button className="retry" onClick={p.retryAction.onClick}>
                        {p.retryAction.label}
                      </button>
                      {p.onHint && (
                        <button className="retry-secondary" onClick={p.onHint}>
                          Hint
                        </button>
                      )}
                      {p.onRevealRetry && (
                        <button
                          className="retry-secondary"
                          onClick={p.onRevealRetry}
                        >
                          Reveal move
                        </button>
                      )}
                      <button
                        className="retry-secondary"
                        onClick={p.onExitRetry}
                      >
                        Exit retry
                      </button>
                    </div>
                  )}
                  {!p.isRetrying &&
                    move?.bestMove &&
                    move.loss != null &&
                    move.loss >= 7 &&
                    move.label !== 'book' && (
                      <button className="retry" onClick={p.onRetry}>
                        <RotateCcw size={17} /> Retry mistake
                      </button>
                    )}
                </>
              )}
            </div>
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
            <div
              className="panel moves-panel"
              inert={Boolean(p.coachingReplay)}
            >
              <div className="moves-heading">
                <div>
                  <h2>Move list</h2>
                </div>
                <button
                  className="expand"
                  aria-label="Toggle move list"
                  onClick={() => setExpanded(!expanded)}
                >
                  <ChevronDown size={19} />
                </button>
                <div className="filters">{renderFilterControls()}</div>
              </div>
              {expanded && (
                <>
                  <div className="mobile-filters filters">
                    {renderFilterControls()}
                  </div>
                  <div className="move-list" ref={moveList}>
                    {displayed.length ? (
                      displayed.map((n) => {
                        const [, , , , , fullmove] =
                          p.nodes[n.parentId!].fen.split(' ');
                        const isWhite =
                          p.nodes[n.parentId!].fen.split(' ')[1] === 'w';
                        const r = p.review.moves[n.id];
                        const rMeta = getMoveLabelMeta(r?.label);
                        return (
                          <button
                            key={n.id}
                            className={`move-row ${n.id === p.currentId ? 'current' : ''}`}
                            aria-current={
                              n.id === p.currentId ? 'step' : undefined
                            }
                            onClick={() => p.onNavigate(n.id)}
                          >
                            <span className="move-number">
                              {fullmove}
                              {isWhite ? '.' : '...'}
                            </span>
                            <strong>{n.san}<SkillMarker progress={p.skills} id={n.id} /></strong>
                            <span
                              className="move-label"
                              data-verdict={rMeta?.key}
                            >
                              {rMeta && (
                                <i
                                  className="move-label-badge"
                                  aria-hidden="true"
                                >
                                  {renderMoveLabelIcon(rMeta.key, 11)}
                                </i>
                              )}
                              <span>{rMeta?.label ?? (r?.label || '')}</span>
                            </span>
                            <span className="move-score">
                              {r && r.label !== 'book' && r.loss
                                ? `−${Math.abs(r.loss).toFixed(1)} pp`
                                : ''}
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <p className="empty">No moves in this view.</p>
                    )}
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
