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
