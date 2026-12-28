import {
  mainline,
  parseGame,
  type MoveNode,
  type MoveTree,
} from '@openchess/core';
import type { LineScore, PositionEval } from '@openchess/engine-uci';
import { decisionBeforeMate } from '@openchess/review-engine';
import {
  db,
  encodeShare,
  type ImportedGame,
  type SharedLine,
} from '@/shared/data';
import { playerColor, type RecentGames } from '@/shared/data/recentGames';
import { demoTree } from '@/shared/lib/demo';
import { readStorageItem } from '@/shared/lib/safeStorage';
import { historyTo } from './exploration';
import type { LinePlayback } from './linePlayback';
import type { Evaluations } from './useAnalysis';

export const demoNodes = mainline(demoTree);
export const demoId = 'openchess-demo';

let reviewSequence = 0;

export function nextReviewSession() {
  return `${performance.timeOrigin}:${++reviewSequence}`;
}

export type ReviewGame = {
  id: string;
  pgn: string;
  source?: ImportedGame['source'];
};

export type ReviewSnapshot = {
  game: ReviewGame;
  tree: MoveTree;
  recordedNodes: typeof demoNodes;
  flipped: boolean;
  evaluations: Evaluations;
  complete: boolean;
  restartAnalysis: boolean;
};

export type ReviewPosition = { session: string; move: string };

export type SavedResumePosition = { id: string; ply: number };

export function safeHistoryReplace(state: unknown, url?: string) {
  try {
    if (url !== undefined) history.replaceState(state, '', url);
    else history.replaceState(state, '');
  } catch {
    /* Ignore WebKit history.replaceState quota or SecurityError. */
  }
}

export function writeReviewPosition(position: ReviewPosition) {
  const previous: ReviewPosition | undefined = history.state?.openChessReview;
  if (previous?.session === position.session && previous.move === position.move)
    return;
  safeHistoryReplace({ ...history.state, openChessReview: position });
}

export function createReviewPositionWriter(initialSession: string) {
  let pending: ReviewPosition | null = null;
  let timer: number | null = null;
  let lastSession = initialSession;
  let recentWriteTimes: number[] = [];

  function cancel() {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
    pending = null;
  }

  function flush(immediate?: ReviewPosition) {
    const target = immediate ?? pending;
    cancel();
    if (!target) return;
    const now = Date.now();
    recentWriteTimes = recentWriteTimes.filter((t) => now - t < 30_000);
    recentWriteTimes.push(now);
    lastSession = target.session;
    writeReviewPosition(target);
  }

  function sync(nextPosition: ReviewPosition) {
    const stored: ReviewPosition | undefined = history.state?.openChessReview;
    if (
      stored?.session === nextPosition.session &&
      stored.move === nextPosition.move
    ) {
      lastSession = nextPosition.session;
      return;
    }
    const now = Date.now();
    recentWriteTimes = recentWriteTimes.filter((t) => now - t < 30_000);
    // Keep normal stepping immediate for Back/Forward; coalesce bursts well under
    // Safari WebKit's 100 history.replaceState calls per 30s quota.
    if (lastSession !== nextPosition.session || recentWriteTimes.length < 60) {
      flush(nextPosition);
      return;
    }
    pending = nextPosition;
    if (timer === null) {
      timer = window.setTimeout(() => {
        timer = null;
        const queued = pending;
        pending = null;
        if (queued) flush(queued);
      }, 350);
    }
  }

  return { cancel, flush, sync };
}

export function readReviewPosition(): SavedResumePosition | null {
  try {
    const value = JSON.parse(readStorageItem('review-position') ?? 'null');
    return typeof value?.id === 'string' && Number.isSafeInteger(value.ply)
      ? value
      : null;
  } catch {
    return null;
  }
}

function isFiniteOrNull(value: unknown): value is number | null {
  return (
    value === null || (typeof value === 'number' && Number.isFinite(value))
  );
}

export function isValidLineScore(value: unknown): value is LineScore {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const entry = value as Record<string, unknown>;
  return (
    isFiniteOrNull(entry.cp) &&
    isFiniteOrNull(entry.mate) &&
    Array.isArray(entry.pv) &&
    entry.pv.every((step) => typeof step === 'string') &&
    typeof entry.depth === 'number' &&
    Number.isFinite(entry.depth)
  );
}

