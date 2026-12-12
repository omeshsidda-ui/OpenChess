import React from 'react';
import {
  X,
  ChevronDown,
  ChevronRight,
  Settings,
  ChartNoAxesCombined,
} from 'lucide-react';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';
import { PhaseAccuracy } from './PhaseAccuracy';
import { Piece } from './Piece';
import './mobile-summary.css';

type MobileSummaryProps = ReviewWorkspaceProps & {
  onBack: () => void;
  onStart: () => void;
  onMore: () => void;
};

type ChartPoint = {
  id: string;
  x: number;
  y: number;
  index: number;
};

const categories = [
  { label: 'Book', key: 'book', symbol: '▤' },
  { label: 'Best', key: 'best', symbol: '★' },
  { label: 'Excellent', key: 'excellent', symbol: '!' },
  { label: 'Good', key: 'good', symbol: '✓' },
  { label: 'Inaccuracy', key: 'inaccuracy', symbol: '?!' },
  { label: 'Mistake', key: 'mistake', symbol: '?' },
  { label: 'Miss', key: 'miss', symbol: '×' },
  { label: 'Blunder', key: 'blunder', symbol: '??' },
] as const;

const categorySymbols: Record<string, string> = Object.fromEntries(
  categories.map((category) => [category.key, category.symbol]),
);

