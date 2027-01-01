import { describe, expect, it } from 'vitest';
import type { ImportedGame } from '@/shared/data';
import type { UnifiedGameItem } from '../unifiedGames';
import {
  buildOutcomeStats,
  computeChartDomain,
  computeLocalColorSplits,
  computeRatingDelta,
  filterPointsByDays,
  formatHighlightDate,
  formatPct,
  pickDateTickIndices,
  pickInitialTimeframe,
} from './statsModel';

function makeGameItem(overrides: Partial<UnifiedGameItem>): UnifiedGameItem {
  const game: ImportedGame = {
    id: overrides.key ?? 'g1',
    source: 'lichess',
    pgn: '',
    white: 'Alice',
    black: 'Bob',
    result: '1-0',
  };
  return {
    key: 'g1',
    game,
    isSaved: false,
    source: 'lichess',
    sourceLabel: 'Lichess',
    selfColor: 'white',
    opponent: 'Bob',
    opponentRating: '1500',
    outcomeLabel: 'Win',
    outcomeTone: 'win',
    timeControlLabel: '10 min',
    compactTimeControl: '10m',
    isFast: false,
    speedBucket: 'rapid',
    dateLabel: 'Dec 1',
    shortDateLabel: 'Dec 1',
    sortTimestamp: Date.UTC(2026, 11, 1),
    ...overrides,
  };
}

describe('statsModel', () => {
  const now = Date.UTC(2026, 11, 26);

  it('filters rating points by timeframe and falls back to ALL when preferred window is empty', () => {
    const oldPoints = [
      { date: Date.UTC(2025, 0, 1), rating: 1400 },
      { date: Date.UTC(2025, 1, 1), rating: 1450 },
    ];
    expect(filterPointsByDays(oldPoints, 90, now)).toEqual([]);
    expect(filterPointsByDays(oldPoints, 0, now)).toHaveLength(2);
    expect(pickInitialTimeframe(oldPoints, now, 90)).toBe(0);

    const recentPoints = [{ date: Date.UTC(2026, 11, 20), rating: 1510 }];
    expect(pickInitialTimeframe(recentPoints, now, 90)).toBe(90);
  });

  it('computes rating delta and chart domain safely for 0, 1, and flat series', () => {
    expect(computeRatingDelta([])).toBeNull();
    expect(computeRatingDelta([{ date: 1, rating: 700 }])).toBeNull();
    expect(
      computeRatingDelta([
        { date: 1, rating: 670 },
        { date: 2, rating: 767 },
      ]),
    ).toBe(97);

    expect(computeChartDomain([])).toEqual({
      min: 0,
      max: 100,
      ticks: [0, 50, 100],
    });
    const single = computeChartDomain([{ date: 1, rating: 800 }]);
    expect(single.max).toBeGreaterThan(800);
    expect(single.min).toBeLessThan(800);

    const flat = computeChartDomain([
      { date: 1, rating: 1500 },
      { date: 2, rating: 1500 },
    ]);
    expect(flat.max).toBeGreaterThan(flat.min);
  });

  it('picks readable X-axis ticks and formats percentages and dates', () => {
    expect(pickDateTickIndices(0)).toEqual([]);
    expect(pickDateTickIndices(1)).toEqual([0]);
    expect(pickDateTickIndices(2)).toEqual([0, 1]);
    expect(pickDateTickIndices(5)).toEqual([0, 2, 4]);

    expect(formatPct(13, 22)).toBe('59.1%');
    expect(formatPct(0, 22)).toBe('0%');
    expect(formatPct(1, 0)).toBe('0%');
    expect(formatHighlightDate('2026-11-20T19:10:52.073Z')).toBe(
      '20 November 2026',
    );
    expect(formatHighlightDate('invalid')).toBeNull();

    expect(buildOutcomeStats(13, 0, 9)).toEqual({
      games: 22,
      wins: 13,
      draws: 0,
      losses: 9,
      winPct: '59.1%',
      drawPct: '0%',
      lossPct: '40.9%',
    });
  });

  it('computes honest local color and average-opponent splits from synced Lichess games', () => {
    const games: UnifiedGameItem[] = [
      makeGameItem({
        key: '1',
        selfColor: 'white',
        outcomeTone: 'win',
        opponentRating: '1600',
        speedBucket: 'rapid',
      }),
      makeGameItem({
        key: '2',
        selfColor: 'white',
        outcomeTone: 'loss',
        opponentRating: '1700',
        speedBucket: 'rapid',
      }),
      makeGameItem({
        key: '3',
        selfColor: 'black',
        outcomeTone: 'draw',
        opponentRating: '1550',
        speedBucket: 'rapid',
      }),
      makeGameItem({
        key: '4',
        selfColor: 'black',
        outcomeTone: 'win',
        opponentRating: '1400',
        speedBucket: 'blitz',
      }),
      makeGameItem({
        key: '5',
        source: 'bot',
        selfColor: 'white',
        outcomeTone: 'win',
        opponentRating: '800',
        speedBucket: 'bot',
      }),
    ];

    const white = computeLocalColorSplits(games, 'rapid', 'white', 0, now);
    expect(white.outcomes).toEqual({
      games: 2,
      wins: 1,
      draws: 0,
      losses: 1,
      winPct: '50%',
      drawPct: '0%',
      lossPct: '50%',
    });
    expect(white.avgOpponent).toEqual({
      all: 1650,
      win: 1600,
      draw: null,
      loss: 1700,
      sampleCount: 2,
    });

    const allRapid = computeLocalColorSplits(games, 'rapid', 'all', 0, now);
    expect(allRapid.sampleCount).toBe(3);
    expect(allRapid.avgOpponent.all).toBe(1617);
    expect(allRapid.avgOpponent.draw).toBe(1550);

    const puzzle = computeLocalColorSplits(games, 'puzzle', 'all', 0, now);
    expect(puzzle.sampleCount).toBe(0);
  });
});
