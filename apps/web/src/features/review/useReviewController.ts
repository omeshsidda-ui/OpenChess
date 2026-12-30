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
  decisionBeforeMate,
  gameRecap,
  narrate,
  reviewGame,
  teachingMarks,
} from '@openchess/review-engine';
import type { useBoardSounds } from '@/shared/board/boardSounds';
import { triggerHaptic } from '@/shared/lib/nativeMotion';
import { useVisualCoaching } from '@/shared/coach/VisualCoaching';
import {
  db,
  decodeShare,
  type ImportedGame,
  type SharedLine,
} from '@/shared/data';
import type { RecentGames } from '@/shared/data/recentGames';
import { demoEvaluations, demoPgn, demoTree } from '@/shared/lib/demo';
import type {
  DesktopFlowHandle,
  MobileFlowHandle,
} from '@/shared/lib/navigationTypes';
import { randomId } from '@/shared/lib/randomId';
import { removeStorageItem, writeStorageItem } from '@/shared/lib/safeStorage';
import { useOpeningHistoryNarrative } from '@/shared/openings/useOpeningHistoryNarrative';
import { exploreMove, startExploration } from './exploration';
import type { LinePlayback } from './linePlayback';
import {
  createReviewPositionWriter,
  demoId,
  demoNodes,
  errorText,
  extractImportedEvaluations,
  loadCachedReview,
  nextReviewSession,
  persistOpenedGame,
  readReviewPosition,
  resolveInitialFlip,
  safeHistoryReplace,
  shareReviewLink,
  type ReviewGame,
  type ReviewPosition,
  type ReviewSnapshot,
  type SavedResumePosition,
} from './reviewPersistence';
import { useReviewPreferences } from './reviewPreferences';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';
import { useAnalysis } from './useAnalysis';
import { useCoachingPlayback } from './useCoachingPlayback';
import { useReviewRetry } from './useReviewRetry';
import { useSkills } from './useSkills';