export function MobileSummary(p: MobileSummaryProps) {
  const [expanded, setExpanded] = React.useState(false);
  const moves = p.mainline
    .slice(1)
    .map((id) => p.nodes[id])
    .filter(Boolean);

  const points: (ChartPoint | null)[] = p.mainline.map((id, i) => {
    const node = p.nodes[id];
    const e = p.evaluations?.[id];
    if (!node || !e || (e.cp == null && e.mate == null)) return null;
    const value =
      e.mate != null
        ? e.mate > 0 || (e.mate === 0 && node.fen.split(' ')[1] === 'b')
          ? 3
          : -3
        : Math.max(-3, Math.min(3, (e.cp ?? 0) / 100));
    return {
      id,
      x: (i / Math.max(1, p.mainline.length - 1)) * 320,
      y: 40 - value * 11,
      index: i,
    };
  });

  // Dense games have overlapping targets. Resolve pointer clicks by distance
  // in rendered pixels and keep keyboard activation on the focused move.
  function selectPoint(
    event: React.MouseEvent<HTMLButtonElement>,
    point: ChartPoint,
  ) {
    const chart = event.currentTarget.parentElement;
    if (!chart || !event.detail) return p.onNavigate(point.id);
    const bounds = chart.getBoundingClientRect();
    let closest = point;
    let distance = Infinity;
    for (const candidate of points) {
      if (!candidate) continue;
      const dx =
        (candidate.x * bounds.width) / 320 - (event.clientX - bounds.left);
      const dy =
        (candidate.y * bounds.height) / 80 - (event.clientY - bounds.top);
      const d = dx * dx + dy * dy;
      if (d < distance) {
        distance = d;
        closest = candidate;
      }
    }
    p.onNavigate(closest.id);
  }

  const areaPaths: string[] = [];
  let segment: ChartPoint[] = [];
  const flushSegment = () => {
    if (segment.length >= 2) {
      const first = segment[0];
      const last = segment[segment.length - 1];
      const segmentLine = segment
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x},${pt.y}`)
        .join(' ');
      areaPaths.push(`${segmentLine} L${last.x},80 L${first.x},80 Z`);
    }
    segment = [];
  };
  for (const point of points) {
    if (point) {
      segment.push(point);
    } else {
      flushSegment();
    }
  }
  flushSegment();
  const areaPath = areaPaths.join(' ');

  const moments = p.review.turningPoints
    .filter((id) => p.mainline.includes(id))
    .slice(0, 3);

  const notation = (id: string) => {
    const node = p.nodes[id];
    const parent = node.parentId ? p.nodes[node.parentId] : undefined;
    const fen = parent?.fen.split(' ');
    return `${fen?.[5] ?? ''}${fen?.[1] === 'b' ? '...' : '.'} ${node.san ?? ''}`;
  };
  const analyzing =
    p.analysisStatus === 'refining' || p.analysisStatus === 'sweeping';
  const key = moments[0];
  const message = key
    ? `Let’s look at ${notation(key)}. ${p.review.moves[key].coach}`
    : analyzing
      ? 'I’m checking each move for turning points.'
      : moves.length
        ? 'Step through the game and compare your moves with the engine’s choices.'
        : 'This position has no moves to review.';
  const players = (['w', 'b'] as const).map((side) => {
    const played = moves.filter(
      (node) =>
        node.parentId && p.nodes[node.parentId]?.fen.split(' ')[1] === side,
    );
    const grades = played
      .map((node) => p.review.moves[node.id]?.label.toLowerCase())
      .filter((label) => label && label !== 'unscored');
    const white = side === 'w';
    const accuracy = white ? p.review.accuracy.white : p.review.accuracy.black;
    const color = white ? 'White' : 'Black';
    return {
      side,
      color,
      name: (white ? p.white : p.black) || color,
      played,
      grades,
      accuracy,
    };
  });
  const [white, black] = players;
  const leader =
    white.accuracy == null ||
    black.accuracy == null ||
    white.accuracy === black.accuracy
      ? null
      : white.accuracy > black.accuracy
        ? 'w'
        : 'b';
  const stats = [
    { label: 'Moves', matches: () => true },
    { label: 'Captures', matches: (san: string) => san.includes('x') },
    { label: 'Checks', matches: (san: string) => /[+#]$/.test(san) },
  ];
  const count = (player: typeof white, label: string) =>
    player.grades.length
      ? player.grades.filter((grade) => grade === label).length
      : '—';

  return (
    <div className={`mobile-summary ${p.theme}`}>
      <header className="ms-header">
        <button type="button" onClick={p.onBack} aria-label="Go back">
          <X />
        </button>
        <h1>Game Review</h1>
        <button
          type="button"
          onClick={() => p.onNavigate(p.mainline[0])}
          aria-label="Explore from starting position"
        >
          <ChartNoAxesCombined />
        </button>
        <button type="button" onClick={p.onMore} aria-label="More options">
          <Settings />
        </button>
      </header>
      <main className="ms-content">
        <div className="ms-coach">
          <p>{message}</p>
        </div>
        {analyzing && (
          <div className="ms-progress" role="status">
            Analyzing game · {Math.round((p.analysisProgress ?? 0) * 100)}%
            <progress max={1} value={p.analysisProgress ?? 0} />
          </div>
        )}
        {p.analysisError && <p role="status">{p.analysisError}</p>}
        <div className="ms-chart">
          <svg
            viewBox="0 0 320 80"
            preserveAspectRatio="none"
            aria-label="Game evaluation chart"
            role="img"
          >
            {areaPath && <path d={areaPath} fill="#faf9f6" />}
            <path d="M0 40H320" stroke="#999793" strokeWidth="1" />
          </svg>
          {points.map((point) => {
            if (!point) return null;
            const grade = p.review.moves[point.id]?.label.toLowerCase();
            const marked =
              moments.includes(point.id) ||
              ['mistake', 'miss', 'blunder', 'inaccuracy'].includes(grade);
            return (
              <button
                key={point.id}
                type="button"
                className={`ms-chart-hit ${grade ?? ''} ${marked ? 'marked' : ''}`}
                style={{
                  left: `${(point.x / 320) * 100}%`,
                  top: `${(point.y / 80) * 100}%`,
                }}
                aria-label={
                  point.index
                    ? `Review ${notation(point.id)}`
                    : 'Review starting position'
                }
                onClick={(event) => selectPoint(event, point)}
              />
            );
          })}
          {!points.some(Boolean) && (
            <div className="ms-chart-empty">Analysis will appear here</div>
          )}
        </div>
        <section aria-label="Player comparison">
          <div className="ms-row ms-players">
            <span>Players</span>
            {players.map(({ side, color, name }) => (
              <div key={side} title={name} aria-label={`${color}, ${name}`}>
                <strong>{name}</strong>
                <div
                  className={side === leader ? 'ms-avatar ahead' : 'ms-avatar'}
                >
                  <Piece type="p" color={side} />
                </div>
              </div>
            ))}
          </div>
          <div className="ms-row ms-accuracy">
            <span>Accuracy</span>
            {players.map(({ color, accuracy }) => (
              <b
                key={color}
                aria-label={`${color} accuracy ${accuracy ?? 'unavailable'}`}
              >
                {accuracy?.toFixed(1) ?? '—'}
              </b>
            ))}
          </div>
          <div id="ms-grades">
            {categories
              .filter(
                (c) =>
                  expanded ||
                  ['best', 'mistake', 'miss', 'blunder'].includes(c.key),
              )
              .map((c) => (
                <div key={c.key} className={`ms-row ms-grade ${c.key}`}>
                  <span>{c.label}</span>
                  <b>{count(white, c.key)}</b>
                  <i aria-hidden="true">{c.symbol}</i>
                  <b>{count(black, c.key)}</b>
                </div>
              ))}
          </div>
          <button
            type="button"
            className="ms-toggle"
            aria-expanded={expanded}
            aria-controls="ms-grades"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Show less' : 'All move types'}{' '}
            <ChevronDown size={18} />
          </button>
        </section>
        {moments.length > 0 && (
          <section className="ms-moments">
            <h2>Key moments</h2>
            {moments.map((id) => {
              const label = p.review.moves[id].label.toLowerCase();
              return (
                <button
                  key={id}
                  type="button"
                  className={label}
                  onClick={() => p.onNavigate(id)}
                >
                  <i aria-hidden="true">{categorySymbols[label]}</i>
                  <strong>{notation(id)}</strong>
                  <span>{label}</span>
                  <ChevronRight size={18} />
                </button>
              );
            })}
          </section>
        )}
        <section className="ms-stats">
          <h2>Game stats</h2>
          {p.opening && <p>{p.opening}</p>}
          {stats.map((stat) => (
            <div key={stat.label} className="ms-row">
              <span>{stat.label}</span>
              {players.map(({ played, side }) => (
                <b key={side}>
                  {played.filter((node) => stat.matches(node.san ?? '')).length}
                </b>
              ))}
            </div>
          ))}
          <PhaseAccuracy phases={p.review.phases} />
        </section>
      </main>
      <div className="ms-sticky">
        <button type="button" onClick={p.onStart}>
          Start review
        </button>
      </div>
    </div>
  );
}
