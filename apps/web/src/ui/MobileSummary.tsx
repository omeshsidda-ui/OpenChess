import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  MoreHorizontal,
  Sparkles,
} from 'lucide-react';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';
import './mobile-summary.css';

type MobileSummaryProps = ReviewWorkspaceProps & {
  onBack: () => void;
  onStart: () => void;
  onMore: () => void;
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

export function MobileSummary(p: MobileSummaryProps) {
  const moves = p.mainline
    .slice(1)
    .map((id) => p.nodes[id])
    .filter(Boolean);
  const points = p.mainline.map((id, i) => {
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
    .join(' ');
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
  return (
    <div className={`mobile-summary ${p.theme}`}>
      <header className="ms-header">
        <button onClick={p.onBack} aria-label="Go back">
          <ArrowLeft size={21} />
        </button>
        <div>
          <span>OPENCHESS</span>
          <strong>Game summary</strong>
        </div>
        <button onClick={p.onMore} aria-label="More options">
          <MoreHorizontal size={23} />
        </button>
      </header>
      <main className="ms-content">
        <div className="ms-intro">
          <h1>
            {p.white} <span>vs</span> {p.black}
          </h1>
          <p>{p.opening || 'Opening not identified'}</p>
        </div>
        <section className="ms-section ms-evaluation">
          <div className="ms-section-heading">
            <div>
              <h2>Evaluation</h2>
            </div>
          </div>
          <div className="ms-chart-labels">
            <span>WHITE +3</span>
          </div>
          <div className="ms-chart">
            <svg
              viewBox="0 0 320 124"
              preserveAspectRatio="none"
              aria-label="Game evaluation chart"
              role="img"
            >
              <defs>
                <linearGradient id="ms-chart-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#a1dfb5" stopOpacity=".28" />
                  <stop offset="1" stopColor="#a1dfb5" stopOpacity="0" />
                </linearGradient>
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
                  return (
                    <button key={id} onClick={() => p.onNavigate(id)}>
                      <i>
                        {p.review.moves[id]?.label === 'blunder'
                          ? '??'
                          : p.review.moves[id]?.label === 'mistake'
                            ? '?'
                            : '!'}
                      </i>
                      {n}
                      {side === 'b' ? '...' : '.'} {node?.san}
                      <ChevronRight size={13} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
        <section className="ms-section ms-players">
          <div className="ms-section-heading">
            <div>
              <h2>Accuracy</h2>
            </div>
            <span className="ms-hint">Higher is better</span>
          </div>
          <div className="ms-player-grid">
            <div>
              <span className="ms-piece white-piece">♔</span>
              <span>
                <small>WHITE</small>
                <strong>{p.white || 'White'}</strong>
              </span>
              <b>{accuracy(p.review.accuracy.white)}</b>
            </div>
            <div>
              <span className="ms-piece black-piece">♚</span>
              <span>
                <small>BLACK</small>
                <strong>{p.black || 'Black'}</strong>
              </span>
              <b>{accuracy(p.review.accuracy.black)}</b>
            </div>
          </div>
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
          {categories.map((category) => (
            <div className="ms-table-row" key={category.key}>
              <span>
                <i className={`ms-symbol ${category.key}`}>{category.symbol}</i>
                {category.label}
              </span>
              <b>{count(category.key, 'w')}</b>
              <b>{count(category.key, 'b')}</b>
            </div>
          ))}
        </section>
        {p.analysisStatus && p.analysisStatus !== 'idle' && (
          <p className="ms-status" role="status">
            {p.analysisError ||
              `${p.analysisStatus}${p.analysisProgress != null ? ` · ${Math.round(p.analysisProgress * 100)}%` : ''}`}
          </p>
        )}
      </main>
      <div className="ms-sticky">
        <button onClick={p.onStart}>
          <Sparkles size={18} />
          <span>Start review</span>
          <ArrowRight size={19} />
        </button>
      </div>
    </div>
  );
}
