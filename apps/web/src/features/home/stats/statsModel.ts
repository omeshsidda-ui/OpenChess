import type {
  RatingPoint,
  StatsPerf,
} from '@/features/play-online/lichessStats';
import type { SpeedIconBucket, UnifiedGameItem } from '../unifiedGames';

export type StatsColorFilter = 'all' | 'white' | 'black';

export type StatsTimeframe = {
  id: '7D' | '30D' | '90D' | '1Y' | 'ALL';
  label: string;
  days: number;
};

export const STATS_TIMEFRAMES: readonly StatsTimeframe[] = [
  { id: '7D', label: '7D', days: 7 },
  { id: '30D', label: '30D', days: 30 },
  { id: '90D', label: '90D', days: 90 },
  { id: '1Y', label: '1Y', days: 365 },
  { id: 'ALL', label: 'ALL', days: 0 },
];

export const DEFAULT_STATS_DAYS = 90;

const DAY_MS = 24 * 60 * 60_000;

const shortDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

const fullDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const highlightDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatShortChartDate(ms: number): string {
  return shortDateFormatter.format(new Date(ms));
}

export function formatFullChartDate(ms: number): string {
  return fullDateFormatter.format(new Date(ms));
}

export function formatHighlightDate(iso?: string): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return highlightDateFormatter.format(new Date(ms));
}

export function filterPointsByDays(
  points: readonly RatingPoint[],
  days: number,
  now: number,
): RatingPoint[] {
  if (!days || days <= 0) return [...points];
  const cutoff = now - days * DAY_MS;
  return points.filter((point) => point.date >= cutoff);
}

/** Pick preferred timeframe when it has points, otherwise fall back to ALL (0). */
export function pickInitialTimeframe(
  points: readonly RatingPoint[],
  now: number,
  preferredDays = DEFAULT_STATS_DAYS,
): number {
  if (!points.length) return preferredDays;
  return filterPointsByDays(points, preferredDays, now).length > 0
    ? preferredDays
    : 0;
}

export function computeRatingDelta(
  points: readonly RatingPoint[],
): number | null {
  if (points.length < 2) return null;
  return points[points.length - 1].rating - points[0].rating;
}

export interface ChartDomain {
  min: number;
  max: number;
  ticks: [number, number, number];
}

export function computeChartDomain(
  points: readonly RatingPoint[],
): ChartDomain {
  if (!points.length) {
    return { min: 0, max: 100, ticks: [0, 50, 100] };
  }
  let lo = points[0].rating;
  let hi = points[0].rating;
  for (let i = 1; i < points.length; i += 1) {
    const r = points[i].rating;
    if (r < lo) lo = r;
    if (r > hi) hi = r;
  }
  const span = hi - lo;
  const step = span <= 120 ? 25 : span <= 400 ? 50 : 100;
  let min = Math.floor(lo / step) * step - step;
  let max = Math.ceil(hi / step) * step + step;
  if (min < 0) min = 0;
  if (max <= min) max = min + step * 2;
  const mid = Math.round((min + max) / 2);
  return { min, max, ticks: [min, mid, max] };
}

export function pickDateTickIndices(length: number): number[] {
  if (length <= 0) return [];
  if (length === 1) return [0];
  if (length === 2) return [0, 1];
  return [0, Math.floor((length - 1) / 2), length - 1];
}

export function formatPct(count: number, total: number): string {
  if (!total || total <= 0) return '0%';
  const raw = (count / total) * 100;
  const rounded = Math.round(raw * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

export interface OutcomeStats {
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winPct: string;
  drawPct: string;
  lossPct: string;
}

export function buildOutcomeStats(
  wins: number,
  draws: number,
  losses: number,
  totalOverride?: number,
): OutcomeStats {
  const safeWins = Math.max(0, Math.round(wins));
  const safeDraws = Math.max(0, Math.round(draws));
  const safeLosses = Math.max(0, Math.round(losses));
  const sum = safeWins + safeDraws + safeLosses;
  const games =
    typeof totalOverride === 'number' && Number.isFinite(totalOverride)
      ? Math.max(sum, Math.round(totalOverride))
      : sum;
  return {
    games,
    wins: safeWins,
    draws: safeDraws,
    losses: safeLosses,
    winPct: formatPct(safeWins, games),
    drawPct: formatPct(safeDraws, games),
    lossPct: formatPct(safeLosses, games),
  };
}

export interface AvgOpponentStats {
  all: number | null;
  win: number | null;
  draw: number | null;
  loss: number | null;
  sampleCount: number;
}

export interface LocalColorSplitResult {
  outcomes: OutcomeStats;
  avgOpponent: AvgOpponentStats;
  sampleCount: number;
}

function perfToSpeedBucket(perf: StatsPerf): SpeedIconBucket | null {
  if (perf === 'puzzle') return null;
  if (perf === 'correspondence') return 'daily';
  return perf;
}

function averageOrNull(sum: number, count: number): number | null {
  return count > 0 ? Math.round(sum / count) : null;
}

/**
 * Compute honest color/outcome/average-opponent breakdowns from synced local games
 * for a given Lichess perf bucket and optional timeframe window.
 */
export function computeLocalColorSplits(
  items: readonly UnifiedGameItem[],
  perf: StatsPerf,
  color: StatsColorFilter,
  days = 0,
  now = Date.now(),
): LocalColorSplitResult {
  const bucket = perfToSpeedBucket(perf);
  if (!bucket) {
    return {
      outcomes: buildOutcomeStats(0, 0, 0, 0),
      avgOpponent: {
        all: null,
        win: null,
        draw: null,
        loss: null,
        sampleCount: 0,
      },
      sampleCount: 0,
    };
  }

  const cutoff = days > 0 ? now - days * DAY_MS : 0;
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let allOppSum = 0;
  let allOppCount = 0;
  let winOppSum = 0;
  let winOppCount = 0;
  let drawOppSum = 0;
  let drawOppCount = 0;
  let lossOppSum = 0;
  let lossOppCount = 0;

  for (const item of items) {
    if (item.source !== 'lichess') continue;
    if (item.speedBucket !== bucket) continue;
    if (cutoff > 0 && (!item.sortTimestamp || item.sortTimestamp < cutoff)) {
      continue;
    }
    if (item.outcomeTone === 'neutral') continue;
    if (color !== 'all' && item.selfColor !== color) continue;

    const opp = Number(item.opponentRating);
    const hasOpp = Number.isFinite(opp) && opp > 0;
    if (hasOpp) {
      allOppSum += opp;
      allOppCount += 1;
    }

    if (item.outcomeTone === 'win') {
      wins += 1;
      if (hasOpp) {
        winOppSum += opp;
        winOppCount += 1;
      }
    } else if (item.outcomeTone === 'draw') {
      draws += 1;
      if (hasOpp) {
        drawOppSum += opp;
        drawOppCount += 1;
      }
    } else if (item.outcomeTone === 'loss') {
      losses += 1;
      if (hasOpp) {
        lossOppSum += opp;
        lossOppCount += 1;
      }
    }
  }

  const outcomes = buildOutcomeStats(wins, draws, losses);
  return {
    outcomes,
    avgOpponent: {
      all: averageOrNull(allOppSum, allOppCount),
      win: averageOrNull(winOppSum, winOppCount),
      draw: averageOrNull(drawOppSum, drawOppCount),
      loss: averageOrNull(lossOppSum, lossOppCount),
      sampleCount: allOppCount,
    },
    sampleCount: outcomes.games,
  };
}
