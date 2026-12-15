import { readReviewStrength, reviewBudgets } from './reviewStrength';
import { useEffect, useRef, useState } from 'react';
import type { MoveNode } from '@openchess/core';
import { createEngine, type PositionEval } from '@openchess/engine-uci';
import { reviewGame, refinementRoots } from '@openchess/review-engine';
import { fetchCloudEvaluation } from './data/cloud-eval';
import {
  isOnlineGameActive,
  subscribeOnlineGameLock,
  useOnlineGameActive,
} from './lichess/onlineGameLock';

export type Evaluations = Record<string, PositionEval>;
export type AnalysisStatus =
  'idle' | 'sweeping' | 'refining' | 'complete' | 'error';

/** Keep a provider or deeper sweep score independent of a local ranking.
 * Only a replacement of the whole evaluation may install a paired score. */
export function mergeEvaluation(
  previous: PositionEval | undefined,
  result: PositionEval,
  local: boolean,
): PositionEval {
  if (!previous || (previous.cp === null && previous.mate === null))
    return result;
  if (local && (previous.depth <= result.depth || !previous.pv.length))
    return result;
  const supplement = !previous.pv.length && result.pv.length;
  const candidates = result.candidates;
  if (!supplement && !candidates) return previous;
  return {
    ...previous,
    ...(supplement ? { pv: result.pv } : {}),
    ...(candidates ? { candidates } : {}),
  };
}

export function useAnalysis(
  initial: Evaluations,
  options?: { onlineGameActive?: boolean },
) {
  const [evaluations, setEvaluations] = useState(initial);
  const [status, setStatus] = useState<AnalysisStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const operation = useRef<AbortController | null>(null);
  const globalLocked = useOnlineGameActive();
  const locked = Boolean(options?.onlineGameActive || globalLocked);

  useEffect(() => () => operation.current?.abort(), []);

  useEffect(() => {
    const enforceLock = () => {
      if (options?.onlineGameActive || isOnlineGameActive()) {
        operation.current?.abort();
        operation.current = null;
        setStatus((prev) =>
          prev === 'sweeping' || prev === 'refining' ? 'idle' : prev,
        );
      }
    };
    enforceLock();
    return subscribeOnlineGameLock(enforceLock);
  }, [options?.onlineGameActive]);

  function reset(next: Evaluations = {}) {
    operation.current?.abort();
    operation.current = null;
    setEvaluations(next);
    setStatus('idle');
    setProgress(0);
    setError('');
  }

  function restore(next: Evaluations) {
    if (operation.current && !operation.current.signal.aborted) return;
    setEvaluations(next);
    setStatus('complete');
    setProgress(1);
  }

  function cancel() {
    operation.current?.abort();
    setStatus('idle');
  }

  async function start(
    nodes: readonly MoveNode[],
    book: ReadonlySet<string>,
    selectedId: string,
    onComplete: (results: Evaluations) => void,
    force = false,
    useCloud = false,
  ) {
    operation.current?.abort();
    if (options?.onlineGameActive || isOnlineGameActive()) {
      operation.current = null;
      setStatus('idle');
      return;
    }
    const controller = new AbortController();
    operation.current = controller;
    const { signal } = controller;
    const budget = reviewBudgets[readReviewStrength()];
    setStatus('sweeping');
    setProgress(0);
    setError('');

    let engine: ReturnType<typeof createEngine> | undefined;
    const results = force ? {} : { ...evaluations };
    if (force) setEvaluations({});
    const index = Math.max(
      0,
      nodes.findIndex((node) => node.id === selectedId),
    );
    const local = new Set<string>();
    const required = nodes
      .map((node, position) => ({ node, position }))
      .filter(
        ({ node, position }) =>
          (position > 0 && !book.has(node.id)) ||
          position === nodes.length - 1 ||
          Boolean(nodes[position + 1] && !book.has(nodes[position + 1].id)),
      )
      .filter(({ node }) => {
        const result = results[node.id];
        return !result || (result.cp === null && result.mate === null);
      })
      .sort(
        (a, b) => Math.abs(a.position - index) - Math.abs(b.position - index),
      );

    async function evaluate(position: number, refine = false) {
      const node = nodes[position];
      const existing = results[node.id];
      const compareMove = refine
        ? (nodes[position + 1]?.uci ?? undefined)
        : undefined;
      if (
        !compareMove &&
        existing &&
        !local.has(node.id) &&
        existing.pv.length &&
        (existing.cp !== null || existing.mate !== null)
      )
        return;
      const moves = nodes
        .slice(1, position + 1)
        .flatMap((step) => (step.uci ? [step.uci] : []));
      engine ??= createEngine();
      const result = await engine.evaluate(node.fen, {
        signal,
        depth: 18,
        budgetMs: refine ? budget.refine : budget.sweep,
        compareMove,
        startFen: nodes[0].fen,
        moves,
      });
      if (signal.aborted) return;
      // The optional cloud request can finish while the worker is searching.
      const previous = results[node.id];
      const merged = mergeEvaluation(previous, result, local.has(node.id));
      if (merged === previous) return;
      if (merged === result) local.add(node.id);
      results[node.id] = merged;
    }

    const cloud = new AbortController();
    let cloudTimer: ReturnType<typeof setTimeout> | undefined;
    if (useCloud && !force && required.length && !results[nodes[index].id]) {
      cloudTimer = setTimeout(() => cloud.abort(), 1400);
      void fetchCloudEvaluation(nodes[index].fen, cloud.signal)
        .then((value) => {
          if (
            !value ||
            signal.aborted ||
            cloud.signal.aborted ||
            results[nodes[index].id]
          )
            return;
          results[nodes[index].id] = {
            ...value,
            cp: value.cp ?? null,
            mate: value.mate ?? null,
          };
          setEvaluations({ ...results });
        })
        .catch(() => {});
    }

    try {
      for (const [job, entry] of required.entries()) {
        const cached = results[entry.node.id];
        if (!cached || (cached.cp === null && cached.mate === null))
          await evaluate(entry.position);
        if (signal.aborted) return;
        // Each snapshot replays PVs across the whole game. Show the first
        // evaluation immediately, then batch the graph while progress ticks.
        if (job % Math.ceil(required.length / 4) === 0)
          setEvaluations({ ...results });
        setProgress(0.8 * (job + 1) / required.length);
      }
      const report = reviewGame(nodes, results, book);
      const critical = refinementRoots(nodes, report);
      if (critical.size) {
        setEvaluations({ ...results });
        setStatus('refining');
        setProgress(0.8);
      }
      let refined = 0;
      for (const position of critical) {
        await evaluate(position, true);
        if (signal.aborted) return;
        setProgress(0.8 + (0.2 * ++refined) / critical.size);
      }
      setEvaluations(results);
      setProgress(1);
      setStatus('complete');
      onComplete(results);
    } catch (cause) {
      if (signal.aborted) return;
      setError(
        cause instanceof Error
          ? cause.message
          : 'Analysis could not be completed.',
      );
      setStatus('error');
    } finally {
      cloud.abort();
      clearTimeout(cloudTimer);
      if (operation.current === controller) operation.current = null;
      engine?.dispose();
    }
  }

  return {
    evaluations,
    status,
    progress,
    error,
    locked,
    start,
    reset,
    restore,
    cancel,
  };
}
