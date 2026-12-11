import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  MoreHorizontal,
} from 'lucide-react';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';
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
  { label: 'Miss', key: 'miss', symbol: '×' },
  { label: 'Mistake', key: 'mistake', symbol: '?' },
  { label: 'Blunder', key: 'blunder', symbol: '??' },
] as const;

const categorySymbols: Record<string, string> = Object.fromEntries(
  categories.map((category) => [category.key, category.symbol]),
);

const clampAccuracy = (value: number | null) =>
  value == null ? 0 : Math.max(0, Math.min(100, value));

export function MobileSummary(p: MobileSummaryProps) {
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
      x: 10 + (i / Math.max(1, p.mainline.length - 1)) * 300,
      y: 62 - value * 16,
      index: i,
    };
  });

  const path = points
    .map((point, i) =>
      point ? `${i && points[i - 1] ? 'L' : 'M'}${point.x},${point.y}` : '',
    )
    .filter(Boolean)
    .join(' ');

  const areaPaths: string[] = [];
  let segment: ChartPoint[] = [];
  const flushSegment = () => {
    if (segment.length >= 2) {
      const first = segment[0];
      const last = segment[segment.length - 1];
      const segmentLine = segment
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x},${pt.y}`)
        .join(' ');
      areaPaths.push(`${segmentLine} L${last.x},62 L${first.x},62 Z`);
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

  const count = (key: string, side: 'w' | 'b') =>
    moves.filter((node) => {
      const parent = node.parentId && p.nodes[node.parentId];
      return (
        parent &&
        parent.fen.split(' ')[1] === side &&
        p.review.moves[node.id]?.label.toLowerCase() === key
      );
    }).length;

  const accuracy = (value: number | null) =>
    value == null ? '—' : `${value.toFixed(1)}%`;

  const whiteAcc = p.review.accuracy.white;
  const blackAcc = p.review.accuracy.black;
  const whiteLeads =
    whiteAcc != null && blackAcc != null && whiteAcc > blackAcc;
  const blackLeads =
    whiteAcc != null && blackAcc != null && blackAcc > whiteAcc;

  return (
    <div className={`mobile-summary ${p.theme}`}>
      <header className="ms-header">
        <button type="button" onClick={p.onBack} aria-label="Go back">
          <ArrowLeft size={20} />
        </button>
        <div>
          <strong>Game summary</strong>
        </div>
        <button type="button" onClick={p.onMore} aria-label="More options">
          <MoreHorizontal size={20} />
        </button>
      </header>

      <main className="ms-content">
        {(p.analysisStatus === 'refining' ||
          p.analysisStatus === 'sweeping') && (
          <div className="ms-progress" role="status">
            Analyzing game · {Math.round((p.analysisProgress ?? 0) * 100)}%
            <progress max={1} value={p.analysisProgress ?? 0} />
          </div>
        )}
        <div className="ms-intro">
          <h1>
            {p.white || 'White'} <span>vs</span> {p.black || 'Black'}
          </h1>
          <p>{p.opening || 'Opening not identified'}</p>
        </div>

        <section className="ms-section ms-players">
          <div className="ms-section-heading">
            <div>
              <h2>Accuracy</h2>
            </div>
          </div>
          <div className="ms-player-grid">
            <div className={whiteLeads ? 'is-leader' : undefined}>
              <span className="ms-piece white-piece" aria-hidden="true">
                ♔
              </span>
              <span>
                <small>WHITE</small>
                <strong>{p.white || 'White'}</strong>
              </span>
              <b>{accuracy(whiteAcc)}</b>
              <div className="ms-acc-track" aria-hidden="true">
                <span style={{ width: `${clampAccuracy(whiteAcc)}%` }} />
              </div>
            </div>
            <div className={blackLeads ? 'is-leader' : undefined}>
              <span className="ms-piece black-piece" aria-hidden="true">
                ♚
              </span>
              <span>
                <small>BLACK</small>
                <strong>{p.black || 'Black'}</strong>
              </span>
              <b>{accuracy(blackAcc)}</b>
              <div className="ms-acc-track" aria-hidden="true">
                <span style={{ width: `${clampAccuracy(blackAcc)}%` }} />
              </div>
            </div>
          </div>
        </section>

        <section className="ms-section ms-evaluation">
          <div className="ms-section-heading">
            <div>
              <h2>Evaluation</h2>
            </div>
            <div className="ms-chart-labels">
              <span>WHITE +3</span>
              <span>BLACK -3</span>
            </div>
          </div>
          <div className="ms-chart">
            <svg
              viewBox="0 0 320 124"
              preserveAspectRatio="none"
              aria-label="Game evaluation chart"
              role="img"
            >
              <defs>
                <clipPath id="ms-clip-white">
                  <rect x="0" y="0" width="320" height="62" />
                </clipPath>
                <clipPath id="ms-clip-black">
                  <rect x="0" y="62" width="320" height="62" />
                </clipPath>
              </defs>
              {[14, 38, 62, 86, 110].map((y) => (
                <line
                  key={y}
                  x1="10"
                  x2="310"
                  y1={y}
                  y2={y}
                  className={y === 62 ? 'ms-midline' : 'ms-gridline'}
                />
              ))}
              {areaPath && (
                <>
                  <path
                    d={areaPath}
                    className="ms-area-white"
                    clipPath="url(#ms-clip-white)"
                  />
                  <path
                    d={areaPath}
                    className="ms-area-black"
                    clipPath="url(#ms-clip-black)"
                  />
                </>
              )}
              {path && (
                <path
                  d={path}
                  className="ms-graph-line"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              {points.map((point) =>
                point && moments.includes(point.id) ? (
                  <circle
                    key={point.id}
                    cx={point.x}
                    cy={point.y}
                    r="4"
                    className="ms-graph-dot"
                  />
                ) : null,
              )}
            </svg>
            {points.map(
              (point) =>
                point && (
                  <button
                    key={point.id}
                    type="button"
                    className="ms-chart-hit"
                    style={{
                      left: `${(point.x / 320) * 100}%`,
                      top: `${(point.y / 124) * 100}%`,
                    }}
                    aria-label={`Review move ${point.index}: ${p.nodes[point.id]?.san || 'start'}`}
                    onClick={() => p.onNavigate(point.id)}
                  />
                ),
            )}
            {!path && (
              <div className="ms-chart-empty">Analysis will appear here</div>
            )}
          </div>
          <div className="ms-chart-axis">
            <span>START</span>
            <span>MOVE {Math.ceil(moves.length / 2)}</span>
          </div>
          {moments.length > 0 && (
            <div className="ms-moments">
              <span>KEY MOMENTS</span>
              <div>
                {moments.map((id) => {
                  const node = p.nodes[id];
                  const parent = node?.parentId
                    ? p.nodes[node.parentId]
                    : undefined;
                  const n = parent?.fen.split(' ')[5] || '';
                  const side = parent?.fen.split(' ')[1];
                  const label = p.review.moves[id]?.label?.toLowerCase() ?? '';
                  const symbol = categorySymbols[label] ?? '!';
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => p.onNavigate(id)}
                    >
                      <i className={label || undefined}>{symbol}</i>
                      <span>
                        {n}
                        {side === 'b' ? '...' : '.'} {node?.san}
                      </span>
                      <ChevronRight size={13} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <section className="ms-section ms-breakdown">
          <div className="ms-section-heading">
            <div>
              <h2>Game breakdown</h2>
            </div>
          </div>
          <div className="ms-table-head">
            <span>MOVE TYPE</span>
            <span>WHITE</span>
            <span>BLACK</span>
          </div>
          {categories.map((category) => {
            const whiteCount = count(category.key, 'w');
            const blackCount = count(category.key, 'b');
            return (
              <div className="ms-table-row" key={category.key}>
                <span>
                  <i className={`ms-symbol ${category.key}`} aria-hidden="true">
                    {category.symbol}
                  </i>
                  {category.label}
                </span>
                <b className={whiteCount === 0 ? 'is-zero' : undefined}>
                  {whiteCount}
                </b>
                <b className={blackCount === 0 ? 'is-zero' : undefined}>
                  {blackCount}
                </b>
              </div>
            );
          })}
        </section>

        {p.analysisError && (
          <p className="ms-status" role="status">
            {p.analysisError}
          </p>
        )}
      </main>

      <div className="ms-sticky">
        <button type="button" onClick={p.onStart}>
          <span>Start review</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
