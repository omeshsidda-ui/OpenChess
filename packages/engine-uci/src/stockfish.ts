import script from 'stockfish/bin/stockfish-19-lite-single.js?url';
import wasm from 'stockfish/bin/stockfish-19-lite-single.wasm?url';
import type { LineScore, PositionEval } from './index';

export function parseInfo(text: string, sign: number) {
  if (!text.startsWith('info depth ') || /upperbound|lowerbound/.test(text))
    return;
  const match = text.match(
    /^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+) .*?pv ((?:[a-h][1-8][a-h][1-8][qrbn]? ?)+)$/,
  );
  if (!match) return;
  const [, depth, rank, unit, raw, moves] = match;
  const score = Number(raw) * sign || 0;
  return {
    rank: Number(rank),
    line: {
      cp: unit === 'cp' ? score : null,
      mate: unit === 'mate' ? score : null,
      pv: moves.trim().split(' '),
      depth: Number(depth),
    },
  };
}

type Request = {
  fen: string;
  position: string;
  roots: string[];
  played?: string;
  recommendation?: string;
  depth: number;
  budget: number;
};

// One instance belongs to one OpenChess worker. The owner serializes positions
// and is terminated (along with its child) when a search is cancelled.
export class Stockfish {
  // The upstream loader accepts the WASM URL in its fragment. Vite hashes
  // each asset independently and the site may live under a static subpath.
  private worker = new Worker(
    script + '#' + encodeURIComponent(new URL(wasm, self.location.href).href),
  );

  private command(
    command: string,
    done: (text: string) => boolean,
    timeout: number,
  ) {
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(Error('Stockfish timed out')),
        timeout,
      );
      this.worker.onerror = (event) => {
        event.preventDefault();
        clearTimeout(timer);
        reject(Error(event.message || 'Stockfish failed'));
      };
      this.worker.onmessage = ({ data }) => {
        if (typeof data === 'string' && done(data)) {
          clearTimeout(timer);
          resolve();
        }
      };
      this.worker.postMessage(command);
    });
  }

  async init() {
    await this.command('uci', (text) => text === 'uciok', 10000);
    this.worker.postMessage('setoption name Hash value 8');
    await this.command('isready', (text) => text === 'readyok', 2000);
  }

  terminate() {
    this.worker.terminate();
  }

  async evaluate(request: Request): Promise<PositionEval> {
    const { fen, position, roots, played, recommendation, depth, budget } =
      request;
    const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
    const search = async (count: number, ms: number, restrict?: string[]) => {
      this.worker.postMessage('setoption name MultiPV value ' + count);
      this.worker.postMessage(position);
      const iterations = new Map<number, LineScore[]>();
      let first: LineScore | undefined;
      const filter = restrict ? ' searchmoves ' + restrict.join(' ') : '';
      await this.command(
        'go depth ' + depth + ' movetime ' + ms + filter,
        (text) => {
          if (text.startsWith('bestmove ')) return true;
          const info = parseInfo(text, sign);
          if (!info || !(restrict ?? roots).includes(info.line.pv[0]))
            return false;
          const { rank, line } = info;
          if (rank === 1) {
            first = line;
            if (count === 1) iterations.set(line.depth, [line]);
          } else if (
            rank === 2 &&
            first?.depth === line.depth &&
            first.pv[0] !== line.pv[0]
          ) {
            iterations.set(line.depth, [first, line]);
          }
          return false;
        },
        ms + 2000,
      );
      return iterations;
    };

    const main = await search(
      played && roots.length > 1 ? 2 : 1,
      played ? Math.ceil(budget * 0.65) : budget,
    );
    const depths = [...main.keys()].reverse();
    const best = main.get(depths[0])?.[0];
    if (!best) throw Error('No Stockfish score');
    if (!played) return best;

    // Score omitted moves from the SAME parent and mate origin. Keep the
    // previous iteration too, so retry can check stability across depths.
    const wanted = new Set([played]);
    if (recommendation && roots.includes(recommendation))
      wanted.add(recommendation);
    const missing = [...wanted].filter((move) =>
      depths
        .slice(0, 2)
        .some((d) => !main.get(d)!.some((line) => line.pv[0] === move)),
    );
    const extra = missing.length
      ? await search(
          missing.length,
          Math.max(1, Math.floor(budget * 0.35)),
          missing,
        )
      : undefined;

    function ranking(d: number) {
      const lines = main.get(d);
      if (!lines) return;
      const find = (move?: string) =>
        lines.find((l) => l.pv[0] === move) ??
        extra?.get(d)?.find((l) => l.pv[0] === move);
      const actual = find(played);
      const reference = find(recommendation);
      if (
        !actual ||
        (recommendation && wanted.has(recommendation) && !reference)
      )
        return;
      return { best: lines[0], runnerUp: lines[1], played: actual, reference };
    }
    for (const d of depths) {
      const current = ranking(d);
      if (!current) continue;
      const previous = ranking(d - 1);
      return {
        ...current.best,
        comparison: current.played,
        candidates: {
          source: 'openchess-local',
          backend: 'stockfish',
          parentFen: fen,
          budgetMs: budget,
          legalMoves: roots.length,
          ...current,
          previous: previous?.runnerUp ? previous : undefined,
        },
      };
    }
    // No common iteration. Never attach a mismatched comparison.
    return best;
  }
}
