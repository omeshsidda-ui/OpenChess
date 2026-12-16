import { readReviewStrength, reviewBudgets } from '@/shared/lib/reviewStrength';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { MoveNode } from '@openchess/core';
import {
  createEngine,
  type PositionEval,
  type CandidateEvidence,
} from '@openchess/engine-uci';
import { reviewGame, refinementPlan } from '@openchess/review-engine';
import { fetchCloudEvaluation } from '@/shared/data/cloud-eval';
import {
  isOnlineGameActive,
  subscribeOnlineGameLock,
} from '@/features/play-online/lichess/onlineGameLock';

export type Evaluations = Record<string, PositionEval>;
export type AnalysisStatus =
  'idle' | 'sweeping' | 'refining' | 'complete' | 'error';

export interface AnalysisState {
  evaluations: Evaluations;
  status: AnalysisStatus;
  progress: number;
  error: string;
  locked: boolean;
}

export interface CreateAnalysisOptions {
  onlineGameActive?: boolean;
  createEngine?: typeof createEngine;
  fetchCloudEvaluation?: typeof fetchCloudEvaluation;
}

/** Keep a provider or deeper sweep score independent of a local ranking.
 * Only a replacement of the whole evaluation may install a paired score. */
export function mergeEvaluation(
  previous: PositionEval | undefined,
  result: PositionEval,
  local: boolean,
): PositionEval {
  if (!previous || (previous.cp === null && previous.mate === null))
    return result;
  // MultiPV completes fewer plies than a single-PV sweep. Prefer a
  // substantial, complete local pair over a marginally deeper estimate.
  // Never downgrade a mate to cp or replace a provider's score this way.
  const verified =
    result.candidates?.backend === 'stockfish' &&
    result.candidates.previous &&
    result.depth >= 9 &&
    (result.depth + 3 >= previous.depth ||
      (result.candidates.verification &&
        result.candidates.verification.defense.depth >= previous.depth)) &&
    (previous.mate === null ||
      (result.mate !== null &&
        Math.sign(result.mate) === Math.sign(previous.mate)));
  if (
    local &&
    (verified || previous.depth <= result.depth || !previous.pv.length)
  )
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

export function createAnalysisController(
  initial: Evaluations,
  options?: CreateAnalysisOptions,
) {
  const makeEngine = options?.createEngine ?? createEngine;
  const fetchCloud = options?.fetchCloudEvaluation ?? fetchCloudEvaluation;
  let onlineOverride = Boolean(options?.onlineGameActive);
  let operation: AbortController | null = null;
  const listeners = new Set<() => void>();

  const isLocked = () => Boolean(onlineOverride || isOnlineGameActive());

  let state: AnalysisState = {
    evaluations: initial,
    status: 'idle',
    progress: 0,
    error: '',
    locked: isLocked(),
  };

  function emit(patch: Partial<AnalysisState>) {
    const nextLocked = patch.locked ?? isLocked();
    state = {
      evaluations: patch.evaluations ?? state.evaluations,
      status: patch.status ?? state.status,
      progress: patch.progress ?? state.progress,
      error: patch.error ?? state.error,
      locked: nextLocked,
    };
    for (const listener of listeners) listener();
  }

  function enforceLock() {
    const lockedNow = isLocked();
    if (lockedNow) {
      operation?.abort();
      operation = null;
      const nextStatus =
        state.status === 'sweeping' || state.status === 'refining'
          ? 'idle'
          : state.status;
      if (state.locked !== true || state.status !== nextStatus) {
        emit({ locked: true, status: nextStatus });
      }
    } else if (state.locked) {
      emit({ locked: false });
    }
  }

  let unsubLock = subscribeOnlineGameLock(enforceLock);

  function setOnlineGameActive(active: boolean) {
    onlineOverride = active;
    enforceLock();
  }

  function mount() {
    unsubLock();
    unsubLock = subscribeOnlineGameLock(enforceLock);
    enforceLock();
    return () => {
      operation?.abort();
      operation = null;
      unsubLock();
    };
  }

  function reset(next: Evaluations = {}) {
    operation?.abort();
    operation = null;
    emit({ evaluations: next, status: 'idle', progress: 0, error: '' });
  }

  function restore(next: Evaluations) {
    if (isLocked()) return;
    if (operation && !operation.signal.aborted) return;
    emit({ evaluations: next, status: 'complete', progress: 1 });
  }

  function cancel() {
    operation?.abort();
    operation = null;
    emit({ status: 'idle' });
  }

  async function start(
    nodes: readonly MoveNode[],
    book: ReadonlySet<string>,
    selectedId: string,
    onComplete: (results: Evaluations) => void,
    force = false,
    useCloud = false,
  ) {
    operation?.abort();
    if (isLocked()) {
      operation = null;
      emit({ status: 'idle', locked: true });
      return;
    }
    const controller = new AbortController();
    operation = controller;
    const { signal } = controller;
    const budget = reviewBudgets[readReviewStrength()];

    let engine: ReturnType<typeof createEngine> | undefined;
    const results = force ? {} : { ...state.evaluations };
    emit({
      evaluations: force ? {} : state.evaluations,
      status: 'sweeping',
      progress: 0,
      error: '',
    });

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

    const history = (position: number) =>
      nodes
        .slice(1, position + 1)
        .flatMap((step) => (step.uci ? [step.uci] : []));

    async function evaluate(
      position: number,
      refine = false,
      budgetMs: number = budget.sweep,
      verification?: CandidateEvidence['verification'],
    ) {
      if (signal.aborted || isLocked()) return;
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
      engine ??= makeEngine();
      const result = await engine.evaluate(node.fen, {
        signal,
        depth: 20,
        budgetMs,
        compareMove,
        startFen: nodes[0].fen,
        moves: history(position),
      });
      if (signal.aborted) return;
      if (verification && result.candidates?.backend === 'stockfish')
        result.candidates.verification = verification;
      // The optional cloud request can finish while the worker is searching.
      const previous = results[node.id];
      const merged = mergeEvaluation(previous, result, local.has(node.id));
      if (merged === result) local.add(node.id);
      results[node.id] = merged;
      return result;
    }

    const cloud = new AbortController();
    let cloudTimer: ReturnType<typeof setTimeout> | undefined;
    if (useCloud && !force && required.length && !results[nodes[index].id]) {
      cloudTimer = setTimeout(() => cloud.abort(), 1400);
      void fetchCloud(nodes[index].fen, cloud.signal)
        .then((value) => {
          if (
            !value ||
            signal.aborted ||
            cloud.signal.aborted ||
            isLocked() ||
            results[nodes[index].id]
          )
            return;
          results[nodes[index].id] = {
            ...value,
            cp: value.cp ?? null,
            mate: value.mate ?? null,
          };
          emit({ evaluations: { ...results } });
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
        if (job % Math.ceil(required.length / 4) === 0) {
          emit({
            evaluations: { ...results },
            progress: (0.8 * (job + 1)) / required.length,
          });
        } else {
          emit({ progress: (0.8 * (job + 1)) / required.length });
        }
      }
      const report = reviewGame(nodes, results, book);
      const { roots: critical, sacrifices } = refinementPlan(nodes, report);
      if (critical.size) {
        emit({
          evaluations: { ...results },
          status: 'refining',
          progress: 0.8,
        });
      }
      let refined = 0;
      let rechecked = false;
      for (const position of critical) {
        // Never use the score of a cooperative capture to grade the move.
        // Search unrestricted defense and the acceptance separately, then
        // let the parent ranking reuse both entries in the worker hash.
        const take = sacrifices.get(position);
        if (take) {
          const total = Math.min(
            budget.offer,
            Math.floor(budget.offerPool / sacrifices.size),
          );
          const acceptanceMs = Math.floor(total * 0.12);
          const defenseMs = Math.floor(total * 0.38);
          const defense = await evaluate(position + 1, false, defenseMs);
          if (signal.aborted || isLocked()) return;
          let verification: CandidateEvidence['verification'];
          if (defense?.backend === 'stockfish' && engine) {
            const accepted = await engine.evaluate(take.after, {
              signal,
              depth: 20,
              budgetMs: acceptanceMs,
              startFen: nodes[0].fen,
              moves: [...history(position + 1), take.lan],
            });
            if (signal.aborted || isLocked()) return;
            if (accepted.backend === 'stockfish')
              verification = { defense, reply: take.lan, accepted };
          }
          const ranking = await evaluate(
            position,
            true,
            total - defenseMs - acceptanceMs,
            verification,
          );
          // A forcing line can move sharply at the horizon. Use the warm
          // hash for one unrestricted tie-break per game, never the
          // illustrative capture. Keep only an equally deep or deeper line.
          const played = ranking?.candidates?.played;
          if (
            !rechecked &&
            verification &&
            played?.cp != null &&
            verification.defense.cp !== null &&
            Math.abs(played.cp - verification.defense.cp) >= 75
          ) {
            rechecked = true;
            const check = await evaluate(position + 1, false, defenseMs);
            if (
              check?.backend === 'stockfish' &&
              check.depth >= verification.defense.depth
            )
              verification.defense = check;
          }
        } else await evaluate(position, true, budget.refine);
        if (signal.aborted) return;
        emit({ progress: 0.8 + (0.2 * ++refined) / critical.size });
      }
      emit({ evaluations: results, progress: 1, status: 'complete' });
      onComplete(results);
    } catch (cause) {
      if (signal.aborted) return;
      emit({
        error:
          cause instanceof Error
            ? cause.message
            : 'Analysis could not be completed.',
        status: 'error',
      });
    } finally {
      cloud.abort();
      clearTimeout(cloudTimer);
      if (operation === controller) operation = null;
      engine?.dispose();
    }
  }

  function dispose() {
    operation?.abort();
    operation = null;
    unsubLock();
    listeners.clear();
  }

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setOnlineGameActive,
    mount,
    start,
    reset,
    restore,
    cancel,
    dispose,
  };
}

export function useAnalysis(
  initial: Evaluations,
  options?: { onlineGameActive?: boolean },
) {
  const controllerRef = useRef<ReturnType<
    typeof createAnalysisController
  > | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = createAnalysisController(initial, options);
  }
  const controller = controllerRef.current;

  useEffect(() => {
    controller.setOnlineGameActive(Boolean(options?.onlineGameActive));
  }, [controller, options?.onlineGameActive]);

  useEffect(() => controller.mount(), [controller]);

  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getState,
    controller.getState,
  );

  return {
    ...state,
    start: controller.start,
    reset: controller.reset,
    restore: controller.restore,
    cancel: controller.cancel,
  };
}
