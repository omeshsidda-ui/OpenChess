import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { useBoardSounds } from '@/shared/board/boardSounds';
import {
  STORM_DURATION_SECONDS,
  STORM_WRONG_PENALTY_SECONDS,
  applyPuzzleSetup,
  applyPuzzleUci,
  evaluatePuzzleMove,
  getPuzzlePathProgress,
  loadPuzzlePack,
  localDateKey,
  pickDailyPuzzle,
  pickNextPuzzle,
  pickStormPuzzle,
  pickStreakPuzzle,
  puzzleDisplayThemes,
  puzzleToExplorationInput,
  readPuzzleStats,
  recordPuzzleFailure,
  recordPuzzleSolve,
  stormBonusForCombo,
  stormComboProgress,
  writePuzzleStats,
  type PuzzleEntry,
  type PuzzleMode,
  type PuzzleStats,
  type PuzzleThemeFilter,
} from './puzzles';

export type { PuzzleMode } from './puzzles';

export type PuzzleView = 'path' | 'browse' | 'themes' | 'history' | 'solve';

export type PuzzleStatus =
  | 'idle'
  | 'loading'
  | 'setup'
  | 'playing'
  | 'replying'
  | 'wrong'
  | 'solved'
  | 'solution'
  | 'streak_over'
  | 'storm_over';

export interface PuzzleStep {
  fen: string;
  parentFen: string;
  uci: string;
  san: string;
  role: 'pre' | 'setup' | 'player' | 'opponent' | 'wrong';
}

export interface StormFlash {
  id: number;
  text: string;
  kind: 'bonus' | 'penalty';
}

export interface UsePuzzlesOptions {
  sounds?: Pick<
    ReturnType<typeof useBoardSounds>,
    'play' | 'playMove' | 'stop'
  >;
  loadPack?: () => Promise<readonly PuzzleEntry[]>;
  setupDelayMs?: number;
  replyDelayMs?: number;
  solutionStepMs?: number;
}

export function puzzleBackView(mode: PuzzleMode): PuzzleView {
  return mode === 'theme' ? 'themes' : mode === 'path' ? 'path' : 'browse';
}

