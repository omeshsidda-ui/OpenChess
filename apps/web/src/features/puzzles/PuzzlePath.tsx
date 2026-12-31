import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronRight,
  List,
  Map as MapIcon,
  X,
} from 'lucide-react';
import type { SceneryVariant } from '@/shared/board/soundSynth';
import {
  DailyPuzzleCalendarIcon,
  GameHistoryArchiveIcon,
  PuzzleRatedTargetIcon,
  Puzzles3DIcon,
  PuzzleStormIcon,
  PuzzleThemesGridIcon,
  StreakFlameIcon,
} from '@/shared/icons';
import { getScrollBehavior } from '@/shared/board/boardPreferences';
import { prefersReducedMotion, triggerHaptic } from '@/shared/lib/nativeMotion';
import {
  PATH_ARRIVAL_DURATION_MS,
  animateScrollTop,
  computeArrivalStart,
  shouldRunArrivalGlide,
} from './pathArrivalScroll';
import {
  CELEBRATION_MODAL_DELAY_MS,
  KNIGHT_HOP_DELAY_MS,
  KNIGHT_HOP_DURATION_MS,
  NODE_BURST_MS,
  SCENERY_COOLDOWN_MS,
  XP_ROLL_DELAY_MS,
  XP_ROLL_DURATION_MS,
  canTriggerScenery,
  computeAnimatedXpPercent,
  computeKnightHopVector,
  interpolatePoints,
} from './pathMotion';
import { PuzzleCelebrationModal } from './PuzzleCelebrationModal';
import { PuzzleTierRoadmapSheet } from './PuzzleTierRoadmapSheet';
import { PUZZLE_TIERS, type PuzzleTier } from './puzzles';
import './puzzles.css';
import type { PuzzleCelebrationKind, PuzzlesControl } from './usePuzzles';
import { CoachAvatar } from '@/shared/coach/Coach';
import {
  ActivePathKnightSvg,
  CANVAS_HEIGHT,
  IsometricGroundSvg,
  IsometricTileSvg,
  PuzzlePathCloudsSvg,
  PuzzlePathScenerySvg,
  SCENERY_HOTSPOTS,
  TierBadge,
  buildNextTierNodes,
  buildPathNodes,
  getGroundPalette,
  type SceneryReactionTicks,
} from './PuzzlePathScenery';
import mobileStyles from './PuzzlePathMobile.module.css';

const NODE_BURST_SPARKS = [
  { sx: '-44px', sy: '-32px', color: '#fad541' },
  { sx: '0px', sy: '-50px', color: '#e6ff99' },
  { sx: '44px', sy: '-32px', color: '#8bd658' },
  { sx: '54px', sy: '4px', color: '#ffffff' },
  { sx: '38px', sy: '34px', color: '#fad541' },
  { sx: '0px', sy: '46px', color: '#7ad4f5' },
  { sx: '-38px', sy: '34px', color: '#8bd658' },
  { sx: '-54px', sy: '4px', color: '#ffffff' },
] as const;

interface ActiveCelebrationState {
  kind: PuzzleCelebrationKind;
  tier: PuzzleTier;
  previousTier: PuzzleTier | null;
  level: number;
  prestige: number;
  pointsEarned: number;
  totalPoints: number;
  targetRating: number;
}

interface ActiveBurstState {
  key: number;
  x: number;
  y: number;
}

interface ActiveHopState {
  key: number;
  dx: number;
  dy: number;
}

function computePathScrollTop(
  scroller: HTMLDivElement,
  node: HTMLButtonElement,
  variant: 'mobile' | 'desktop',
): number {
  const focusRatio = variant === 'desktop' ? 0.72 : 0.82;
  const raw =
    node.offsetTop - scroller.clientHeight * focusRatio + node.offsetHeight / 2;
  const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
  return Math.max(0, Math.min(maxScroll, raw));
}

export function puzzleAccuracyPct(
  solvedCount: number,
  attemptedCount: number,
): number | null {
  return attemptedCount > 0
    ? Math.round((solvedCount / attemptedCount) * 100)
    : null;
}

