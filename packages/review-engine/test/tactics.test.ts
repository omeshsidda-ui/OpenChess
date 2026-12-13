import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { reviewGame } from '../src';
import { moveIdea, replayLine } from '../src/coaching';
import { tacticalIdea } from '../src/tactics';

function idea(fen: string, ...moves: string[]) {
  const line = replayLine(fen, moves, new Chess(fen).turn());
  expect(line?.events.length).toBe(moves.length);
  return tacticalIdea(line!);
}

describe('board evidence for tactical lessons', () => {
  it('identifies an absolute pin and rejects two shields or the wrong slider', () => {
    expect(idea('4k3/4n3/8/8/8/8/8/R6K w - - 0 1', 'a1e1')).toContain(
      'pins the knight on e7 to the king on e8',
    );
    expect(idea('4k3/4n3/4p3/8/8/8/8/R6K w - - 0 1', 'a1e1')).toBeUndefined();
    expect(idea('4k3/4n3/8/8/8/8/3B4/7K w - - 0 1', 'd2e1')).toBeUndefined();
  });

  it('distinguishes discovered check from double check and a blocked file', () => {
    const fen = '4k3/8/8/8/8/8/4B3/4R2K w - - 0 1';
    expect(idea(fen, 'e2f3')).toContain('discovered check from the rook on e1');
    expect(idea(fen, 'e2b5')).toContain('Double check');
    expect(idea('4k3/8/4p3/8/8/8/4B3/4R2K w - - 0 1', 'e2f3')).toBeUndefined();
  });

  it('requires a newly opened line to the original target for a discovered attack', () => {
    const fen = '4q1k1/7p/8/8/8/8/4B3/4R2K w - - 0 1';
    expect(idea(fen, 'e2f3', 'h7h6', 'e1e8')).toContain(
      'uncovers an attack by the rook on e1',
    );
    expect(
      idea(fen.replace('4B3', '6B1'), 'g2f3', 'h7h6', 'e1e8'),
    ).toBeUndefined();
  });

  it('requires a demonstrated skewer, not an unrelated capture after check', () => {
    const fen = '4q3/8/8/4k3/8/8/8/R6K w - - 0 1';
    expect(idea(fen, 'a1e1', 'e5d5', 'e1e8')).toContain(
      'skewers the king and queen on e8',
    );
    expect(idea(fen, 'a1e1')).toBeUndefined();
    expect(
      idea('8/8/8/4k3/8/8/8/R4n1K w - - 0 1', 'a1e1', 'e5d5', 'e1f1'),
    ).toContain('forks');
  });

  it('does not treat an absolutely pinned knight as a fork', () => {
    const fen = 'k3r3/8/8/8/8/2r3r1/8/2N1KB2 w - - 0 1';
    expect(idea(fen, 'c1e2')).toBeUndefined();
    expect(idea(fen.replace('k3r3', 'k7'), 'c1e2')).toContain(
      'forks the rook on c3 and the rook on g3',
    );
  });

  it('distinguishes mate and stalemate', () => {
    const fen = '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1';
    expect(idea(fen, 'f7g7')).toContain('checkmate');
    expect(idea(fen, 'f7e6')).toContain('stalemate');
  });

  it('uses the completed best line and abstains on a corrupt suffix or the wrong board', () => {
    const fen = '6k1/8/8/8/8/8/4n3/5K1R b - - 0 1';
    const board = new Chess(fen);
    const move = board.move('e2g3');
    const nodes = [
      { id: '0', fen, uci: null, san: null },
      { id: '1', fen: board.fen(), uci: move.lan, san: move.san },
    ];
    const result = (pv: string[]) =>
      reviewGame(
        nodes,
        {
          '0': { cp: -200, mate: null, pv, depth: 4 },
          '1': { cp: -200, mate: null, pv: [], depth: 4 },
        },
        new Set(),
        {},
      ).moves['1'];
    expect(result(['e2g3']).coach).toContain('forks');
    expect(result(['e2g3', 'a1a1']).coach).not.toContain('forks');
    nodes[1].fen = fen;
    expect(result(['e2g3']).coach).not.toContain('forks');
  });
});

it('withholds a defensive claim when the new defender cannot legally recapture', () => {
  const idea = (rank: string) => {
    const fen = rank + '/8/8/8/8/1p2R3/2B5/4K3 w - - 0 1';
    const line = replayLine(fen, ['e3e2'], 'w')!;
    expect(line.firstBoard.attackers('c2', 'w')).toContain('e2');
    return moveIdea(line, 'Middlegame');
  };
  expect(idea('k7')).toContain('covers the bishop on c2');
  expect(idea('3kr3')).toBeUndefined();
});
