import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import type { SoundCue, SoundPlayOptions } from '@/shared/board/boardSounds';
import { createLowTimeGuard } from '@/shared/board/playGameShared';
import { hapticForMove, triggerHaptic } from '@/shared/lib/nativeMotion';
import {
  STORM_DURATION_SECONDS,
  STORM_WRONG_PENALTY_SECONDS,
  applyPuzzleSetup,
  loadPuzzlePack,
  pickStormPuzzle,
  pickStreakPuzzle,
  readPuzzleStats,
  recordPuzzleFailure,
  recordPuzzleSolve,
  stormBonusForCombo,
  writePuzzleStats,
  type PuzzleEntry,
  type PuzzleMode,
  type PuzzleStats,
  type PuzzleThemeFilter,
} from './puzzles';
import {
  buildExplorationInput,
  buildOpponentReplyStep,
  buildPreSetupStep,
  buildSetupStep,
  buildSolutionSteps,
  evaluateCandidateMove,
  resolveSolvedStandardOutcome,
  resolveWrongMoveOutcome,
} from './puzzleMoveEval';
import {
  buildPuzzleSnapshot,
  createPuzzlePreviewCache,
  initialFeedbackForMode,
  mergePendingPathEvent,
  pickPuzzleForMode,
  prefersReducedMotion,
  puzzleBackView,
  type PendingPathEvent,
  type PuzzleCelebrationKind,
  type PuzzleStatus,
  type PuzzleStep,
  type PuzzleView,
  type StormFlash,
  type UsePuzzlesOptions,
} from './puzzleSessionModel';

