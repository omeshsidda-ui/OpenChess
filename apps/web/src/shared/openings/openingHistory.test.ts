import { it, expect } from 'vitest';
import { parseGame, mainline } from '@openchess/core';
import { decisionBeforeMate } from '@openchess/review-engine';
import { traceOpening } from './openings';
import { historyQuery, openingHistory, positionKey } from './openingHistory';
import type { ImportedGame } from '@/shared/data/imports';

it('tracks the actual book boundary independently of the mate exception', () => {
  const nodes = mainline(parseGame('1. f3 e5 2. g4 Qh4# 0-1'));
  const raw = traceOpening(nodes);
  const graded = traceOpening(nodes, decisionBeforeMate(nodes));
  expect(graded.name).toContain('Fool');
  expect(graded.ids.has(nodes[3].id)).toBe(false);
  expect(graded.last).toBe(raw.last);
  expect(graded.departure).toBeUndefined();
  const uncommon = mainline(parseGame('1. e4 a6 2. Ke2 *'));
  expect(traceOpening(uncommon).departure).toBe(uncommon[3].id);
  const noBook = mainline(
    parseGame('[SetUp "1"]\n[FEN "7k/8/PK6/8/8/8/8/8 w - - 0 1"]\n\n1. a7 *'),
  );
  expect(traceOpening(noBook).last).toBe('');
});
it('matches transpositions by position, both colors and only the selected provider', () => {
  const current: ImportedGame = {
    id: 'a',
    source: 'lichess',
    white: 'Lee',
    black: 'Bob',
    result: '1-0',
    pgn: '1. d4 d5 2. Nf3 Nf6 1-0',
  };
  const key = positionKey(mainline(parseGame(current.pgn)).at(-1)!.fen);
  const transposed = {
    ...current,
    id: 'b',
    black: 'lee',
    white: 'Other',
    result: '0-1',
    pgn: '1. Nf3 Nf6 2. d4 d5 0-1',
  };
  const draw = {
    ...current,
    id: 'c',
    result: '1/2-1/2',
    pgn: '1. d4 Nf6 2. Nf3 d5 1/2-1/2',
  };
  const loss = {
    ...current,
    id: 'd',
    result: '0-1',
    pgn: '1. d4 d5 2. Nf3 Nf6 0-1',
  };
  const games: ImportedGame[] = [
    current,
    transposed,
    draw,
    loss,
    { ...draw, id: 'duplicate' },
    {
      ...current,
      id: 'other',
      source: 'chess.com',
      pgn: '1. d4 d5 2. Nf3 Nf6 3. c4 1-0',
    },
    { ...current, id: 'different', pgn: '1. e4 e5 1-0' },
    { ...current, id: 'broken', pgn: 'invalid' },
    { ...current, id: 'unknown', pgn: '1. d4 d5 2. Nf3 Nf6 *', result: '*' },
  ];
  expect(openingHistory(historyQuery(current, games, key, 'Lee'))).toContain(
    '1W, 1D, 1L',
  );
  expect(
    openingHistory(historyQuery(current, [current], key, 'Lee')),
  ).toContain('No other');
});
