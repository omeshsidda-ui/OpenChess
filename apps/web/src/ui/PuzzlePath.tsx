import { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  List,
  Sparkles,
  Swords,
} from 'lucide-react';
import type { PuzzleTier } from '../puzzles';
import type { PuzzlesControl } from '../usePuzzles';
import { CoachAvatar } from './Coach';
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
  const dim = size === 'sm' ? 24 : size === 'lg' ? 40 : 30;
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
        viewBox="0 0 36 36"
        aria-hidden="true"
        className="puzzle-tier-emblem"
      >
        <path
          d="M18 3L31 10v11c0 7.2-5.4 11.4-13 13-7.6-1.6-13-5.8-13-13V10L18 3z"
          fill={tier.accent}
          stroke={tier.accentLight}
          strokeWidth="2.2"
        />
        <path
          d="M18 6.5L27.5 11.7v8.8c0 5.3-3.9 8.5-9.5 9.9-5.6-1.4-9.5-4.6-9.5-9.9v-8.8L18 6.5z"
          fill={tier.accentLight}
          opacity="0.26"
        />
        {level !== undefined && (
          <text
            x="18"
            y="22.5"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="13"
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

const PATH_X_OFFSETS = [
  70, 56, 39, 26, 28, 44, 62, 74, 69, 52, 34, 24, 30, 48, 66, 74, 62, 43, 28,
  50,
];

function nodeCoords(index: number, total: number): { x: number; y: number } {
  // Bottom-up progression: node 1 near bottom, node 20 near top
  const yStep = 100 / (total + 1);
  const y = 94 - index * yStep * 0.9;
  const x = PATH_X_OFFSETS[index % PATH_X_OFFSETS.length];
  return { x, y };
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

  const activeNodeRef = useRef<HTMLButtonElement | null>(null);
  const trailRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = activeNodeRef.current;
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    }
  }, [level, tier.id]);

  const nodes = Array.from({ length: tier.levels }, (_, idx) => {
    const lvl = idx + 1;
    const coords = nodeCoords(idx, tier.levels);
    return { lvl, ...coords };
  });

  // Build smooth SVG polyline/curve connecting all 20 stepping stones
  const svgPoints = nodes
    .map((n, i) => {
      if (i === 0) return `M ${n.x} ${n.y}`;
      const prev = nodes[i - 1];
      const cy = (prev.y + n.y) / 2;
      return `C ${prev.x} ${cy}, ${n.x} ${cy}, ${n.x} ${n.y}`;
    })
    .join(' ');

  const coachMessage =
    puzzles.levelUpBanner ?? 'Ready to sharpen your tactics?';

  return (
    <div
      className={`puzzle-path-root puzzle-path-${variant} ${theme}`}
      data-tier={tier.id}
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
          <div className="puzzle-path-header-tier">
            <TierBadge tier={tier} level={level} size="sm" />
            <span className="puzzle-path-tier-name">{tier.name}</span>
          </div>
        )}

        <div className="puzzle-path-title-group">
          {variant === 'desktop' && (
            <TierBadge tier={tier} level={level} size="sm" />
          )}
          <h1>Puzzles</h1>
          <span className="puzzle-path-level-pill">
            {tier.name} · Lv {level}/{tier.levels}
          </span>
        </div>

        <button
          type="button"
          className="puzzle-path-browse-btn"
          onClick={() => puzzles.setView('browse')}
        >
          <span>Browse</span>
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </header>

      <div className="puzzle-path-body">
        <div className="puzzle-path-stage">
          <div className="puzzle-path-coach">
            <CoachAvatar />
            <div className="puzzle-path-bubble">
              <p>{coachMessage}</p>
            </div>
          </div>

          <div
            className="puzzle-path-trail-scroll"
            ref={trailRef}
            aria-label={`${tier.name} tier puzzle path`}
          >
            <div className="puzzle-path-canvas">
              {/* Decorative chess-park SVG scenery */}
              <svg
                className="puzzle-path-scenery"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d={svgPoints}
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeDasharray="2.2 2.4"
                />
              </svg>

              {/* Park tree & bench accents */}
              <div className="puzzle-park-prop prop-pavilion" aria-hidden="true">
                <svg width="68" height="58" viewBox="0 0 68 58">
                  <path
                    d="M8 26L34 8l26 18H8z"
                    fill="#7b4e26"
                    stroke="#4f3116"
                    strokeWidth="2"
                  />
                  <rect
                    x="14"
                    y="26"
                    width="40"
                    height="24"
                    rx="3"
                    fill="#a8703c"
                    stroke="#593819"
                    strokeWidth="2"
                  />
                  <rect x="27" y="32" width="14" height="18" rx="2" fill="#593819" />
                  <rect x="30" y="35" width="8" height="8" rx="1" fill="#dce7c8" />
                </svg>
              </div>
              <div className="puzzle-park-prop prop-tree" aria-hidden="true">
                <svg width="48" height="56" viewBox="0 0 48 56">
                  <rect x="20" y="34" width="8" height="18" rx="2" fill="#6b4423" />
                  <circle cx="24" cy="24" r="16" fill="#3a6b25" />
                  <circle cx="19" cy="20" r="10" fill="#4f8832" />
                </svg>
              </div>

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
                      left: `${node.x}%`,
                      top: `${node.y}%`,
                    }}
                    aria-label={
                      isCurrent
                        ? `Current level ${node.lvl}, ${tier.name} tier — Solve puzzle`
                        : `Level ${node.lvl}`
                    }
                    aria-current={isCurrent ? 'step' : undefined}
                    onClick={() => void puzzles.launchMode('path')}
                  >
                    {isCurrent && (
                      <span className="puzzle-stone-knight" aria-hidden="true">
                        <KnightIcon size={34} className="puzzle-knight-img" />
                      </span>
                    )}
                    <span className="puzzle-stone-cap">
                      {isCompleted ? (
                        <Check size={14} strokeWidth={3} aria-hidden="true" />
                      ) : (
                        node.lvl
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="puzzle-path-bottom">
            <div className="puzzle-xp-row" aria-label="Puzzle points progress">
              <div className="puzzle-xp-meta">
                <TierBadge tier={tier} level={level} size="sm" />
                <span className="puzzle-xp-points" data-testid="puzzle-points">
                  <strong>{totalPoints}</strong> pts
                </span>
                <span className="puzzle-xp-next-label">
                  {levelPoints}/{levelPointsRequired} to Lv{' '}
                  {level < tier.levels ? level + 1 : 1}
                </span>
                {nextTier && <TierBadge tier={nextTier} size="sm" />}
              </div>
              <div
                className="puzzle-xp-bar"
                role="progressbar"
                aria-valuenow={Math.round(levelProgress * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="puzzle-xp-fill"
                  style={{ width: `${Math.max(6, Math.round(levelProgress * 100))}%` }}
                />
              </div>
            </div>

            <div className="puzzle-path-cta-row">
              <button
                type="button"
                className="puzzle-path-list-btn"
                aria-label="Browse puzzle modes"
                onClick={() => puzzles.setView('browse')}
              >
                <List size={21} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="puzzle-path-solve-btn"
                onClick={() => void puzzles.launchMode('path')}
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
                <Sparkles size={17} aria-hidden="true" />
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
