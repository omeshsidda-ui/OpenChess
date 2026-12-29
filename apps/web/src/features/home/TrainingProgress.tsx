import type { ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ChartNoAxesCombined,
  ChevronRight,
  Puzzle,
  Target,
} from 'lucide-react';
import type { usePuzzles } from '@/features/puzzles/usePuzzles';
import { db } from '@/shared/data';
import {
  OpeningsBoardIcon,
  StatsBarsIcon,
  WoodTierPuzzleBadge,
} from '@/shared/icons';
import './connected-home.css';

function localIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function useTrainingProgress(
  puzzles: ReturnType<typeof usePuzzles>,
  saved: number,
) {
  const counts = useLiveQuery(
    async () => {
      try {
        const [credits, skills, reviewed] = await Promise.all([
          db.skillCredits.count(),
          db.skillCredits.orderBy('skill').uniqueKeys(),
          db.reviews.count(),
        ]);
        return { credits, skills: skills.length, reviewed };
      } catch {
        return { credits: 0, skills: 0, reviewed: 0 };
      }
    },
    [],
    { credits: 0, skills: 0, reviewed: 0 },
  );

  return {
    ...counts,
    saved,
    tier: puzzles.pathProgress.tier.name,
    tierId: puzzles.pathProgress.tier.id,
    level: puzzles.pathProgress.level,
    levelProgress: puzzles.pathProgress.levelProgress,
    xp: puzzles.pathProgress.totalPoints,
    streak: puzzles.stats.dailyStreak,
    dailySolvedToday: puzzles.stats.dailyPuzzleSolvedDate === localIsoDate(),
  };
}

export type TrainingProgress = ReturnType<typeof useTrainingProgress>;

export function TrainingSummary({
  progress,
  desktopIcons = false,
  onStats,
}: {
  progress: TrainingProgress;
  desktopIcons?: boolean;
  onStats?: () => void;
}) {
  const metrics: readonly (readonly [ReactNode, string, string, string])[] = [
    [
      desktopIcons ? (
        <WoodTierPuzzleBadge level={progress.level} size={20} />
      ) : (
        <Puzzle size={16} aria-hidden="true" />
      ),
      'Puzzle Path',
      `${progress.tier} · Level ${progress.level}`,
      `${progress.streak}d streak${onStats ? '' : ` · ${progress.xp.toLocaleString()} XP`}`,
    ],
    [
      desktopIcons ? (
        <OpeningsBoardIcon size={18} />
      ) : (
        <Target size={16} aria-hidden="true" />
      ),
      'Skills',
      `${progress.credits} credits`,
      `${progress.skills} unlocked`,
    ],
    [
      desktopIcons ? (
        <StatsBarsIcon size={18} />
      ) : (
        <ChartNoAxesCombined size={16} aria-hidden="true" />
      ),
      'Games',
      `${progress.reviewed} reviewed`,
      `${progress.saved} saved`,
    ],
  ];

  return (
    <section className="training-summary" aria-label="Local training progress">
      <div className="training-summary-head">
        <h2>Training progress</h2>
        {onStats && (
          <button type="button" onClick={onStats}>
            Profile &amp; Stats <ChevronRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
      <dl>
        {metrics.map(([icon, label, value, detail]) => (
          <div key={label}>
            <dt>
              {icon}
              {label}
            </dt>
            <dd>
              <strong>{value}</strong>
              <small>{detail}</small>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
