import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { useBoardSounds } from './boardSounds';
import {
  applyPuzzleSetup,
  applyPuzzleUci,
  evaluatePuzzleMove,
  loadPuzzlePack,
  localDateKey,
  pickDailyPuzzle,
  pickNextPuzzle,
  puzzleDisplayThemes,
  puzzleToExplorationInput,
  readPuzzleStats,
  recordPuzzleFailure,
  recordPuzzleSolve,
  writePuzzleStats,
  type PuzzleEntry,
  type PuzzleStats,
  type PuzzleThemeFilter,
} from './puzzles';

export type PuzzleMode = 'rated' | 'daily' | 'theme';
export type PuzzleStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'replying'
  | 'wrong'
  | 'solved'
  | 'solution';

export interface PuzzleStep {
  fen: string;
  parentFen: string;
  uci: string;
  san: string;
  role: 'setup' | 'player' | 'opponent' | 'wrong';
}

export interface UsePuzzlesOptions {
  sounds?: Pick<ReturnType<typeof useBoardSounds>, 'play' | 'playMove' | 'stop'>;
  loadPack?: () => Promise<readonly PuzzleEntry[]>;
  replyDelayMs?: number;
  solutionStepMs?: number;
}

export function usePuzzles(options: UsePuzzlesOptions = {}) {
  const sounds = options.sounds;
  const loadPack = options.loadPack ?? loadPuzzlePack;
  const replyDelayMs = options.replyDelayMs ?? 300;
  const solutionStepMs = options.solutionStepMs ?? 550;

  const [pack, setPack] = useState<readonly PuzzleEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<PuzzleStats>(() => readPuzzleStats());
  const [mode, setMode] = useState<PuzzleMode>('rated');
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
  const [feedback, setFeedback] = useState<string>('');
  const [usedHint, setUsedHint] = useState(false);
  const [usedSolution, setUsedSolution] = useState(false);
  const [attemptPenalized, setAttemptPenalized] = useState(false);

  const timersRef = useRef<number[]>([]);
  const activeRunRef = useRef(0);
  const packPromiseRef = useRef<Promise<readonly PuzzleEntry[]> | null>(null);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const startPuzzle = useCallback(
    (entry: PuzzleEntry, playSetupSound = true) => {
      clearTimers();
      activeRunRef.current += 1;
      const setup = applyPuzzleSetup(entry);
      setPuzzle(entry);
      setStatus('playing');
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
      setSolverColor(setup.solverColor);
      setFlipped(setup.solverColor === 'b');
      setHintSquare(undefined);
      setRatingDelta(null);
      setUsedHint(false);
      setUsedSolution(false);
      setAttemptPenalized(false);
      setFeedback(
        `${setup.solverColor === 'w' ? 'White' : 'Black'} to move · Find the best move.`,
      );
      if (playSetupSound) {
        sounds?.playMove(setup.setupSan, setup.fen);
      }
    },
    [clearTimers, sounds],
  );

  const ensurePack = useCallback(async (): Promise<readonly PuzzleEntry[]> => {
    if (pack) return pack;
    if (!packPromiseRef.current) {
      setStatus((prev) => (prev === 'idle' ? 'loading' : prev));
      setError(null);
      packPromiseRef.current = loadPack()
        .then((loaded) => {
          setPack(loaded);
          return loaded;
        })
        .catch((err) => {
          packPromiseRef.current = null;
          setError(err instanceof Error ? err.message : 'Could not load puzzles.');
          setStatus('idle');
          throw err;
        });
    }
    return packPromiseRef.current;
  }, [pack, loadPack]);

  const openPuzzles = useCallback(
    async (
      requestedMode: PuzzleMode = mode,
      requestedTheme: PuzzleThemeFilter = themeFilter,
    ) => {
      setMode(requestedMode);
      setThemeFilter(requestedTheme);
      try {
        const loaded = await ensurePack();
        const shouldReplacePuzzle =
          !puzzle ||
          requestedMode !== mode ||
          requestedTheme !== themeFilter ||
          status === 'idle';
        if (!shouldReplacePuzzle) return;

        if (requestedMode === 'daily') {
          startPuzzle(pickDailyPuzzle(loaded), true);
        } else {
          const next = pickNextPuzzle(loaded, {
            targetRating: stats.rating,
            theme: requestedTheme,
            solvedIds: new Set(stats.solvedIds),
            excludeId: puzzle?.id,
          });
          startPuzzle(next, true);
        }
      } catch {
        // Error state already set in ensurePack
      }
    },
    [ensurePack, mode, themeFilter, puzzle, status, stats.rating, stats.solvedIds, startPuzzle],
  );

  const selectMode = useCallback(
    (nextMode: PuzzleMode) => {
      setMode(nextMode);
      if (!pack) {
        void openPuzzles(nextMode, themeFilter);
        return;
      }
      if (nextMode === 'daily') {
        startPuzzle(pickDailyPuzzle(pack), true);
      } else if (mode === 'daily') {
        startPuzzle(
          pickNextPuzzle(pack, {
            targetRating: stats.rating,
            theme: themeFilter,
            solvedIds: new Set(stats.solvedIds),
            excludeId: puzzle?.id,
          }),
          true,
        );
      }
    },
    [pack, mode, themeFilter, openPuzzles, startPuzzle, stats.rating, stats.solvedIds, puzzle?.id],
  );

  const selectTheme = useCallback(
    (nextTheme: PuzzleThemeFilter) => {
      setThemeFilter(nextTheme);
      if (mode === 'daily') setMode('theme');
      if (!pack) {
        void openPuzzles('theme', nextTheme);
        return;
      }
      startPuzzle(
        pickNextPuzzle(pack, {
          targetRating: stats.rating,
          theme: nextTheme,
          solvedIds: new Set(stats.solvedIds),
          excludeId: puzzle?.id,
        }),
        true,
      );
    },
    [pack, mode, openPuzzles, startPuzzle, stats.rating, stats.solvedIds, puzzle?.id],
  );

  const nextPuzzle = useCallback(() => {
    if (!pack) {
      void openPuzzles(mode, themeFilter);
      return;
    }
    const targetMode = mode === 'daily' ? 'rated' : mode;
    if (mode === 'daily') setMode('rated');
    const next = pickNextPuzzle(pack, {
      targetRating: stats.rating,
      theme: themeFilter,
      solvedIds: new Set(stats.solvedIds),
      excludeId: puzzle?.id,
    });
    startPuzzle(next, true);
    void targetMode;
  }, [pack, openPuzzles, mode, themeFilter, stats.rating, stats.solvedIds, puzzle?.id, startPuzzle]);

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
        setStatus('wrong');
        sounds?.play('check');

        if (!attemptPenalized && !usedSolution) {
          setAttemptPenalized(true);
          const failure = recordPuzzleFailure(stats, puzzle);
          writePuzzleStats(failure.stats);
          setStats(failure.stats);
          setRatingDelta(failure.ratingDelta);
          setFeedback(
            `${evaluation.san} is not the best move (${failure.ratingDelta}). Tap Retry to try again.`,
          );
        } else {
          setFeedback(`${evaluation.san} is not the best move. Tap Retry to try again.`);
        }
        return true;
      }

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

      if (evaluation.outcome === 'solved') {
        sounds?.playMove(evaluation.san, evaluation.afterFen, true);
        setStatus('solved');
        const ratedWin = !attemptPenalized && !usedHint && !usedSolution;
        const solved = recordPuzzleSolve(stats, puzzle, {
          ratedWin,
          isDaily: mode === 'daily',
        });
        writePuzzleStats(solved.stats);
        setStats(solved.stats);
        if (ratedWin) {
          setRatingDelta(solved.ratingDelta);
          setFeedback(
            `Solved with ${evaluation.san}! (+${solved.ratingDelta} rating)`,
          );
        } else {
          setFeedback(
            usedHint
              ? `Solved with ${evaluation.san}! (Hint used)`
              : `Solved with ${evaluation.san}!`,
          );
        }
        return true;
      }

      // Multi-move continuation: play move sound, then schedule opponent reply
      sounds?.playMove(evaluation.san, evaluation.afterFen, false);
      setStatus('replying');
      setSolutionIndex(evaluation.nextIndex);
      setFeedback(`Good move (${evaluation.san})! Keep going…`);

      const runId = activeRunRef.current;
      const replyUci = evaluation.replyUci;
      const nextIndexAfterReply = evaluation.nextIndex + 1;
      const fenBeforeReply = evaluation.afterFen;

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
        setFeedback(
          `${solverColor === 'w' ? 'White' : 'Black'} to move · Find the next move.`,
        );
        sounds?.playMove(reply.san, reply.fen, false);
      }, replyDelayMs);

      timersRef.current.push(timer);
      return true;
    },
    [
      puzzle,
      status,
      steps,
      solutionIndex,
      sounds,
      attemptPenalized,
      usedSolution,
      usedHint,
      stats,
      mode,
      solverColor,
      replyDelayMs,
    ],
  );

  const retry = useCallback(() => {
    if (!puzzle) return;
    clearTimers();
    if (status === 'wrong') {
      const clean = steps.filter((s) => s.role !== 'wrong');
      setSteps(clean);
      setViewCursor(clean.length - 1);
      setStatus('playing');
      setHintSquare(undefined);
      setFeedback(
        `${solverColor === 'w' ? 'White' : 'Black'} to move · Try again.`,
      );
      sounds?.stop();
      return;
    }
    // Practice restart from beginning of current puzzle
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
    setFeedback(
      `${setup.solverColor === 'w' ? 'White' : 'Black'} to move · Practice attempt.`,
    );
    sounds?.playMove(setup.setupSan, setup.fen);
  }, [puzzle, status, steps, solverColor, clearTimers, sounds]);

  const requestHint = useCallback(() => {
    if (!puzzle) return;
    if (status === 'solved' || status === 'solution' || status === 'replying') {
      return;
    }
    let idx = solutionIndex;
    if (status === 'wrong') {
      const clean = steps.filter((s) => s.role !== 'wrong');
      setSteps(clean);
      setViewCursor(clean.length - 1);
      setStatus('playing');
      idx = clean.length; // setup is 1 step (len 1 -> index 1), each move adds 1
    }
    const expected = puzzle.moves[idx];
    if (!expected) return;
    const fromSquare = expected.slice(0, 2);
    setUsedHint(true);
    setHintSquare(fromSquare);
    setFeedback(`Hint: Look at the piece on ${fromSquare}.`);
  }, [puzzle, status, solutionIndex, steps]);

  const showSolution = useCallback(() => {
    if (!puzzle) return;
    clearTimers();
    activeRunRef.current += 1;
    const runId = activeRunRef.current;

    const baseSteps = steps.filter((s) => s.role !== 'wrong');
    let currentFen = baseSteps[baseSteps.length - 1]?.fen;
    if (!currentFen) return;

    if (
      status !== 'solved' &&
      status !== 'solution' &&
      !attemptPenalized &&
      !usedSolution
    ) {
      setAttemptPenalized(true);
      const failure = recordPuzzleFailure(stats, puzzle);
      writePuzzleStats(failure.stats);
      setStats(failure.stats);
      setRatingDelta(failure.ratingDelta);
    }

    setUsedSolution(true);
    setHintSquare(undefined);
    setStatus('solution');

    const startIndex = baseSteps.length; // moves[0] is setup -> baseSteps[0]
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

    const reduceMotion =
      typeof document !== 'undefined' &&
      (document.documentElement.dataset.motion === 'off' ||
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    if (!added.length || reduceMotion || solutionStepMs <= 0) {
      const last = fullSteps.length - 1;
      setViewCursor(last);
      const lastStep = fullSteps[last];
      if (lastStep) sounds?.playMove(lastStep.san, lastStep.fen, true);
      setFeedback(`Solution: ${added.map((s) => s.san).join(' ')}`);
      return;
    }

    setFeedback(`Solution: ${added.map((s) => s.san).join(' ')}`);
    // Step through each added move cleanly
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
      .filter((s) => s.role !== 'wrong')
      .map((s) => s.uci);
    return puzzleToExplorationInput(puzzle, validSteps);
  }, [puzzle, steps, viewCursor]);

  const currentStep: PuzzleStep | undefined = steps[viewCursor] ?? steps[0];
  const themes = useMemo(
    () => (puzzle ? puzzleDisplayThemes(puzzle) : []),
    [puzzle],
  );
  const dailySolvedToday = stats.dailyPuzzleSolvedDate === localDateKey();

  return {
    packLoaded: pack !== null,
    error,
    stats,
    mode,
    themeFilter,
    puzzle,
    themes,
    status,
    steps,
    viewCursor,
    currentFen: currentStep?.fen ?? puzzle?.fen ?? '',
    lastMoveUci: (currentStep?.uci ?? null) as string | null,
    lastParentFen: currentStep?.parentFen as string | undefined,
    solverColor,
    flipped,
    hintSquare,
    ratingDelta,
    feedback,
    dailySolvedToday,
    boardLocked:
      status !== 'playing' || viewCursor !== steps.length - 1,
    openPuzzles,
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
  };
}

export type PuzzlesControl = ReturnType<typeof usePuzzles>;
