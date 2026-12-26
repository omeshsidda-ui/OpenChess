/** A score from White's perspective. PV moves use UCI coordinate notation. */
export type LineScore = {
  cp: number | null;
  mate: number | null;
  pv: string[];
  depth: number;
};
/** One completed local iteration, independent of any provider score. */
export type CandidateEvidence = {
  source: 'openchess-local';
  parentFen?: string;
  backend?: 'stockfish' | 'wasm' | 'typescript';
  budgetMs: number;
  legalMoves: number;
  best: LineScore;
  played: LineScore;
  reference?: LineScore;
  runnerUp?: LineScore;
  previous?: {
    best: LineScore;
    played: LineScore;
    reference?: LineScore;
    runnerUp: LineScore;
  };
  /** UCI of another proven mate, null for a completed probe without a hit. */
  alternativeMate?: string | null;
  /** Independent Stockfish lines from the played position and after a
   * specific legal acceptance. Both retain their own depth and mate origin. */
  verification?: { defense: LineScore; reply: string; accepted: LineScore };
  defenses?: { count: number; lines: LineScore[] };
};
export type PositionEval = LineScore & {
  backend?: CandidateEvidence['backend'];
  /** Score of the played move at the same completed root depth. */
  comparison?: LineScore;
  candidates?: CandidateEvidence;
};
export type EvaluateOptions = {
  compareMove?: string;
  /** Retry target to score alongside compareMove, even outside the top two. */
  recommendation?: string;
  depth?: number;
  budgetMs?: number;
  signal?: AbortSignal;
  moves?: readonly string[];
  startFen?: string;
  skillLevel?: number;
  elo?: number;
};

/** Run independent searches in dedicated workers so the UI stays responsive. */
export function createEngine(): {
  evaluate(fen: string, options?: EvaluateOptions): Promise<PositionEval>;
  dispose(): void;
} {
  const active = new Map<Worker, (error: Error) => void>();
  let idle: Worker | undefined;
  let disposed = false;
  return {
    evaluate(fen, options = {}) {
      if (disposed)
        return Promise.reject(new Error('Engine has been disposed'));
      if (options.signal?.aborted)
        return Promise.reject(new DOMException('Search aborted', 'AbortError'));
      return new Promise((resolve, reject) => {
        let worker: Worker;
        try {
          worker =
            idle ??
            new Worker(new URL('./worker.ts', import.meta.url), {
              type: 'module',
            });
          idle = undefined;
        } catch (error) {
          reject(error);
          return;
        }
        const cleanup = (reuse: boolean) => {
          active.delete(worker);
          options.signal?.removeEventListener('abort', abort);
          worker.onmessage = null;
          worker.onerror = null;
          worker.onmessageerror = null;
          if (reuse && !disposed && !idle) idle = worker;
          else worker.terminate();
        };
        const fail = (error: Error) => {
          cleanup(false);
          reject(error);
        };
        const abort = () =>
          fail(new DOMException('Search aborted', 'AbortError'));
        active.set(worker, fail);
        options.signal?.addEventListener('abort', abort, { once: true });
        worker.onmessage = (
          event: MessageEvent<{ result?: PositionEval; error?: string }>,
        ) => {
          if (event.data.error) fail(new Error(event.data.error));
          else if (event.data.result) {
            cleanup(true);
            resolve(event.data.result);
          }
        };
        worker.onerror = (event) =>
          fail(new Error(event.message || 'Engine worker failed'));
        worker.onmessageerror = () =>
          fail(new Error('Engine worker message could not be read'));
        try {
          worker.postMessage({
            fen,
            depth: options.depth,
            compareMove: options.compareMove,
            recommendation: options.recommendation,
            budgetMs: options.budgetMs,
            moves: options.moves,
            startFen: options.startFen,
            skillLevel: options.skillLevel,
            elo: options.elo,
          });
        } catch (error) {
          fail(error instanceof Error ? error : new Error(String(error)));
        }
      });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      idle?.terminate();
      idle = undefined;
      for (const fail of [...active.values()])
        fail(new Error('Engine has been disposed'));
    },
  };
}