export function PuzzlePathView({
  puzzles,
  theme,
  variant,
  onBack,
  arrivalToken,
  isActive = true,
}: {
  puzzles: PuzzlesControl;
  theme: 'dark' | 'light';
  variant: 'mobile' | 'desktop';
  onBack?: () => void;
  arrivalToken?: number;
  isActive?: boolean;
}) {
  const { pathProgress, stats } = puzzles;
  const {
    tier,
    nextTier,
    level,
    levelPoints,
    levelPointsRequired,
    levelProgress,
    totalPoints,
  } = pathProgress;

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const activeNodeRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const drawerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const wasDrawerOpenRef = useRef(false);
  const hasArrivedRef = useRef(false);
  const savedScrollRef = useRef<number | null>(null);
  const targetScrollRef = useRef<number>(0);
  const lastArrivalTokenRef = useRef<number | undefined>(undefined);
  const lastLevelKeyRef = useRef<string>('');
  const cancelGlideRef = useRef<(() => void) | null>(null);
  const suppressArrivalGlideRef = useRef(false);
  const lastHandledEventIdRef = useRef<number>(0);
  const choreographyCleanupRef = useRef<(() => void) | null>(null);
  const sceneryLastTapRef = useRef<Partial<Record<SceneryVariant, number>>>({});
  const sceneryClearTimersRef = useRef<
    Partial<Record<SceneryVariant, ReturnType<typeof setTimeout>>>
  >({});
  const [returnDir, setReturnDir] = useState<'up' | 'down' | null>(null);
  const [coachHidden, setCoachHidden] = useState(false);
  const [inSkyZone, setInSkyZone] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [roadmapOpen, setRoadmapOpen] = useState(false);
  const [celebration, setCelebration] = useState<ActiveCelebrationState | null>(
    null,
  );
  const [activeBurst, setActiveBurst] = useState<ActiveBurstState | null>(null);
  const [activeHop, setActiveHop] = useState<ActiveHopState | null>(null);
  const [landDustKey, setLandDustKey] = useState<number>(0);
  const [rollingPoints, setRollingPoints] = useState<number | null>(null);
  const [rollingXpPct, setRollingXpPct] = useState<number | null>(null);
  const [xpDeltaBadge, setXpDeltaBadge] = useState<{
    key: number;
    amount: number;
  } | null>(null);
  const [sceneryTicks, setSceneryTicks] = useState<SceneryReactionTicks>({});
  const [activeSceneryProp, setActiveSceneryProp] =
    useState<SceneryVariant | null>(null);

  const nodes = useMemo(() => buildPathNodes(tier.levels), [tier.levels]);
  const nextNodes = useMemo(() => buildNextTierNodes(12), []);
  const previewTier = nextTier ?? PUZZLE_TIERS[0];
  const groundPal = getGroundPalette(tier.id, theme);

  const openRoadmap = useCallback(() => {
    triggerHaptic('light');
    setDrawerOpen(false);
    setRoadmapOpen(true);
  }, []);

  const handleSceneryTap = useCallback(
    (propId: SceneryVariant) => {
      const now = performance.now();
      if (
        !canTriggerScenery(
          sceneryLastTapRef.current[propId],
          now,
          SCENERY_COOLDOWN_MS,
        )
      ) {
        return;
      }
      sceneryLastTapRef.current[propId] = now;
      puzzles.playSound('scenery-tap', { variant: propId });
      triggerHaptic('light');
      setSceneryTicks((prev) => ({
        ...prev,
        [propId]: (prev[propId] ?? 0) + 1,
      }));
      setActiveSceneryProp(propId);
      const prevTimer = sceneryClearTimersRef.current[propId];
      if (prevTimer !== undefined) clearTimeout(prevTimer);
      sceneryClearTimersRef.current[propId] = setTimeout(() => {
        setActiveSceneryProp((curr) => (curr === propId ? null : curr));
        delete sceneryClearTimersRef.current[propId];
      }, SCENERY_COOLDOWN_MS);
    },
    [puzzles],
  );

  useEffect(
    () => () => {
      for (const timer of Object.values(sceneryClearTimersRef.current)) {
        if (timer !== undefined) clearTimeout(timer);
      }
      sceneryClearTimersRef.current = {};
    },
    [],
  );

  // Orchestrate Node-Clear Burst -> Parabolic Knight Hop -> Rolling XP -> Celebration Modal on path return
  const pendingEvent = puzzles.pendingPathEvent;
  const consumePathEvent = puzzles.consumePathEvent;
  const playPathSound = puzzles.playSound;

  useEffect(() => {
    if (!isActive) {
      choreographyCleanupRef.current?.();
      choreographyCleanupRef.current = null;
    }
  }, [isActive]);

  useEffect(
    () => () => {
      choreographyCleanupRef.current?.();
      choreographyCleanupRef.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!isActive || !pendingEvent) return;
    if (lastHandledEventIdRef.current === pendingEvent.id) return;
    lastHandledEventIdRef.current = pendingEvent.id;

    const eventSnapshot = pendingEvent;
    const targetRatingSnapshot = pathProgress.targetRating;
    const nodesSnapshot = nodes;
    const currentTierSnapshot = tier;

    choreographyCleanupRef.current?.();
    choreographyCleanupRef.current = null;
    consumePathEvent(eventSnapshot.id);

    const earned = Math.max(
      0,
      eventSnapshot.toPoints - eventSnapshot.fromPoints,
    );
    const milestoneTier =
      PUZZLE_TIERS[eventSnapshot.toTierIndex] ?? currentTierSnapshot;
    const prevTier =
      eventSnapshot.toTierIndex !== eventSnapshot.fromTierIndex
        ? (PUZZLE_TIERS[eventSnapshot.fromTierIndex] ?? null)
        : null;
    const nextCelebration: ActiveCelebrationState | null =
      eventSnapshot.celebrationKind
        ? {
            kind: eventSnapshot.celebrationKind,
            tier: milestoneTier,
            previousTier: prevTier,
            level: eventSnapshot.toLevel,
            prestige: eventSnapshot.toPrestige,
            pointsEarned: earned,
            totalPoints: eventSnapshot.toPoints,
            targetRating: targetRatingSnapshot,
          }
        : null;

    const sameTierAdvance =
      eventSnapshot.toTierIndex === eventSnapshot.fromTierIndex &&
      eventSnapshot.toLevel > eventSnapshot.fromLevel;
    const tierOrPrestigeJump =
      eventSnapshot.toTierIndex !== eventSnapshot.fromTierIndex ||
      eventSnapshot.toPrestige > eventSnapshot.fromPrestige;

    const hopVector = sameTierAdvance
      ? computeKnightHopVector(
          nodesSnapshot,
          eventSnapshot.fromLevel,
          eventSnapshot.toLevel,
        )
      : tierOrPrestigeJump
        ? { dx: 0, dy: -46, burstLevel: eventSnapshot.toLevel }
        : null;

    if (hopVector && !prefersReducedMotion()) {
      suppressArrivalGlideRef.current = true;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    let rafId = 0;
    let cancelled = false;

    const startFrame = requestAnimationFrame(() => {
      if (cancelled) return;

      if (prefersReducedMotion()) {
        setRollingPoints(null);
        setRollingXpPct(null);
        setActiveBurst(null);
        setActiveHop(null);
        setXpDeltaBadge(null);
        if (nextCelebration) {
          setCelebration(nextCelebration);
          playPathSound('level-up', { variant: nextCelebration.kind });
        }
        return;
      }

      const burstTargetLevel = hopVector?.burstLevel ?? eventSnapshot.toLevel;
      const burstNode = nodesSnapshot.find((n) => n.lvl === burstTargetLevel);
      if (burstNode) {
        setActiveBurst({
          key: eventSnapshot.id,
          x: burstNode.x,
          y: burstNode.y,
        });
        timers.push(
          setTimeout(() => {
            setActiveBurst((curr) =>
              curr?.key === eventSnapshot.id ? null : curr,
            );
          }, NODE_BURST_MS + 60),
        );
      }

      if (hopVector) {
        setActiveHop({
          key: eventSnapshot.id,
          dx: hopVector.dx,
          dy: hopVector.dy,
        });
        timers.push(
          setTimeout(
            () => {
              playPathSound('hop-land');
              triggerHaptic('move');
              setLandDustKey(eventSnapshot.id);
            },
            KNIGHT_HOP_DELAY_MS + KNIGHT_HOP_DURATION_MS - 30,
          ),
        );
        timers.push(
          setTimeout(
            () => {
              setActiveHop((curr) =>
                curr?.key === eventSnapshot.id ? null : curr,
              );
            },
            KNIGHT_HOP_DELAY_MS + KNIGHT_HOP_DURATION_MS + 80,
          ),
        );
        timers.push(
          setTimeout(
            () => {
              setLandDustKey((curr) => (curr === eventSnapshot.id ? 0 : curr));
            },
            KNIGHT_HOP_DELAY_MS + KNIGHT_HOP_DURATION_MS + 420,
          ),
        );
      }

      if (earned > 0) {
        setRollingPoints(eventSnapshot.fromPoints);
        setRollingXpPct(computeAnimatedXpPercent(eventSnapshot.fromPoints));
        setXpDeltaBadge({ key: eventSnapshot.id, amount: earned });

        const chimeCount = earned >= 20 ? 3 : 2;
        timers.push(
          setTimeout(() => {
            const startedAt = performance.now();
            let chimesPlayed = 0;

            const tick = (now: number) => {
              if (cancelled) return;
              const elapsed = now - startedAt;
              const progress = Math.min(1, elapsed / XP_ROLL_DURATION_MS);
              const currentPts = interpolatePoints(
                eventSnapshot.fromPoints,
                eventSnapshot.toPoints,
                progress,
              );
              setRollingPoints(currentPts);
              setRollingXpPct(computeAnimatedXpPercent(currentPts));

              const expectedChimes = Math.min(
                chimeCount,
                Math.floor(progress * chimeCount) + 1,
              );
              if (expectedChimes > chimesPlayed) {
                playPathSound('coin-hit', { pitchStep: chimesPlayed });
                chimesPlayed = expectedChimes;
              }

              if (progress < 1) {
                rafId = requestAnimationFrame(tick);
              } else {
                setRollingPoints(null);
                setRollingXpPct(null);
              }
            };

            rafId = requestAnimationFrame(tick);
          }, XP_ROLL_DELAY_MS),
        );

        timers.push(
          setTimeout(() => {
            setXpDeltaBadge((curr) =>
              curr?.key === eventSnapshot.id ? null : curr,
            );
          }, XP_ROLL_DELAY_MS + 940),
        );
      }

      if (nextCelebration) {
        timers.push(
          setTimeout(() => {
            setCelebration(nextCelebration);
            playPathSound('level-up', { variant: nextCelebration.kind });
            triggerHaptic('celebrate');
          }, CELEBRATION_MODAL_DELAY_MS),
        );
      }
    });

    choreographyCleanupRef.current = () => {
      cancelled = true;
      cancelAnimationFrame(startFrame);
      for (const timer of timers) clearTimeout(timer);
      if (rafId) cancelAnimationFrame(rafId);
      setRollingPoints(null);
      setRollingXpPct(null);
    };
  }, [
    isActive,
    pendingEvent,
    consumePathEvent,
    playPathSound,
    nodes,
    tier,
    pathProgress.targetRating,
  ]);

  const xpTargetBadge =
    level < tier.levels
      ? { tier, level: level + 1 }
      : nextTier
        ? { tier: nextTier, level: 1 }
        : { tier, level: tier.levels };

  const syncScrollChrome = useCallback(
    (scroller: HTMLDivElement) => {
      if (scroller.clientHeight === 0 || scroller.dataset.gliding === 'true') {
        return;
      }
      const active = activeNodeRef.current;
      const target = active
        ? computePathScrollTop(scroller, active, variant)
        : targetScrollRef.current;
      targetScrollRef.current = target;
      const delta = scroller.scrollTop - target;
      const skyActive = scroller.scrollTop < 480;
      setInSkyZone((prev) => (prev === skyActive ? prev : skyActive));

      if (variant === 'mobile') {
        const hideCoach = Math.abs(delta) > 28;
        setCoachHidden((prev) => (prev === hideCoach ? prev : hideCoach));
      } else {
        setCoachHidden(false);
      }

      if (!active) {
        setReturnDir(null);
        return;
      }

      const nodeTop = active.offsetTop;
      const nodeBottom = nodeTop + active.offsetHeight;
      const viewTop = scroller.scrollTop;
      const viewBottom = viewTop + scroller.clientHeight;

      let nextDir: 'up' | 'down' | null = null;
      if (nodeTop > viewBottom - 62 || delta < -140) {
        nextDir = 'down';
      } else if (nodeBottom < viewTop + 68 || delta > 68) {
        nextDir = 'up';
      }
      setReturnDir((prev) => (prev === nextDir ? prev : nextDir));
    },
    [variant],
  );

  const handleTrailScroll = useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      const scroller = event.currentTarget;
      if (scroller.dataset.gliding === 'true') return;
      savedScrollRef.current = scroller.scrollTop;
      syncScrollChrome(scroller);
    },
    [syncScrollChrome],
  );

  useEffect(() => {
    const scroller = scrollRef.current;
    const active = activeNodeRef.current;
    if (!scroller || !active || !isActive) {
      setReturnDir(null);
      setCoachHidden(false);
      setInSkyZone(false);
      return;
    }
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry || scroller.dataset.gliding === 'true') return;
        syncScrollChrome(scroller);
      },
      {
        root: scroller,
        rootMargin: '-68px 0px -62px 0px',
        threshold: 0.01,
      },
    );
    observer.observe(active);
    return () => observer.disconnect();
  }, [level, tier.id, isActive, syncScrollChrome]);

  const syncReturnAfterGlide = useCallback(() => {
    const scroller = scrollRef.current;
    if (!scroller || scroller.clientHeight === 0) {
      setReturnDir(null);
      setCoachHidden(false);
      return;
    }
    syncScrollChrome(scroller);
  }, [syncScrollChrome]);

  useEffect(() => {
    const node = activeNodeRef.current;
    const scroller = scrollRef.current;
    if (!node || !scroller) return;

    const levelKey = `${tier.id}:${level}`;

    if (variant === 'desktop') {
      const target = computePathScrollTop(scroller, node, variant);
      targetScrollRef.current = target;
      scroller.scrollTop = target;
      const id = requestAnimationFrame(syncReturnAfterGlide);
      return () => cancelAnimationFrame(id);
    }

    if (!isActive) {
      cancelGlideRef.current?.();
      cancelGlideRef.current = null;
      return;
    }

    let frameId = 0;
    const run = () => {
      const target = computePathScrollTop(scroller, node, variant);
      targetScrollRef.current = target;
      const isFirstVisit = !hasArrivedRef.current;
      const isTabReentry =
        arrivalToken !== undefined &&
        arrivalToken !== lastArrivalTokenRef.current;
      const levelChanged = lastLevelKeyRef.current !== levelKey;

      cancelGlideRef.current?.();
      cancelGlideRef.current = null;

      if (prefersReducedMotion()) {
        if (
          !isFirstVisit &&
          !levelChanged &&
          savedScrollRef.current !== null &&
          !isTabReentry
        ) {
          scroller.scrollTop = savedScrollRef.current;
        } else if (
          !isFirstVisit &&
          isTabReentry &&
          savedScrollRef.current !== null &&
          !shouldRunArrivalGlide({
            hasVisited: true,
            savedScrollTop: savedScrollRef.current,
            targetScrollTop: target,
          })
        ) {
          scroller.scrollTop = savedScrollRef.current;
        } else {
          scroller.scrollTop = target;
          savedScrollRef.current = target;
        }
        syncReturnAfterGlide();
      } else if (suppressArrivalGlideRef.current) {
        suppressArrivalGlideRef.current = false;
        scroller.scrollTop = target;
        savedScrollRef.current = target;
        syncReturnAfterGlide();
      } else if (isFirstVisit || levelChanged || isTabReentry) {
        const shouldGlide = shouldRunArrivalGlide({
          hasVisited: hasArrivedRef.current && !levelChanged,
          savedScrollTop: savedScrollRef.current ?? target,
          targetScrollTop: target,
        });
        if (shouldGlide) {
          const start = computeArrivalStart(target);
          cancelGlideRef.current = animateScrollTop(
            scroller,
            start,
            target,
            PATH_ARRIVAL_DURATION_MS,
            {
              onComplete: () => {
                savedScrollRef.current = target;
                cancelGlideRef.current = null;
                syncReturnAfterGlide();
              },
              onCancel: () => {
                savedScrollRef.current = scroller.scrollTop;
                cancelGlideRef.current = null;
                syncReturnAfterGlide();
              },
            },
          );
        } else {
          scroller.scrollTop =
            !isFirstVisit && !levelChanged && savedScrollRef.current !== null
              ? savedScrollRef.current
              : target;
          syncReturnAfterGlide();
        }
      } else if (savedScrollRef.current !== null) {
        scroller.scrollTop = savedScrollRef.current;
        syncReturnAfterGlide();
      }

      hasArrivedRef.current = true;
      lastArrivalTokenRef.current = arrivalToken;
      lastLevelKeyRef.current = levelKey;
    };

    frameId = requestAnimationFrame(run);
    return () => {
      cancelAnimationFrame(frameId);
      cancelGlideRef.current?.();
      cancelGlideRef.current = null;
    };
  }, [level, tier.id, variant, isActive, arrivalToken, syncReturnAfterGlide]);

  useEffect(() => {
    if (drawerOpen) {
      wasDrawerOpenRef.current = true;
      const firstItem = drawerRef.current?.querySelector<HTMLElement>(
        'button:not(:disabled)',
      );
      firstItem?.focus();
    } else if (wasDrawerOpenRef.current) {
      wasDrawerOpenRef.current = false;
      drawerTriggerRef.current?.focus();
    }
  }, [drawerOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const scrollToCurrent = () => {
    cancelGlideRef.current?.();
    cancelGlideRef.current = null;
    const node = activeNodeRef.current;
    const scroller = scrollRef.current;
    if (node && scroller) {
      scroller.scrollTo({
        top: computePathScrollTop(scroller, node, variant),
        behavior: getScrollBehavior(),
      });
    }
  };

  const coachMessage =
    puzzles.levelUpBanner ?? 'Ready to sharpen your tactics?';

  const accuracy = puzzleAccuracyPct(stats.solvedCount, stats.attemptedCount);

  const progressPct =
    rollingXpPct ?? Math.max(0, Math.min(100, Math.round(levelProgress * 100)));
  const displayedPoints = rollingPoints ?? totalPoints;
  const hasActiveStreak = stats.dailyStreak > 0;

  const drawerItems = [
    {
      id: 'daily',
      label: 'Daily Puzzle',
      tone: 'tone-daily',
      icon: <DailyPuzzleCalendarIcon size={22} />,
      badge: puzzles.dailySolvedToday ? 'Solved' : undefined,
      onClick: () => {
        setDrawerOpen(false);
        void puzzles.launchMode('daily');
      },
    },
    {
      id: 'rated',
      label: 'Healthy Mix (Rated)',
      tone: 'tone-rated',
      icon: <PuzzleRatedTargetIcon size={22} />,
      badge: `${stats.rating}`,
      onClick: () => {
        setDrawerOpen(false);
        void puzzles.launchMode('rated');
      },
    },
    {
      id: 'streak',
      label: 'Puzzle Streak',
      tone: 'tone-streak',
      icon: <StreakFlameIcon active size={22} />,
      badge:
        stats.bestStreakRun > 0 ? `Best ${stats.bestStreakRun}` : undefined,
      onClick: () => {
        setDrawerOpen(false);
        void puzzles.launchMode('streak');
      },
    },
    {
      id: 'storm',
      label: 'Puzzle Storm',
      tone: 'tone-storm',
      icon: <PuzzleStormIcon size={22} />,
      badge:
        stats.bestStormScore > 0 ? `Best ${stats.bestStormScore}` : undefined,
      onClick: () => {
        setDrawerOpen(false);
        void puzzles.launchMode('storm');
      },
    },
    {
      id: 'themes',
      label: 'Puzzle Themes',
      tone: 'tone-themes',
      icon: <PuzzleThemesGridIcon size={22} />,
      onClick: () => {
        setDrawerOpen(false);
        puzzles.setView('themes');
      },
    },
    {
      id: 'history',
      label: 'Puzzle History',
      tone: 'tone-history',
      icon: <GameHistoryArchiveIcon size={22} />,
      badge: accuracy !== null ? `${accuracy}%` : undefined,
      onClick: () => {
        setDrawerOpen(false);
        puzzles.setView('history');
      },
    },
    {
      id: 'browse',
      label: 'Browse All Modes',
      tone: 'tone-themes',
      icon: <Puzzles3DIcon size={22} />,
      onClick: () => {
        setDrawerOpen(false);
        puzzles.setView('browse');
      },
    },
  ];

  return (
    <div
      className={`puzzle-path-root puzzle-path-${variant} ${theme}`}
      data-tier={tier.id}
      data-zone={inSkyZone ? 'sky' : 'meadow'}
      style={
        {
          '--path-ground-solid': groundPal.solidBottom,
          '--path-sky-top': groundPal.skyTop,
          '--path-sky-scrim': groundPal.skyScrim,
          '--path-scrim-mid': groundPal.scrimTop,
          '--path-scrim-end': groundPal.scrimBottom,
        } as React.CSSProperties
      }
    >
      <header className="puzzle-path-header">
        {variant === 'desktop' && onBack ? (
          <button
            type="button"
            className="puzzle-path-back-btn"
            aria-label="Back to home"
            onClick={onBack}
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
        ) : (
          <span className="puzzle-path-header-balance" aria-hidden="true" />
        )}

        <div className="puzzle-path-title-group">
          <button
            type="button"
            className={mobileStyles.tierTriggerBtn}
            aria-label={`${tier.name} Tier, Level ${level} — View tier roadmap`}
            onClick={openRoadmap}
          >
            <TierBadge tier={tier} level={level} size="sm" />
          </button>
          <h1>Puzzles</h1>
          {variant === 'desktop' && (
            <span className="puzzle-path-level-pill">
              {tier.name} · Lv {level}/{tier.levels}
            </span>
          )}
        </div>

        <span className="puzzle-path-header-balance" aria-hidden="true" />
      </header>

      <div className="puzzle-path-body">
        <div className="puzzle-path-stage">
          <div className="puzzle-path-world">
            <section
              className={`guided-coach puzzle-path-coach${coachHidden ? ` ${mobileStyles.coachHidden}` : ''}`}
              aria-hidden={coachHidden || undefined}
            >
              <CoachAvatar />
              <div className="coach-bubble puzzle-path-bubble">
                <p>{coachMessage}</p>
              </div>
            </section>

            <div
              ref={scrollRef}
              className="puzzle-path-trail-scroll"
              aria-label={`${tier.name} tier puzzle path`}
              onScroll={handleTrailScroll}
            >
              <div
                className="puzzle-path-canvas"
                style={{ height: `${CANVAS_HEIGHT}px` }}
              >
                <IsometricGroundSvg
                  tier={tier}
                  nextTier={nextTier}
                  theme={theme}
                />

                <PuzzlePathScenerySvg reactionTicks={sceneryTicks} />

                {SCENERY_HOTSPOTS.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    className={mobileStyles.sceneryHitBtn}
                    data-scenery-prop={spot.id}
                    data-reacting={
                      activeSceneryProp === spot.id ? 'true' : 'false'
                    }
                    aria-label={spot.label}
                    style={{
                      left: `calc(50% + ${spot.x}px)`,
                      top: `${spot.y}px`,
                      width: `${spot.width}px`,
                      height: `${spot.height}px`,
                    }}
                    onClick={() => handleSceneryTap(spot.id)}
                  />
                ))}

                {activeBurst && (
                  <div
                    key={activeBurst.key}
                    className={mobileStyles.nodeBurst}
                    data-testid="puzzle-node-burst"
                    style={{
                      left: `calc(50% + ${activeBurst.x}px)`,
                      top: `${activeBurst.y}px`,
                    }}
                    aria-hidden="true"
                  >
                    <span className={mobileStyles.burstRing} />
                    {NODE_BURST_SPARKS.map((spark, idx) => (
                      <span
                        key={idx}
                        className={mobileStyles.burstSpark}
                        style={
                          {
                            '--sx': spark.sx,
                            '--sy': spark.sy,
                            '--scol': spark.color,
                          } as CSSProperties
                        }
                      />
                    ))}
                  </div>
                )}

                {nextNodes.map((node) => (
                  <div
                    key={`next-${node.lvl}`}
                    className="puzzle-next-stone"
                    style={{
                      left: `calc(50% + ${node.x}px)`,
                      top: `${node.y}px`,
                    }}
                    aria-hidden="true"
                  >
                    <IsometricTileSvg
                      tierId={previewTier.id}
                      isDarkChecker={node.lvl % 2 === 0}
                      isPreview
                      label={node.lvl}
                    />
                  </div>
                ))}

                {nodes.map((node) => {
                  const isCurrent = node.lvl === level;
                  const isCompleted = node.lvl < level;
                  const isLocked = node.lvl > level;
                  return (
                    <button
                      key={node.lvl}
                      ref={isCurrent ? activeNodeRef : undefined}
                      type="button"
                      disabled={isLocked}
                      className={`puzzle-stone tier-${tier.id}${isCurrent ? ' current' : ''}${isCompleted ? ' completed' : ''}${isLocked ? ' locked' : ''}`}
                      style={{
                        left: `calc(50% + ${node.x}px)`,
                        top: `${node.y}px`,
                      }}
                      aria-label={
                        isCurrent
                          ? `Current level ${node.lvl}, ${tier.name} tier — Solve puzzle`
                          : isCompleted
                            ? `Level ${node.lvl} (Completed)`
                            : `Level ${node.lvl} (Locked)`
                      }
                      aria-current={isCurrent ? 'step' : undefined}
                      onClick={() => {
                        if (!isLocked) void puzzles.launchMode('path');
                      }}
                    >
                      <IsometricTileSvg
                        tierId={tier.id}
                        isDarkChecker={node.lvl % 2 === 0}
                        isCurrent={isCurrent}
                        isCompleted={isCompleted}
                        label={node.lvl}
                      />
                      {isCurrent && (
                        <span className="puzzle-stone-face">
                          {landDustKey > 0 && (
                            <span
                              key={landDustKey}
                              className={mobileStyles.landDustRing}
                              aria-hidden="true"
                            />
                          )}
                          <span
                            key={activeHop ? `hop-${activeHop.key}` : 'idle'}
                            className={`puzzle-stone-knight${activeHop ? ` ${mobileStyles.knightHopping}` : ''}`}
                            style={
                              activeHop
                                ? ({
                                    '--hop-dx': `${activeHop.dx}px`,
                                    '--hop-dy': `${activeHop.dy}px`,
                                  } as CSSProperties)
                                : undefined
                            }
                            aria-hidden="true"
                          >
                            <ActivePathKnightSvg className="puzzle-knight-img" />
                          </span>
                        </span>
                      )}
                    </button>
                  );
                })}

                <PuzzlePathCloudsSvg />
              </div>
            </div>

            {returnDir && !drawerOpen && (
              <button
                type="button"
                className={`puzzle-scroll-return-btn ${mobileStyles.returnBtn}${theme === 'light' ? ` ${mobileStyles.returnBtnLight}` : ''}`}
                data-direction={returnDir}
                aria-label="Scroll to current level"
                onClick={scrollToCurrent}
              >
                {returnDir === 'up' ? (
                  <ArrowUp size={20} strokeWidth={2.6} aria-hidden="true" />
                ) : (
                  <ArrowDown size={20} strokeWidth={2.6} aria-hidden="true" />
                )}
              </button>
            )}

            {!drawerOpen && (
              <div
                className="puzzle-xp-scrim"
                aria-label="Puzzle points progress"
              >
                <div className="puzzle-xp-hud">
                  <div className="puzzle-xp-left">
                    <div className="puzzle-xp-meta">
                      <span
                        className="puzzle-xp-points"
                        data-testid="puzzle-points"
                        title={`${totalPoints} total points · ${levelPoints}/${levelPointsRequired} to next level`}
                      >
                        <strong>{displayedPoints}</strong>
                      </span>
                      {xpDeltaBadge && (
                        <span
                          key={xpDeltaBadge.key}
                          className={mobileStyles.xpDeltaPop}
                          aria-hidden="true"
                        >
                          +{xpDeltaBadge.amount}
                        </span>
                      )}
                      {hasActiveStreak && (
                        <span
                          className="puzzle-xp-streak"
                          aria-label={`${stats.dailyStreak} day puzzle streak`}
                        >
                          <StreakFlameIcon
                            active
                            streak={stats.dailyStreak}
                            size={16}
                          />
                          <strong>{stats.dailyStreak}</strong>
                        </span>
                      )}
                    </div>
                    <div
                      className="puzzle-xp-bar"
                      role="progressbar"
                      aria-valuenow={progressPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${levelPoints} of ${levelPointsRequired} points to next level`}
                    >
                      <div
                        className={`puzzle-xp-fill ${mobileStyles.xpFillCap}${hasActiveStreak ? ' is-streak' : ''}`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    className={mobileStyles.xpBadgeBtn}
                    aria-label={`Next milestone: ${xpTargetBadge.tier.name} Level ${xpTargetBadge.level} — View tier roadmap`}
                    onClick={openRoadmap}
                  >
                    <TierBadge
                      tier={xpTargetBadge.tier}
                      level={xpTargetBadge.level}
                      size="sm"
                    />
                  </button>
                </div>
              </div>
            )}

            {drawerOpen && (
              <div
                className="puzzle-path-drawer-backdrop"
                onClick={() => setDrawerOpen(false)}
              >
                <nav
                  ref={drawerRef}
                  className="puzzle-path-drawer"
                  aria-label="Puzzle modes"
                  onClick={(e) => e.stopPropagation()}
                >
                  {drawerItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="puzzle-drawer-item"
                      onClick={item.onClick}
                    >
                      <span
                        className={`puzzle-drawer-icon ${item.tone}`}
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <span className="puzzle-drawer-label">{item.label}</span>
                      {item.badge && (
                        <span className="puzzle-drawer-badge">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </nav>
              </div>
            )}
          </div>

          <div className="puzzle-path-bottom">
            <div className="puzzle-path-cta-row">
              <button
                ref={drawerTriggerRef}
                type="button"
                className={`puzzle-path-list-btn${drawerOpen ? ' is-open' : ''}`}
                aria-label={drawerOpen ? 'Close' : 'Browse'}
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen((prev) => !prev)}
              >
                {drawerOpen ? (
                  <X size={23} strokeWidth={2.7} aria-hidden="true" />
                ) : (
                  <List size={24} strokeWidth={2.4} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                className="puzzle-path-solve-btn"
                onClick={() => {
                  triggerHaptic('light');
                  setDrawerOpen(false);
                  void puzzles.launchMode('path');
                }}
              >
                <span>Solve Puzzles</span>
              </button>
            </div>
          </div>
        </div>

        {variant === 'desktop' && (
          <aside
            className="puzzle-path-sidebar-card"
            aria-label="Puzzle progress"
          >
            <div className="puzzle-sidebar-tier-hero">
              <TierBadge tier={tier} level={level} size="lg" />
              <div>
                <span className="puzzle-sidebar-kicker">Current Tier</span>
                <h2>
                  {tier.name} · Level {level}
                </h2>
                <p>
                  Target difficulty ~{pathProgress.targetRating} Elo ·
                  Auto-scales as your Knight climbs.
                </p>
              </div>
            </div>

            <div className="puzzle-sidebar-metrics">
              <div>
                <span>Rating</span>
                <strong data-testid="puzzle-rating">{stats.rating}</strong>
              </div>
              <div>
                <span>Solved</span>
                <strong data-testid="puzzle-solved">{stats.solvedCount}</strong>
              </div>
              <div>
                <span>Streak</span>
                <strong data-testid="puzzle-streak">
                  {stats.dailyStreak}d
                </strong>
              </div>
              <div>
                <span>Best Storm</span>
                <strong>{stats.bestStormScore}</strong>
              </div>
            </div>

            <div className="puzzle-sidebar-shortcuts">
              <button
                type="button"
                className={mobileStyles.sidebarRoadmapBtn}
                onClick={openRoadmap}
              >
                <MapIcon size={15} aria-hidden="true" />
                <span>View All 8 Tiers</span>
              </button>
              <button
                type="button"
                className="puzzle-shortcut-row"
                onClick={() => puzzles.setView('browse')}
              >
                <Puzzles3DIcon size={22} />
                <div>
                  <strong>Trainer Menu</strong>
                  <span>Themes, Streak, Storm, Daily &amp; History</span>
                </div>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </aside>
        )}
      </div>

      <PuzzleTierRoadmapSheet
        open={roadmapOpen}
        progress={pathProgress}
        onClose={() => setRoadmapOpen(false)}
      />

      {celebration && (
        <PuzzleCelebrationModal
          open
          kind={celebration.kind}
          tier={celebration.tier}
          previousTier={celebration.previousTier}
          level={celebration.level}
          prestige={celebration.prestige}
          pointsEarned={celebration.pointsEarned}
          totalPoints={celebration.totalPoints}
          targetRating={celebration.targetRating}
          onClose={() => setCelebration(null)}
          onViewRoadmap={() => {
            setCelebration(null);
            setRoadmapOpen(true);
          }}
        />
      )}
    </div>
  );
}
