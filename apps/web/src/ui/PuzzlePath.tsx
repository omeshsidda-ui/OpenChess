import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  Flame,
  History,
  List,
  Swords,
  Target,
  Wind,
  X,
} from 'lucide-react';
import { PUZZLE_TIERS, type PuzzleTier } from '../puzzles';
import type { PuzzlesControl } from '../usePuzzles';
import { CoachAvatar } from './Coach';
import {
  CANVAS_HEIGHT,
  IsometricGroundSvg,
  IsometricTileSvg,
  PuzzlePathCloudsSvg,
  PuzzlePathScenerySvg,
  buildNextTierNodes,
  buildPathNodes,
  getGroundPalette,
} from './PuzzlePathScenery';
import { KnightIcon } from './navConfig';

export function TierBadge({
  tier,
  level,
  size = 'md',
}: {
  tier: PuzzleTier;
  level?: number;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim = size === 'sm' ? 28 : size === 'lg' ? 42 : 34;
  return (
    <span
      className={`puzzle-tier-badge tier-${tier.id} size-${size}`}
      style={
        {
          '--tier-accent': tier.accent,
          '--tier-light': tier.accentLight,
        } as React.CSSProperties
      }
      title={`${tier.name} Tier${level ? ` · Level ${level}` : ''}`}
    >
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 38 36"
        aria-hidden="true"
        className="puzzle-tier-emblem"
      >
        {/* 3D isometric puzzle-crest base shadow & edge */}
        <path
          d="M19 6 L33 14.5 Q35 16 33 17.5 L19 26 Q17 27 15 26 L5 17.5 Q3 16 5 14.5 L15 6 Q17 5 19 6 Z"
          fill="#2d1a0b"
          opacity="0.45"
          transform="translate(0, 5.5)"
        />
        <path
          d="M5 15 L5 20.5 Q5 22 7 23 L17 29.5 Q19 30.5 21 29.5 L31 23 Q33 22 33 20.5 L33 15 L19 24 Z"
          fill={tier.accent}
          filter="brightness(0.68)"
        />
        {/* Isometric top puzzle-diamond face with puzzle-tab */}
        <path
          d="M19 4.5 L24 7.5 Q27 6 28.5 8 Q29.5 10 28 11.5 L33 14.5 Q35 16 33 17.5 L21 24.5 Q19 25.5 17 24.5 L5 17.5 Q3 16 5 14.5 L11 11 Q9.5 9 11 7.5 Q13 6 15 7.5 Z"
          fill={tier.accentLight}
          stroke={tier.accent}
          strokeWidth="1.6"
        />
        <path
          d="M19 7 L29.5 13.5 L19 20 L8.5 13.5 Z"
          fill={tier.accent}
          opacity="0.32"
        />
        {level !== undefined && (
          <text
            x="19"
            y="18.2"
            textAnchor="middle"
            fill="#ffffff"
            stroke="#2a1608"
            strokeWidth="2.4"
            paintOrder="stroke"
            fontSize="12.5"
            fontWeight="900"
            fontFamily="var(--font-ui)"
          >
            {level}
          </text>
        )}
      </svg>
    </span>
  );
}

export function PuzzlePathView({
  puzzles,
  theme,
  variant,
  onBack,
}: {
  puzzles: PuzzlesControl;
  theme: 'dark' | 'light';
  variant: 'mobile' | 'desktop';
  onBack?: () => void;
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
  const [showReturnBtn, setShowReturnBtn] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const nodes = useMemo(() => buildPathNodes(tier.levels), [tier.levels]);
  const nextNodes = useMemo(() => buildNextTierNodes(12), []);
  const previewTier = nextTier ?? PUZZLE_TIERS[0];
  const groundPal = getGroundPalette(tier.id, theme);

  const updateReturnButton = useCallback(() => {
    const scroller = scrollRef.current;
    const active = activeNodeRef.current;
    if (!scroller || !active) {
      setShowReturnBtn(false);
      return;
    }
    const nodeTop = active.offsetTop;
    const nodeBottom = nodeTop + active.offsetHeight;
    const viewTop = scroller.scrollTop;
    const viewBottom = viewTop + scroller.clientHeight;
    const offscreen = nodeTop < viewTop + 72 || nodeBottom > viewBottom - 88;
    setShowReturnBtn(offscreen);
  }, []);

  useEffect(() => {
    const node = activeNodeRef.current;
    const scroller = scrollRef.current;
    if (node && scroller) {
      const targetTop =
        node.offsetTop - scroller.clientHeight * 0.62 + node.offsetHeight / 2;
      scroller.scrollTop = Math.max(0, targetTop);
    } else if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({
        block: 'center',
        behavior: 'instant' as ScrollBehavior,
      });
    }
    const id = requestAnimationFrame(updateReturnButton);
    return () => cancelAnimationFrame(id);
  }, [level, tier.id, updateReturnButton]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const scrollToCurrent = () => {
    const node = activeNodeRef.current;
    const scroller = scrollRef.current;
    if (node && scroller) {
      const targetTop =
        node.offsetTop - scroller.clientHeight * 0.62 + node.offsetHeight / 2;
      scroller.scrollTo({
        top: Math.max(0, targetTop),
        behavior: 'smooth',
      });
    }
  };

  const coachMessage =
    puzzles.levelUpBanner ?? 'Ready to sharpen your tactics?';

  const accuracy =
    stats.attemptedCount > 0
      ? Math.round((stats.solvedCount / stats.attemptedCount) * 100)
      : null;

  const progressPct = Math.max(4, Math.min(100, Math.round(levelProgress * 100)));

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
      badge: stats.bestStreakRun > 0 ? `Best ${stats.bestStreakRun}` : undefined,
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
      badge: stats.bestStormScore > 0 ? `Best ${stats.bestStormScore}` : undefined,
      onClick: () => {
        setDrawerOpen(false);
        void puzzles.launchMode('storm');
      },
    },
    {
      id: 'themes',
      label: 'Puzzle Themes',
      tone: 'tone-themes',
      icon: <BookOpen size={19} aria-hidden="true" />,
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
  ];

  return (
    <div
      className={`puzzle-path-root puzzle-path-${variant} ${theme}`}
      data-tier={tier.id}
      style={
        {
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
            <ArrowLeft size={18} />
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
            <section className="guided-coach puzzle-path-coach">
              <CoachAvatar />
              <div className="coach-bubble puzzle-path-bubble">
                <p>{coachMessage}</p>
              </div>
            </section>

            <div
              ref={scrollRef}
              className="puzzle-path-trail-scroll"
              aria-label={`${tier.name} tier puzzle path`}
              onScroll={updateReturnButton}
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
                    />
                    <span className="puzzle-next-stone-num">{node.lvl}</span>
                  </div>
                ))}

                {nodes.map((node) => {
                  const isCurrent = node.lvl === level;
                  const isCompleted = node.lvl < level;
                  return (
                    <button
                      key={node.lvl}
                      ref={isCurrent ? activeNodeRef : undefined}
                      type="button"
                      className={`puzzle-stone tier-${tier.id}${isCurrent ? ' current' : ''}${isCompleted ? ' completed' : ''}`}
                      style={{
                        left: `calc(50% + ${node.x}px)`,
                        top: `${node.y}px`,
                      }}
                      aria-label={
                        isCurrent
                          ? `Current level ${node.lvl}, ${tier.name} tier — Solve puzzle`
                          : `Level ${node.lvl}`
                      }
                      aria-current={isCurrent ? 'step' : undefined}
                      onClick={() => void puzzles.launchMode('path')}
                    >
                      <IsometricTileSvg
                        tierId={tier.id}
                        isDarkChecker={node.lvl % 2 === 0}
                        isCurrent={isCurrent}
                        isCompleted={isCompleted}
                      />
                      <span className="puzzle-stone-face">
                        {isCurrent ? (
                          <span className="puzzle-stone-knight" aria-hidden="true">
                            <KnightIcon
                              size={36}
                              className="puzzle-knight-img"
                            />
                          </span>
                        ) : (
                          <span className="puzzle-stone-num">{node.lvl}</span>
                        )}
                      </span>
                      {isCompleted && (
                        <span className="puzzle-stone-check" aria-hidden="true">
                          <Check size={11} strokeWidth={3.5} />
                        </span>
                      )}
                      {isCurrent && (
                        <span className="puzzle-stone-lv-tag" aria-hidden="true">
                          {node.lvl}
                        </span>
                      )}
                    </button>
                  );
                })}

                <PuzzlePathCloudsSvg />
              </div>
            </div>

            {showReturnBtn && !drawerOpen && (
              <button
                type="button"
                className="puzzle-scroll-return-btn"
                aria-label="Scroll to current level"
                onClick={scrollToCurrent}
              >
                <ArrowDown size={20} strokeWidth={2.6} aria-hidden="true" />
              </button>
            )}

            {!drawerOpen && (
              <div className="puzzle-xp-scrim" aria-label="Puzzle points progress">
                <div className="puzzle-xp-hud">
                  <div className="puzzle-xp-left">
                    <span
                      className="puzzle-xp-points"
                      data-testid="puzzle-points"
                      title={`${totalPoints} total points · ${levelPoints}/${levelPointsRequired} to next level`}
                    >
                      <strong>{totalPoints}</strong>
                    </span>
                    <div
                      className="puzzle-xp-bar"
                      role="progressbar"
                      aria-valuenow={progressPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${levelPoints} of ${levelPointsRequired} points to next level`}
                    >
                      <div
                        className="puzzle-xp-fill"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                  <TierBadge
                    tier={nextTier ?? tier}
                    level={nextTier ? pathProgress.tierIndex + 2 : tier.levels}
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
                        <span className="puzzle-drawer-badge">{item.badge}</span>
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
                type="button"
                className={`puzzle-path-list-btn${drawerOpen ? ' is-open' : ''}`}
                aria-label={drawerOpen ? 'Close' : 'Browse'}
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen((prev) => !prev)}
              >
                {drawerOpen ? (
                  <X size={22} strokeWidth={2.7} aria-hidden="true" />
                ) : (
                  <List size={22} aria-hidden="true" />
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
                <Swords size={19} aria-hidden="true" />
                <span>Solve Puzzles</span>
              </button>
            </div>
          </div>
        </div>

        {variant === 'desktop' && (
          <aside className="puzzle-path-sidebar-card" aria-label="Puzzle progress">
            <div className="puzzle-sidebar-tier-hero">
              <TierBadge tier={tier} level={level} size="lg" />
              <div>
                <span className="puzzle-sidebar-kicker">Current Tier</span>
                <h2>
                  {tier.name} · Level {level}
                </h2>
                <p>
                  Target difficulty ~{pathProgress.targetRating} Elo · Auto-scales
                  as your Knight climbs.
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
                <strong data-testid="puzzle-streak">{stats.dailyStreak}d</strong>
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
