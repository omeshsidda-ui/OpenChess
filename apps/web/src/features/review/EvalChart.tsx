import React from 'react';
import type { MoveNode, ReviewData } from './ReviewWorkspace';
import { getMoveLabelMeta } from './moveLabels';
import './eval-chart.css';

type ChartPoint = {
  id: string;
  x: number;
  y: number;
  index: number;
};

type EvalChartProps = {
  mainline: readonly string[];
  nodes: Readonly<Record<string, MoveNode>>;
  evaluations?: Readonly<
    Record<string, { cp: number | null; mate: number | null }>
  >;
  review: ReviewData;
  currentId?: string;
  moments?: readonly string[];
  onSelect: (id: string) => void;
  inert?: boolean;
  variant?: 'mobile' | 'desktop';
  emptyText?: string;
};

export function EvalChart({
  mainline,
  nodes,
  evaluations,
  review,
  currentId,
  moments = [],
  onSelect,
  inert = false,
  variant = 'mobile',
  emptyText = 'Analysis will appear here',
}: EvalChartProps) {
  const points: (ChartPoint | null)[] = mainline.map((id, i) => {
    const node = nodes[id];
    const e = evaluations?.[id];
    if (!node || !e || (e.cp == null && e.mate == null)) return null;
    const value =
      e.mate != null
        ? e.mate > 0 || (e.mate === 0 && node.fen.split(' ')[1] === 'b')
          ? 3
          : -3
        : Math.max(-3, Math.min(3, (e.cp ?? 0) / 100));
    return {
      id,
      x: (i / Math.max(1, mainline.length - 1)) * 320,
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
    if (!chart || !event.detail) return onSelect(point.id);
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
    onSelect(closest.id);
  }

  const areaPaths: string[] = [];
  const linePaths: string[] = [];
  let segment: ChartPoint[] = [];
  const flushSegment = () => {
    if (segment.length >= 1) {
      const first = segment[0];
      const last = segment[segment.length - 1];
      const segmentLine = segment
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x},${pt.y}`)
        .join(' ');
      linePaths.push(
        segment.length === 1
          ? `M${first.x},${first.y} L${first.x + 0.1},${first.y}`
          : segmentLine,
      );
      if (segment.length >= 2) {
        areaPaths.push(`${segmentLine} L${last.x},80 L${first.x},80 Z`);
      }
    }
    segment = [];
  };
  for (const point of points) {
    if (point) segment.push(point);
    else flushSegment();
  }
  flushSegment();
  const areaPath = areaPaths.join(' ');
  const linePath = linePaths.join(' ');
  const hasAnyPoint = points.some(Boolean);
  const currentPoint = currentId
    ? points.find((point) => point?.id === currentId)
    : undefined;

  const notation = (id: string) => {
    const node = nodes[id];
    const parent = node?.parentId ? nodes[node.parentId] : undefined;
    const fen = parent?.fen.split(' ');
    return `${fen?.[5] ?? ''}${fen?.[1] === 'b' ? '...' : '.'} ${node?.san ?? ''}`;
  };

  const chartBody = (
    <>
      <svg
        viewBox="0 0 320 80"
        preserveAspectRatio="none"
        aria-label={
          variant === 'desktop'
            ? 'Game evaluation graph'
            : 'Game evaluation chart'
        }
        role="img"
      >
        {areaPath && <path d={areaPath} fill="#faf9f6" />}
        {!areaPath && linePath && (
          <path d={linePath} fill="none" stroke="#faf9f6" strokeWidth="2" />
        )}
        <line
          x1="0"
          y1="40"
          x2="320"
          y2="40"
          stroke="#999793"
          strokeWidth="1"
        />
        {currentPoint && (
          <line
            x1={currentPoint.x}
            x2={currentPoint.x}
            y1="4"
            y2="76"
            stroke="#999793"
            strokeDasharray="3 3"
            strokeWidth="1.2"
          />
        )}
      </svg>
      {points.map((point) => {
        if (!point) return null;
        const meta = getMoveLabelMeta(review.moves[point.id]?.label);
        const grade = meta?.key;
        const isCurrent = variant === 'desktop' && point.id === currentId;
        const marked =
          moments.includes(point.id) || Boolean(meta?.chartMarked) || isCurrent;
        return (
          <button
            key={point.id}
            type="button"
            className={`ms-chart-hit ${grade ?? ''} ${marked ? 'marked' : ''} ${isCurrent ? 'current' : ''}`}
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
      {!hasAnyPoint && <div className="ms-chart-empty">{emptyText}</div>}
    </>
  );

  if (variant === 'desktop') {
    return (
      <div className="desktop-chart oc-chart" inert={inert}>
        <div className="graph">
          <div className="ms-chart">{chartBody}</div>
        </div>
      </div>
    );
  }

  return <div className="ms-chart">{chartBody}</div>;
}
