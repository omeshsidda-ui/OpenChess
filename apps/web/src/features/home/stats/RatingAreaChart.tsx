import { useId, useState } from 'react';
import type { RatingPoint } from '@/features/play-online/lichessStats';
import {
  computeChartDomain,
  formatFullChartDate,
  formatShortChartDate,
  pickDateTickIndices,
} from './statsModel';
import styles from './RatingAreaChart.module.css';

const VB_WIDTH = 390;
const VB_HEIGHT = 188;
const PAD_TOP = 22;
const PAD_BOTTOM = 12;
const PLOT_HEIGHT = VB_HEIGHT - PAD_TOP - PAD_BOTTOM;

export function RatingAreaChart({
  points,
  perfLabel,
  bleed = false,
  emptyLabel,
}: {
  points: readonly RatingPoint[];
  perfLabel: string;
  bleed?: boolean;
  emptyLabel?: string;
}) {
  const gradId = useId().replace(/:/g, '');
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);
  const [isPointerDown, setIsPointerDown] = useState(false);

  if (!points.length) {
    return (
      <div className={`${styles.empty} ${bleed ? styles.bleed : ''}`}>
        <p>
          {emptyLabel ??
            `No ${perfLabel.toLowerCase()} ratings in this period.`}
        </p>
      </div>
    );
  }

  const domain = computeChartDomain(points);
  const first = points[0];
  const last = points[points.length - 1];
  const dateSpan = last.date - first.date;
  const ratingSpan = domain.max - domain.min;

  const getX = (point: RatingPoint) =>
    dateSpan <= 0
      ? VB_WIDTH / 2
      : ((point.date - first.date) / dateSpan) * VB_WIDTH;

  const getY = (rating: number) =>
    PAD_TOP + PLOT_HEIGHT - ((rating - domain.min) / ratingSpan) * PLOT_HEIGHT;

  const coords = points.map((p) => ({
    x: getX(p),
    y: getY(p.rating),
    point: p,
  }));
  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${VB_HEIGHT} L${coords[0].x.toFixed(1)},${VB_HEIGHT} Z`
      : '';

  const activeIdx = Math.min(
    scrubIndex ?? points.length - 1,
    points.length - 1,
  );
  const active = coords[activeIdx];
  const dateTickIndices = pickDateTickIndices(points.length);
  const verticalTicks = dateTickIndices.map((i) => coords[i]);
  const showActiveCallout = scrubIndex !== null;

  function findClosest(clientX: number, target: SVGSVGElement) {
    const rect = target.getBoundingClientRect();
    if (!rect.width) return;
    const normX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const targetX = normX * VB_WIDTH;
    let best = 0;
    let bestDist = Math.abs(coords[0].x - targetX);
    for (let i = 1; i < coords.length; i += 1) {
      const dist = Math.abs(coords[i].x - targetX);
      if (dist < bestDist) {
        best = i;
        bestDist = dist;
      }
    }
    setScrubIndex(best);
  }

  return (
    <div className={`${styles.wrap} ${bleed ? styles.bleed : ''}`}>
      <div className={styles.canvas}>
        {showActiveCallout && (
          <div
            className={styles.tooltip}
            role="status"
            aria-live="polite"
            style={{
              left: `clamp(78px, ${(active.x / VB_WIDTH) * 100}%, calc(100% - 78px))`,
            }}
          >
            <strong>{active.point.rating}</strong>
            <span>{formatFullChartDate(active.point.date)}</span>
          </div>
        )}

        <svg
          className={styles.svg}
          viewBox={`0 0 ${VB_WIDTH} ${VB_HEIGHT}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`${perfLabel} rating history`}
          onPointerDown={(e) => {
            if (points.length < 2) return;
            setIsPointerDown(true);
            findClosest(e.clientX, e.currentTarget);
          }}
          onPointerMove={(e) => {
            if (points.length < 2) return;
            if (e.pointerType === 'touch' && !isPointerDown) return;
            if (e.pointerType === 'mouse' || isPointerDown) {
              findClosest(e.clientX, e.currentTarget);
            }
          }}
          onPointerUp={() => setIsPointerDown(false)}
          onPointerCancel={() => setIsPointerDown(false)}
          onPointerLeave={() => {
            setIsPointerDown(false);
            setScrubIndex(null);
          }}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" className={styles.gradTop} />
              <stop offset="100%" className={styles.gradBottom} />
            </linearGradient>
          </defs>

          {domain.ticks.map((tick) => {
            const y = getY(tick);
            return (
              <line
                key={`h-${tick}`}
                className={styles.gridLine}
                x1={0}
                x2={VB_WIDTH}
                y1={y}
                y2={y}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}

          {verticalTicks.length > 1 &&
            verticalTicks.map((coord, i) => (
              <line
                key={`v-${i}`}
                className={styles.gridLine}
                x1={coord.x}
                x2={coord.x}
                y1={0}
                y2={VB_HEIGHT}
                vectorEffect="non-scaling-stroke"
              />
            ))}

          {areaPath && (
            <path
              className={styles.area}
              d={areaPath}
              fill={`url(#${gradId})`}
            />
          )}

          {coords.length > 1 && (
            <path
              className={styles.line}
              d={linePath}
              vectorEffect="non-scaling-stroke"
            />
          )}

          {showActiveCallout && (
            <line
              className={styles.guideLine}
              x1={active.x}
              x2={active.x}
              y1={0}
              y2={VB_HEIGHT}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {/* Crisp HTML overlays avoid aspect-ratio distortion of dots and labels */}
        <div className={styles.yAxis} aria-hidden="true">
          {[domain.ticks[2], domain.ticks[1], domain.ticks[0]].map(
            (tick, idx) => (
              <span
                key={tick}
                className={`${styles.yLabel} ${idx === 0 ? styles.yLabelTop : ''}`}
                style={{
                  top: `${(getY(tick) / VB_HEIGHT) * 100}%`,
                  opacity:
                    idx === 0 && showActiveCallout && active.x < VB_WIDTH * 0.45
                      ? 0
                      : undefined,
                }}
              >
                {tick}
              </span>
            ),
          )}
        </div>

        {(coords.length === 1 || showActiveCallout) && (
          <span
            className={styles.dot}
            aria-hidden="true"
            style={{
              left: `clamp(7px, ${(active.x / VB_WIDTH) * 100}%, calc(100% - 7px))`,
              top: `${(active.y / VB_HEIGHT) * 100}%`,
            }}
          />
        )}
      </div>

      <div className={styles.xAxis} aria-hidden="true">
        {dateTickIndices.map((idx, pos) => (
          <span
            key={idx}
            className={
              dateTickIndices.length === 1
                ? styles.xCenter
                : pos === 0
                  ? styles.xStart
                  : pos === dateTickIndices.length - 1
                    ? styles.xEnd
                    : styles.xCenter
            }
          >
            {formatShortChartDate(points[idx].date)}
          </span>
        ))}
      </div>

      {points.length > 1 && (
        <input
          className={styles.srScrubber}
          type="range"
          aria-label="Inspect rating by date"
          aria-valuetext={`${active.point.rating} on ${formatFullChartDate(active.point.date)}`}
          min={0}
          max={points.length - 1}
          value={activeIdx}
          onChange={(e) => setScrubIndex(e.currentTarget.valueAsNumber)}
          onBlur={() => setScrubIndex(null)}
        />
      )}
    </div>
  );
}