export { errorText };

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
  const [positionWriter] = useState(() =>
    createReviewPositionWriter(reviewSession),
  );
  const reviewSnapshots = useRef(new Map<string, ReviewSnapshot>());
  const moveFromSheet = useRef<ReviewPosition>(undefined);
  const [resume, setResume] = useState<SavedResumePosition | null>(
    readReviewPosition,
  );
  const [isImportOpen, setImportOpen] = useState(false);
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
  const audience =
    reviewPrefs.reviewSide === 'w'
      ? 'White'
      : reviewPrefs.reviewSide === 'b'
        ? 'Black'
        : matches.length === 1
          ? matches[0]
          : undefined;
  const finished =
    analysis.status === 'complete' ||
    (game.id === demoId && analysis.status === 'idle');
  const activeScreen = flow.mobile ? flow.route.screen : desktop.screen;
  const { openingLookup, openingReady, book, historyText } =
    useOpeningHistoryNarrative({
      game,
      nodes,
      saved,
      audience,
      username,
      finished,
      enabled:
        activeScreen === 'summary' ||
        activeScreen === 'guided' ||
        analysis.status !== 'idle' ||
        game.id !== demoId,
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

  const retryCtrl = useReviewRetry({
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
    onNavigate: (id) => navigate(id),
    setCurrentId,
    setNotice,
  });

  const playback = useCoachingPlayback({
    tree,
    nodes,
    current,
    report,
    evaluations: analysis.evaluations,
    isImportOpen,
    isRetrying: Boolean(retryCtrl.retry),
    notice,
    setNotice,
    sounds,
    flow,
    desktop,
  });

  const { retry, setRetry } = retryCtrl;
  const { lineReplay, resetLineReplay } = playback;

  const skills = useSkills({
    nodes: recordedNodes,
    report,
    book: book.ids,
    finished: finished && openingReady,
    side: audience === 'White' ? 'w' : audience === 'Black' ? 'b' : undefined,
    activeId: !retry && !lineReplay && isGuided ? current.id : undefined,
    paused: flow.mobile ? !!flow.route.overlay : isImportOpen,
    onSkillEarned: () => {
      sounds.play('skill-unlock');
      triggerHaptic('success');
    },
  });

  const activeGame = useRef({ id: game.id });
  const shareVersion = useRef(0);

  useEffect(() => () => positionWriter.flush(), [positionWriter]);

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
    const moveId = retry ? retry.originId : current.id;
    if (!moveId || !recordedNodes.some((node) => node.id === moveId)) return;
    positionWriter.sync({ session: reviewSession, move: moveId });
  });

  function syncResume(id: string, ply: number) {
    if (ply < 0) return;
    setResume((prev) =>
      prev?.id === id && prev.ply === ply ? prev : { id, ply },
    );
  }

  useEffect(() => {
    if (resume) writeStorageItem('review-position', JSON.stringify(resume));
  }, [resume]);

  useEffect(() => {
    if (analysis.status !== 'complete' || game.id === demoId || !openingReady)
      return;
    void db.games
      .update(game.id, { accuracy: report.accuracy })
      .catch(() => {});
  }, [analysis.status, game.id, openingReady, report]);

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

  const restoreReview = useEffectEvent((event: PopStateEvent) => {
    positionWriter.cancel();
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
    resetLineReplay(undefined);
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
    setFlipped(
      resolveInitialFlip({
        explicitFlipped: options?.flipped,
        shared,
        entry,
        feeds: recent.feeds,
      }),
    );
    const resolvedReturn =
      options?.returnScreen ??
      (Boolean(options?.ephemeral) &&
      (flow.mobile
        ? flow.route.screen === 'puzzles'
        : desktop.screen === 'puzzles')
        ? 'puzzles'
        : undefined);
    resetLineReplay(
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
    const imported = extractImportedEvaluations(entry, line);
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
      flow.visit({ ...flow.route, overlay: 'line' });
    } else if (
      flow.mobile &&
      exploreStart &&
      options?.ephemeral &&
      options?.returnScreen === 'openings'
    ) {
      flow.visit({ screen: 'guided', overlay: 'line' });
    } else if (flow.mobile) {
      if (!clearHash) {
        safeHistoryReplace(history.state, location.pathname + location.search);
        flow.visit({ screen: 'summary' }, { skipAnimation: true });
        positionWriter.flush(position);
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
      positionWriter.flush(position);
      if (shared || exploreStart)
        flow.visit({ screen: 'guided', overlay: 'line' });
    } else {
      positionWriter.flush();
      desktop.visit(mode === 'open' ? 'summary' : 'guided', {
        newReview: true,
      });
    }
    analysis.reset(id === demoId ? demoEvaluations() : imported);
    if (clearHash && location.hash)
      safeHistoryReplace(history.state, location.pathname + location.search);

    if (id !== demoId && !options?.ephemeral) {
      const entryProfile = recent.feeds.find(
        (feed) => feed.source === entry?.source,
      );
      const autoAnalyze =
        flow.mobile ||
        Boolean(entryProfile) ||
        entry?.source === 'bot' ||
        entry?.source === 'pass-and-play';
      persistOpenedGame(id, pgn, parsed, entry);
      if (autoAnalyze) pendingAutoAnalyzeRef.current = id;
      const runAnalysis = (force: boolean) =>
        startAnalysisFor({
          id,
          activation,
          lineNodes: line,
          focusId: selected.id,
          force,
          preferCloud: entry?.source === 'lichess',
        });
      void loadCachedReview(id, line)
        .then((result) => {
          if (pendingAutoAnalyzeRef.current === id)
            pendingAutoAnalyzeRef.current = undefined;
          if (activeGame.current !== activation) return;
          if (result) {
            analysis.restore(result.cached);
            if (result.needsReanalysis) runAnalysis(true);
          } else if (autoAnalyze) {
            runAnalysis(false);
          }
        })
        .catch(() => {
          if (pendingAutoAnalyzeRef.current === id)
            pendingAutoAnalyzeRef.current = undefined;
          if (activeGame.current === activation && autoAnalyze)
            runAnalysis(false);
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

  function move(uci: string) {
    if (lineReplay?.exploring) return playback.handleExploreMove(uci);
    if (lineReplay || retryCtrl.retryPreview) return false;
    try {
      const played = playMove(tree, current.id, uci);
      const { san, fen } = played.tree.nodes[played.nodeId];
      if (retry && retry.parentId === current.id) {
        return retryCtrl.handleRetryMove(uci, { san, fen });
      }
      setNotice('');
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
      sounds.play('illegal');
      triggerHaptic('error');
      setNotice('That move is not legal in this position.');
      return false;
    }
  }

  async function share() {
    setNotice(
      await shareReviewLink({
        gamePgn: game.pgn,
        tree,
        currentId: current.id,
        lineReplay,
        flipped,
      }),
    );
  }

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

  function finishReview() {
    setShowTakeaways(true);
    removeStorageItem('review-position');
    setResume(null);
    if (flow.mobile) flow.back('summary');
    else desktop.back('summary');
  }

  const keys = nodes.filter((node) => report.turningPoints.includes(node.id));
  const nextKey = keys.find(
    (node) => nodes.indexOf(node) > nodes.indexOf(current),
  );
  const preview = lineReplay
    ? { tree: lineReplay.tree, nodeId: lineReplay.ids[lineReplay.cursor] }
    : retryCtrl.retryPreview;
  const displayTree = preview?.tree ?? tree;
  const displayNode = displayTree.nodes[preview?.nodeId ?? current.id];
  const visual = useVisualCoaching(
    displayNode.fen + (lineReplay ? 'line' : 'game') + (retry ? 'retry' : ''),
  );
  const bookMove = report.moves[current.id]?.label === 'book';
  const marks = useMemo(() => {
    if (
      playback.exploring ||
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
      : playback.lines?.played?.moves[1];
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
    playback.exploring,
    playback.lines,
    retry,
    visual.layers.coach,
    lineReplay,
    finished,
    displayTree,
    displayNode,
    bookMove,
  ]);

  const actionsRef = useRef({
    navigate,
    move,
    startRetry: retryCtrl.startRetry,
    exitRetry: retryCtrl.exitRetry,
    explore: playback.explore,
    analyze,
    cancel: analysis.cancel,
    share: () => void share(),
    showImport,
    onThemeChange,
    toggleVisual: visual.toggle,
    selectVisual: visual.select,
  });
  useLayoutEffect(() => {
    actionsRef.current = {
      navigate,
      move,
      startRetry: retryCtrl.startRetry,
      exitRetry: retryCtrl.exitRetry,
      explore: playback.explore,
      analyze,
      cancel: analysis.cancel,
      share: () => void share(),
      showImport,
      onThemeChange,
      toggleVisual: visual.toggle,
      selectVisual: visual.select,
    };
  });

  const stableActions = useMemo(
    () => ({
      onNavigate: (id: string) => actionsRef.current.navigate(id),
      onMove: (uci: string) => actionsRef.current.move(uci),
      onRetry: () => actionsRef.current.startRetry(),
      onExitRetry: () => actionsRef.current.exitRetry(),
      onExplore: () => actionsRef.current.explore(),
      onAnalyze: () => actionsRef.current.analyze(),
      onCancel: () => actionsRef.current.cancel(),
      onShare: () => actionsRef.current.share(),
      onImport: () => actionsRef.current.showImport(),
      onThemeChange: () => actionsRef.current.onThemeChange(),
      toggleVisual: (layer: 'coach' | 'best') =>
        actionsRef.current.toggleVisual(layer),
      selectVisual: (square: string) => actionsRef.current.selectVisual(square),
    }),
    [],
  );

  const mainlineIds = useMemo(() => nodes.map((node) => node.id), [nodes]);
  const visuals = useMemo(
    () => ({
      layers: visual.layers,
      focus: visual.focus,
      toggle: stableActions.toggleVisual,
      select: stableActions.selectVisual,
      marks,
    }),
    [visual.layers, visual.focus, stableActions, marks],
  );
  const evaluations = useMemo(
    () => (onlineLocked ? {} : analysis.evaluations),
    [onlineLocked, analysis.evaluations],
  );
  const evaluation =
    onlineLocked || playback.practice
      ? undefined
      : playback.exploring
        ? playback.explored?.score
        : preview
          ? undefined
          : analysis.evaluations[current.id];
  const coachingReplay = playback.buildCoachingReplay({
    onShare: () => void share(),
    onPlaySuggestion: (uci) => {
      move(uci);
    },
  });

  const activeNodes = preview?.tree.nodes ?? tree.nodes;
  const activeCurrentId = preview?.nodeId ?? current.id;
  const whiteName = tree.tags.White ?? 'White';
  const blackName = tree.tags.Black ?? 'Black';
  const isRetrying = Boolean(retry);
  const isReplaying = Boolean(
    (preview && !playback.exploring) ||
    playback.practice === 'engine' ||
    playback.terminal,
  );

  const workspaceProps: ReviewWorkspaceProps = useMemo(
    () => ({
      boardSounds: sounds,
      visuals,
      flipped,
      nodes: activeNodes,
      currentId: activeCurrentId,
      mainline: mainlineIds,
      review: presented,
      recap,
      skills,
      onExplore: stableActions.onExplore,
      evaluation,
      evaluations,
      white: whiteName,
      black: blackName,
      opening: book.name,
      isRetrying,
      isReplaying,
      coachingActions: playback.coachingActions,
      coachingReplay,
      retryAction: retryCtrl.retryAction,
      onHint: retryCtrl.onHint,
      onRevealRetry: retryCtrl.onRevealRetry,
      onExitRetry: stableActions.onExitRetry,
      notice,
      analysisStatus: analysis.status,
      analysisProgress: analysis.progress,
      analysisError: analysis.error,
      onAnalyze: stableActions.onAnalyze,
      onCancel: stableActions.onCancel,
      theme,
      onNavigate: stableActions.onNavigate,
      onMove: stableActions.onMove,
      onRetry: stableActions.onRetry,
      onShare: stableActions.onShare,
      onImport: stableActions.onImport,
      onThemeChange: stableActions.onThemeChange,
    }),
    [
      sounds,
      visuals,
      flipped,
      activeNodes,
      activeCurrentId,
      mainlineIds,
      presented,
      recap,
      skills,
      stableActions,
      evaluation,
      evaluations,
      whiteName,
      blackName,
      book.name,
      isRetrying,
      isReplaying,
      playback.coachingActions,
      coachingReplay,
      retryCtrl.retryAction,
      retryCtrl.onHint,
      retryCtrl.onRevealRetry,
      notice,
      analysis.status,
      analysis.progress,
      analysis.error,
      theme,
    ],
  );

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
    openProvider: (source: 'chess.com' | 'lichess') => {
      setDesktopTab(source);
      setImportOpen(true);
    },
    showDesktopMove: (id: string) => {
      setShowTakeaways(false);
      navigate(id, true);
      desktop.visit('guided');
    },
    showMove: (id: string) => {
      navigate(id, true);
      flow.visit({ screen: 'guided' }, flow.route.screen === 'guided');
    },
    startExplore: playback.startExplore,
    closeCoachingLine: playback.closeCoachingLine,
    exitRetry: retryCtrl.exitRetry,
    finishReview,
    workspaceProps,
  };
}
