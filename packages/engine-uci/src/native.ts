import type { SearchLine } from './root';
import binary from '../wasm/search.wasm?inline&url';

type Kernel = {
  reset(): void;
  clear(side: number, rights: number, ep: number, clock: number): void;
  place(square: number, piece: number): void;
  remember(): void;
  branch(move: number, depth: number, beta: number): number;
  line(index: number): number;
  perft(depth: number): number;
};

const pieces = ' pnbrqk';
function index(square: string) {
  return square.charCodeAt(0) - 97 + 16 * (Number(square[1]) - 1);
}
function square(i: number) {
  return String.fromCharCode(97 + (i & 7)) + ((i >> 4) + 1);
}

// Only normalized FENs from chess.js cross this boundary.
function load(kernel: Kernel, fen: string) {
  const [board, turn, castle, ep, clock] = fen.split(' ');
  const rights = [...'KQkq'].reduce(
    (mask, c, i) => (castle.includes(c) ? mask | (1 << i) : mask),
    0,
  );
  kernel.clear(
    turn === 'w' ? 1 : -1,
    rights,
    ep === '-' ? -1 : index(ep),
    Number(clock),
  );
  let i = 112;
  for (const c of board) {
    if (c === '/') i -= 24;
    else if (Number(c)) i += Number(c);
    else
      kernel.place(
        i++,
        pieces.indexOf(c.toLowerCase()) * (c === c.toLowerCase() ? -1 : 1),
      );
  }
}

export function createSearch(expired: () => boolean) {
  const bytes = Uint8Array.from(atob(binary.split(',')[1]), (c) =>
    c.charCodeAt(0),
  );
  const kernel = new WebAssembly.Instance(new WebAssembly.Module(bytes), {
    env: { poll: () => Number(expired()) },
  }).exports as unknown as Kernel;
  return {
    prepare(fen: string, history: readonly string[]) {
      kernel.reset();
      for (const prior of history.slice(-100)) {
        load(kernel, prior);
        kernel.remember();
      }
      load(kernel, fen);
    },
    perft: kernel.perft,
    search(uci: string, depth: number, beta: number): SearchLine | undefined {
      const move =
        index(uci) |
        (index(uci.slice(2)) << 7) |
        ((uci[4] ? pieces.indexOf(uci[4]) : 0) << 14);
      const score = kernel.branch(move, depth, Math.min(100000, beta));
      if (score > 100000) return;
      const pv: string[] = [];
      for (let m = kernel.line(0); m; m = kernel.line(pv.length)) {
        pv.push(
          square(m & 127) +
            square((m >> 7) & 127) +
            (m >> 14 ? pieces[m >> 14] : ''),
        );
      }
      return { score, pv };
    },
  };
}
