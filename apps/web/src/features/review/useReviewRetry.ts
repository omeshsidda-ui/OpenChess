import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { playMove, type MoveNode, type MoveTree } from '@openchess/core';
import { createEngine } from '@openchess/engine-uci';
import {
  gradeRetry,
  retryHints,
  type ReviewReport,
} from '@openchess/review-engine';
import type { useBoardSounds } from '@/shared/board/boardSounds';
import { triggerHaptic } from '@/shared/lib/nativeMotion';
import type {
  DesktopFlowHandle,
  MobileFlowHandle,
} from '@/shared/lib/navigationTypes';
import {
  isOnlineGameActive,
  subscribeOnlineGameLock,
} from '@/shared/lib/onlineGameLock';
import { readReviewStrength, reviewBudgets } from '@/shared/lib/reviewStrength';
import { historyTo } from './exploration';

export type RetryState = {
  originId: string;
  parentId: string;
  best: string;
  hints: string[];
  checking?: { uci: string; san: string | null; fen: string };
  attempt?: {
    remaining: readonly string[];
    position?: ReturnType<typeof playMove>;
  };
};

const retryPrompt =
  'Find the better move. Select a piece, then its destination.';

export function useReviewRetry({
  tree,
  root,
  current,
  report,
  isGuided,
  reviewSession,
  flow,
  desktop,
  onlineLocked,
  sounds,
  onNavigate,
  setCurrentId,
  setNotice,
}: {
  tree: MoveTree;
  root: MoveNode;
  current: MoveNode;
  report: ReviewReport;
  isGuided: boolean;
  reviewSession: string;
  flow: MobileFlowHandle;
  desktop: DesktopFlowHandle;
  onlineLocked: boolean;
  sounds: ReturnType<typeof useBoardSounds>;
  onNavigate: (id: string) => void;
  setCurrentId: (id: string) => void;
  setNotice: (notice: string) => void;
}) {
  const [retry, setRetry] = useState<RetryState>();
  const {
    play: playBoardCue,
    playMove: playBoardMove,
    stop: stopBoardSounds,
  } = sounds;
  const { mobile: isMobileFlow, route: mobileRoute, back: mobileBack } = flow;

  const exitedRetryRoute =
    Boolean(retry) &&
    (isMobileFlow
      ? mobileRoute.overlay !== 'retry'
      : desktop.screen !== 'guided');
  if (exitedRetryRoute && retry) {
    setCurrentId(retry.originId);
    setRetry(undefined);
    setNotice('');
  }

  const retrySoundGuardRef = useRef({ active: false, session: reviewSession });
  useEffect(() => {
    const prev = retrySoundGuardRef.current;
    if (prev.active && prev.session === reviewSession && !retry && !isGuided) {
      stopBoardSounds();
    }
    retrySoundGuardRef.current = {
      active: Boolean(retry),
      session: reviewSession,
    };
  }, [retry, isGuided, reviewSession, stopBoardSounds]);

  const pauseRetryCheckingOnLock = useEffectEvent(() => {
    if (!isOnlineGameActive() || !retry?.checking) return;
    setRetry((prev) =>
      prev?.checking ? { ...prev, checking: undefined } : prev,
    );
    setNotice('Move checking is paused during an online game.');
  });

  useEffect(() => {
    return subscribeOnlineGameLock(() => pauseRetryCheckingOnLock());
  }, []);

  // Each attempt owns its worker. Leaving retry, revealing, or playing a
  // different move invalidates the entire comparison, including queued results.
  useLayoutEffect(() => {
    const checking = retry?.checking;
    if (!retry || !checking) return;
    if (onlineLocked || isOnlineGameActive()) return;
    if (
      current.id !== retry.parentId ||
      (isMobileFlow && mobileRoute.overlay !== 'retry')
    )
      return;
    const { uci, san, fen } = checking;
    const engine = createEngine();
    const controller = new AbortController();
    const { signal } = controller;
    void engine
      .evaluate(current.fen, {
        compareMove: uci,
        recommendation: retry.best,
        startFen: root.fen,
        moves: historyTo(tree, current.id),
        depth: 18,
        budgetMs: reviewBudgets[readReviewStrength()].refine,
        signal,
      })
      .catch(() => undefined)
      .then((result) => {
        if (signal.aborted) return;
        const verdict = gradeRetry(
          current.fen,
          uci,
          retry.best,
          result?.candidates,
        );
        setNotice(verdict.explanation);
        if (verdict.accepted) {
          playBoardMove(san, fen);
          playBoardCue('puzzle-correct');
          triggerHaptic('success');
          setRetry(undefined);
          setCurrentId(retry.originId);
          if (isMobileFlow) mobileBack('guided');
        } else {
          playBoardCue('puzzle-wrong');
          triggerHaptic('error');
          setRetry({
            ...retry,
            checking: undefined,
            attempt: verdict.punishment
              ? { remaining: [uci, ...verdict.punishment] }
              : undefined,
          });
        }
      });
    return () => {
      controller.abort();
      engine.dispose();
    };
  }, [
    retry,
    current,
    tree,
    root,
    isMobileFlow,
    mobileRoute.overlay,
    mobileBack,
    playBoardCue,
    playBoardMove,
    onlineLocked,
    setCurrentId,
    setNotice,
  ]);

  function startRetry() {
    if (isOnlineGameActive()) return;
    const best = report.moves[current.id]?.bestMove;
    if (!best || !current.parentId) return;
    sounds.stop();
    if (flow.mobile) flow.visit({ screen: 'guided', overlay: 'retry' });
    setRetry({
      originId: current.id,
      parentId: current.parentId,
      best,
      hints: retryHints(tree.nodes[current.parentId].fen, best),
    });
    setCurrentId(current.parentId);
    setNotice(retryPrompt);
  }

  function exitRetry() {
    sounds.stop();
    if (flow.mobile) flow.back('guided');
    else if (retry) onNavigate(retry.originId);
  }

  function stepPunishment() {
    const attempt = retry?.attempt;
    if (!retry || !attempt) return;
    const [uci, ...remaining] = attempt.remaining;
    if (!uci) {
      sounds.stop();
      setRetry({ ...retry, attempt: undefined });
      setNotice(retryPrompt);
      return;
    }
    const position = playMove(
      attempt.position?.tree ?? tree,
      attempt.position?.nodeId ?? retry.parentId,
      uci,
    );
    const { san, fen } = position.tree.nodes[position.nodeId];
    sounds.playMove(san, fen);
    setRetry({ ...retry, attempt: { remaining, position } });
    setNotice(`Replay · ${san}`);
  }

  function reveal() {
    if (!retry) return;
    sounds.stop();
    setRetry({ ...retry, checking: undefined, hints: [] });
    const played = playMove(tree, retry.parentId, retry.best);
    setNotice(`Recommended move: ${played.tree.nodes[played.nodeId].san}.`);
  }

  function handleRetryMove(
    uci: string,
    played: { san: string | null; fen: string },
  ): boolean {
    if (!retry || retry.parentId !== current.id) return false;
    const verdict = gradeRetry(current.fen, uci, retry.best);
    if (verdict.uncertain) {
      if (onlineLocked || isOnlineGameActive()) {
        setNotice('Move checking is paused during an online game.');
        return false;
      }
      setRetry({
        ...retry,
        checking: { uci, san: played.san, fen: played.fen },
        attempt: undefined,
      });
      setNotice(`Checking ${played.san} against the recommendation…`);
      return false;
    }
    setNotice(verdict.explanation);
    if (!verdict.accepted) {
      sounds.play('puzzle-wrong');
      triggerHaptic('error');
      setRetry({
        ...retry,
        attempt: verdict.punishment
          ? { remaining: [uci, ...verdict.punishment] }
          : undefined,
      });
      return false;
    }
    setRetry(undefined);
    sounds.playMove(played.san, played.fen);
    sounds.play('puzzle-correct');
    triggerHaptic('success');
    setCurrentId(retry.originId);
    if (flow.mobile) flow.back('guided');
    return false;
  }

  const handlersRef = useRef({
    stepPunishment,
    reveal,
    applyHint: () => {
      if (!retry || retry.attempt || !retry.hints.length) return;
      setNotice(retry.hints[0]);
      setRetry({
        ...retry,
        checking: undefined,
        hints: retry.hints.slice(1),
      });
    },
  });
  useLayoutEffect(() => {
    handlersRef.current = {
      stepPunishment,
      reveal,
      applyHint: () => {
        if (!retry || retry.attempt || !retry.hints.length) return;
        setNotice(retry.hints[0]);
        setRetry({
          ...retry,
          checking: undefined,
          hints: retry.hints.slice(1),
        });
      },
    };
  });

  const attempt = retry?.attempt;
  const retryPreview = attempt?.position;
  const hasRemainingPunishment = Boolean(attempt?.remaining.length);
  const retryAction = useMemo(
    () =>
      attempt
        ? {
            label: !retryPreview
              ? 'Replay punishment'
              : hasRemainingPunishment
                ? 'Next replay move'
                : 'Try again',
            onClick: () => handlersRef.current.stepPunishment(),
          }
        : {
            label: 'Reveal move',
            onClick: () => handlersRef.current.reveal(),
          },
    [attempt, retryPreview, hasRemainingPunishment],
  );

  const hasHints = Boolean(retry && !attempt && retry.hints.length);
  const onHint = useMemo(
    () => (hasHints ? () => handlersRef.current.applyHint() : undefined),
    [hasHints],
  );

  const canRevealRetry = Boolean(attempt && !retryPreview);
  const onRevealRetry = useMemo(
    () => (canRevealRetry ? () => handlersRef.current.reveal() : undefined),
    [canRevealRetry],
  );

  return {
    retry,
    setRetry,
    attempt,
    retryPreview,
    retryAction,
    onHint,
    onRevealRetry,
    startRetry,
    exitRetry,
    handleRetryMove,
  };
}
