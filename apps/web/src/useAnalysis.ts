import { useEffect, useRef, useState } from 'react';
import type { MoveNode } from '@openchess/core';
import { createEngine, type PositionEval } from '@openchess/engine-uci';
import { reviewGame } from '@openchess/review-engine';
import { fetchCloudEvaluation } from './data/cloud-eval';

export type Evaluations = Record<string, PositionEval>;
export type AnalysisStatus =
  | 'idle'
  | 'sweeping'
  | 'refining'
  | 'complete'
  | 'error';

export function useAnalysis(initial: Evaluations) {
  const [evaluations, setEvaluations] = useState(initial);
  const [status, setStatus] = useState<AnalysisStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const operation = useRef<AbortController | null>(null);

  useEffect(() => () => operation.current?.abort(), []);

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
    const controller = new AbortController();
    operation.current = controller;
    const { signal } = controller;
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

    async function evaluate(position: number, depth: number, budgetMs: number) {
      const node = nodes[position];
      const moves = nodes
        .slice(1, position + 1)
        .flatMap((step) => (step.uci ? [step.uci] : []));
      engine ??= createEngine();
      const result = await engine.evaluate(node.fen, {
        signal,
        depth,
        budgetMs,
        startFen: nodes[0].fen,
        moves,
      });
      if (signal.aborted) return;
      const previous = results[node.id];
      if (!previous || previous.depth <= result.depth || !previous.pv.length) {
        results[node.id] = result;
        setEvaluations({ ...results });
      }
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
          await evaluate(entry.position, 10, 105);
        if (signal.aborted) return;
        setProgress((job + 1) / required.length);
      }
      const report = reviewGame(nodes, results, book);
      const critical = new Set<number>();
      for (const id of report.turningPoints.slice(0, 4)) {
        const ply = nodes.findIndex((node) => node.id === id);
        if (ply > 0) {
          critical.add(ply - 1);
          critical.add(ply);
        }
      }
      if (critical.size) setStatus('refining');
      for (const position of critical) {
        await evaluate(position, 18, 280);
        if (signal.aborted) return;
      }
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
    start,
    reset,
    restore,
    cancel,
  };
}