function prefersReducedMotion(): boolean {
  return (
    typeof document !== 'undefined' &&
    (document.documentElement.dataset.motion === 'off' ||
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  );
}

export function createPuzzlesController(options: UsePuzzlesOptions = {}) {
  let sounds = options.sounds;
  const loadPack = options.loadPack ?? loadPuzzlePack;
  const setupDelayMs = options.setupDelayMs ?? 170;
  const replyDelayMs = options.replyDelayMs ?? 280;
  const solutionStepMs = options.solutionStepMs ?? 520;

  let pack: readonly PuzzleEntry[] | null = null;
  let error: string | null = null;
  let stats: PuzzleStats = readPuzzleStats();
  let view: PuzzleView = 'path';
  let mode: PuzzleMode = 'path';
  let returnView: PuzzleView | null = null;
  let themeFilter: PuzzleThemeFilter = 'all';

  let puzzle: PuzzleEntry | null = null;
  let status: PuzzleStatus = 'idle';
  let steps: PuzzleStep[] = [];
  let viewCursor = 0;
  let solutionIndex = 1;
  let solverColor: 'w' | 'b' = 'w';
  let flipped = false;
  let hintSquare: string | undefined;
  let ratingDelta: number | null = null;
  let pointsEarned: number | null = null;
  let levelUpBanner: string | null = null;
  let feedback = '';
  let usedHint = false;
  let usedSolution = false;
  let attemptPenalized = false;

  let streakRun = 0;
  let streakSkipsLeft = 1;
  let streakSeen = new Set<string>();

  let stormRemainingMs = STORM_DURATION_SECONDS * 1000;
  let stormScore = 0;
  let stormCombo = 0;
  let stormBestCombo = 0;
  let stormMistakes = 0;
  let stormFlash: StormFlash | null = null;
  let stormDeadlineMs: number | null = null;
  let stormInterval: ReturnType<typeof setInterval> | null = null;
  let stormSeen = new Set<string>();
  let stormFlashId = 0;

  let timers: ReturnType<typeof setTimeout>[] = [];
  let activeRun = 0;
  let activeLaunch = 0;
  let mounted = true;
  let disposed = false;
  let packPromise: Promise<readonly PuzzleEntry[]> | null = null;

  let cachedDailyPack: readonly PuzzleEntry[] | null = null;
  let cachedDailyPuzzle: PuzzleEntry | null = null;
  let cachedRatedKey = '';
  let cachedRatedPuzzle: PuzzleEntry | null = null;

  const listeners = new Set<() => void>();

  function getPreviews() {
    if (!pack) {
      cachedDailyPack = null;
      cachedDailyPuzzle = null;
      cachedRatedKey = '';
      cachedRatedPuzzle = null;
      return { daily: null, rated: null };
    }
    if (cachedDailyPack !== pack) {
      cachedDailyPack = pack;
      cachedDailyPuzzle = pickDailyPuzzle(pack);
    }
    const ratedKey = `${stats.rating}:${stats.solvedIds.length}:${cachedDailyPuzzle?.id ?? ''}`;
    if (cachedRatedKey !== ratedKey) {
      cachedRatedKey = ratedKey;
      cachedRatedPuzzle = pickNextPuzzle(pack, {
        targetRating: stats.rating,
        solvedIds: new Set(stats.solvedIds),
        excludeId: cachedDailyPuzzle?.id,
        rng: () => 0.15,
      });
    }
    return { daily: cachedDailyPuzzle, rated: cachedRatedPuzzle };
  }

  function buildSnapshot() {
    const currentStep: PuzzleStep | undefined = steps[viewCursor] ?? steps[0];
    const previews = getPreviews();
    return {
      pack,
      packLoaded: pack !== null,
      error,
      stats,
      pathProgress: getPuzzlePathProgress(stats.points),
      view,
      mode,
      backView: returnView ?? puzzleBackView(mode),
      themeFilter,
      puzzle,
      themes: puzzle ? puzzleDisplayThemes(puzzle) : ([] as string[]),
      status,
      steps,
      viewCursor,
      currentFen: currentStep?.fen ?? puzzle?.fen ?? '',
      lastMoveUci: (currentStep?.uci || null) as string | null,
      lastParentFen:
        currentStep?.role === 'pre'
          ? undefined
          : (currentStep?.parentFen as string | undefined),
      solverColor,
      flipped,
      hintSquare,
      ratingDelta,
      pointsEarned,
      levelUpBanner,
      feedback,
      dailySolvedToday: stats.dailyPuzzleSolvedDate === localDateKey(),
      dailyPreviewPuzzle: previews.daily,
      ratedPreviewPuzzle: previews.rated,
      streakRun,
      streakSkipsLeft,
      stormRemainingMs,
      stormScore,
      stormCombo,
      stormBestCombo,
      stormMistakes,
      stormFlash,
      stormComboState: stormComboProgress(stormCombo),
      boardLocked: status !== 'playing' || viewCursor !== steps.length - 1,
    };
  }

  let snapshot = buildSnapshot();

  function emit() {
    if (disposed) return;
    snapshot = buildSnapshot();
    for (const listener of listeners) listener();
  }

  function clearTimers() {
    for (const id of timers) clearTimeout(id);
    timers = [];
  }

  function clearStormTimer() {
    if (stormInterval !== null) {
      clearInterval(stormInterval);
      stormInterval = null;
    }
    stormDeadlineMs = null;
  }

  function stopStormClock() {
    activeLaunch += 1;
    activeRun += 1;
    clearTimers();
    clearStormTimer();
  }

  function setView(nextView: PuzzleView) {
    view = nextView;
    if (nextView !== 'solve') {
      activeLaunch += 1;
      activeRun += 1;
      clearTimers();
      clearStormTimer();
    }
    emit();
  }

  function finishStormRun() {
    clearTimers();
    clearStormTimer();
    activeRun += 1;
    stormRemainingMs = 0;
    status = 'storm_over';
    feedback = `Time's up! You solved ${stormScore} puzzle${stormScore === 1 ? '' : 's'}.`;
    if (stormScore > stats.bestStormScore) {
      stats = { ...stats, bestStormScore: stormScore };
      writePuzzleStats(stats);
    }
    emit();
  }

  function startStormClock() {
    clearStormTimer();
    const durationMs = STORM_DURATION_SECONDS * 1000;
    stormDeadlineMs = performance.now() + durationMs;
    stormRemainingMs = durationMs;
    stormInterval = setInterval(() => {
      if (stormDeadlineMs === null) return;
      const left = stormDeadlineMs - performance.now();
      if (left <= 0) {
        finishStormRun();
      } else {
        stormRemainingMs = left;
        emit();
      }
    }, 100);
  }

  function adjustStormDeadline(
    deltaMs: number,
    flashText: string,
    kind: 'bonus' | 'penalty',
  ) {
    if (stormDeadlineMs === null) return;
    const nextDeadline = stormDeadlineMs + deltaMs;
    stormDeadlineMs = nextDeadline;
    stormFlashId += 1;
    stormFlash = { id: stormFlashId, text: flashText, kind };
    const left = nextDeadline - performance.now();
    if (left <= 0) {
      finishStormRun();
    } else {
      stormRemainingMs = left;
    }
  }

  function startPuzzle(
    entry: PuzzleEntry,
    optionsForStart: { playSound?: boolean; targetMode?: PuzzleMode } = {},
  ) {
    const playSound = optionsForStart.playSound ?? true;
    const effectiveMode = optionsForStart.targetMode ?? mode;
    clearTimers();
    activeRun += 1;
    const runId = activeRun;
    const setup = applyPuzzleSetup(entry);

    puzzle = entry;
    solutionIndex = 1;
    solverColor = setup.solverColor;
    flipped = setup.solverColor === 'b';
    hintSquare = undefined;
    ratingDelta = null;
    pointsEarned = null;
    levelUpBanner = null;
    usedHint = false;
    usedSolution = false;
    attemptPenalized = false;
    feedback =
      effectiveMode === 'storm'
        ? 'Play fast to build your time combo!'
        : effectiveMode === 'streak'
          ? 'One mistake ends your streak.'
          : 'Spot the best continuation on the board.';

    const delay =
      effectiveMode === 'storm' ? Math.min(setupDelayMs, 110) : setupDelayMs;
    const immediate = delay <= 0 || prefersReducedMotion();

    if (immediate) {
      steps = [
        {
          fen: setup.fen,
          parentFen: setup.parentFen,
          uci: setup.setupMove,
          san: setup.setupSan,
          role: 'setup',
        },
      ];
      viewCursor = 0;
      status = 'playing';
      emit();
      if (playSound) sounds?.playMove(setup.setupSan, setup.fen);
      return;
    }

    steps = [
      {
        fen: setup.parentFen,
        parentFen: setup.parentFen,
        uci: '',
        san: '',
        role: 'pre',
      },
    ];
    viewCursor = 0;
    status = 'setup';
    emit();

    const timer = setTimeout(() => {
      if (disposed || !mounted || activeRun !== runId) return;
      steps = [
        {
          fen: setup.fen,
          parentFen: setup.parentFen,
          uci: setup.setupMove,
          san: setup.setupSan,
          role: 'setup',
        },
      ];
      viewCursor = 0;
      status = 'playing';
      emit();
      if (playSound) sounds?.playMove(setup.setupSan, setup.fen);
    }, delay);

    timers.push(timer);
  }

  async function ensurePack(): Promise<readonly PuzzleEntry[]> {
    if (pack) return pack;
    if (!packPromise) {
      if (status === 'idle') {
        status = 'loading';
        emit();
      }
      error = null;
      packPromise = loadPack()
        .then((loaded) => {
          pack = loaded;
          if (status === 'loading') status = 'idle';
          if (mounted && !disposed) emit();
          return loaded;
        })
        .catch((err) => {
          packPromise = null;
          error =
            err instanceof Error ? err.message : 'Could not load puzzles.';
          status = 'idle';
          if (mounted && !disposed) emit();
          throw err;
        });
    }
    return packPromise;
  }

  function pickPuzzleForMode(
    loaded: readonly PuzzleEntry[],
    requestedMode: PuzzleMode,
    requestedTheme: PuzzleThemeFilter,
    excludeId?: string,
  ): PuzzleEntry {
    if (requestedMode === 'daily') return pickDailyPuzzle(loaded);
    if (requestedMode === 'streak') {
      return pickStreakPuzzle(loaded, 0, streakSeen);
    }
    if (requestedMode === 'storm') {
      return pickStormPuzzle(loaded, 0, stormSeen);
    }
    const pathProgress = getPuzzlePathProgress(stats.points);
    const targetRating =
      requestedMode === 'path'
        ? Math.round((pathProgress.targetRating + stats.rating) / 2)
        : stats.rating;
    return pickNextPuzzle(loaded, {
      targetRating,
      theme: requestedMode === 'theme' ? requestedTheme : 'all',
      solvedIds: new Set(stats.solvedIds),
      excludeId,
    });
  }

  async function launchMode(
    requestedMode: PuzzleMode,
    requestedTheme: PuzzleThemeFilter = themeFilter,
  ) {
    returnView = null;
    clearTimers();
    clearStormTimer();
    activeRun += 1;
    const launchId = ++activeLaunch;
    view = 'solve';
    mode = requestedMode;
    themeFilter = requestedTheme;

    if (requestedMode === 'streak') {
      streakRun = 0;
      streakSkipsLeft = 1;
      streakSeen = new Set();
    } else if (requestedMode === 'storm') {
      stormScore = 0;
      stormCombo = 0;
      stormBestCombo = 0;
      stormMistakes = 0;
      stormFlash = null;
      stormSeen = new Set();
      stormRemainingMs = STORM_DURATION_SECONDS * 1000;
    }
    emit();

    try {
      const loaded = await ensurePack();
      if (
        disposed ||
        !mounted ||
        activeLaunch !== launchId ||
        view !== 'solve'
      ) {
        return;
      }
      const entry = pickPuzzleForMode(
        loaded,
        requestedMode,
        requestedTheme,
        puzzle?.id,
      );
      if (requestedMode === 'streak') {
        streakSeen.add(entry.id);
      } else if (requestedMode === 'storm') {
        stormSeen.add(entry.id);
        startStormClock();
      }
      startPuzzle(entry, { playSound: true, targetMode: requestedMode });
    } catch {
      // Error state already set in ensurePack
    }
  }

  async function openPuzzles(
    requestedView: PuzzleView = 'path',
    requestedMode?: PuzzleMode,
    requestedTheme?: PuzzleThemeFilter,
  ) {
    const launchId = ++activeLaunch;
    view = requestedView;
    if (requestedView !== 'solve') {
      activeRun += 1;
      clearTimers();
      clearStormTimer();
    }
    emit();
    try {
      await ensurePack();
      if (disposed || !mounted || activeLaunch !== launchId) {
        return;
      }
      if (requestedView === 'solve' || requestedMode) {
        await launchMode(requestedMode ?? mode, requestedTheme ?? themeFilter);
      }
    } catch {
      // Error state already set in ensurePack
    }
  }

  function nextPuzzle() {
    if (!pack) {
      void launchMode(mode, themeFilter);
      return;
    }
    if (mode === 'storm') {
      if (status === 'storm_over') {
        void launchMode('storm', 'all');
        return;
      }
      const next = pickStormPuzzle(pack, stormScore, stormSeen);
      stormSeen.add(next.id);
      startPuzzle(next, { playSound: true, targetMode: 'storm' });
      return;
    }
    if (mode === 'streak') {
      if (status === 'streak_over' || status === 'solution') {
        void launchMode('streak', 'all');
        return;
      }
      if (streakSkipsLeft <= 0 || status !== 'playing') return;
      streakSkipsLeft = 0;
      const next = pickStreakPuzzle(pack, streakRun, streakSeen);
      streakSeen.add(next.id);
      startPuzzle(next, { playSound: true, targetMode: 'streak' });
      return;
    }
    const targetMode: PuzzleMode = mode === 'daily' ? 'path' : mode;
    if (mode === 'daily') mode = 'path';
    const next = pickPuzzleForMode(pack, targetMode, themeFilter, puzzle?.id);
    startPuzzle(next, { playSound: true, targetMode });
  }

  function playMove(uci: string): boolean {
    if (disposed || !puzzle || status !== 'playing') return false;
    const currentStep = steps[steps.length - 1];
    if (!currentStep) return false;

    let evaluation;
    try {
      evaluation = evaluatePuzzleMove(
        currentStep.fen,
        puzzle,
        solutionIndex,
        uci,
      );
    } catch {
      return false;
    }

    hintSquare = undefined;

    if (evaluation.outcome === 'wrong') {
      const wrongStep: PuzzleStep = {
        fen: evaluation.afterFen,
        parentFen: currentStep.fen,
        uci: evaluation.uci,
        san: evaluation.san,
        role: 'wrong',
      };
      steps = [...steps, wrongStep];
      viewCursor = steps.length - 1;
      sounds?.play('check');

      if (mode === 'streak') {
        status = 'streak_over';
        const failure = recordPuzzleFailure(stats, puzzle, {
          mode: 'streak',
          ratedLoss: false,
        });
        stats = {
          ...failure.stats,
          bestStreakRun: Math.max(failure.stats.bestStreakRun, streakRun),
        };
        writePuzzleStats(stats);
        feedback = `Streak ended at ${streakRun}! ${evaluation.san} was not the winning move.`;
        emit();
        return true;
      }

      if (mode === 'storm') {
        status = 'wrong';
        stormCombo = 0;
        stormMistakes += 1;
        const failure = recordPuzzleFailure(stats, puzzle, {
          mode: 'storm',
          ratedLoss: false,
        });
        stats = failure.stats;
        writePuzzleStats(stats);
        feedback = `${evaluation.san} missed! -${STORM_WRONG_PENALTY_SECONDS}s`;
        adjustStormDeadline(
          -STORM_WRONG_PENALTY_SECONDS * 1000,
          `-${STORM_WRONG_PENALTY_SECONDS}s`,
          'penalty',
        );
        emit();
        if (stormDeadlineMs === null) return true;
        const runId = activeRun;
        const timer = setTimeout(() => {
          if (disposed || !mounted || activeRun !== runId || !pack) return;
          if (stormDeadlineMs === null) return;
          const next = pickStormPuzzle(pack, stormScore, stormSeen);
          stormSeen.add(next.id);
          startPuzzle(next, { playSound: false, targetMode: 'storm' });
        }, 320);
        timers.push(timer);
        return true;
      }

      status = 'wrong';
      if (!attemptPenalized && !usedSolution) {
        attemptPenalized = true;
        const failure = recordPuzzleFailure(stats, puzzle, {
          mode,
          ratedLoss: true,
        });
        stats = failure.stats;
        writePuzzleStats(stats);
        ratingDelta = failure.ratingDelta;
        feedback = `${evaluation.san} is not the best move (${failure.ratingDelta}). Tap Retry to try again.`;
      } else {
        feedback = `${evaluation.san} is not the best move. Tap Retry to try again.`;
      }
      emit();
      return true;
    }

    const playerStep: PuzzleStep = {
      fen: evaluation.afterFen,
      parentFen: currentStep.fen,
      uci: evaluation.uci,
      san: evaluation.san,
      role: 'player',
    };
    steps = [...steps, playerStep];
    viewCursor = steps.length - 1;

    if (mode === 'storm') {
      stormCombo += 1;
      stormBestCombo = Math.max(stormBestCombo, stormCombo);
      const bonusSec = stormBonusForCombo(stormCombo);
      if (bonusSec > 0) {
        adjustStormDeadline(bonusSec * 1000, `+${bonusSec}s Combo!`, 'bonus');
      }
    }

    if (evaluation.outcome === 'solved') {
      sounds?.playMove(evaluation.san, evaluation.afterFen, true);

      if (mode === 'streak') {
        streakRun += 1;
        const solved = recordPuzzleSolve(stats, puzzle, {
          ratedWin: false,
          mode: 'streak',
          awardPoints: true,
        });
        stats = {
          ...solved.stats,
          bestStreakRun: Math.max(solved.stats.bestStreakRun, streakRun),
        };
        writePuzzleStats(stats);
        pointsEarned = solved.pointsEarned;
        status = 'solved';
        feedback = `Solved! Streak: ${streakRun} (+${solved.pointsEarned} pts)`;
        emit();

        const runId = activeRun;
        const timer = setTimeout(() => {
          if (disposed || !mounted || activeRun !== runId || !pack) return;
          const next = pickStreakPuzzle(pack, streakRun, streakSeen);
          streakSeen.add(next.id);
          startPuzzle(next, { playSound: true, targetMode: 'streak' });
        }, 550);
        timers.push(timer);
        return true;
      }

      if (mode === 'storm') {
        stormScore += 1;
        const solved = recordPuzzleSolve(stats, puzzle, {
          ratedWin: false,
          mode: 'storm',
          awardPoints: true,
        });
        stats = {
          ...solved.stats,
          bestStormScore: Math.max(solved.stats.bestStormScore, stormScore),
        };
        writePuzzleStats(stats);
        status = 'solved';
        feedback = `Solved! Score: ${stormScore}`;
        emit();

        const runId = activeRun;
        const timer = setTimeout(() => {
          if (disposed || !mounted || activeRun !== runId || !pack) return;
          if (stormDeadlineMs === null) return;
          const next = pickStormPuzzle(pack, stormScore, stormSeen);
          stormSeen.add(next.id);
          startPuzzle(next, { playSound: false, targetMode: 'storm' });
        }, 220);
        timers.push(timer);
        return true;
      }

      status = 'solved';
      const prevProgress = getPuzzlePathProgress(stats.points);
      const ratedWin = !attemptPenalized && !usedHint && !usedSolution;
      const solved = recordPuzzleSolve(stats, puzzle, {
        ratedWin,
        isDaily: mode === 'daily',
        mode,
        usedHint,
        hadMistake: attemptPenalized,
      });
      stats = solved.stats;
      writePuzzleStats(stats);
      pointsEarned = solved.pointsEarned;

      const nextProgress = getPuzzlePathProgress(stats.points);
      if (nextProgress.tierIndex > prevProgress.tierIndex) {
        levelUpBanner = `Promoted to ${nextProgress.tier.name} Tier!`;
      } else if (nextProgress.level > prevProgress.level) {
        levelUpBanner = `${nextProgress.tier.name} Level ${nextProgress.level}!`;
      }

      if (ratedWin) {
        ratingDelta = solved.ratingDelta;
        feedback = `Solved with ${evaluation.san}! +${solved.pointsEarned} pts (+${solved.ratingDelta} rating)`;
      } else {
        feedback = usedHint
          ? `Solved with ${evaluation.san}! +${solved.pointsEarned} pts (Hint used)`
          : `Solved with ${evaluation.san}! +${solved.pointsEarned} pts`;
      }
      emit();
      return true;
    }

    sounds?.playMove(evaluation.san, evaluation.afterFen, false);
    status = 'replying';
    solutionIndex = evaluation.nextIndex;
    feedback = `Good move (${evaluation.san})! Watch the reply…`;
    emit();

    const runId = activeRun;
    const replyUci = evaluation.replyUci;
    const nextIndexAfterReply = evaluation.nextIndex + 1;
    const fenBeforeReply = evaluation.afterFen;
    const delay = mode === 'storm' ? Math.min(replyDelayMs, 160) : replyDelayMs;

    const timer = setTimeout(() => {
      if (disposed || !mounted || activeRun !== runId) return;
      const reply = applyPuzzleUci(fenBeforeReply, replyUci);
      const oppStep: PuzzleStep = {
        fen: reply.fen,
        parentFen: fenBeforeReply,
        uci: reply.uci,
        san: reply.san,
        role: 'opponent',
      };
      steps = [...steps, oppStep];
      viewCursor = steps.length - 1;
      solutionIndex = nextIndexAfterReply;
      status = 'playing';
      feedback = 'Keep going — find the next forcing move.';
      emit();
      sounds?.playMove(reply.san, reply.fen, false);
    }, delay);

    timers.push(timer);
    return true;
  }

  function retry() {
    if (
      !puzzle ||
      mode === 'storm' ||
      mode === 'streak' ||
      status === 'solved' ||
      status === 'solution' ||
      status === 'replying' ||
      status === 'setup'
    ) {
      return;
    }
    clearTimers();
    if (status === 'wrong') {
      steps = steps.filter((s) => s.role !== 'wrong');
      viewCursor = steps.length - 1;
      status = 'playing';
      hintSquare = undefined;
      feedback = 'Try another candidate move.';
      emit();
      sounds?.stop();
      return;
    }
    const setup = applyPuzzleSetup(puzzle);
    activeRun += 1;
    steps = [
      {
        fen: setup.fen,
        parentFen: setup.parentFen,
        uci: setup.setupMove,
        san: setup.setupSan,
        role: 'setup',
      },
    ];
    viewCursor = 0;
    solutionIndex = 1;
    status = 'playing';
    hintSquare = undefined;
    usedSolution = false;
    attemptPenalized = true;
    feedback = 'Practice attempt from the start.';
    emit();
    sounds?.playMove(setup.setupSan, setup.fen);
  }

  function requestHint() {
    if (!puzzle || mode === 'storm' || mode === 'streak') return;
    if (
      status === 'setup' ||
      status === 'solved' ||
      status === 'solution' ||
      status === 'replying'
    ) {
      return;
    }
    let idx = solutionIndex;
    if (status === 'wrong') {
      steps = steps.filter((s) => s.role !== 'wrong');
      viewCursor = steps.length - 1;
      status = 'playing';
      idx = steps.length;
    }
    const expected = puzzle.moves[idx];
    if (!expected) return;
    const fromSquare = expected.slice(0, 2);
    usedHint = true;
    hintSquare = fromSquare;
    feedback = `Hint: Look at the piece on ${fromSquare}.`;
    emit();
  }

  function showSolution() {
    if (!puzzle || mode === 'storm') return;
    clearTimers();
    activeRun += 1;
    const runId = activeRun;

    let baseSteps = steps.filter((s) => s.role !== 'wrong');
    if (baseSteps.length === 0 || baseSteps[0].role === 'pre') {
      const setup = applyPuzzleSetup(puzzle);
      baseSteps = [
        {
          fen: setup.fen,
          parentFen: setup.parentFen,
          uci: setup.setupMove,
          san: setup.setupSan,
          role: 'setup',
        },
      ];
    }

    let currentFen = baseSteps[baseSteps.length - 1]?.fen;
    if (!currentFen) return;

    if (
      status !== 'solved' &&
      status !== 'solution' &&
      status !== 'streak_over' &&
      !attemptPenalized &&
      !usedSolution
    ) {
      attemptPenalized = true;
      const failure = recordPuzzleFailure(stats, puzzle, {
        mode,
        ratedLoss: mode !== 'streak',
      });
      stats = failure.stats;
      writePuzzleStats(stats);
      if (failure.ratingDelta !== 0) ratingDelta = failure.ratingDelta;
    }

    usedSolution = true;
    hintSquare = undefined;
    status = 'solution';

    const startIndex = baseSteps.length;
    const added: PuzzleStep[] = [];
    for (let i = startIndex; i < puzzle.moves.length; i++) {
      const uci = puzzle.moves[i];
      const applied = applyPuzzleUci(currentFen, uci);
      added.push({
        fen: applied.fen,
        parentFen: currentFen,
        uci: applied.uci,
        san: applied.san,
        role: i % 2 === 1 ? 'player' : 'opponent',
      });
      currentFen = applied.fen;
    }

    const fullSteps = [...baseSteps, ...added];
    steps = fullSteps;
    feedback = `Solution: ${added.map((s) => s.san).join(' ')}`;

    if (!added.length || prefersReducedMotion() || solutionStepMs <= 0) {
      const last = fullSteps.length - 1;
      viewCursor = last;
      emit();
      const lastStep = fullSteps[last];
      if (lastStep) sounds?.playMove(lastStep.san, lastStep.fen, true);
      return;
    }

    emit();
    added.forEach((step, idx) => {
      const targetCursor = baseSteps.length + idx;
      const isLast = idx === added.length - 1;
      const timer = setTimeout(() => {
        if (disposed || !mounted || activeRun !== runId) return;
        viewCursor = targetCursor;
        emit();
        sounds?.playMove(step.san, step.fen, isLast);
      }, idx * solutionStepMs);
      timers.push(timer);
    });
  }

  function seekStep(cursor: number) {
    if (!steps.length) return;
    const clamped = Math.max(0, Math.min(steps.length - 1, cursor));
    const step = steps[clamped];
    viewCursor = clamped;
    emit();
    if (step && clamped > 0) {
      sounds?.playMove(
        step.san,
        step.fen,
        status === 'solved' && clamped === steps.length - 1,
      );
    }
  }

  function flipBoard() {
    flipped = !flipped;
    emit();
  }

  function getExplorationInput() {
    if (!puzzle) return null;
    const validSteps = steps
      .slice(1, viewCursor + 1)
      .filter((s) => s.role !== 'wrong' && s.role !== 'pre')
      .map((s) => s.uci);
    return puzzleToExplorationInput(puzzle, validSteps);
  }

  async function replayHistoryPuzzle(puzzleId: string) {
    const launchId = ++activeLaunch;
    returnView = 'history';
    view = 'solve';
    emit();
    try {
      const loaded = await ensurePack();
      if (
        disposed ||
        !mounted ||
        activeLaunch !== launchId ||
        view !== 'solve'
      ) {
        return;
      }
      const target = loaded.find((p) => p.id === puzzleId);
      if (!target) return;
      mode = 'path';
      view = 'solve';
      startPuzzle(target, { playSound: true, targetMode: 'path' });
    } catch {
      // Error state already set in ensurePack
    }
  }

  function mount() {
    mounted = true;
    return () => {
      mounted = false;
      stopStormClock();
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    mounted = false;
    stopStormClock();
    listeners.clear();
  }

  return {
    getState: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    updateSounds(next: UsePuzzlesOptions['sounds']) {
      sounds = next;
    },
    mount,
    dispose,
    setView,
    openPuzzles,
    launchMode,
    selectMode: (nextMode: PuzzleMode): void => {
      void launchMode(nextMode, nextMode === 'theme' ? themeFilter : 'all');
    },
    selectTheme: (nextTheme: PuzzleThemeFilter): void => {
      void launchMode('theme', nextTheme);
    },
    nextPuzzle,
    playMove,
    retry,
    requestHint,
    showSolution,
    seekStep,
    flipBoard,
    getExplorationInput,
    replayHistoryPuzzle,
    stopStormClock,
  };
}

export function usePuzzles(options: UsePuzzlesOptions = {}) {
  const controllerRef = useRef<ReturnType<
    typeof createPuzzlesController
  > | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = createPuzzlesController(options);
  }
  const controller = controllerRef.current;

  controller.updateSounds(options.sounds);

  useEffect(() => controller.mount(), [controller]);

  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getState,
    controller.getState,
  );

  return {
    ...state,
    setView: controller.setView,
    openPuzzles: controller.openPuzzles,
    launchMode: controller.launchMode,
    selectMode: controller.selectMode,
    selectTheme: controller.selectTheme,
    nextPuzzle: controller.nextPuzzle,
    playMove: controller.playMove,
    retry: controller.retry,
    requestHint: controller.requestHint,
    showSolution: controller.showSolution,
    seekStep: controller.seekStep,
    flipBoard: controller.flipBoard,
    getExplorationInput: controller.getExplorationInput,
    replayHistoryPuzzle: controller.replayHistoryPuzzle,
    stopStormClock: controller.stopStormClock,
  };
}

export type PuzzlesControl = ReturnType<typeof usePuzzles>;
