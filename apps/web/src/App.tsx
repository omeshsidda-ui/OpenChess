import {
  startExploration,
  exploreMove,
  historyTo,
  useExploration,
} from './exploration';
import type { SharedLine } from './data';
import { useBoardSounds } from './boardSounds';
import { createEngine } from '@openchess/engine-uci';
import { readReviewStrength, reviewBudgets } from './reviewStrength';
import { CoachProvider } from './ui/Coach';
import { useVisualCoaching } from './ui/VisualCoaching';
import { prepareLine, seekLine, type LinePlayback } from './linePlayback';
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { mainline, parseGame, playMove, type MoveTree } from '@openchess/core';
import {
  decisionBeforeMate,
  gradeRetry,
  teachingMarks,
  narrate,
  gameRecap,
  retryHints,
  reviewGame,
  type CoachingLine,
} from '@openchess/review-engine';
import { useOpeningHistoryNarrative } from './useOpeningHistoryNarrative';
import { useRecentGames, playerColor } from './useRecentGames';
import { RecentList } from './ui/RecentGames';
import { DesktopHistory, DesktopHome } from './ui/DesktopHome';
import { useDesktopFlow } from './useDesktopFlow';
import type { OnlineSeekConfig } from './ui/MobilePlayOnline';
import {
  LICHESS_SEEK_POOLS,
  isOnlineGameActive,
  useOnlineGameActive,
} from './lichess';
import {
  readStorageItem,
  removeStorageItem,
  writeStorageItem,
} from './safeStorage';
import { useBotGame } from './useBotGame';
import { useLichessAccount } from './useLichessAccount';
import { useLichessGame } from './useLichessGame';
import {
  puzzleBackView,
  usePuzzles,
  type PuzzleMode,
  type PuzzleView,
} from './usePuzzles';
import { useSkills } from './useSkills';
import { useMobileFlow } from './useMobileFlow';
import type { ReviewWorkspaceProps } from './ui/ReviewWorkspace';
import { demoEvaluations, demoPgn, demoTree } from './demo';
import { useAnalysis, type Evaluations } from './useAnalysis';
import { db, decodeShare, encodeShare, type ImportedGame } from './data';

const ReviewWorkspace = lazy(() =>
  import('./ui/ReviewWorkspace').then((m) => ({
    default: m.ReviewWorkspace,
  })),
);
const MobileGames = lazy(() =>
  import('./ui/MobileGames').then((m) => ({ default: m.MobileGames })),
);
const MobilePlayLive = lazy(() =>
  import('./ui/MobilePlay').then((m) => ({ default: m.MobilePlayLive })),
);
const MobilePlayOnlineLive = lazy(() =>
  import('./ui/MobilePlayOnline').then((m) => ({
    default: m.MobilePlayOnlineLive,
  })),
);
const MobileSummary = lazy(() =>
  import('./ui/MobileSummary').then((m) => ({ default: m.MobileSummary })),
);
const MobileGuided = lazy(() =>
  import('./ui/MobileGuided').then((m) => ({ default: m.MobileGuided })),
);
const MobileSheet = lazy(() =>
  import('./ui/MobileSheet').then((m) => ({ default: m.MobileSheet })),
);
const LichessSettingsPanel = lazy(() =>
  import('./ui/LichessAccountUI').then((m) => ({
    default: m.LichessSettingsPanel,
  })),
);
const MobilePuzzles = lazy(() =>
  import('./ui/PuzzlesPanel').then((m) => ({ default: m.MobilePuzzles })),
);
const MobilePuzzleHub = lazy(() =>
  import('./ui/MobilePuzzleHub').then((m) => ({ default: m.MobilePuzzleHub })),
);
const ImportDialog = lazy(() =>
  import('./ImportDialog').then((m) => ({ default: m.ImportDialog })),
);

