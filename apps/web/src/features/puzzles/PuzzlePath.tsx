import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Calendar,
  ChevronRight,
  Flame,
  History,
  List,
  SlidersHorizontal,
  Target,
  Wind,
  X,
} from 'lucide-react';
import { getScrollBehavior } from '@/shared/board/boardPreferences';
import { prefersReducedMotion } from '@/shared/lib/nativeMotion';
import {
  PATH_ARRIVAL_DURATION_MS,
  animateScrollTop,
  computeArrivalStart,
  shouldRunArrivalGlide,
} from './pathArrivalScroll';
import { PUZZLE_TIERS } from './puzzles';
import './puzzles.css';
import type { PuzzlesControl } from './usePuzzles';
import { CoachAvatar } from '@/shared/coach/Coach';
import {
  ActivePathKnightSvg,
  CANVAS_HEIGHT,
  IsometricGroundSvg,
  IsometricTileSvg,
  PuzzlePathCloudsSvg,
  PuzzlePathScenerySvg,
  TierBadge,
  buildNextTierNodes,
  buildPathNodes,
  getGroundPalette,
} from './PuzzlePathScenery';
import mobileStyles from './PuzzlePathMobile.module.css';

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
  const [returnDir, setReturnDir] = useState<'up' | 'down' | null>(null);
  const [coachHidden, setCoachHidden] = useState(false);
  const [inSkyZone, setInSkyZone] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const nodes = useMemo(() => buildPathNodes(tier.levels), [tier.levels]);
  const nextNodes = useMemo(() => buildNextTierNodes(12), []);
  const previewTier = nextTier ?? PUZZLE_TIERS[0];
  const groundPal = getGroundPalette(tier.id, theme);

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

  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(levelProgress * 100)),
  );
  const hasActiveStreak = stats.dailyStreak > 0;

  const drawerItems = [
    {
      id: 'daily',
      label: 'Daily Puzzle',
      tone: 'tone-daily',
      icon: <Calendar size={19} aria-hidden="true" />,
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
      icon: <Target size={19} aria-hidden="true" />,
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
      icon: <Flame size={19} aria-hidden="true" />,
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
      icon: <Wind size={19} aria-hidden="true" />,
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
      icon: <SlidersHorizontal size={19} aria-hidden="true" />,
      onClick: () => {
        setDrawerOpen(false);
        puzzles.setView('themes');
      },
    },
    {
      id: 'history',
      label: 'Puzzle History',
      tone: 'tone-history',
      icon: <History size={19} aria-hidden="true" />,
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
      icon: <List size={19} aria-hidden="true" />,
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
          <TierBadge tier={tier} level={level} size="sm" />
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

                <PuzzlePathScenerySvg />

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
                          <span
                            className="puzzle-stone-knight"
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
                        <strong>{totalPoints}</strong>
                      </span>
                      {hasActiveStreak && (
                        <span
                          className="puzzle-xp-streak"
                          aria-label={`${stats.dailyStreak} day puzzle streak`}
                        >
                          <Flame
                            size={14}
                            fill="currentColor"
                            strokeWidth={2}
                            aria-hidden="true"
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
                  <TierBadge
                    tier={xpTargetBadge.tier}
                    level={xpTargetBadge.level}
                    size="sm"
                  />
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
                className="puzzle-shortcut-row"
                onClick={() => puzzles.setView('browse')}
              >
                <BookOpen size={17} aria-hidden="true" />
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
    </div>
  );
}