export function sanitizeCachedEvaluations(
  payload: unknown,
): Evaluations | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return null;
  }
  const result: Evaluations = {};
  let count = 0;
  for (const [nodeId, raw] of Object.entries(payload)) {
    if (!isValidLineScore(raw)) continue;
    const rawEval = raw as PositionEval;
    const entry: PositionEval = {
      cp: rawEval.cp,
      mate: rawEval.mate,
      pv: [...rawEval.pv],
      depth: rawEval.depth,
    };
    if (
      rawEval.backend === 'stockfish' ||
      rawEval.backend === 'wasm' ||
      rawEval.backend === 'typescript'
    ) {
      entry.backend = rawEval.backend;
    }
    if (isValidLineScore(rawEval.comparison)) {
      entry.comparison = {
        cp: rawEval.comparison.cp,
        mate: rawEval.comparison.mate,
        pv: [...rawEval.comparison.pv],
        depth: rawEval.comparison.depth,
      };
    }
    if (
      rawEval.candidates &&
      typeof rawEval.candidates === 'object' &&
      !Array.isArray(rawEval.candidates) &&
      isValidLineScore(rawEval.candidates.best) &&
      isValidLineScore(rawEval.candidates.played)
    ) {
      entry.candidates = rawEval.candidates;
    }
    result[nodeId] = entry;
    count += 1;
  }
  return count > 0 ? result : null;
}

export function extractImportedEvaluations(
  entry: ImportedGame | undefined,
  line: readonly MoveNode[],
): Evaluations {
  const imported: Evaluations = {};
  for (const [pos, evaluation] of Object.entries(entry?.evaluations ?? {})) {
    const node = line[Number(pos)];
    if (node) {
      imported[node.id] = {
        cp: evaluation.cp ?? null,
        mate: evaluation.mate ?? null,
        pv: evaluation.pv ?? [],
        depth: 0,
      };
    }
  }
  return imported;
}

export function resolveInitialFlip({
  explicitFlipped,
  shared,
  entry,
  feeds,
}: {
  explicitFlipped?: boolean;
  shared?: SharedLine;
  entry?: ImportedGame;
  feeds: RecentGames['feeds'];
}): boolean {
  if (explicitFlipped !== undefined) return explicitFlipped;
  if (shared?.flipped !== undefined) return shared.flipped;
  if (entry?.source === 'bot' || entry?.source === 'pass-and-play') {
    return entry.source === 'bot' && entry.black === 'You';
  }
  const entryProfile = feeds.find((feed) => feed.source === entry?.source);
  return Boolean(
    entry && playerColor(entry, entryProfile?.username) === 'black',
  );
}

export function persistOpenedGame(
  id: string,
  pgn: string,
  parsed: MoveTree,
  entry?: ImportedGame,
) {
  if (!entry) {
    void db.games
      .put({
        id,
        pgn,
        source: 'paste',
        white: parsed.tags.White ?? 'White',
        black: parsed.tags.Black ?? 'Black',
        result: parsed.tags.Result ?? '*',
        savedAt: Date.now(),
      })
      .catch(() => {});
  } else {
    void db.games.put({ ...entry, savedAt: Date.now() }).catch(() => {});
  }
}

export async function loadCachedReview(
  id: string,
  line: readonly MoveNode[],
): Promise<{ cached: Evaluations; needsReanalysis: boolean } | null> {
  const review = await db.reviews.get(id);
  const cached = review ? sanitizeCachedEvaluations(review.payload) : null;
  if (!cached) return null;
  const mateDecision = decisionBeforeMate(line);
  const decision = line.findIndex((node) => node.id === mateDecision);
  const needsReanalysis =
    decision > 0 && !cached[line[decision - 1].id]?.pv?.length;
  return { cached, needsReanalysis };
}

export function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export async function shareReviewLink({
  gamePgn,
  tree,
  currentId,
  lineReplay,
  flipped,
}: {
  gamePgn: string;
  tree: MoveTree;
  currentId: string;
  lineReplay?: LinePlayback;
  flipped: boolean;
}): Promise<string> {
  try {
    const sharedTree = lineReplay?.exploring ? lineReplay.tree : tree;
    const selected = lineReplay?.exploring
      ? lineReplay.ids[lineReplay.cursor]
      : currentId;
    const path = historyTo(sharedTree, selected);
    const original = mainline(parseGame(gamePgn));
    let ply = 0;
    const origin =
      path.length - (lineReplay?.exploring ? lineReplay.cursor : 0);
    while (ply < origin && original[ply + 1]?.uci === path[ply]) ply++;
    const branch =
      lineReplay?.exploring || ply < path.length
        ? { moves: path.slice(ply), flipped }
        : undefined;
    const url = new URL(location.href);
    url.hash = await encodeShare(gamePgn, ply, branch);
    try {
      if (!navigator.clipboard?.writeText)
        throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(url.href);
      return 'Game link copied.';
    } catch {
      safeHistoryReplace(history.state, url.href);
      return 'Game link is in the address bar.';
    }
  } catch {
    return 'This game could not be copied as a link.';
  }
}
