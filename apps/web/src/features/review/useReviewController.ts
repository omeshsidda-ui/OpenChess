import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { mainline, parseGame, playMove, type MoveTree } from '@openchess/core';
import {
  createEngine,
  type LineScore,
  type PositionEval,
} from '@openchess/engine-uci';
import {
  decisionBeforeMate,
  gameRecap,
  gradeRetry,
  narrate,
  retryHints,
  reviewGame,
  teachingMarks,
  type CoachingLine,
} from '@openchess/review-engine';
import type { useBoardSounds } from '@/shared/board/boardSounds';
import { useVisualCoaching } from '@/shared/coach/VisualCoaching';
import {
  db,
  decodeShare,
  encodeShare,
  type ImportedGame,
  type SharedLine,
} from '@/shared/data';
import { demoEvaluations, demoPgn, demoTree } from '@/shared/lib/demo';
import { randomId } from '@/shared/lib/randomId';
import { readReviewStrength, reviewBudgets } from '@/shared/lib/reviewStrength';
import {
  readStorageItem,
  removeStorageItem,
  writeStorageItem,
} from '@/shared/lib/safeStorage';
import type {
  DesktopFlowHandle,
  MobileFlowHandle,
} from '@/shared/lib/navigationTypes';
import { playerColor, type RecentGames } from '@/shared/data/recentGames';
import { useOpeningHistoryNarrative } from '@/shared/openings/useOpeningHistoryNarrative';
import {
  isOnlineGameActive,
  subscribeOnlineGameLock,
} from '@/shared/lib/onlineGameLock';
import {
  exploreMove,
  historyTo,
  startExploration,
  useExploration,
} from './exploration';
import { prepareLine, seekLine, type LinePlayback } from './linePlayback';
import { useReviewPreferences } from './reviewPreferences';
import { useAnalysis, type Evaluations } from './useAnalysis';
import { useSkills } from './useSkills';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';

const demoNodes = mainline(demoTree);
const demoId = 'openchess-demo';
let reviewSequence = 0;

function nextReviewSession() {
  return `${performance.timeOrigin}:${++reviewSequence}`;
}

type ReviewGame = { id: string; pgn: string; source?: ImportedGame['source'] };
type ReviewSnapshot = {
  game: ReviewGame;
  tree: MoveTree;
  recordedNodes: typeof demoNodes;
  flipped: boolean;
  evaluations: Evaluations;
  complete: boolean;
  restartAnalysis: boolean;
};
type ReviewPosition = { session: string; move: string };

function safeHistoryReplace(state: unknown, url?: string) {
  try {
    if (url !== undefined) history.replaceState(state, '', url);
    else history.replaceState(state, '');
  } catch {
    /* Ignore WebKit history.replaceState quota or SecurityError. */
  }
}

function writeReviewPosition(position: ReviewPosition) {
  const previous: ReviewPosition | undefined = history.state?.openChessReview;
  if (previous?.session === position.session && previous.move === position.move)
    return;
  safeHistoryReplace({ ...history.state, openChessReview: position });
}

function isFiniteOrNull(value: unknown): value is number | null {
  return (
    value === null || (typeof value === 'number' && Number.isFinite(value))
  );
}

