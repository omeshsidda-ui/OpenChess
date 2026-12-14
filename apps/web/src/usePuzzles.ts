import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { useBoardSounds } from './boardSounds';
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
  sounds?: Pick<ReturnType<typeof useBoardSounds>, 'play' | 'playMove' | 'stop'>;
  loadPack?: () => Promise<readonly PuzzleEntry[]>;
  setupDelayMs?: number;
  replyDelayMs?: number;
  solutionStepMs?: number;
}

function prefersReducedMotion(): boolean {
  return (
    typeof document !== 'undefined' &&
    (document.documentElement.dataset.motion === 'off' ||
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  );
}

export function usePuzzles(options: UsePuzzlesOptions = {}) {
  const sounds = options.sounds;
  const loadPack = options.loadPack ?? loadPuzzlePack;
  const setupDelayMs = options.setupDelayMs ?? 170;
  const replyDelayMs = options.replyDelayMs ?? 280;
  const solutionStepMs = options.solutionStepMs ?? 520;

  const [pack, setPack] = useState<readonly PuzzleEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<PuzzleStats>(() => readPuzzleStats());
  const [view, setViewState] = useState<PuzzleView>('path');
  const [mode, setMode] = useState<PuzzleMode>('path');
  const [themeFilter, setThemeFilter] = useState<PuzzleThemeFilter>('all');

  const [puzzle, setPuzzle] = useState<PuzzleEntry | null>(null);
  const [status, setStatus] = useState<PuzzleStatus>('idle');
  const [steps, setSteps] = useState<PuzzleStep[]>([]);
  const [viewCursor, setViewCursor] = useState(0);
  const [solutionIndex, setSolutionIndex] = useState(1);
  const [solverColor, setSolverColor] = useState<'w' | 'b'>('w');
  const [flipped, setFlipped] = useState(false);
  const [hintSquare, setHintSquare] = useState<string | undefined>(undefined);
  const [ratingDelta, setRatingDelta] = useState<number | null>(null);
  const [pointsEarned, setPointsEarned] = useState<number | null>(null);
  const [levelUpBanner, setLevelUpBanner] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const [usedHint, setUsedHint] = useState(false);
  const [usedSolution, setUsedSolution] = useState(false);
  const [attemptPenalized, setAttemptPenalized] = useState(false);

  // Puzzle Streak state
  const [streakRun, setStreakRun] = useState(0);
  const [streakSkipsLeft, setStreakSkipsLeft] = useState(1);
  const streakSeenRef = useRef<Set<string>>(new Set());

  // Puzzle Storm state
  const [stormRemainingMs, setStormRemainingMs] = useState(
    STORM_DURATION_SECONDS * 1000,
  );
  const [stormScore, setStormScore] = useState(0);
  const [stormCombo, setStormCombo] = useState(0);
  const [stormBestCombo, setStormBestCombo] = useState(0);
  const [stormMistakes, setStormMistakes] = useState(0);
  const [stormFlash, setStormFlash] = useState<StormFlash | null>(null);
  const stormDeadlineRef = useRef<number | null>(null);
  const stormIntervalRef = useRef<number | null>(null);
  const stormSeenRef = useRef<Set<string>>(new Set());
  const stormScoreRef = useRef(0);
  const stormFlashIdRef = useRef(0);

  const timersRef = useRef<number[]>([]);
  const activeRunRef = useRef(0);
  const activeLaunchRef = useRef(0);
  const viewRef = useRef<PuzzleView>('path');
  const packPromiseRef = useRef<Promise<readonly PuzzleEntry[]> | null>(null);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const clearStormTimer = useCallback(() => {
    if (stormIntervalRef.current !== null) {
      window.clearInterval(stormIntervalRef.current);
      stormIntervalRef.current = null;
    }
    stormDeadlineRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      clearStormTimer();
    };
  }, [clearTimers, clearStormTimer]);

  const stopStormClock = useCallback(() => {
    activeLaunchRef.current += 1;
    activeRunRef.current += 1;
    clearTimers();
    clearStormTimer();
  }, [clearTimers, clearStormTimer]);

  const setView = useCallback(
    (nextView: PuzzleView) => {
      viewRef.current = nextView;
      if (nextView !== 'solve') {
        activeLaunchRef.current += 1;
        activeRunRef.current += 1;
        clearTimers();
        clearStormTimer();
      }
      setViewState(nextView);
    },
    [clearTimers, clearStormTimer],
  );

  const finishStormRun = useCallback(() => {
    clearTimers();
    clearStormTimer();
    activeRunRef.current += 1;
    setStormRemainingMs(0);
    setStatus('storm_over');
    const finalScore = stormScoreRef.current;
    setFeedback(
      `Time's up! You solved ${finalScore} puzzle${finalScore === 1 ? '' : 's'}.`,
    );
    setStats((prev) => {
      if (finalScore <= prev.bestStormScore) return prev;
      const updated = { ...prev, bestStormScore: finalScore };
      writePuzzleStats(updated);
      return updated;
    });
  }, [clearTimers, clearStormTimer]);

  const startStormClock = useCallback(() => {
    clearStormTimer();
    const deadline = Date.now() + STORM_DURATION_SECONDS * 1000;
    stormDeadlineRef.current = deadline;
    setStormRemainingMs(STORM_DURATION_SECONDS * 1000);
    stormIntervalRef.current = window.setInterval(() => {
      const target = stormDeadlineRef.current;
      if (target === null) return;
      const left = target - Date.now();
      if (left <= 0) {
        finishStormRun();
      } else {
        setStormRemainingMs(left);
      }
    }, 100);
  }, [clearStormTimer, finishStormRun]);

  const adjustStormDeadline = useCallback(
    (deltaMs: number, flashText: string, kind: 'bonus' | 'penalty') => {
      if (stormDeadlineRef.current === null) return;
      const nextDeadline = stormDeadlineRef.current + deltaMs;
      stormDeadlineRef.current = nextDeadline;
      stormFlashIdRef.current += 1;
      setStormFlash({
        id: stormFlashIdRef.current,
        text: flashText,
        kind,
      });
      const left = nextDeadline - Date.now();
      if (left <= 0) {
        finishStormRun();
      } else {
        setStormRemainingMs(left);
      }
    },
    [finishStormRun],
  );

  const startPuzzle = useCallback(
    (
      entry: PuzzleEntry,
      optionsForStart: { playSound?: boolean; targetMode?: PuzzleMode } = {},
    ) => {
      const playSound = optionsForStart.playSound ?? true;
      const effectiveMode = optionsForStart.targetMode ?? mode;
      clearTimers();
      activeRunRef.current += 1;
      const runId = activeRunRef.current;
      const setup = applyPuzzleSetup(entry);

      setPuzzle(entry);
      setSolutionIndex(1);
      setSolverColor(setup.solverColor);
      setFlipped(setup.solverColor === 'b');
      setHintSquare(undefined);
      setRatingDelta(null);
      setPointsEarned(null);
      setLevelUpBanner(null);
      setUsedHint(false);
      setUsedSolution(false);
      setAttemptPenalized(false);
      setFeedback(
        effectiveMode === 'storm'
          ? 'Play fast to build your time combo!'
          : effectiveMode === 'streak'
            ? 'One mistake ends your streak.'
            : 'Spot the best continuation on the board.',
      );

      const delay = effectiveMode === 'storm' ? Math.min(setupDelayMs, 110) : setupDelayMs;
      const immediate = delay <= 0 || prefersReducedMotion();

      if (immediate) {
        setSteps([
          {
            fen: setup.fen,
            parentFen: setup.parentFen,
            uci: setup.setupMove,
            san: setup.setupSan,
            role: 'setup',
          },
        ]);
        setViewCursor(0);
        setStatus('playing');
        if (playSound) {
          sounds?.playMove(setup.setupSan, setup.fen);
        }
        return;
      }

      // Mount briefly on parentFen so ReviewBoard slides the opponent's setup move into place
      setSteps([
        {
          fen: setup.parentFen,
          parentFen: setup.parentFen,
          uci: '',
          san: '',
          role: 'pre',
        },
      ]);
      setViewCursor(0);
      setStatus('setup');

      const timer = window.setTimeout(() => {
        if (activeRunRef.current !== runId) return;
        setSteps([
          {
            fen: setup.fen,
            parentFen: setup.parentFen,
            uci: setup.setupMove,
            san: setup.setupSan,
            role: 'setup',
          },
        ]);
        setViewCursor(0);
        setStatus('playing');
        if (playSound) {
          sounds?.playMove(setup.setupSan, setup.fen);
        }
      }, delay);

      timersRef.current.push(timer);
    },
    [clearTimers, mode, setupDelayMs, sounds],
  );

  const ensurePack = useCallback(async (): Promise<readonly PuzzleEntry[]> => {
    if (pack) return pack;
    if (!packPromiseRef.current) {
      setStatus((prev) => (prev === 'idle' ? 'loading' : prev));
      setError(null);
      packPromiseRef.current = loadPack()
        .then((loaded) => {
          setPack(loaded);
          setStatus((prev) => (prev === 'loading' ? 'idle' : prev));
          return loaded;
        })
        .catch((err) => {
          packPromiseRef.current = null;
          setError(
            err instanceof Error ? err.message : 'Could not load puzzles.',
          );
          setStatus('idle');
          throw err;
        });
    }
    return packPromiseRef.current;
  }, [pack, loadPack]);

  const pathProgress = useMemo(
    () => getPuzzlePathProgress(stats.points),
    [stats.points],
  );

  const pickPuzzleForMode = useCallback(
    (
      loaded: readonly PuzzleEntry[],
      requestedMode: PuzzleMode,
      requestedTheme: PuzzleThemeFilter,
      excludeId?: string,
    ): PuzzleEntry => {
      if (requestedMode === 'daily') {
        return pickDailyPuzzle(loaded);
      }
      if (requestedMode === 'streak') {
        return pickStreakPuzzle(loaded, 0, streakSeenRef.current);
      }
      if (requestedMode === 'storm') {
        return pickStormPuzzle(loaded, 0, stormSeenRef.current);
      }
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
    },
    [pathProgress.targetRating, stats.rating, stats.solvedIds],
  );

  const launchMode = useCallback(
    async (
      requestedMode: PuzzleMode,
      requestedTheme: PuzzleThemeFilter = themeFilter,
    ) => {
      clearTimers();
      clearStormTimer();
      activeRunRef.current += 1;
      const launchId = ++activeLaunchRef.current;
      viewRef.current = 'solve';
      setMode(requestedMode);
      setThemeFilter(requestedTheme);
      setViewState('solve');

      if (requestedMode === 'streak') {
        setStreakRun(0);
        setStreakSkipsLeft(1);
        streakSeenRef.current = new Set();
      } else if (requestedMode === 'storm') {
        stormScoreRef.current = 0;
        setStormScore(0);
        setStormCombo(0);
        setStormBestCombo(0);
        setStormMistakes(0);
        setStormFlash(null);
        stormSeenRef.current = new Set();
      }

      try {
        const loaded = await ensurePack();
        if (activeLaunchRef.current !== launchId || viewRef.current !== 'solve') {
          return;
        }
        const entry = pickPuzzleForMode(
          loaded,
          requestedMode,
          requestedTheme,
          puzzle?.id,
        );
        if (requestedMode === 'streak') {
          streakSeenRef.current.add(entry.id);
        } else if (requestedMode === 'storm') {
          stormSeenRef.current.add(entry.id);
          startStormClock();
        }
        startPuzzle(entry, { playSound: true, targetMode: requestedMode });
      } catch {
        // Error state already set in ensurePack
      }
    },
    [
      clearTimers,
      clearStormTimer,
      themeFilter,
      ensurePack,
      pickPuzzleForMode,
      puzzle?.id,
      startPuzzle,
      startStormClock,
    ],
  );

  const openPuzzles = useCallback(
    async (
      requestedView: PuzzleView = 'path',
      requestedMode?: PuzzleMode,
      requestedTheme?: PuzzleThemeFilter,
    ) => {
      viewRef.current = requestedView;
      if (requestedView !== 'solve') {
        activeLaunchRef.current += 1;
        activeRunRef.current += 1;
        clearTimers();
        clearStormTimer();
      }
      setViewState(requestedView);
      try {
        const loaded = await ensurePack();
        if (requestedView === 'solve' || requestedMode) {
          const nextMode = requestedMode ?? mode;
          const nextTheme = requestedTheme ?? themeFilter;
          await launchMode(nextMode, nextTheme);
        } else if (!puzzle && loaded.length) {
          // Pack is ready for live mini-board previews in Browse
        }
      } catch {
        // Error state already set in ensurePack
      }
    },
    [
      clearTimers,
      clearStormTimer,
      ensurePack,
      launchMode,
      mode,
      themeFilter,
      puzzle,
    ],
  );

  const selectMode = useCallback(
    (nextMode: PuzzleMode) => {
      void launchMode(nextMode, nextMode === 'theme' ? themeFilter : 'all');
    },
    [launchMode, themeFilter],
  );

  const selectTheme = useCallback(
    (nextTheme: PuzzleThemeFilter) => {
      void launchMode('theme', nextTheme);
    },
    [launchMode],
  );

  const nextPuzzle = useCallback(() => {
    if (!pack) {
      void launchMode(mode, themeFilter);
      return;
    }
    if (mode === 'storm') {
      if (status === 'storm_over') {
        void launchMode('storm', 'all');
        return;
      }
      const next = pickStormPuzzle(pack, stormScore, stormSeenRef.current);
      stormSeenRef.current.add(next.id);
      startPuzzle(next, { playSound: true, targetMode: 'storm' });
      return;
    }
    if (mode === 'streak') {
      if (status === 'streak_over' || status === 'solution') {
        void launchMode('streak', 'all');
        return;
      }
      if (streakSkipsLeft <= 0 || status !== 'playing') {
        return;
      }
      setStreakSkipsLeft(0);
      const next = pickStreakPuzzle(pack, streakRun, streakSeenRef.current);
      streakSeenRef.current.add(next.id);
      startPuzzle(next, { playSound: true, targetMode: 'streak' });
      return;
    }
    const targetMode: PuzzleMode = mode === 'daily' ? 'path' : mode;
    if (mode === 'daily') setMode('path');
    const next = pickPuzzleForMode(pack, targetMode, themeFilter, puzzle?.id);
    startPuzzle(next, { playSound: true, targetMode });
  }, [
    pack,
    launchMode,
    mode,
    themeFilter,
    status,
    stormScore,
    startPuzzle,
    streakSkipsLeft,
    streakRun,
    pickPuzzleForMode,
    puzzle?.id,
  ]);

  const playMove = useCallback(
    (uci: string): boolean => {
      if (!puzzle || status !== 'playing') return false;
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

      setHintSquare(undefined);

      if (evaluation.outcome === 'wrong') {
        const wrongStep: PuzzleStep = {
          fen: evaluation.afterFen,
          parentFen: currentStep.fen,
          uci: evaluation.uci,
          san: evaluation.san,
          role: 'wrong',
        };
        const nextSteps = [...steps, wrongStep];
        setSteps(nextSteps);
        setViewCursor(nextSteps.length - 1);
        sounds?.play('check');

        if (mode === 'streak') {
          setStatus('streak_over');
          const failure = recordPuzzleFailure(stats, puzzle, {
            mode: 'streak',
            ratedLoss: false,
          });
          const best = Math.max(failure.stats.bestStreakRun, streakRun);
          const updated = { ...failure.stats, bestStreakRun: best };
          writePuzzleStats(updated);
          setStats(updated);
          setFeedback(
            `Streak ended at ${streakRun}! ${evaluation.san} was not the winning move.`,
          );
          return true;
        }

        if (mode === 'storm') {
          setStatus('wrong');
          setStormCombo(0);
          setStormMistakes((m) => m + 1);
          const failure = recordPuzzleFailure(stats, puzzle, {
            mode: 'storm',
            ratedLoss: false,
          });
          writePuzzleStats(failure.stats);
          setStats(failure.stats);
          setFeedback(`${evaluation.san} missed! -${STORM_WRONG_PENALTY_SECONDS}s`);
          adjustStormDeadline(
            -STORM_WRONG_PENALTY_SECONDS * 1000,
            `-${STORM_WRONG_PENALTY_SECONDS}s`,
            'penalty',
          );
          if (stormDeadlineRef.current === null) return true;
          const runId = activeRunRef.current;
          const timer = window.setTimeout(() => {
            if (activeRunRef.current !== runId || !pack) return;
            if (stormDeadlineRef.current === null) return;
            const next = pickStormPuzzle(
              pack,
              stormScoreRef.current,
              stormSeenRef.current,
            );
            stormSeenRef.current.add(next.id);
            startPuzzle(next, { playSound: false, targetMode: 'storm' });
          }, 320);
          timersRef.current.push(timer);
          return true;
        }

        setStatus('wrong');
        if (!attemptPenalized && !usedSolution) {
          setAttemptPenalized(true);
          const failure = recordPuzzleFailure(stats, puzzle, {
            mode,
            ratedLoss: true,
          });
          writePuzzleStats(failure.stats);
          setStats(failure.stats);
          setRatingDelta(failure.ratingDelta);
          setFeedback(
            `${evaluation.san} is not the best move (${failure.ratingDelta}). Tap Retry to try again.`,
          );
        } else {
          setFeedback(
            `${evaluation.san} is not the best move. Tap Retry to try again.`,
          );
        }
        return true;
      }

      // Correct move
      const playerStep: PuzzleStep = {
        fen: evaluation.afterFen,
        parentFen: currentStep.fen,
        uci: evaluation.uci,
        san: evaluation.san,
        role: 'player',
      };
      const nextSteps = [...steps, playerStep];
      setSteps(nextSteps);
      setViewCursor(nextSteps.length - 1);

      if (mode === 'storm') {
        const nextCombo = stormCombo + 1;
        setStormCombo(nextCombo);
        setStormBestCombo((b) => Math.max(b, nextCombo));
        const bonusSec = stormBonusForCombo(nextCombo);
        if (bonusSec > 0) {
          adjustStormDeadline(
            bonusSec * 1000,
            `+${bonusSec}s Combo!`,
            'bonus',
          );
        }
      }

      if (evaluation.outcome === 'solved') {
        sounds?.playMove(evaluation.san, evaluation.afterFen, true);

        if (mode === 'streak') {
          const nextRun = streakRun + 1;
          setStreakRun(nextRun);
          const solved = recordPuzzleSolve(stats, puzzle, {
            ratedWin: false,
            mode: 'streak',
            awardPoints: true,
          });
          const updatedStats = {
            ...solved.stats,
            bestStreakRun: Math.max(solved.stats.bestStreakRun, nextRun),
          };
          writePuzzleStats(updatedStats);
          setStats(updatedStats);
          setPointsEarned(solved.pointsEarned);
          setStatus('solved');
          setFeedback(`Solved! Streak: ${nextRun} (+${solved.pointsEarned} pts)`);

          const runId = activeRunRef.current;
          const timer = window.setTimeout(() => {
            if (activeRunRef.current !== runId || !pack) return;
            const next = pickStreakPuzzle(pack, nextRun, streakSeenRef.current);
            streakSeenRef.current.add(next.id);
            startPuzzle(next, { playSound: true, targetMode: 'streak' });
          }, 550);
          timersRef.current.push(timer);
          return true;
        }

        if (mode === 'storm') {
          const nextScore = stormScoreRef.current + 1;
          stormScoreRef.current = nextScore;
          setStormScore(nextScore);
          const solved = recordPuzzleSolve(stats, puzzle, {
            ratedWin: false,
            mode: 'storm',
            awardPoints: true,
          });
          const updatedStats = {
            ...solved.stats,
            bestStormScore: Math.max(solved.stats.bestStormScore, nextScore),
          };
          writePuzzleStats(updatedStats);
          setStats(updatedStats);
          setStatus('solved');
          setFeedback(`Solved! Score: ${nextScore}`);

          const runId = activeRunRef.current;
          const timer = window.setTimeout(() => {
            if (activeRunRef.current !== runId || !pack) return;
            if (stormDeadlineRef.current === null) return;
            const next = pickStormPuzzle(pack, nextScore, stormSeenRef.current);
            stormSeenRef.current.add(next.id);
            startPuzzle(next, { playSound: false, targetMode: 'storm' });
          }, 220);
          timersRef.current.push(timer);
          return true;
        }

        setStatus('solved');
        const prevProgress = getPuzzlePathProgress(stats.points);
        const ratedWin = !attemptPenalized && !usedHint && !usedSolution;
        const solved = recordPuzzleSolve(stats, puzzle, {
          ratedWin,
          isDaily: mode === 'daily',
          mode,
          usedHint,
          hadMistake: attemptPenalized,
        });
        writePuzzleStats(solved.stats);
        setStats(solved.stats);
        setPointsEarned(solved.pointsEarned);

        const nextProgress = getPuzzlePathProgress(solved.stats.points);
        if (nextProgress.tierIndex > prevProgress.tierIndex) {
          setLevelUpBanner(`Promoted to ${nextProgress.tier.name} Tier!`);
        } else if (nextProgress.level > prevProgress.level) {
          setLevelUpBanner(
            `${nextProgress.tier.name} Level ${nextProgress.level}!`,
          );
        }

        if (ratedWin) {
          setRatingDelta(solved.ratingDelta);
          setFeedback(
            `Solved with ${evaluation.san}! +${solved.pointsEarned} pts (+${solved.ratingDelta} rating)`,
          );
        } else {
          setFeedback(
            usedHint
              ? `Solved with ${evaluation.san}! +${solved.pointsEarned} pts (Hint used)`
              : `Solved with ${evaluation.san}! +${solved.pointsEarned} pts`,
          );
        }
        return true;
      }

      // Multi-move continuation
      sounds?.playMove(evaluation.san, evaluation.afterFen, false);
      setStatus('replying');
      setSolutionIndex(evaluation.nextIndex);
      setFeedback(`Good move (${evaluation.san})! Watch the reply…`);

      const runId = activeRunRef.current;
      const replyUci = evaluation.replyUci;
      const nextIndexAfterReply = evaluation.nextIndex + 1;
      const fenBeforeReply = evaluation.afterFen;
      const delay = mode === 'storm' ? Math.min(replyDelayMs, 160) : replyDelayMs;

      const timer = window.setTimeout(() => {
        if (activeRunRef.current !== runId) return;
        const reply = applyPuzzleUci(fenBeforeReply, replyUci);
        const oppStep: PuzzleStep = {
          fen: reply.fen,
          parentFen: fenBeforeReply,
          uci: reply.uci,
          san: reply.san,
          role: 'opponent',
        };
        setSteps((prev) => {
          const updated = [...prev, oppStep];
          setViewCursor(updated.length - 1);
          return updated;
        });
        setSolutionIndex(nextIndexAfterReply);
        setStatus('playing');
        setFeedback('Keep going — find the next forcing move.');
        sounds?.playMove(reply.san, reply.fen, false);
      }, delay);

      timersRef.current.push(timer);
      return true;
    },
    [
      puzzle,
      status,
      steps,
      solutionIndex,
      sounds,
      mode,
      stats,
      streakRun,
      adjustStormDeadline,
      pack,
      startPuzzle,
      attemptPenalized,
      usedSolution,
      stormCombo,
      usedHint,
      replyDelayMs,
      solverColor,
    ],
  );

  const retry = useCallback(() => {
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
      const clean = steps.filter((s) => s.role !== 'wrong');
      setSteps(clean);
      setViewCursor(clean.length - 1);
      setStatus('playing');
      setHintSquare(undefined);
      setFeedback('Try another candidate move.');
      sounds?.stop();
      return;
    }
    const setup = applyPuzzleSetup(puzzle);
    activeRunRef.current += 1;
    setSteps([
      {
        fen: setup.fen,
        parentFen: setup.parentFen,
        uci: setup.setupMove,
        san: setup.setupSan,
        role: 'setup',
      },
    ]);
    setViewCursor(0);
    setSolutionIndex(1);
    setStatus('playing');
    setHintSquare(undefined);
    setUsedSolution(false);
    setAttemptPenalized(true);
    setFeedback('Practice attempt from the start.');
    sounds?.playMove(setup.setupSan, setup.fen);
  }, [puzzle, mode, status, steps, solverColor, clearTimers, sounds]);

  const requestHint = useCallback(() => {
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
      const clean = steps.filter((s) => s.role !== 'wrong');
      setSteps(clean);
      setViewCursor(clean.length - 1);
      setStatus('playing');
      idx = clean.length;
    }
    const expected = puzzle.moves[idx];
    if (!expected) return;
    const fromSquare = expected.slice(0, 2);
    setUsedHint(true);
    setHintSquare(fromSquare);
    setFeedback(`Hint: Look at the piece on ${fromSquare}.`);
  }, [puzzle, mode, status, solutionIndex, steps]);

  const showSolution = useCallback(() => {
    if (!puzzle || mode === 'storm') return;
    clearTimers();
    activeRunRef.current += 1;
    const runId = activeRunRef.current;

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
      setAttemptPenalized(true);
      const failure = recordPuzzleFailure(stats, puzzle, {
        mode,
        ratedLoss: mode !== 'streak',
      });
      writePuzzleStats(failure.stats);
      setStats(failure.stats);
      if (failure.ratingDelta !== 0) setRatingDelta(failure.ratingDelta);
    }

    setUsedSolution(true);
    setHintSquare(undefined);
    setStatus('solution');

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
    setSteps(fullSteps);

    const reduceMotion = prefersReducedMotion();
    if (!added.length || reduceMotion || solutionStepMs <= 0) {
      const last = fullSteps.length - 1;
      setViewCursor(last);
      const lastStep = fullSteps[last];
      if (lastStep) sounds?.playMove(lastStep.san, lastStep.fen, true);
      setFeedback(`Solution: ${added.map((s) => s.san).join(' ')}`);
      return;
    }

    setFeedback(`Solution: ${added.map((s) => s.san).join(' ')}`);
    added.forEach((step, idx) => {
      const targetCursor = baseSteps.length + idx;
      const isLast = idx === added.length - 1;
      const timer = window.setTimeout(() => {
        if (activeRunRef.current !== runId) return;
        setViewCursor(targetCursor);
        sounds?.playMove(step.san, step.fen, isLast);
      }, idx * solutionStepMs);
      timersRef.current.push(timer);
    });
  }, [
    puzzle,
    mode,
    clearTimers,
    steps,
    status,
    attemptPenalized,
    usedSolution,
    stats,
    solutionStepMs,
    sounds,
  ]);

  const seekStep = useCallback(
    (cursor: number) => {
      if (!steps.length) return;
      const clamped = Math.max(0, Math.min(steps.length - 1, cursor));
      const step = steps[clamped];
      setViewCursor(clamped);
      if (step && clamped > 0) {
        sounds?.playMove(
          step.san,
          step.fen,
          status === 'solved' && clamped === steps.length - 1,
        );
      }
    },
    [steps, sounds, status],
  );

  const flipBoard = useCallback(() => setFlipped((f) => !f), []);

  const getExplorationInput = useCallback(() => {
    if (!puzzle) return null;
    const validSteps = steps
      .slice(1, viewCursor + 1)
      .filter((s) => s.role !== 'wrong' && s.role !== 'pre')
      .map((s) => s.uci);
    return puzzleToExplorationInput(puzzle, validSteps);
  }, [puzzle, steps, viewCursor]);

  const replayHistoryPuzzle = useCallback(
    async (puzzleId: string) => {
      const launchId = ++activeLaunchRef.current;
      viewRef.current = 'solve';
      const loaded = await ensurePack();
      if (activeLaunchRef.current !== launchId || viewRef.current !== 'solve') {
        return;
      }
      const target = loaded.find((p) => p.id === puzzleId);
      if (!target) return;
      setMode('path');
      setViewState('solve');
      startPuzzle(target, { playSound: true, targetMode: 'path' });
    },
    [ensurePack, startPuzzle],
  );

  const dailyPreviewPuzzle = useMemo(
    () => (pack ? pickDailyPuzzle(pack) : null),
    [pack],
  );

  const ratedPreviewPuzzle = useMemo(() => {
    if (!pack) return null;
    return pickNextPuzzle(pack, {
      targetRating: stats.rating,
      solvedIds: new Set(stats.solvedIds),
      excludeId: dailyPreviewPuzzle?.id,
      rng: () => 0.15,
    });
  }, [pack, stats.rating, stats.solvedIds, dailyPreviewPuzzle?.id]);

  const currentStep: PuzzleStep | undefined = steps[viewCursor] ?? steps[0];
  const themes = useMemo(
    () => (puzzle ? puzzleDisplayThemes(puzzle) : []),
    [puzzle],
  );
  const dailySolvedToday = stats.dailyPuzzleSolvedDate === localDateKey();
  const stormComboState = useMemo(
    () => stormComboProgress(stormCombo),
    [stormCombo],
  );

  return {
    pack,
    packLoaded: pack !== null,
    error,
    stats,
    pathProgress,
    view,
    setView,
    mode,
    themeFilter,
    puzzle,
    themes,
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
    dailySolvedToday,
    dailyPreviewPuzzle,
    ratedPreviewPuzzle,
    streakRun,
    streakSkipsLeft,
    stormRemainingMs,
    stormScore,
    stormCombo,
    stormBestCombo,
    stormMistakes,
    stormFlash,
    stormComboState,
    boardLocked:
      status !== 'playing' || viewCursor !== steps.length - 1,
    openPuzzles,
    launchMode,
    selectMode,
    selectTheme,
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

export type PuzzlesControl = ReturnType<typeof usePuzzles>;
