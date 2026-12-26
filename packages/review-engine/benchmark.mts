// Run from the workspace root. See BENCHMARK.md.
import { spawn } from 'node:child_process';
import { globSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { defenseGroup } from './src/decision';
import type { LineScore as Score } from '@openchess/engine-uci/types';
import { Chess } from 'chess.js';
import {
  narrate,
  reviewGame,
  type Evaluation,
  type ReviewNode,
} from './src/index';

const games = [
  [
    'Réti–Tartakower, Vienna 1910',
    'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O Nxe4 Qd8+ Kxd8 Bg5+ Kc7 Bd8#',
  ],
  [
    'Morphy–Duke and Count, Paris 1858',
    'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#',
  ],
  [
    'Anderssen–Kieseritzky, London 1851',
    'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#',
  ],
  [
    'Anderssen–Dufresne, Berlin 1852',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#',
  ],
  [
    'Byrne–Fischer, New York 1956',
    'Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#',
  ],
  [
    'Anand–Carlsen, Chennai 2013 game 9',
    'd4 Nf6 c4 e6 Nc3 Bb4 f3 d5 a3 Bxc3+ bxc3 c5 cxd5 exd5 e3 c4 Ne2 Nc6 g4 O-O Bg2 Na5 O-O Nb3 Ra2 b5 Ng3 a5 g5 Ne8 e4 Nxc1 Qxc1 Ra6 e5 Nc7 f4 b4 axb4 axb4 Rxa6 Nxa6 f5 b3 Qf4 Nc7 f6 g6 Qh4 Ne8 Qh6 b2 Rf4 b1=Q+ Nf1 Qe1',
  ],
  [
    'Carlsen–Anand, Sochi 2014 game 6',
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6 c4 Nf6 Nc3 Bb4 Qd3 Nc6 Nxc6 dxc6 Qxd8+ Kxd8 e5 Nd7 Bf4 Bxc3+ bxc3 Kc7 h4 b6 h5 h6 O-O-O Bb7 Rd3 c5 Rg3 Rag8 Bd3 Nf8 Be3 g6 hxg6 Nxg6 Rh5 Bc6 Bc2 Kb7 Rg4 a5 Bd1 Rd8 Bc2 Rdg8 Kd2 a4 Ke2 a3 f3 Rd8 Ke1 Rd7 Bc1 Ra8 Ke2 Ba4 Be4+ Bc6 Bxg6 fxg6 Rxg6 Ba4 Rxe6 Rd1 Bxa3 Ra1 Ke3 Bc2 Re7+',
  ],
];
const depth = Number(process.env.DEPTH ?? 8);
if (!Number.isInteger(depth) || depth < 4) throw Error('Use DEPTH >= 4');
const [binary] = globSync(
  'node_modules/.pnpm/stockfish@19.*/node_modules/stockfish/bin/stockfish-19-lite-single.js',
);
if (!binary) throw Error('Install the workspace dependencies first');
const engine = spawn(process.execPath, [binary], {
  stdio: ['pipe', 'pipe', 'inherit'],
});
const lines = createInterface({ input: engine.stdout })[Symbol.asyncIterator]();
async function command(request: string, until: string) {
  engine.stdin.write(request + '\n');
  const output: string[] = [];
  while (true) {
    const { value, done } = await lines.next();
    if (done) throw Error('Stockfish exited early');
    if (value.startsWith(until)) return output;
    output.push(value);
  }
}
async function search(
  fen: string,
  limit: number,
  count: number,
  restrict: string[] = [],
) {
  const output = await command(
    `setoption name MultiPV value ${count}
position fen ${fen}
go depth ${limit}${restrict.length ? ' searchmoves ' + restrict.join(' ') : ''}`,
    'bestmove',
  );
  const ranks: Score[][] = [];
  for (const line of output) {
    const m = line.match(
      /^info depth (\d+) .*multipv (\d+) score (cp|mate) (-?\d+) nodes .* pv (.*)$/,
    );
    if (!m) continue;
    const [, d, rank, kind, raw, pv] = m;
    (ranks[+d] ??= [])[+rank - 1] = {
      depth: +d,
      cp: null,
      mate: null,
      [kind]: Number(raw) * (fen.split(' ')[1] === 'w' ? 1 : -1),
      pv: pv.split(' '),
    };
  }
  if (!ranks[limit]?.[0]) throw Error('Incomplete search ' + fen);
  return ranks;
}

async function evaluate(
  board: Chess,
  played: string | null | undefined,
  limit = depth,
): Promise<Evaluation> {
  if (board.isGameOver())
    return {
      cp: board.isCheckmate() ? null : 0,
      mate: board.isCheckmate() ? 0 : null,
      depth: 0,
      pv: [],
    };
  const fen = board.fen();
  const ranked = await search(fen, limit, 2);
  const best = ranked[limit][0];
  if (!played || board.moves().length === 1) return best;
  const lookup = (d: number) => ranked[d].find((l) => l.pv[0] === played);
  const extra =
    lookup(limit) && lookup(limit - 1)
      ? undefined
      : await search(fen, limit, 1, [played]);
  const pass = (d: number) => ({
    best: ranked[d][0],
    runnerUp: ranked[d][1],
    played: lookup(d) ?? extra![d][0],
  });
  const candidates: NonNullable<Evaluation['candidates']> = {
    source: 'openchess-local',
    parentFen: fen,
    budgetMs: 0,
    legalMoves: board.moves().length,
    ...pass(limit),
    previous: pass(limit - 1),
    ...(!ranked[limit][1].mate ||
    Math.sign(ranked[limit][1].mate!) !== (board.turn() === 'w' ? 1 : -1)
      ? { alternativeMate: null }
      : {}),
  };
  // Recheck tactical discontinuities with the hash warmed by the played search.
  // Always compare complete passes from the same root and depth.
  if (
    limit === depth &&
    (best.mate ||
      candidates.played.mate ||
      Math.abs((best.cp ?? 0) - (candidates.played.cp ?? 0)) >= 110 ||
      new Chess(fen).move(played).san.endsWith('+'))
  ) {
    return evaluate(board, played, depth + 5);
  }
  if (best.pv[0] === played) {
    const child = new Chess(fen);
    child.move(played);
    const replies = child.moves({ verbose: true });
    if (replies.some((m) => m.captured && m.captured !== 'p')) {
      const groups = new Map<string, string[]>();
      for (const move of replies) {
        const key = defenseGroup(move);
        const group = groups.get(key) ?? [];
        group.push(move.lan);
        groups.set(key, group);
      }
      const audit: Score[] = [];
      for (const group of groups.values()) {
        const reply = (await search(child.fen(), 3, 1, group))[3][0];
        const mate = reply.mate;
        audit.push({
          ...reply,
          depth: 4,
          pv: [played, ...reply.pv],
          mate:
            mate && Math.sign(mate) === (board.turn() === 'w' ? 1 : -1)
              ? mate + Math.sign(mate)
              : mate,
        });
      }
      candidates.defenses = { count: replies.length, lines: audit };
    }
  }
  return { ...best, comparison: candidates.played, candidates };
}

try {
  await command('uci', 'uciok');
  console.log(
    'Stockfish 19 Lite · MultiPV 2 · base depth ' +
      depth +
      ' · tactical depth ' +
      (depth + 5),
  );
  const counts = new Map<string, number>();
  for (const [name, moves] of games) {
    const board = new Chess();
    const nodes: ReviewNode[] = [
      { id: '0', fen: board.fen(), uci: null, san: null },
    ];
    for (const san of moves.split(' ')) {
      const move = board.move(san);
      nodes.push({
        id: String(nodes.length),
        fen: board.fen(),
        uci: move.lan,
        san: move.san,
      });
    }
    console.log('\n' + name);
    await command('ucinewgame\nisready', 'readyok');
    const scores: Record<string, Evaluation> = {};
    for (const [i, node] of nodes.entries())
      scores[node.id] = await evaluate(
        new Chess(node.fen),
        nodes[i + 1]?.uci ?? undefined,
      );
    if (process.env.TRACE)
      for (const [i, n] of nodes.entries())
        if (n.san)
          console.error(
            name.split('–')[0],
            i,
            n.san,
            JSON.stringify(scores[i - 1]),
          );
    const report = narrate(nodes, reviewGame(nodes, scores, new Set(), {}), {});
    for (const { id, san } of nodes.slice(1)) {
      const { label, coach, loss } = report.moves[id];
      counts.set(label, (counts.get(label) ?? 0) + 1);
      console.log(
        `${Math.ceil(+id / 2)}${+id % 2 ? '.' : '...'}${san}  ${label} (${loss})  ${coach}`,
      );
    }
  }
  console.log(Object.fromEntries(counts));
} finally {
  engine.kill();
}