function isValidLineScore(value: unknown): value is LineScore {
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

function sanitizeCachedEvaluations(payload: unknown): Evaluations | null {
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

type Retry = {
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

export function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

type UseReviewControllerOptions = {
  flow: MobileFlowHandle;
  desktop: DesktopFlowHandle;
  sounds: ReturnType<typeof useBoardSounds>;
  recent: RecentGames;
  saved: ImportedGame[];
  onlineLocked: boolean;
  theme: 'dark' | 'light';
  onThemeChange: () => void;
};

export function useReviewController({
  flow,
  desktop,
  sounds,
  recent,
  saved,
  onlineLocked,
  theme,
  onThemeChange,
}: UseReviewControllerOptions) {
  const isGuided =
    (flow.mobile ? flow.route.screen : desktop.screen) === 'guided';
  const [desktopTab, setDesktopTab] = useState<'chess.com' | 'lichess'>();
  const pendingAutoAnalyzeRef = useRef<string | undefined>(undefined);
  const [tree, setTree] = useState<MoveTree>(demoTree);
  const [recordedNodes, setRecordedNodes] = useState(demoNodes);
  const [currentId, setCurrentId] = useState(() =>
    flow.mobile ? demoNodes[6].id : demoTree.rootId,
  );
  const [game, setGame] = useState<ReviewGame>({ id: demoId, pgn: demoPgn });
  const [reviewSession, setReviewSession] = useState(nextReviewSession);
  const reviewSnapshots = useRef(new Map<string, ReviewSnapshot>());
  const moveFromSheet = useRef<ReviewPosition>(undefined);
  const [resume, setResume] = useState<{ id: string; ply: number } | null>(
    () => {
      try {
        const value = JSON.parse(readStorageItem('review-position') ?? 'null');
        return typeof value?.id === 'string' && Number.isSafeInteger(value.ply)
          ? value
          : null;
      } catch {
        return null;
      }
    },
  );
  const [isImportOpen, setImportOpen] = useState(false);
  const [retry, setRetry] = useState<Retry>();
  const [lineReplay, setLineReplay] = useState<
    | (LinePlayback & {
        fromPuzzle?: boolean;
        returnScreen?: 'puzzles' | 'openings' | 'standalone';
      })
    | undefined
  >();
  const previousLine = useRef<LinePlayback>(undefined);
  const [flipped, setFlipped] = useState(false);
  const [notice, setNotice] = useState('');
  const [showTakeaways, setShowTakeaways] = useState(false);
  const analysis = useAnalysis(demoEvaluations());

  const { prefs: reviewPrefs } = useReviewPreferences();
  const nodes = useMemo(() => mainline(tree), [tree]);
  const profile = recent.feeds.find((feed) => feed.source === game.source);
  const username = profile?.username.trim().toLowerCase();
  const matches = (['White', 'Black'] as const).filter(
    (side) => username && tree.tags[side]?.trim().toLowerCase() === username,
  );
  const detectedAudience = matches.length === 1 ? matches[0] : undefined;
  const audience =
    reviewPrefs.reviewSide === 'w'
      ? 'White'
      : reviewPrefs.reviewSide === 'b'
        ? 'Black'
        : detectedAudience;
  const finished =
    analysis.status === 'complete' ||
    (game.id === demoId && analysis.status === 'idle');
  const activeScreen = flow.mobile ? flow.route.screen : desktop.screen;
  const openingEnabled =
    activeScreen === 'summary' ||
    activeScreen === 'guided' ||
    analysis.status !== 'idle' ||
    game.id !== demoId;
  const { openingLookup, openingReady, book, historyText } =
    useOpeningHistoryNarrative({
      game,
      nodes,
      saved,
      audience,
      username,
      finished,
      enabled: openingEnabled,
    });
  const openingLookupRef = useRef(openingLookup);
  useLayoutEffect(() => {
    openingLookupRef.current = openingLookup;
  }, [openingLookup]);
  const report = useMemo(
    () =>
      reviewGame(
        nodes,
        analysis.evaluations,
        book.ids,
        analysis.status === 'complete' ? tree.tags : undefined,
      ),
    [nodes, analysis.evaluations, analysis.status, book.ids, tree.tags],
  );
  const presented = useMemo(
    () =>
      finished && openingReady
        ? narrate(nodes, report, tree.tags, {
            audience,
            opening: book.last ? { ...book, history: historyText } : undefined,
          })
        : report,
    [
      finished,
      openingReady,
      nodes,
      report,
      tree.tags,
      audience,
      book,
      historyText,
    ],
  );
  const recap = useMemo(
    () =>
      finished && openingReady
        ? gameRecap(nodes, report, tree.tags, analysis.evaluations)
        : undefined,
    [finished, openingReady, nodes, report, tree.tags, analysis.evaluations],
  );

  const root = tree.nodes[tree.rootId];
  const current = tree.nodes[currentId] ?? root;
  const skills = useSkills({
    nodes: recordedNodes,
    report,
    book: book.ids,
    finished: finished && openingReady,
    side: audience === 'White' ? 'w' : audience === 'Black' ? 'b' : undefined,
    activeId: !retry && !lineReplay && isGuided ? current.id : undefined,
    paused: flow.mobile ? !!flow.route.overlay : isImportOpen,
  });
  const activeGame = useRef({ id: game.id });
  const shareVersion = useRef(0);
  const pendingReviewPosition = useRef<ReviewPosition | null>(null);
  const positionWriteTimer = useRef<number | null>(null);
  const lastWrittenSession = useRef<string>(reviewSession);
  const lastWrittenMove = useRef<string>('');
  const recentWriteTimes = useRef<number[]>([]);

  function cancelPendingReviewPosition() {
    if (positionWriteTimer.current !== null) {
      window.clearTimeout(positionWriteTimer.current);
      positionWriteTimer.current = null;
    }
    pendingReviewPosition.current = null;
  }

  function flushReviewPosition(immediate?: ReviewPosition) {
    const target = immediate ?? pendingReviewPosition.current;
    cancelPendingReviewPosition();
    if (target) {
      const now = Date.now();
      recentWriteTimes.current = recentWriteTimes.current.filter(
        (t) => now - t < 30_000,
      );
      recentWriteTimes.current.push(now);
      lastWrittenSession.current = target.session;
      lastWrittenMove.current = target.move;
      writeReviewPosition(target);
    }
  }

  useEffect(() => {
    return () => {
      flushReviewPosition();
    };
  }, []);

  useLayoutEffect(() => {
    reviewSnapshots.current.set(reviewSession, {
      game,
      tree,
      recordedNodes,
      flipped,
      evaluations: analysis.evaluations,
      complete: analysis.status === 'complete',
      restartAnalysis:
        pendingAutoAnalyzeRef.current === game.id ||
        analysis.status === 'sweeping' ||
        analysis.status === 'refining',
    });
    const screen = flow.mobile ? flow.route.screen : desktop.screen;
    if (screen !== 'summary' && screen !== 'guided') return;
    // Retry and exploration can show a different position from the review.
    const move = retry ? retry.originId : current.id;
    if (!move || !recordedNodes.some((node) => node.id === move)) return;
    const nextPosition = { session: reviewSession, move };
    const storedPosition: ReviewPosition | undefined =
      history.state?.openChessReview;
    if (
      storedPosition?.session === reviewSession &&
      storedPosition.move === move
    ) {
      lastWrittenSession.current = reviewSession;
      lastWrittenMove.current = move;
      return;
    }
    const now = Date.now();
    recentWriteTimes.current = recentWriteTimes.current.filter(
      (t) => now - t < 30_000,
    );
    // Keep normal stepping immediate for Back/Forward; coalesce bursts well under
    // Safari WebKit's 100 history.replaceState calls per 30s quota.
    if (
      lastWrittenSession.current !== reviewSession ||
      recentWriteTimes.current.length < 60
    ) {
      flushReviewPosition(nextPosition);
      return;
    }
    pendingReviewPosition.current = nextPosition;
    if (positionWriteTimer.current === null) {
      positionWriteTimer.current = window.setTimeout(() => {
        positionWriteTimer.current = null;
        const queued = pendingReviewPosition.current;
        pendingReviewPosition.current = null;
        if (queued) flushReviewPosition(queued);
      }, 350);
    }
  });

  const restoreReview = useEffectEvent((event: PopStateEvent) => {
    cancelPendingReviewPosition();
    const selected = moveFromSheet.current;
    moveFromSheet.current = undefined;
    const route = flow.mobile
      ? event.state?.openChessScreen
      : event.state?.openChessDesktop;
    const stopOnExit = flow.mobile && route?.screen !== 'guided';
    if (stopOnExit) sounds.stop();
    if (route?.screen !== 'summary' && route?.screen !== 'guided') return;
    const stored: ReviewPosition | undefined = event.state?.openChessReview;
    // Selecting a move closes the sheet via Back and updates the underlying review.
    const position =
      selected && selected.session === stored?.session ? selected : stored;
    const snapshot = position && reviewSnapshots.current.get(position.session);
    if (!position || !snapshot || !snapshot.tree.nodes[position.move]) return;
    if (position.session === reviewSession && position.move === current.id)
      return;
    if (!stopOnExit) sounds.stop();
    setCurrentId(position.move);
    setRetry(undefined);
    setNotice('');
    if (route?.screen === 'guided') {
      syncResume(
        snapshot.game.id,
        snapshot.recordedNodes.findIndex((n) => n.id === position.move),
      );
    }
    if (position.session === reviewSession) return;

    shareVersion.current++;
    const activation = { id: snapshot.game.id };
    activeGame.current = activation;
    pendingAutoAnalyzeRef.current = undefined;
    setReviewSession(position.session);
    setGame(snapshot.game);
    setTree(snapshot.tree);
    setRecordedNodes(snapshot.recordedNodes);
    setFlipped(snapshot.flipped);
    setShowTakeaways(false);
    setImportOpen(false);
    setLineReplay(undefined);
    previousLine.current = undefined;
    analysis.reset(snapshot.evaluations);
    if (snapshot.complete) analysis.restore(snapshot.evaluations);
    if (snapshot.restartAnalysis) {
      startAnalysisFor({
        id: snapshot.game.id,
        activation,
        lineNodes: snapshot.recordedNodes,
        focusId: position.move,
        force: snapshot.complete || snapshot.game.id === demoId,
        preferCloud: snapshot.game.source === 'lichess',
      });
    }
  });

  useEffect(() => {
    const restore = (event: PopStateEvent) => restoreReview(event);
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  function syncResume(id: string, ply: number) {
    if (ply < 0) return;
    setResume((prev) =>
      prev?.id === id && prev.ply === ply ? prev : { id, ply },
    );
  }

  useEffect(() => {
    if (resume) {
      writeStorageItem('review-position', JSON.stringify(resume));
    }
  }, [resume]);

  useEffect(() => {
    if (analysis.status !== 'complete' || game.id === demoId || !openingReady)
      return;
    void db.games
      .update(game.id, { accuracy: report.accuracy })
      .catch(() => {});
  }, [analysis.status, game.id, openingReady, report]);

  function open(
    pgn: string,
    entry?: ImportedGame,
    ply?: number,
    mode: 'open' | 'link' | 'resume' = 'open',
    shared?: SharedLine,
    exploreStart = false,
    options?: {
      ephemeral?: boolean;
      flipped?: boolean;
      returnScreen?: 'puzzles' | 'openings';
    },
  ) {
    const parsed = parseGame(pgn);
    const clearHash = mode !== 'link';
    const line = mainline(parsed);
    setShowTakeaways(false);
    const selected = line[Math.min(line.length - 1, Math.max(0, ply ?? 0))];
    let exploration: LinePlayback | undefined;
    if (shared) {
      if (ply !== line.indexOf(selected))
        throw new Error('Invalid starting move.');
      exploration = startExploration(parsed, selected.id);
      for (const uci of shared.moves)
        exploration = exploreMove(exploration, uci);
    } else if (exploreStart) {
      exploration = startExploration(parsed, selected.id);
    }
    previousLine.current = undefined;
    if (mode === 'open') sounds.play('start');
    else sounds.stop();
    if (clearHash) shareVersion.current++;
    const id = entry?.id ?? (pgn === demoPgn ? demoId : `local-${randomId()}`);
    const activation = { id };
    activeGame.current = activation;
    const session = nextReviewSession();
    const position = { session, move: selected.id };
    setReviewSession(session);
    setGame({ id, pgn, source: entry?.source });
    setTree(parsed);
    setRecordedNodes(line);
    const entryProfile = recent.feeds.find(
      (feed) => feed.source === entry?.source,
    );
    setFlipped(
      options?.flipped ??
        shared?.flipped ??
        (entry?.source === 'bot' || entry?.source === 'pass-and-play'
          ? entry.source === 'bot' && entry.black === 'You'
          : Boolean(
              entry && playerColor(entry, entryProfile?.username) === 'black',
            )),
    );
    const resolvedReturn =
      options?.returnScreen ??
      (Boolean(options?.ephemeral) &&
      (flow.mobile
        ? flow.route.screen === 'puzzles'
        : desktop.screen === 'puzzles')
        ? 'puzzles'
        : undefined);
    setLineReplay(
      exploration
        ? {
            ...exploration,
            fromPuzzle: resolvedReturn === 'puzzles',
            returnScreen: resolvedReturn,
          }
        : undefined,
    );
    setCurrentId(selected.id);
    setRetry(undefined);
    setNotice('');
    setImportOpen(false);
    const imported: Evaluations = {};
    for (const [position, evaluation] of Object.entries(
      entry?.evaluations ?? {},
    )) {
      const node = line[Number(position)];
      if (node)
        imported[node.id] = {
          cp: evaluation.cp ?? null,
          mate: evaluation.mate ?? null,
          pv: evaluation.pv ?? [],
          depth: 0,
        };
    }
    pendingAutoAnalyzeRef.current = undefined;
    if (!exploration && (mode === 'link' || mode === 'resume')) {
      syncResume(id, line.indexOf(selected));
    }
    if (
      flow.mobile &&
      exploreStart &&
      options?.ephemeral &&
      flow.route.screen === 'puzzles'
    ) {
      // Keep the solver route and its active puzzle. Back dismisses only the line.
      flow.visit({ ...flow.route, overlay: 'line' });
    } else if (
      flow.mobile &&
      exploreStart &&
      options?.ephemeral &&
      options?.returnScreen === 'openings'
    ) {
      // Push a single exploration entry above Openings so Return lands directly back in Openings.
      flow.visit({ screen: 'guided', overlay: 'line' });
    } else if (flow.mobile) {
      if (!clearHash) {
        // Consume the deep link once. Internal Back entries must not reimport it.
        safeHistoryReplace(history.state, location.pathname + location.search);
        flow.visit({ screen: 'summary' }, { skipAnimation: true });
        flushReviewPosition(position);
      }
      const shouldReplace =
        clearHash &&
        (flow.route.screen === 'play-online-live' ||
          ['import', 'options'].includes(
            history.state?.openChessScreen?.overlay,
          ));
      flow.visit(
        { screen: clearHash ? 'summary' : 'guided' },
        { replace: shouldReplace, transition: 'push' },
      );
      flushReviewPosition(position);
      if (shared || exploreStart)
        flow.visit({ screen: 'guided', overlay: 'line' });
    } else {
      flushReviewPosition();
      desktop.visit(mode === 'open' ? 'summary' : 'guided', {
        newReview: true,
      });
    }
    analysis.reset(id === demoId ? demoEvaluations() : imported);
    if (clearHash && location.hash)
      safeHistoryReplace(history.state, location.pathname + location.search);

    if (id !== demoId && !options?.ephemeral) {
      const autoAnalyze =
        flow.mobile ||
        entryProfile ||
        entry?.source === 'bot' ||
        entry?.source === 'pass-and-play';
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
      if (autoAnalyze) pendingAutoAnalyzeRef.current = id;
      void db.reviews
        .get(id)
        .then((review) => {
          if (pendingAutoAnalyzeRef.current === id) {
            pendingAutoAnalyzeRef.current = undefined;
          }
          const cached =
            activeGame.current === activation && review
              ? sanitizeCachedEvaluations(review.payload)
              : null;
          if (cached) {
            const mateDecision = decisionBeforeMate(line);
            const decision = line.findIndex((node) => node.id === mateDecision);
            const needsReanalysis =
              decision > 0 && !cached[line[decision - 1].id]?.pv?.length;
            analysis.restore(cached);
            if (needsReanalysis) {
              startAnalysisFor({
                id,
                activation,
                lineNodes: line,
                focusId: selected.id,
                force: true,
                preferCloud: entry?.source === 'lichess',
              });
            }
          } else if (activeGame.current === activation && autoAnalyze) {
            startAnalysisFor({
              id,
              activation,
              lineNodes: line,
              focusId: selected.id,
              force: false,
              preferCloud: entry?.source === 'lichess',
            });
          }
        })
        .catch(() => {
          if (pendingAutoAnalyzeRef.current === id) {
            pendingAutoAnalyzeRef.current = undefined;
          }
          if (activeGame.current === activation && autoAnalyze) {
            startAnalysisFor({
              id,
              activation,
              lineNodes: line,
              focusId: selected.id,
              force: false,
              preferCloud: entry?.source === 'lichess',
            });
          }
        });
    }
  }

  function safeOpen(...args: Parameters<typeof open>): boolean {
    try {
      open(...args);
      return true;
    } catch (error) {
      setNotice(errorText(error));
      return false;
    }
  }

  const loadHash = useEffectEvent(() => {
    const version = ++shareVersion.current;
    void decodeShare(location.hash)
      .then((decoded) => {
        if (decoded && version === shareVersion.current)
          open(decoded.pgn, undefined, decoded.ply, 'link', decoded.line);
      })
      .catch(() => {
        if (version === shareVersion.current)
          setNotice('This game link could not be opened.');
      });
  });

  useEffect(() => {
    loadHash();
    const onHashChange = () => loadHash();
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function navigate(id: string, enteringGuided = false) {
    if (lineReplay) return;
    const next = tree.nodes[id];
    const moved =
      next?.parentId === current.id
        ? next
        : current.parentId === next?.id
          ? current
          : undefined;
    if (!retry && (!flow.mobile || flow.route.screen === 'guided') && moved) {
      const recordedEnd =
        moved.id === nodes.at(-1)?.id &&
        ['1-0', '0-1', '1/2-1/2'].includes(tree.tags.Result);
      sounds.playMove(moved.san, moved.fen, recordedEnd);
    } else if (id !== current.id) {
      sounds.stop();
    }
    setCurrentId(id);
    setRetry(undefined);
    setNotice('');
    if (isGuided || enteringGuided) {
      syncResume(
        game.id,
        nodes.findIndex((node) => node.id === id),
      );
    }
  }

  function navigateFromMoves(id: string) {
    if (!lineReplay)
      moveFromSheet.current = { session: reviewSession, move: id };
    navigate(id);
  }

  const { playMove: playBoardMove, stop: stopBoardSounds } = sounds;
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

  const exitedLineRoute =
    Boolean(lineReplay) &&
    (isMobileFlow
      ? mobileRoute.overlay !== 'line'
      : desktop.screen !== 'guided');
  if (exitedLineRoute && lineReplay) {
    if (lineReplay.exploring) setNotice('');
    setLineReplay(undefined);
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
          setRetry(undefined);
          setCurrentId(retry.originId);
          if (isMobileFlow) mobileBack('guided');
        } else {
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
    playBoardMove,
    onlineLocked,
  ]);

  function move(uci: string) {
    if (lineReplay?.exploring) {
      if (lineReplay.practice === 'engine' || terminal) return false;
      try {
        setLineReplay(exploreMove(lineReplay, uci));
        setNotice('');
        return true;
      } catch {
        return false;
      }
    }
    if (lineReplay || retry?.attempt?.position) return false;
    try {
      const played = playMove(tree, current.id, uci);
      const { san, fen } = played.tree.nodes[played.nodeId];
      if (retry && retry.parentId === current.id) {
        const verdict = gradeRetry(current.fen, uci, retry.best);
        if (verdict.uncertain) {
          if (onlineLocked || isOnlineGameActive()) {
            setNotice('Move checking is paused during an online game.');
            return false;
          }
          setRetry({
            ...retry,
            checking: { uci, san, fen },
            attempt: undefined,
          });
          setNotice(`Checking ${san} against the recommendation…`);
          return false;
        }
        setNotice(verdict.explanation);
        if (!verdict.accepted) {
          setRetry({
            ...retry,
            attempt: verdict.punishment
              ? { remaining: [uci, ...verdict.punishment] }
              : undefined,
          });
          return false;
        }
        setRetry(undefined);
        sounds.playMove(san, fen);
        setCurrentId(retry.originId);
        if (flow.mobile) flow.back('guided');
        return false;
      } else {
        setNotice('');
      }
      sounds.playMove(san, fen);
      setTree(played.tree);
      setCurrentId(played.nodeId);
      if (isGuided) {
        syncResume(
          game.id,
          mainline(played.tree).findIndex((n) => n.id === played.nodeId),
        );
      }
      return true;
    } catch {
      setNotice('That move is not legal in this position.');
      return false;
    }
  }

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
    else if (retry) navigate(retry.originId);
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

  function showCoachingLine(
    kind: 'played' | 'alternative',
    line: CoachingLine,
  ) {
    if (!current.parentId || retry || lineReplay) return;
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
      analysis.evaluations[current.parentId],
    );
    if (!next) return;
    setLineReplay(next);
    if (flow.mobile) flow.visit({ screen: 'guided', overlay: 'line' });
  }

  function seek(cursor: number, playing = false) {
    setLineReplay((active) => active && seekLine(active, cursor, playing));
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

  function explore() {
    setLineReplay(startExploration(tree, current.id));
    setNotice('');
    if (flow.mobile)
      flow.visit(
        { screen: 'guided', overlay: 'line' },
        flow.route.overlay === 'more',
      );
  }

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

  async function share() {
    try {
      const sharedTree = lineReplay?.exploring ? lineReplay.tree : tree;
      const selected = lineReplay?.exploring
        ? lineReplay.ids[lineReplay.cursor]
        : current.id;
      const path = historyTo(sharedTree, selected);
      const original = mainline(parseGame(game.pgn));
      let ply = 0;
      const origin =
        path.length - (lineReplay?.exploring ? lineReplay.cursor : 0);
      while (ply < origin && original[ply + 1]?.uci === path[ply]) ply++;
      const branch =
        lineReplay?.exploring || ply < path.length
          ? { moves: path.slice(ply), flipped }
          : undefined;
      const url = new URL(location.href);
      url.hash = await encodeShare(game.pgn, ply, branch);
      try {
        if (!navigator.clipboard?.writeText)
          throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(url.href);
        setNotice('Game link copied.');
      } catch {
        setNotice('Game link is in the address bar.');
        safeHistoryReplace(history.state, url.href);
      }
    } catch {
      setNotice('This game could not be copied as a link.');
    }
  }

  function startAnalysisFor({
    id,
    activation,
    lineNodes,
    focusId,
    force,
    preferCloud,
  }: {
    id: string;
    activation: { id: string };
    lineNodes: typeof nodes;
    focusId: string;
    force: boolean;
    preferCloud: boolean;
  }) {
    const bookIds =
      openingLookupRef.current?.traceOpening(
        lineNodes,
        decisionBeforeMate(lineNodes),
      ).ids ?? new Set<string>();
    void analysis.start(
      lineNodes,
      bookIds,
      focusId,
      (payload) => {
        if (activeGame.current === activation && id !== demoId) {
          void db.reviews
            .put({ id, gameId: id, createdAt: Date.now(), payload })
            .catch(() => {
              setNotice(
                'The review is ready. Browser storage could not save it.',
              );
            });
        }
      },
      force,
      preferCloud,
    );
  }

  function analyze() {
    startAnalysisFor({
      id: game.id,
      activation: activeGame.current,
      lineNodes: nodes,
      focusId: current.id,
      force: analysis.status === 'complete' || game.id === demoId,
      preferCloud: game.source === 'lichess',
    });
  }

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

  function showImport() {
    if (flow.mobile)
      flow.visit(
        { screen: flow.route.screen, overlay: 'import' },
        Boolean(flow.route.overlay),
      );
    else {
      setDesktopTab(undefined);
      setImportOpen(true);
    }
  }
  function openProvider(source: 'chess.com' | 'lichess') {
    setDesktopTab(source);
    setImportOpen(true);
  }
  function showDesktopMove(id: string) {
    setShowTakeaways(false);
    navigate(id, true);
    desktop.visit('guided');
  }
  function showMove(id: string) {
    navigate(id, true);
    flow.visit({ screen: 'guided' }, flow.route.screen === 'guided');
  }

  const keys = nodes.filter((node) => report.turningPoints.includes(node.id));
  const nextKey = keys.find(
    (node) => nodes.indexOf(node) > nodes.indexOf(current),
  );
  const attempt = retry?.attempt;
  const preview = lineReplay
    ? { tree: lineReplay.tree, nodeId: lineReplay.ids[lineReplay.cursor] }
    : attempt?.position;
  const lines = report.moves[current.id]?.lines;
  const coachingActions = [
    {
      kind: 'played' as const,
      label: 'Show consequence',
      line: lines?.played,
    },
    {
      kind: 'alternative' as const,
      label: 'Show better line',
      line: lines?.alternative,
    },
  ].flatMap(({ kind, label, line }) =>
    line ? [{ kind, label, onClick: () => showCoachingLine(kind, line) }] : [],
  );
  const retryAction = attempt
    ? {
        label: !preview
          ? 'Replay punishment'
          : attempt.remaining.length
            ? 'Next replay move'
            : 'Try again',
        onClick: stepPunishment,
      }
    : { label: 'Reveal move', onClick: reveal };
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

  const displayTree = preview?.tree ?? tree;
  const displayNode = displayTree.nodes[preview?.nodeId ?? current.id];
  const visual = useVisualCoaching(
    displayNode.fen + (lineReplay ? 'line' : 'game') + (retry ? 'retry' : ''),
  );
  const bookMove = report.moves[current.id]?.label === 'book';
  const marks = useMemo(() => {
    if (
      exploring ||
      retry ||
      !visual.layers.coach ||
      (!lineReplay && !finished)
    )
      return [];
    const cursor = lineReplay?.cursor;
    const parent =
      displayNode.parentId && displayTree.nodes[displayNode.parentId];
    const next = lineReplay
      ? displayTree.nodes[lineReplay.ids[lineReplay.cursor + 1]]?.uci
      : lines?.played?.moves[1];
    return teachingMarks(displayNode.fen, {
      last:
        cursor !== 0 && parent && displayNode.uci
          ? {
              fen: parent.fen,
              move: displayNode.uci,
              book: !lineReplay && bookMove,
              better: cursor === 1 && !!lineReplay?.best,
            }
          : undefined,
      next: next ?? undefined,
      opponent: cursor === undefined || cursor % 2 === 1,
    });
  }, [
    exploring,
    retry,
    visual.layers.coach,
    lineReplay,
    finished,
    displayTree,
    displayNode,
    lines,
    bookMove,
  ]);

  function reveal() {
    if (!retry) return;
    sounds.stop();
    setRetry({ ...retry, checking: undefined, hints: [] });
    const played = playMove(tree, retry.parentId, retry.best);
    setNotice(`Recommended move: ${played.tree.nodes[played.nodeId].san}.`);
  }

  function finishReview() {
    setShowTakeaways(true);
    removeStorageItem('review-position');
    setResume(null);
    if (flow.mobile) flow.back('summary');
    else desktop.back('summary');
  }

  const startExplore = (mobile: boolean) => {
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
  };

  const workspaceProps: ReviewWorkspaceProps = {
    boardSounds: sounds,
    visuals: { ...visual, marks },
    nodes: preview?.tree.nodes ?? tree.nodes,
    currentId: preview?.nodeId ?? current.id,
    mainline: nodes.map((node) => node.id),
    review: presented,
    recap,
    skills,
    onExplore: explore,
    evaluation:
      onlineLocked || practice
        ? undefined
        : exploring
          ? explored?.score
          : preview
            ? undefined
            : analysis.evaluations[current.id],
    evaluations: onlineLocked ? {} : analysis.evaluations,
    white: tree.tags.White ?? 'White',
    black: tree.tags.Black ?? 'Black',
    opening: book.name,
    isRetrying: Boolean(retry),
    isReplaying: Boolean(
      (preview && !exploring) || practice === 'engine' || terminal,
    ),
    coachingActions,
    coachingReplay: lineReplay && {
      title: practice ? 'Practice vs engine' : lineReplay.title,
      explore: exploring
        ? {
            fromPuzzle:
              Boolean(lineReplay?.fromPuzzle) ||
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
            play: suggestion ? () => move(suggestion) : undefined,
            share: () => void share(),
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
    },
    retryAction,
    onHint:
      retry && !attempt && retry.hints.length
        ? () => {
            setNotice(retry.hints[0]);
            setRetry({
              ...retry,
              checking: undefined,
              hints: retry.hints.slice(1),
            });
          }
        : undefined,
    onRevealRetry: attempt && !preview ? reveal : undefined,
    onExitRetry: exitRetry,
    notice,
    analysisStatus: analysis.status,
    analysisProgress: analysis.progress,
    analysisError: analysis.error,
    onAnalyze: analyze,
    onCancel: analysis.cancel,
    theme,
    onNavigate: navigate,
    onMove: move,
    onRetry: startRetry,
    onShare: () => void share(),
    onImport: showImport,
    onThemeChange,
  };

  return {
    gameId: game.id,
    desktopTab,
    isImportOpen,
    setImportOpen,
    resume,
    clearResumeIfDeleted: (id: string) => {
      if (activeGame.current.id === id) analysis.cancel();
      if (resume?.id === id) {
        removeStorageItem('review-position');
        setResume(null);
      }
    },
    flipped,
    toggleFlip: () => setFlipped((value) => !value),
    showTakeaways,
    clearTakeaways: () => setShowTakeaways(false),
    finished,
    pausedForCoach:
      !finished ||
      (flow.mobile ? Boolean(flow.route.overlay) : !isGuided || isImportOpen) ||
      Boolean(retry || preview || lineReplay),
    hasLineReplay: Boolean(lineReplay),
    hasRetry: Boolean(retry),
    hasNextKey: Boolean(nextKey),
    nextKeyId: nextKey?.id,
    firstReviewNodeId: keys[0]?.id ?? current.id,
    firstMobileSummaryNodeId: keys[0]?.id ?? nodes[1]?.id ?? root.id,
    open,
    safeOpen,
    navigate,
    navigateFromMoves,
    showImport,
    openProvider,
    showDesktopMove,
    showMove,
    startExplore,
    closeCoachingLine,
    exitRetry,
    finishReview,
    workspaceProps,
  };
}
