import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight } from 'lucide-react';
import {
  PuzzleRatedTargetIcon,
  Puzzles3DIcon,
  StatsBarsIcon,
} from '@/shared/icons';
import type { usePuzzles } from '@/features/puzzles/usePuzzles';
import { db } from '@/shared/data';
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
  onStats,
}: {
  progress: TrainingProgress;
  onStats?: () => void;
}) {
  const metrics = [
    [
      Puzzles3DIcon,
      'Puzzle Path',
      `${progress.tier} · Level ${progress.level}`,
      `${progress.streak}d streak${onStats ? '' : ` · ${progress.xp.toLocaleString()} XP`}`,
    ],
    [
      PuzzleRatedTargetIcon,
      'Skills',
      `${progress.credits} credits`,
      `${progress.skills} unlocked`,
    ],
    [
      StatsBarsIcon,
      'Games',
      `${progress.reviewed} reviewed`,
      `${progress.saved} saved`,
    ],
  ] as const;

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
        {metrics.map(([Icon, label, value, detail]) => (
          <div key={label}>
            <dt>
              <Icon size={18} />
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
