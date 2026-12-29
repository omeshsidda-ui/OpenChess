import { useEffect, useRef, useState } from 'react';
import { createEngine, type PositionEval } from '@openchess/engine-uci';
import { useOnlineGameActive } from '@/shared/lib/onlineGameLock';

export interface WatchEvalEngine {
  evaluate: ReturnType<typeof createEngine>['evaluate'];
  dispose: () => void;
}

export interface WatchEvalState {
  score: PositionEval | null;
  evaluating: boolean;
  lockedByOnlineGame: boolean;
  displayText: string;
  whitePercent: number;
}

const EVAL_DEBOUNCE_MS = 250;
const WATCH_EVAL_DEPTH = 14;

/**
 * Format White-relative centipawns or mate distance (preserving mate-zero contract).
 */
export function formatWatchEval(score: PositionEval | null): {
  displayText: string;
  whitePercent: number;
} {
  if (!score) {
    return { displayText: '0.0', whitePercent: 50 };
  }
  if (score.mate !== null && score.mate !== undefined) {
    if (score.mate === 0) {
      return { displayText: '#', whitePercent: 50 };
    }
    const sign = score.mate > 0 ? '+' : '-';
    return {
      displayText: `${sign}M${Math.abs(score.mate)}`,
      whitePercent: score.mate > 0 ? 98 : 2,
    };
  }
  const cp = score.cp ?? 0;
  const pawns = cp / 100;
  const sign = pawns > 0.05 ? '+' : '';
  const displayText = `${sign}${pawns.toFixed(1)}`;
  // Smooth sigmoid-like mapping into [4%, 96%]
  const clamped = Math.max(-1000, Math.min(1000, cp));
  const whitePercent = Math.round(50 + 46 * Math.tanh(clamped / 360));
  return { displayText, whitePercent };
}

/**
 * Optional local Stockfish evaluation for watched boards.
 * Strictly locks off and disposes the engine worker whenever `onlineGameLock` is active.
 */
export function useWatchEval(
  fen: string | null,
  enabled: boolean,
  isActive: boolean,
  options?: {
    createEngine?: () => WatchEvalEngine;
    debounceMs?: number;
  },
): WatchEvalState {
  const onlineLocked = useOnlineGameActive();
  const makeEngine = options?.createEngine ?? createEngine;
  const debounceMs = options?.debounceMs ?? EVAL_DEBOUNCE_MS;

  const effectiveEnabled = Boolean(enabled && isActive && !onlineLocked && fen);

  const [evalResult, setEvalResult] = useState<{
    fen: string;
    score: PositionEval | null;
    evaluating: boolean;
  } | null>(null);

  const engineRef = useRef<WatchEvalEngine | null>(null);
  const runIdRef = useRef(0);

  const disposeEngine = () => {
    if (engineRef.current) {
      engineRef.current.dispose();
      engineRef.current = null;
    }
  };

  useEffect(() => {
    if (!effectiveEnabled || !fen) {
      runIdRef.current += 1;
      disposeEngine();
      return;
    }

    const runId = ++runIdRef.current;
    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (cancelled || runId !== runIdRef.current) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!engineRef.current) {
        engineRef.current = makeEngine();
      }
      setEvalResult((prev) => ({
        fen,
        score: prev?.fen === fen ? prev.score : (prev?.score ?? null),
        evaluating: true,
      }));
      void engineRef.current
        .evaluate(fen, { depth: WATCH_EVAL_DEPTH })
        .then((score) => {
          if (cancelled || runId !== runIdRef.current) return;
          setEvalResult({ fen, score, evaluating: false });
        })
        .catch(() => {
          if (cancelled || runId !== runIdRef.current) return;
          setEvalResult((prev) => ({
            fen,
            score: prev?.score ?? null,
            evaluating: false,
          }));
        });
    }, debounceMs);

    const handleVisibility = () => {
      if (document.hidden) {
        runIdRef.current += 1;
        disposeEngine();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [effectiveEnabled, fen, makeEngine, debounceMs]);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      disposeEngine();
    };
  }, []);

  const score = effectiveEnabled && evalResult ? evalResult.score : null;
  const evaluating =
    effectiveEnabled && evalResult?.fen === fen ? evalResult.evaluating : false;
  const formatted = formatWatchEval(score);

  return {
    score,
    evaluating,
    lockedByOnlineGame: onlineLocked,
    displayText: formatted.displayText,
    whitePercent: formatted.whitePercent,
  };
}