const demoNodes = mainline(demoTree);
const demoId = 'openchess-demo';
type Retry = {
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

function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export default function App() {
  const flow = useMobileFlow();
  const desktop = useDesktopFlow(flow.mobile);
  const isGuided = (flow.mobile ? flow.route.screen : desktop.screen) === 'guided';
  const sounds = useBoardSounds();
  const recent = useRecentGames();
  const [desktopTab, setDesktopTab] = useState<'chess.com' | 'lichess'>();
  const [pendingAnalysis, queueAnalysis] = useState<string>();
  const retryOrigin = useRef<string | undefined>(undefined);
  const [tree, setTree] = useState<MoveTree>(demoTree);
  const [recordedNodes, setRecordedNodes] = useState(demoNodes);
  const [currentId, setCurrentId] = useState(() =>
    flow.mobile ? demoNodes[6].id : demoTree.rootId,
  );
  const [game, setGame] = useState<{
    id: string;
    pgn: string;
    source?: ImportedGame['source'];
  }>({ id: demoId, pgn: demoPgn });
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    readStorageItem('openchess-theme') === 'light' ? 'light' : 'dark',
  );
  const [resume, setResume] = useState<{ id: string; ply: number } | null>(
    () => {
      try {
        const value = JSON.parse(
          readStorageItem('review-position') ?? 'null',
        );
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
  const [lineReplay, setLineReplay] = useState<LinePlayback>();
  const previousLine = useRef<LinePlayback>(undefined);
  const [flipped, setFlipped] = useState(false);
  const [onlineSeekConfig, setOnlineSeekConfig] = useState<OnlineSeekConfig>({
    pool: LICHESS_SEEK_POOLS[0],
    rated: true,
    colorPref: 'random',
    subView: 'seek',
  });
  const [notice, setNotice] = useState('');
  const onlineLocked = useOnlineGameActive();
  const analysis = useAnalysis(demoEvaluations());
  const saved = useLiveQuery(
    async () => {
      try {
        return await db.games.orderBy('savedAt').reverse().toArray();
      } catch {
        return [];
      }
    },
    [],
    [],
  );
  const nodes = useMemo(() => mainline(tree), [tree]);
  const profile = recent.feeds.find((feed) => feed.source === game.source);
  const username = profile?.username.trim().toLowerCase();
  const matches = (['White', 'Black'] as const).filter(
    (side) => username && tree.tags[side]?.trim().toLowerCase() === username,
  );
  const audience = matches.length === 1 ? matches[0] : undefined;
  const finished =
    analysis.status === 'complete' ||
    (game.id === demoId && analysis.status === 'idle');
  const { openingLookup, book, historyText } = useOpeningHistoryNarrative({
    game,
    nodes,
    saved,
    audience,
    username,
    finished,
  });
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
      finished && openingLookup
        ? narrate(nodes, report, tree.tags, {
            audience,
            opening: book.last ? { ...book, history: historyText } : undefined,
          })
        : report,
    [
      finished,
      openingLookup,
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
      finished && openingLookup
        ? gameRecap(nodes, report, tree.tags, analysis.evaluations)
        : undefined,
    [finished, openingLookup, nodes, report, tree.tags, analysis.evaluations],
  );
  const [showTakeaways, setShowTakeaways] = useState(false);
  const openRef = useRef<
    ((pgn: string, entry?: ImportedGame) => void) | undefined
  >(undefined);
  const botGame = useBotGame({
    sounds,
    onReviewGame: (entry) => openRef.current?.(entry.pgn, entry),
  });
  const lichessAccount = useLichessAccount({
    recent,
    defaultAutoSync: true,
  });
  const lichessGame = useLichessGame({
    token: lichessAccount.token,
    username: lichessAccount.profile?.username,
    sounds,
    onReviewGame: (entry) => openRef.current?.(entry.pgn, entry),
  });
  const prevLichessStatus = useRef(lichessGame.status);
  useEffect(() => {
    if (
      prevLichessStatus.current !== 'gameover' &&
      lichessGame.status === 'gameover'
    ) {
      void lichessAccount.refresh();
    }
    prevLichessStatus.current = lichessGame.status;
    if (
      lichessGame.status === 'playing' ||
      lichessGame.status === 'gameover'
    ) {
      setOnlineSeekConfig((prev) =>
        prev.subView === 'seek' ? prev : { ...prev, subView: 'seek' },
      );
    }
  }, [lichessGame.status, lichessAccount.refresh]);
  useEffect(() => {
    if (lichessAccount.status !== 'signed_in' || !lichessAccount.token) {
      lichessGame.stopEventStream();
      if (lichessGame.status !== 'idle') {
        lichessGame.leaveGame();
      }
      return;
    }
    const inPlayOnline = flow.mobile
      ? flow.route.screen === 'play-online' ||
        flow.route.screen === 'play-online-live'
      : desktop.screen === 'play-online';
    if (inPlayOnline) {
      void lichessGame.startEventStream();
    } else if (lichessGame.status === 'idle') {
      lichessGame.stopEventStream();
    }
  }, [
    flow.mobile,
    flow.route.screen,
    desktop.screen,
    lichessAccount.status,
    lichessAccount.token,
    lichessGame.status,
    lichessGame.startEventStream,
    lichessGame.stopEventStream,
    lichessGame.leaveGame,
  ]);
  const puzzles = usePuzzles({ sounds });
  const root = tree.nodes[tree.rootId];
  const current = tree.nodes[currentId] ?? root;
  const skills = useSkills({
    nodes: recordedNodes,
    report,
    book: book.ids,
    finished: finished && !!openingLookup,
    side: audience === 'White' ? 'w' : audience === 'Black' ? 'b' : undefined,
    activeId: !retry && !lineReplay && isGuided ? current.id : undefined,
    paused: flow.mobile ? !!flow.route.overlay : isImportOpen,
  });
  const activeGame = useRef(game.id);
  const shareVersion = useRef(0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'light' ? '#f4f3ef' : '#201f1d');
    writeStorageItem('openchess-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!isGuided || retry || lineReplay) return;
    const ply = nodes.indexOf(current);
    if (ply < 0) return;
    const position = { id: game.id, ply };
    setResume(position);
    writeStorageItem('review-position', JSON.stringify(position));
  }, [
    isGuided,
    game.id,
    current,
    nodes,
    retry,
    lineReplay,
  ]);

  useEffect(() => {
    if (analysis.status !== 'complete' || game.id === demoId || !openingLookup)
      return;
    void db.games
      .update(game.id, { accuracy: report.accuracy })
      .catch(() => {});
  }, [analysis.status, game.id, openingLookup, report]);

  function open(
    pgn: string,
    entry?: ImportedGame,
    ply?: number,
    mode: 'open' | 'link' | 'resume' = 'open',
    shared?: SharedLine,
    exploreStart = false,
    options?: { ephemeral?: boolean; flipped?: boolean },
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
    const id =
      entry?.id ?? (pgn === demoPgn ? demoId : `local-${crypto.randomUUID()}`);
    activeGame.current = id;
    setGame({ id, pgn, source: entry?.source });
    setTree(parsed);
    setRecordedNodes(line);
    const profile = recent.feeds.find((feed) => feed.source === entry?.source);
    setFlipped(
      options?.flipped ??
        shared?.flipped ??
        (entry?.source === 'bot'
          ? entry.black === 'You'
          : Boolean(entry && playerColor(entry, profile?.username) === 'black')),
    );
    setLineReplay(exploration);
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
    queueAnalysis(undefined);
    if (flow.mobile) {
      if (!clearHash) {
        // Consume the deep link once. Internal Back entries must not reimport it.
        history.replaceState(
          history.state,
          '',
          location.pathname + location.search,
        );
        flow.visit({ screen: 'summary' });
      }
      flow.visit(
        { screen: clearHash ? 'summary' : 'guided' },
        clearHash &&
          (flow.route.screen === 'play-live' ||
            flow.route.screen === 'play-online-live' ||
            ['import', 'options'].includes(
              history.state?.openChessScreen?.overlay,
            )),
      );
      if (shared || exploreStart)
        flow.visit({ screen: 'guided', overlay: 'line' });
    } else {
      desktop.visit(mode === 'open' ? 'summary' : 'guided');
    }
    analysis.reset(id === demoId ? demoEvaluations() : imported);
    if (clearHash && location.hash)
      history.replaceState(
        history.state,
        '',
        location.pathname + location.search,
      );

    if (id !== demoId && !options?.ephemeral) {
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
      void db.reviews
        .get(id)
        .then((review) => {
          if (
            activeGame.current === id &&
            review &&
            review.payload &&
            typeof review.payload === 'object'
          ) {
            const cached = review.payload as Evaluations;
            const mateDecision = decisionBeforeMate(line);
            const decision = line.findIndex((node) => node.id === mateDecision);
            if (decision > 0 && !cached[line[decision - 1].id]?.pv?.length)
              queueAnalysis(id);
            analysis.restore(cached);
          } else if (
            activeGame.current === id &&
            (profile || entry?.source === 'bot' || flow.mobile)
          ) {
            queueAnalysis(id);
          }
        })
        .catch(() => {
          if (
            activeGame.current === id &&
            (profile || entry?.source === 'bot' || flow.mobile)
          )
            queueAnalysis(id);
        });
    }
  }
  openRef.current = open;

  function safeOpen(...args: Parameters<typeof open>): boolean {
    try {
      open(...args);
      return true;
    } catch (error) {
      setNotice(errorText(error));
      return false;
    }
  }

  useEffect(() => {
    function loadHash() {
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
    }
    loadHash();
    window.addEventListener('hashchange', loadHash);
    return () => window.removeEventListener('hashchange', loadHash);
    // The listener opens a fresh game and uses stable state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function navigate(id: string) {
    if (lineReplay) return;
    const next = tree.nodes[id];
    const moved = next?.parentId === current.id
      ? next
      : current.parentId === next?.id
        ? current
        : undefined;
    if (
      !retry &&
      (!flow.mobile || flow.route.screen === 'guided') &&
      moved
    ) {
      const recordedEnd = moved.id === nodes.at(-1)?.id &&
        ['1-0', '0-1', '1/2-1/2'].includes(tree.tags.Result);
      sounds.playMove(moved.san, moved.fen, recordedEnd);
    } else if (id !== current.id) {
      sounds.stop();
    }
    setCurrentId(id);
    setRetry(undefined);
    setNotice('');
  }

  // Each attempt owns its worker. Leaving retry, revealing, or playing a
  // different move invalidates the entire comparison, including queued results.
  useLayoutEffect(() => {
    const checking = retry?.checking;
    if (
      !retry ||
      !checking ||
      onlineLocked ||
      isOnlineGameActive() ||
      current.id !== retry.parentId ||
      (flow.mobile && flow.route.overlay !== 'retry')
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
          sounds.playMove(san, fen);
          setRetry(undefined);
          setCurrentId(retryOrigin.current ?? current.id);
          if (flow.mobile) flow.back('guided');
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
  }, [retry, current, tree, root, flow.mobile, flow.route.overlay, sounds.playMove, onlineLocked]);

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
          setRetry({ ...retry, checking: { uci, san, fen }, attempt: undefined });
          setNotice(
            `Checking ${san} against the recommendation…`,
          );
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
        if (retryOrigin.current) {
          sounds.playMove(san, fen);
          setCurrentId(retryOrigin.current);
          if (flow.mobile) flow.back('guided');
          return false;
        }
      } else {
        setNotice('');
      }
      sounds.playMove(san, fen);
      setTree(played.tree);
      setCurrentId(played.nodeId);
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
    retryOrigin.current = current.id;
    if (flow.mobile) flow.visit({ screen: 'guided', overlay: 'retry' });
    setRetry({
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
    else if (retryOrigin.current) navigate(retryOrigin.current);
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
    if (!lineReplay || (flow.mobile && flow.route.overlay !== 'line')) {
      if (previous) sounds.stop();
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
    const moved = cursor === from + 1 && next.parentId === fromId
      ? next
      : cursor === from - 1 && prior?.parentId === next.id
        ? prior
        : undefined;
    if (moved) sounds.playMove(moved.san, moved.fen);
    else sounds.stop();
  }, [
    lineReplay,
    flow.mobile,
    flow.route.overlay,
    current.id,
    sounds.playMove,
    sounds.stop,
  ]);

  function closeCoachingLine() {
    sounds.stop();
    if (lineReplay?.exploring) setNotice('');
    setLineReplay(undefined);
    if (flow.mobile && flow.route.overlay === 'line') flow.back('guided');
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
        history.replaceState(history.state, '', url.href);
      }
    } catch {
      setNotice('This game could not be copied as a link.');
    }
  }

  function analyze() {
    const id = game.id;
    void analysis.start(
      nodes,
      book.ids,
      current.id,
      (payload) => {
        if (activeGame.current === id && id !== demoId) {
          void db.reviews
            .put({ id, gameId: id, createdAt: Date.now(), payload })
            .catch(() => {
              setNotice(
                'The review is ready. Browser storage could not save it.',
              );
            });
        }
      },
      analysis.status === 'complete' || id === demoId,
      game.source === 'lichess',
    );
  }

  useEffect(() => {
    if (pendingAnalysis !== game.id) return;
    queueAnalysis(undefined);
    analyze();
  }, [pendingAnalysis, game.id]);

  useEffect(() => {
    if (flow.mobile && flow.route.overlay !== 'retry' && retry) {
      sounds.stop();
      setCurrentId(retryOrigin.current ?? current.id);
      setRetry(undefined);
      setNotice('');
    }
  }, [flow.route, flow.mobile, retry, sounds.stop]);

  useEffect(() => {
    if (!flow.mobile) return;
    function stopOutsideReview(event: PopStateEvent) {
      if (event.state?.openChessScreen?.screen !== 'guided') sounds.stop();
    }
    window.addEventListener('popstate', stopOutsideReview);
    return () => window.removeEventListener('popstate', stopOutsideReview);
  }, [flow.mobile, sounds.stop]);

  useEffect(() => {
    if (flow.mobile && flow.route.overlay !== 'line') {
      if (lineReplay?.exploring) setNotice('');
      setLineReplay(undefined);
    }
  }, [flow.mobile, flow.route, lineReplay?.exploring]);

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
        seek(cursor + (event.key === 'ArrowLeft' ? -1 : 1));
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        closeCoachingLine();
      }
    }
    window.addEventListener('keydown', lineKeys);
    return () => window.removeEventListener('keydown', lineKeys);
  }, [lineReplay, flow.mobile, flow.route]);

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
    navigate(id);
    desktop.visit('guided');
  }
  function showMove(id: string) {
    navigate(id);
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
  const explored = useExploration(exploring ? lineReplay : undefined);
  const practice = lineReplay?.practice;
  const suggestion = explored?.score?.pv[0];
  const terminal = explored?.terminal;
  useEffect(() => {
    if (practice !== 'engine' || !suggestion || isImportOpen) return;
    setLineReplay((active) =>
      active && active === lineReplay
        ? exploreMove(active, suggestion)
        : active,
    );
  }, [practice, suggestion, lineReplay, isImportOpen]);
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
    retry,
    visual.layers.coach,
    lineReplay,
    finished,
    displayTree,
    displayNode,
    lines,
    bookMove,
  ]);
  const props: ReviewWorkspaceProps = {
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
    onThemeChange: () =>
      setTheme((value) => (value === 'dark' ? 'light' : 'dark')),
  };
  function finishReview() {
    setShowTakeaways(true);
    removeStorageItem('review-position');
    setResume(null);
    if (flow.mobile) flow.back('summary');
    else desktop.back('summary');
  }
  function reveal() {
    if (!retry) return;
    sounds.stop();
    setRetry({ ...retry, checking: undefined, hints: [] });
    const played = playMove(tree, retry.parentId, retry.best);
    setNotice(`Recommended move: ${played.tree.nodes[played.nodeId].san}.`);
  }
  useEffect(() => {
    if (flow.mobile || desktop.screen === 'guided') return;
    if (lineReplay) closeCoachingLine();
    if (retry) exitRetry();
  }, [flow.mobile, desktop.screen, retry, lineReplay]);

  useEffect(() => {
    const inLivePlay = flow.mobile
      ? flow.route.screen === 'play-live'
      : desktop.screen === 'play-bots';
    if (!inLivePlay) {
      if (botGame.status === 'playing') botGame.pausePlay();
      else if (botGame.status === 'gameover') botGame.leavePlay();
    }
  }, [
    flow.mobile,
    flow.route.screen,
    desktop.screen,
    botGame.status,
    botGame.pausePlay,
    botGame.leavePlay,
  ]);

  useEffect(() => {
    const inPlayOnlineLive = flow.mobile
      ? flow.route.screen === 'play-online-live'
      : desktop.screen === 'play-online';
    if (inPlayOnlineLive) return;
    if (lichessGame.status === 'seeking') {
      lichessGame.cancelSeek();
    } else if (lichessGame.status === 'challenging') {
      void lichessGame.cancelOutgoingChallenge();
    } else if (lichessGame.status === 'gameover') {
      lichessGame.leaveGame();
    }
  }, [
    flow.mobile,
    flow.route.screen,
    desktop.screen,
    lichessGame.status,
    lichessGame.cancelSeek,
    lichessGame.cancelOutgoingChallenge,
    lichessGame.leaveGame,
  ]);

  useEffect(() => {
    if (!flow.mobile && desktop.screen === 'puzzles') {
      void puzzles.openPuzzles(
        desktop.puzzleView ?? 'path',
        desktop.puzzleMode,
      );
    }
  }, [flow.mobile, desktop.screen, desktop.puzzleView, desktop.puzzleMode]);

  useEffect(() => {
    if (flow.mobile && flow.route.screen === 'puzzles') {
      void puzzles.openPuzzles('path');
    }
  }, [flow.mobile, flow.route.screen]);

  useEffect(() => {
    const inPuzzles = flow.mobile
      ? flow.route.screen === 'puzzles'
      : desktop.screen === 'puzzles';
    if (!inPuzzles) {
      puzzles.stopStormClock();
    }
  }, [flow.mobile, flow.route.screen, desktop.screen, puzzles.stopStormClock]);

  const more = () => flow.visit({ screen: flow.route.screen, overlay: 'more' });
  const openDesktopPuzzles = (options?: {
    view?: PuzzleView;
    mode?: PuzzleMode;
  }) => {
    const view = options?.view ?? 'path';
    const mode = options?.mode;
    const sameRoute =
      desktop.screen === 'puzzles' &&
      desktop.puzzleView === view &&
      desktop.puzzleMode === mode;
    desktop.visit('puzzles', { puzzleView: view, puzzleMode: mode });
    if (sameRoute) {
      void puzzles.openPuzzles(view, mode);
    }
  };
  const explorePuzzlePosition = () => {
    const input = puzzles.getExplorationInput();
    if (!input) return;
    open(input.pgn, undefined, input.ply, 'resume', undefined, true, {
      ephemeral: true,
      flipped: puzzles.flipped,
    });
  };
  const startExplore = (mobile: boolean) => {
    if (mobile) {
      flow.visit({ screen: 'guided' });
      flow.visit({ screen: 'guided', overlay: 'line' });
    } else {
      desktop.visit('guided');
    }
    setLineReplay(startExploration(tree, current.id));
    setNotice('');
  };
  const resumeOnlineGame = (
    active: { gameId: string } | null,
    mobile: boolean,
  ) => {
    if (active) {
      if (lichessGame.gameId !== active.gameId) {
        void lichessGame.connectToGame(active.gameId);
      }
      if (mobile) flow.visit({ screen: 'play-online-live' });
      else desktop.visit('play-online');
    } else {
      void lichessAccount.refresh();
      if (mobile) flow.visit({ screen: 'play-online' });
      else desktop.visit('play-online');
    }
  };
  return (
    <CoachProvider
      game={game.id}
      paused={
        !finished ||
        (flow.mobile ? Boolean(flow.route.overlay) : !isGuided || isImportOpen) ||
        Boolean(retry || preview || lineReplay)
      }
    >
      <Suspense fallback={null}>
        {!flow.mobile ? (
          <ReviewWorkspace
          {...props}
          flipped={flipped}
          screen={desktop.screen}
          comingSoon={desktop.comingSoon}
          gameId={game.id}
          importOpen={isImportOpen}
          botGame={botGame}
          lichessAccount={lichessAccount}
          lichessGame={lichessGame}
          puzzles={puzzles}
          onHome={() => desktop.visit('home')}
          onPlayHub={() => desktop.visit('play')}
          onPlayBots={() => desktop.visit('play-bots')}
          onPlayOnline={() => desktop.visit('play-online')}
          onPuzzles={openDesktopPuzzles}
          onExplorePuzzlePosition={explorePuzzlePosition}
          onHistory={() => desktop.visit('history')}
          onOpenings={() => desktop.visit('openings')}
          onExploreMode={() => startExplore(false)}
          onExploreOpeningLine={(pgn, ply) =>
            safeOpen(pgn, undefined, ply, 'resume', undefined, true)
          }
          onComingSoon={(comingSoon) =>
            desktop.visit('coming-soon', { comingSoon })
          }
          onReview={() => desktop.visit('summary')}
          onBack={() => {
            if (desktop.screen === 'play-bots') {
              if (botGame.status === 'playing') botGame.pausePlay();
              else if (botGame.status === 'gameover') botGame.leavePlay();
              else desktop.back('play');
            } else if (desktop.screen === 'play-online') {
              if (lichessGame.status === 'gameover') lichessGame.leaveGame();
              desktop.back('play');
            } else if (
              desktop.screen === 'play' ||
              desktop.screen === 'puzzles' ||
              desktop.screen === 'history' ||
              desktop.screen === 'openings' ||
              desktop.screen === 'coming-soon'
            ) {
              desktop.back('home');
            } else if (lineReplay) closeCoachingLine();
            else if (retry) exitRetry();
            else desktop.back(desktop.screen === 'guided' ? 'summary' : 'home');
          }}
          onStart={() => showDesktopMove(keys[0]?.id ?? current.id)}
          onGuidedMove={showDesktopMove}
          onNextKey={() => (nextKey ? navigate(nextKey.id) : finishReview())}
          hasNextKey={Boolean(nextKey)}
          showTakeaways={showTakeaways}
          onFlip={() => {
            if (desktop.screen === 'play-bots') botGame.flipBoard();
            else if (desktop.screen === 'play-online') lichessGame.flipBoard();
            else setFlipped((value) => !value);
          }}
          home={
            <DesktopHome
              recent={recent}
              saved={saved}
              resume={resume}
              lichessAccount={lichessAccount}
              onResumeOnlineGame={(active) => resumeOnlineGame(active, false)}
              onPlay={() => desktop.visit('play-bots')}
              onOpenings={() => desktop.visit('openings')}
              onPuzzles={() => openDesktopPuzzles({ view: 'path' })}
              onHistory={() => desktop.visit('history')}
              onResume={(entry, ply) =>
                safeOpen(entry?.pgn ?? demoPgn, entry, ply, 'resume')
              }
              onOpen={(entry) => safeOpen(entry.pgn, entry)}
              onDemo={() => safeOpen(demoPgn)}
              onImport={showImport}
              onProvider={openProvider}
            />
          }
          historyView={
            <DesktopHistory
              recent={recent}
              saved={saved}
              onBack={() => desktop.back('home')}
              onImport={showImport}
              onProvider={openProvider}
              onOpen={(entry) => safeOpen(entry.pgn, entry)}
            />
          }
          settings={(dismiss) => (
            <>
              <Suspense fallback={null}>
                <LichessSettingsPanel
                  account={lichessAccount}
                  onDisconnect={() => {
                    lichessGame.leaveGame();
                    lichessGame.stopEventStream();
                  }}
                />
              </Suspense>
              <RecentList
                recent={recent}
                saved={saved}
                manageOnly
                onOpen={(entry) => safeOpen(entry.pgn, entry)}
                onImport={(source) => {
                  dismiss();
                  openProvider(source);
                }}
              />
            </>
          )}
        />
      ) : flow.route.screen === 'play-live' ? (
        <MobilePlayLive
          botGame={botGame}
          boardSounds={sounds}
          theme={theme}
          onBack={() => {
            if (botGame.status === 'playing') botGame.pausePlay();
            else botGame.leavePlay();
            flow.back('play-bots');
          }}
        />
      ) : flow.route.screen === 'play-online-live' ? (
        <MobilePlayOnlineLive
          account={lichessAccount}
          game={lichessGame}
          config={onlineSeekConfig}
          boardSounds={sounds}
          theme={theme}
          onBack={() => flow.back('play-online')}
        />
      ) : flow.route.screen === 'puzzles' ? (
        puzzles.view === 'solve' ? (
          <MobilePuzzles
            puzzles={puzzles}
            boardSounds={sounds}
            theme={theme}
            onBack={() => {
              puzzles.stopStormClock();
              puzzles.setView(puzzleBackView(puzzles.mode));
            }}
            onExplorePosition={explorePuzzlePosition}
          />
        ) : (
          <MobilePuzzleHub
            puzzles={puzzles}
            theme={theme}
            onNavigateTab={(page) => flow.visit({ screen: page })}
          />
        )
      ) : flow.route.screen !== 'summary' && flow.route.screen !== 'guided' ? (
        <MobileGames
          boardSounds={sounds}
          recent={recent}
          page={flow.route.screen}
          comingSoon={flow.route.comingSoon}
          botGame={botGame}
          onStartBotGame={() => flow.visit({ screen: 'play-live' })}
          lichessAccount={lichessAccount}
          lichessGame={lichessGame}
          onlineSeekConfig={onlineSeekConfig}
          onOnlineSeekConfigChange={setOnlineSeekConfig}
          onEnterOnlineLive={() => flow.visit({ screen: 'play-online-live' })}
          onResumeOnlineGame={(active) => resumeOnlineGame(active, true)}
          options={
            flow.route.overlay === 'options'
              ? saved.find((entry) => entry.id === flow.route.gameId)
              : undefined
          }
          onOptions={(gameId) =>
            flow.visit({ screen: 'history', overlay: 'options', gameId })
          }
          onDelete={async (id) => {
            if (activeGame.current === id) analysis.cancel();
            await db.transaction('rw', db.games, db.reviews, async () => {
              await db.games.delete(id);
              await db.reviews.delete(id);
            });
            if (resume?.id === id) {
              removeStorageItem('review-position');
              setResume(null);
            }
            flow.back('history');
          }}
          onPage={(screen) => flow.visit({ screen })}
          onComingSoon={(comingSoon) =>
            flow.visit({ screen: 'coming-soon', comingSoon })
          }
          onExploreMode={() => startExplore(true)}
          onExploreOpeningLine={(pgn, ply) =>
            safeOpen(pgn, undefined, ply, 'resume', undefined, true)
          }
          onBack={() => flow.back('games')}
          resume={resume}
          onResume={(entry, ply) => {
            if (safeOpen(entry?.pgn ?? demoPgn, entry, ply, 'resume')) {
              flow.visit({ screen: 'guided' });
            }
          }}
          saved={saved}
          onOpen={(entry) => safeOpen(entry.pgn, entry)}
          onDemo={() => safeOpen(demoPgn, undefined, 6)}
          onImport={(source) =>
            flow.visit({ screen: flow.route.screen, overlay: 'import', source })
          }
          theme={theme}
          onThemeChange={props.onThemeChange}
        />
      ) : flow.route.screen === 'summary' ? (
        <MobileSummary
          {...props}
          onNavigate={(id) => {
            setShowTakeaways(false);
            showMove(id);
          }}
          showTakeaways={showTakeaways}
          onMore={more}
          onBack={() => flow.back('games')}
          onStart={() => {
            setShowTakeaways(false);
            showMove(keys[0]?.id ?? nodes[1]?.id ?? root.id);
          }}
        />
      ) : (
        <MobileGuided
          {...props}
          onBack={lineReplay ? closeCoachingLine : () => flow.back('summary')}
          flipped={flipped}
          onSkills={() => flow.visit({ screen: 'guided', overlay: 'skills' })}
          onMoves={() => flow.visit({ screen: 'guided', overlay: 'moves' })}
          onMore={more}
          hasNextKey={Boolean(nextKey)}
          onNextKey={() => (nextKey ? navigate(nextKey.id) : finishReview())}
        />
        )}
      </Suspense>
      {flow.mobile &&
        (flow.route.overlay === 'moves' ||
          flow.route.overlay === 'more' ||
          flow.route.overlay === 'skills') && (
          <Suspense fallback={null}>
            <MobileSheet
              {...props}
              kind={flow.route.overlay}
              onFlip={
                flow.route.screen === 'guided'
                  ? () => setFlipped((value) => !value)
                  : undefined
              }
              onNavigate={navigate}
              onClose={() => flow.back(flow.route.screen)}
            />
          </Suspense>
        )}
      {(flow.mobile ? flow.route.overlay === 'import' : isImportOpen) && (
        <Suspense fallback={null}>
          <ImportDialog
            recent={recent}
            initialTab={flow.mobile ? flow.route.source : desktopTab}
            saved={saved}
            onClose={() =>
              flow.mobile ? flow.back(flow.route.screen) : setImportOpen(false)
            }
            onDemo={() => open(demoPgn, undefined, flow.mobile ? 6 : 0)}
            onOpen={(pgn, entry) => {
              try {
                open(pgn, entry);
                return '';
              } catch (cause) {
                return errorText(cause);
              }
            }}
          />
        </Suspense>
      )}
    </CoachProvider>
  );
}