export type { PuzzleMode } from './puzzles';
export { puzzleBackView };
export type {
  PendingPathEvent,
  PuzzleCelebrationKind,
  PuzzleStatus,
  PuzzleStep,
  PuzzleView,
  StormFlash,
  UsePuzzlesOptions,
};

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
  let pendingPathEvent: PendingPathEvent | null = null;
  let pathEventSeq = 0;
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
  const stormLowTimeGuard = createLowTimeGuard(10_000, 10_500);

  let timers: ReturnType<typeof setTimeout>[] = [];
  let activeRun = 0;
  let activeLaunch = 0;
  let mounted = true;
  let disposed = false;
  let packPromise: Promise<readonly PuzzleEntry[]> | null = null;

  const previewCache = createPuzzlePreviewCache();
  const listeners = new Set<() => void>();

  function getSnapshot() {
    return buildPuzzleSnapshot(
      {
        pack,
        error,
        stats,
        view,
        mode,
        returnView,
        themeFilter,
        puzzle,
        status,
        steps,
        viewCursor,
        solverColor,
        flipped,
        hintSquare,
        ratingDelta,
        pointsEarned,
        levelUpBanner,
        pendingPathEvent,
        feedback,
        streakRun,
        streakSkipsLeft,
        stormRemainingMs,
        stormScore,
        stormCombo,
        stormBestCombo,
        stormMistakes,
        stormFlash,
      },
      previewCache,
    );
  }

  let snapshot = getSnapshot();

  function emit() {
    if (disposed) return;
    snapshot = getSnapshot();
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
    stormLowTimeGuard.reset('storm');
    activeRun += 1;
    stormRemainingMs = 0;
    status = 'storm_over';
    feedback = `Time's up! You solved ${stormScore} puzzle${stormScore === 1 ? '' : 's'}.`;
    if (stormScore > stats.bestStormScore) {
      stats = { ...stats, bestStormScore: stormScore };
      writePuzzleStats(stats);
    }
    sounds?.play('game-end');
    triggerHaptic('medium');
    emit();
  }

  function startStormClock() {
    clearStormTimer();
    const durationMs = STORM_DURATION_SECONDS * 1000;
    stormDeadlineMs = performance.now() + durationMs;
    stormRemainingMs = durationMs;
    stormLowTimeGuard.arm('storm', durationMs);
    stormInterval = setInterval(() => {
      if (stormDeadlineMs === null) return;
      const left = stormDeadlineMs - performance.now();
      if (left <= 0) {
        finishStormRun();
      } else {
        stormRemainingMs = left;
        if (stormLowTimeGuard.check('storm', left)) {
          sounds?.play('low-time');
          triggerHaptic('warning');
        }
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
    if (left <= 0) finishStormRun();
    else {
      stormRemainingMs = left;
      if (stormLowTimeGuard.check('storm', left)) {
        sounds?.play('low-time');
        triggerHaptic('warning');
      }
    }
  }

  function scheduleRunTimer(runId: number, delayMs: number, fn: () => void) {
    const timer = setTimeout(() => {
      if (disposed || !mounted || activeRun !== runId) return;
      fn();
    }, delayMs);
    timers.push(timer);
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
    feedback = initialFeedbackForMode(effectiveMode);

    const delay =
      effectiveMode === 'storm' ? Math.min(setupDelayMs, 110) : setupDelayMs;
    const setupStep = buildSetupStep(setup);

    if (delay <= 0 || prefersReducedMotion()) {
      steps = [setupStep];
      viewCursor = 0;
      status = 'playing';
      emit();
      if (playSound) {
        sounds?.playMove(setup.setupSan, setup.fen, false, {
          side: 'opponent',
        });
      }
      return;
    }

    steps = [buildPreSetupStep(setup)];
    viewCursor = 0;
    status = 'setup';
    emit();

    scheduleRunTimer(runId, delay, () => {
      steps = [setupStep];
      viewCursor = 0;
      status = 'playing';
      emit();
      if (playSound) {
        sounds?.playMove(setup.setupSan, setup.fen, false, {
          side: 'opponent',
        });
      }
    });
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
        stats,
        { streakSeen, stormSeen },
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
      if (disposed || !mounted || activeLaunch !== launchId) return;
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
    const next = pickPuzzleForMode(
      pack,
      targetMode,
      themeFilter,
      stats,
      { streakSeen, stormSeen },
      puzzle?.id,
    );
    startPuzzle(next, { playSound: true, targetMode });
  }

  function playMove(uci: string): boolean {
    if (disposed || !puzzle || status !== 'playing') return false;
    const currentStep = steps[steps.length - 1];
    if (!currentStep) return false;

    const evaluation = evaluateCandidateMove(
      currentStep.fen,
      puzzle,
      solutionIndex,
      uci,
    );
    if (!evaluation) return false;
    hintSquare = undefined;

    if (evaluation.outcome === 'wrong') {
      steps = [
        ...steps,
        {
          fen: evaluation.afterFen,
          parentFen: currentStep.fen,
          uci: evaluation.uci,
          san: evaluation.san,
          role: 'wrong',
        },
      ];
      viewCursor = steps.length - 1;
      sounds?.play('puzzle-wrong');
      triggerHaptic('error');

      const resolved = resolveWrongMoveOutcome({
        mode,
        stats,
        puzzle,
        san: evaluation.san,
        streakRun,
        attemptPenalized,
        usedSolution,
      });
      status = resolved.status;
      stats = resolved.stats;
      attemptPenalized = resolved.attemptPenalized;
      if (resolved.ratingDelta !== undefined)
        ratingDelta = resolved.ratingDelta;
      feedback = resolved.feedback;
      if (resolved.statsChanged) writePuzzleStats(stats);

      if (mode === 'storm') {
        stormCombo = 0;
        stormMistakes += 1;
        adjustStormDeadline(
          -STORM_WRONG_PENALTY_SECONDS * 1000,
          `-${STORM_WRONG_PENALTY_SECONDS}s`,
          'penalty',
        );
        emit();
        if (stormDeadlineMs !== null) {
          scheduleRunTimer(activeRun, 320, () => {
            if (!pack || stormDeadlineMs === null) return;
            const next = pickStormPuzzle(pack, stormScore, stormSeen);
            stormSeen.add(next.id);
            startPuzzle(next, { playSound: false, targetMode: 'storm' });
          });
        }
        return true;
      }

      emit();
      return true;
    }

    steps = [
      ...steps,
      {
        fen: evaluation.afterFen,
        parentFen: currentStep.fen,
        uci: evaluation.uci,
        san: evaluation.san,
        role: 'player',
      },
    ];
    viewCursor = steps.length - 1;

    if (mode === 'storm') {
      stormCombo += 1;
      stormBestCombo = Math.max(stormBestCombo, stormCombo);
      const bonusSec = stormBonusForCombo(stormCombo);
      if (bonusSec > 0) {
        const pitchStep = stormCombo >= 20 ? 2 : stormCombo >= 12 ? 1 : 0;
        sounds?.play('coin-hit', { pitchStep });
        triggerHaptic('success');
        adjustStormDeadline(bonusSec * 1000, `+${bonusSec}s Combo!`, 'bonus');
      }
    }

    if (evaluation.outcome === 'solved') {
      if (mode === 'streak') {
        sounds?.play('puzzle-correct');
        triggerHaptic('success');
        streakRun += 1;
        const prevPoints = stats.points;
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
        pendingPathEvent = mergePendingPathEvent(
          pendingPathEvent,
          prevPoints,
          stats.points,
          ++pathEventSeq,
        );
        pointsEarned = solved.pointsEarned;
        status = 'solved';
        feedback = `Solved! Streak: ${streakRun} (+${solved.pointsEarned} pts)`;
        emit();
        scheduleRunTimer(activeRun, 550, () => {
          if (!pack) return;
          const next = pickStreakPuzzle(pack, streakRun, streakSeen);
          streakSeen.add(next.id);
          startPuzzle(next, { playSound: true, targetMode: 'streak' });
        });
        return true;
      }

      if (mode === 'storm') {
        sounds?.play('puzzle-correct');
        triggerHaptic('success');
        stormScore += 1;
        const prevPoints = stats.points;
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
        pendingPathEvent = mergePendingPathEvent(
          pendingPathEvent,
          prevPoints,
          stats.points,
          ++pathEventSeq,
        );
        status = 'solved';
        feedback = `Solved! Score: ${stormScore}`;
        emit();
        scheduleRunTimer(activeRun, 220, () => {
          if (!pack || stormDeadlineMs === null) return;
          const next = pickStormPuzzle(pack, stormScore, stormSeen);
          stormSeen.add(next.id);
          startPuzzle(next, { playSound: false, targetMode: 'storm' });
        });
        return true;
      }

      status = 'solved';
      const prevPoints = stats.points;
      const solved = resolveSolvedStandardOutcome({
        mode,
        stats,
        puzzle,
        san: evaluation.san,
        attemptPenalized,
        usedHint,
        usedSolution,
      });
      stats = solved.stats;
      writePuzzleStats(stats);
      pendingPathEvent = mergePendingPathEvent(
        pendingPathEvent,
        prevPoints,
        stats.points,
        ++pathEventSeq,
      );
      pointsEarned = solved.pointsEarned;
      if (solved.ratingDelta !== null) ratingDelta = solved.ratingDelta;
      levelUpBanner = solved.levelUpBanner;
      feedback = solved.feedback;
      sounds?.play('puzzle-correct');
      if (solved.levelUpKind) {
        sounds?.play('level-up', { variant: solved.levelUpKind });
        triggerHaptic('celebrate');
      } else {
        triggerHaptic('success');
      }
      emit();
      return true;
    }

    sounds?.playMove(evaluation.san, evaluation.afterFen, false, {
      side: 'self',
    });
    triggerHaptic(hapticForMove(evaluation.san));
    status = 'replying';
    solutionIndex = evaluation.nextIndex;
    feedback = `Good move (${evaluation.san})! Watch the reply…`;
    emit();

    const replyUci = evaluation.replyUci;
    const nextIndexAfterReply = evaluation.nextIndex + 1;
    const fenBeforeReply = evaluation.afterFen;
    const delay = mode === 'storm' ? Math.min(replyDelayMs, 160) : replyDelayMs;

    scheduleRunTimer(activeRun, delay, () => {
      const oppStep = buildOpponentReplyStep(fenBeforeReply, replyUci);
      steps = [...steps, oppStep];
      viewCursor = steps.length - 1;
      solutionIndex = nextIndexAfterReply;
      status = 'playing';
      feedback = 'Keep going — find the next forcing move.';
      emit();
      sounds?.playMove(oppStep.san, oppStep.fen, false, { side: 'opponent' });
    });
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
    steps = [buildSetupStep(setup)];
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
    usedHint = true;
    hintSquare = expected.slice(0, 2);
    feedback = `Hint: Look at the piece on ${hintSquare}.`;
    emit();
  }

  function showSolution() {
    if (!puzzle || mode === 'storm') return;
    clearTimers();
    activeRun += 1;
    const runId = activeRun;

    const built = buildSolutionSteps(puzzle, steps);
    if (!built) return;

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
    steps = built.fullSteps;
    feedback = `Solution: ${built.added.map((s) => s.san).join(' ')}`;

    if (!built.added.length || prefersReducedMotion() || solutionStepMs <= 0) {
      const last = built.fullSteps.length - 1;
      viewCursor = last;
      emit();
      const lastStep = built.fullSteps[last];
      if (lastStep) sounds?.playMove(lastStep.san, lastStep.fen, true);
      return;
    }

    emit();
    built.added.forEach((step, idx) => {
      const targetCursor = built.baseSteps.length + idx;
      const isLast = idx === built.added.length - 1;
      scheduleRunTimer(runId, idx * solutionStepMs, () => {
        viewCursor = targetCursor;
        emit();
        sounds?.playMove(step.san, step.fen, isLast);
      });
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

  function consumePathEvent(id: number) {
    if (pendingPathEvent?.id !== id) return;
    pendingPathEvent = null;
    emit();
  }

  function playSound(cue: SoundCue, soundOptions?: SoundPlayOptions) {
    sounds?.play(cue, soundOptions);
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
    getExplorationInput: () => buildExplorationInput(puzzle, steps, viewCursor),
    replayHistoryPuzzle,
    stopStormClock,
    consumePathEvent,
    playSound,
  };
}

export function usePuzzles(options: UsePuzzlesOptions = {}) {
  const [controller] = useState(() => createPuzzlesController(options));

  useLayoutEffect(() => {
    controller.updateSounds(options.sounds);
  });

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
    consumePathEvent: controller.consumePathEvent,
    playSound: controller.playSound,
  };
}

export type PuzzlesControl = ReturnType<typeof usePuzzles>;
