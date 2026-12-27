import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { MoveNode, MoveTree } from '@openchess/core';
import type { CoachingLine, ReviewReport } from '@openchess/review-engine';
import type { useBoardSounds } from '@/shared/board/boardSounds';
import type {
  DesktopFlowHandle,
  MobileFlowHandle,
} from '@/shared/lib/navigationTypes';
import { exploreMove, startExploration, useExploration } from './exploration';
import type { ReplayControls } from './LineControls';
import { prepareLine, seekLine, type LinePlayback } from './linePlayback';
import type { Evaluations } from './useAnalysis';

export type ReviewLineReplay = LinePlayback & {
  fromPuzzle?: boolean;
  returnScreen?: 'puzzles' | 'openings' | 'standalone';
};

export function useCoachingPlayback({
  tree,
  nodes,
  current,
  report,
  evaluations,
  isImportOpen,
  isRetrying,
  notice,
  setNotice,
  sounds,
  flow,
  desktop,
}: {
  tree: MoveTree;
  nodes: readonly MoveNode[];
  current: MoveNode;
  report: ReviewReport;
  evaluations: Evaluations;
  isImportOpen: boolean;
  isRetrying: boolean;
  notice: string;
  setNotice: (notice: string) => void;
  sounds: ReturnType<typeof useBoardSounds>;
  flow: MobileFlowHandle;
  desktop: DesktopFlowHandle;
}) {
  const [lineReplay, setLineReplay] = useState<ReviewLineReplay | undefined>();
  const previousLine = useRef<LinePlayback>(undefined);
  const { playMove: playBoardMove, stop: stopBoardSounds } = sounds;
  const { mobile: isMobileFlow, route: mobileRoute } = flow;

  const exitedLineRoute =
    Boolean(lineReplay) &&
    (isMobileFlow
      ? mobileRoute.overlay !== 'line'
      : desktop.screen !== 'guided');
  if (exitedLineRoute && lineReplay) {
    if (lineReplay.exploring) setNotice('');
    setLineReplay(undefined);
  }

  function showCoachingLine(
    kind: 'played' | 'alternative',
    line: CoachingLine,
  ) {
    if (!current.parentId || isRetrying || lineReplay) return;
    const autoplay =
      document.documentElement.dataset.motion !== 'off' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = prepareLine(
      tree,
      nodes,
      current.id,
      kind,
      line,
      autoplay,
      evaluations[current.parentId],
    );
    if (!next) return;
    setLineReplay(next);
    if (flow.mobile) flow.visit({ screen: 'guided', overlay: 'line' });
  }

  function seek(cursor: number, playing = false) {
    setLineReplay((active) => active && seekLine(active, cursor, playing));
  }

  function explore() {
    setLineReplay(startExploration(tree, current.id));
    setNotice('');
    if (flow.mobile)
      flow.visit(
        { screen: 'guided', overlay: 'line' },
        flow.route.overlay === 'more',
      );
  }

  function closeCoachingLine() {
    sounds.stop();
    const returnScreen = lineReplay?.returnScreen;
    const returnToDesktop =
      !flow.mobile && desktop.screen === 'guided' && returnScreen;
    if (lineReplay?.exploring) setNotice('');
    setLineReplay(undefined);
    if (flow.mobile && flow.route.overlay === 'line') {
      flow.back(
        returnScreen === 'openings'
          ? 'openings'
          : returnScreen === 'standalone'
            ? 'review'
            : 'guided',
      );
    } else if (returnToDesktop) {
      desktop.back(
        returnScreen === 'openings'
          ? 'openings'
          : returnScreen === 'puzzles'
            ? 'puzzles'
            : 'home',
      );
    }
  }

  function startExplore(mobile: boolean) {
    if (mobile) {
      flow.visit({ screen: 'guided', overlay: 'line' });
    } else {
      desktop.visit('guided');
    }
    setLineReplay({
      ...startExploration(tree, current.id),
      returnScreen: 'standalone',
    });
    setNotice('');
  }

  function resetLineReplay(next?: ReviewLineReplay) {
    previousLine.current = undefined;
    setLineReplay(next);
  }

  useEffect(() => {
    if (!lineReplay?.playing) return;
    const pause = () =>
      setLineReplay((active) =>
        active === lineReplay ? { ...active, playing: false } : active,
      );
    if (document.hidden || isImportOpen) {
      pause();
      return;
    }
    const timer = window.setTimeout(() => {
      // Ignore a queued tick after manual input, a new game or dismissal.
      setLineReplay((active) =>
        active === lineReplay
          ? seekLine(active, active.cursor + 1, true)
          : active,
      );
    }, 1200);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    document.addEventListener('visibilitychange', pause);
    reduced.addEventListener('change', pause);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', pause);
      reduced.removeEventListener('change', pause);
    };
  }, [lineReplay, isImportOpen]);

  // Play after the selected replay frame commits, including timer-driven steps.
  useEffect(() => {
    const previous = previousLine.current;
    if (!lineReplay || (isMobileFlow && mobileRoute.overlay !== 'line')) {
      if (previous) stopBoardSounds();
      previousLine.current = undefined;
      return;
    }
    previousLine.current = lineReplay;

    const { cursor, ids, tree: lineTree, exploring } = lineReplay;
    // A shared exploration may open several plies into a line.
    if (!previous && (exploring || ids[cursor] === current.id)) return;
    const from = previous?.cursor ?? 0;
    if (cursor === from) return;
    const fromId = previous ? previous.ids[from] : ids[from];
    const next = lineTree.nodes[ids[cursor]];
    const prior = previous?.tree.nodes[fromId];
    const moved =
      cursor === from + 1 && next.parentId === fromId
        ? next
        : cursor === from - 1 && prior?.parentId === next.id
          ? prior
          : undefined;
    if (moved) playBoardMove(moved.san, moved.fen);
    else stopBoardSounds();
  }, [
    lineReplay,
    isMobileFlow,
    mobileRoute.overlay,
    current.id,
    playBoardMove,
    stopBoardSounds,
  ]);

  const closeCoachingLineEvent = useEffectEvent(() => closeCoachingLine());
  const seekEvent = useEffectEvent((cursor: number) => seek(cursor));

  useEffect(() => {
    if (!lineReplay) return;
    const cursor = lineReplay.cursor;
    function lineKeys(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        document.querySelector('dialog[open], [role=dialog]') ||
        (event.target as HTMLElement | null)?.closest(
          'textarea,input,select,[contenteditable=true]',
        )
      )
        return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        seekEvent(cursor + (event.key === 'ArrowLeft' ? -1 : 1));
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        closeCoachingLineEvent();
      }
    }
    window.addEventListener('keydown', lineKeys);
    return () => window.removeEventListener('keydown', lineKeys);
  }, [lineReplay]);

  const exploring = lineReplay?.exploring;
  const explored = useExploration(exploring ? lineReplay : undefined, {
    paused: isImportOpen,
    onEngineReply: (active, replyMove) => {
      setLineReplay((currentLine) =>
        currentLine && currentLine === active
          ? exploreMove(currentLine, replyMove)
          : currentLine,
      );
    },
  });
  const practice = lineReplay?.practice;
  const suggestion = explored?.score?.pv[0];
  const terminal = explored?.terminal;

  function handleExploreMove(uci: string): boolean {
    if (!lineReplay?.exploring) return false;
    if (lineReplay.practice === 'engine' || terminal) return false;
    try {
      setLineReplay(exploreMove(lineReplay, uci));
      setNotice('');
      return true;
    } catch {
      return false;
    }
  }

  const showLineRef = useRef(showCoachingLine);
  useLayoutEffect(() => {
    showLineRef.current = showCoachingLine;
  });

  const lines = report.moves[current.id]?.lines;
  const playedLine = lines?.played;
  const alternativeLine = lines?.alternative;
  const coachingActions = useMemo(
    () =>
      [
        {
          kind: 'played' as const,
          label: 'Show consequence',
          line: playedLine,
        },
        {
          kind: 'alternative' as const,
          label: 'Show better line',
          line: alternativeLine,
        },
      ].flatMap(({ kind, label, line }) =>
        line
          ? [{ kind, label, onClick: () => showLineRef.current(kind, line) }]
          : [],
      ),
    [playedLine, alternativeLine],
  );

  function buildCoachingReplay({
    onShare,
    onPlaySuggestion,
  }: {
    onShare: () => void;
    onPlaySuggestion: (uci: string) => void;
  }): ReplayControls | undefined {
    if (!lineReplay) return undefined;
    return {
      title: practice ? 'Practice vs engine' : lineReplay.title,
      explore: exploring
        ? {
            fromPuzzle:
              Boolean(lineReplay.fromPuzzle) ||
              (flow.mobile && flow.route.screen === 'puzzles'),
            message:
              notice ||
              (practice && !terminal
                ? practice === 'player'
                  ? 'Your move.'
                  : explored
                    ? 'No reply available. Stop practice to explore.'
                    : 'Engine thinking…'
                : explored?.message || 'Analyzing position…'),
            practicing: !!practice,
            togglePractice: () => {
              setNotice('');
              setLineReplay({
                ...lineReplay,
                practice: practice ? undefined : 'player',
              });
            },
            play: suggestion ? () => onPlaySuggestion(suggestion) : undefined,
            share: onShare,
          }
        : undefined,
      source: lineReplay.source,
      cursor: lineReplay.cursor,
      playing: lineReplay.playing,
      best: lineReplay.cursor === 1 ? lineReplay.best : undefined,
      notation: lineReplay.ids.map((id, i) =>
        i === 0 ? 'Start' : lineReplay.tree.nodes[id].san!,
      ),
      onSeek: (cursor) => {
        if (exploring) setNotice('');
        seek(cursor);
      },
      onToggle: () =>
        seek(
          lineReplay.cursor === lineReplay.ids.length - 1
            ? 1
            : lineReplay.cursor,
          !lineReplay.playing,
        ),
      onClose: closeCoachingLine,
    };
  }

  return {
    lineReplay,
    resetLineReplay,
    exploring,
    explored,
    practice,
    terminal,
    lines,
    coachingActions,
    explore,
    closeCoachingLine,
    startExplore,
    handleExploreMove,
    buildCoachingReplay,
  };
}
