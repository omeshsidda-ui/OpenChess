import type { TrainingProgress } from './TrainingProgress';

export type ProfileMilestoneIconKind =
  'tier' | 'streak' | 'review' | 'skills' | 'credits' | 'archive';

export interface ProfileMilestone {
  id: string;
  label: string;
  detail: string;
  unlocked: boolean;
  progressRatio: number;
  iconKind: ProfileMilestoneIconKind;
}

const joinedFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Format a Lichess account creation epoch timestamp (ms) into UTC "MMM YYYY". */
export function formatJoinedMonth(createdAt?: number): string | null {
  if (
    typeof createdAt !== 'number' ||
    !Number.isFinite(createdAt) ||
    createdAt <= 0
  ) {
    return null;
  }
  return joinedFormatter.format(new Date(createdAt));
}

/** Convert a validated 2-letter ISO region code (e.g. "US") into a flag emoji. */
export function countryCodeToFlag(code?: string): string | null {
  if (typeof code !== 'string') return null;
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return null;
  const first = 0x1f1e6 + (upper.charCodeAt(0) - 65);
  const second = 0x1f1e6 + (upper.charCodeAt(1) - 65);
  return String.fromCodePoint(first, second);
}

function nextStreakTarget(streak: number): number {
  if (streak < 3) return 3;
  if (streak < 7) return 7;
  if (streak < 14) return 14;
  return streak;
}

/**
 * Derive honest, deterministic local milestones strictly from real device progress.
 * Zero invented earned dates or external claims.
 */
export function buildProfileMilestones(
  progress: TrainingProgress,
): ProfileMilestone[] {
  const streakTarget = nextStreakTarget(progress.streak);
  const streakUnlocked = progress.streak >= 3;
  const streakDetail =
    progress.streak >= 14
      ? `${progress.streak}d master streak`
      : progress.streak >= 7
        ? `${progress.streak}d · Next 14d`
        : progress.streak >= 3
          ? `${progress.streak}d · Next 7d`
          : `${progress.streak}/3 days`;

  const puzzleUnlocked = progress.xp > 0;
  const reviewUnlocked = progress.reviewed >= 1;
  const skillsUnlocked = progress.skills >= 1;
  const creditsUnlocked = progress.credits >= 5;
  const archiveUnlocked = progress.saved >= 5;

  return [
    {
      id: 'puzzle-path',
      label: 'Puzzle Path',
      detail: puzzleUnlocked
        ? `${progress.tier} · Lv ${progress.level}`
        : 'Solve 1st puzzle',
      unlocked: puzzleUnlocked,
      progressRatio: puzzleUnlocked
        ? Math.max(0.15, Math.min(1, progress.levelProgress || 0.15))
        : 0,
      iconKind: 'tier',
    },
    {
      id: 'daily-streak',
      label: 'Daily Streak',
      detail: streakDetail,
      unlocked: streakUnlocked,
      progressRatio:
        streakTarget > 0 ? Math.min(1, progress.streak / streakTarget) : 0,
      iconKind: 'streak',
    },
    {
      id: 'first-review',
      label: 'First Review',
      detail: reviewUnlocked ? `${progress.reviewed} reviewed` : '0/1 reviewed',
      unlocked: reviewUnlocked,
      progressRatio: Math.min(1, progress.reviewed / 1),
      iconKind: 'review',
    },
    {
      id: 'skill-builder',
      label: 'Skill Builder',
      detail: skillsUnlocked ? `${progress.skills} unlocked` : '0/1 skill',
      unlocked: skillsUnlocked,
      progressRatio: Math.min(1, progress.skills / 1),
      iconKind: 'skills',
    },
    {
      id: 'tactics-credits',
      label: 'Tactics Credits',
      detail: creditsUnlocked
        ? `${progress.credits} credits`
        : `${progress.credits}/5 credits`,
      unlocked: creditsUnlocked,
      progressRatio: Math.min(1, progress.credits / 5),
      iconKind: 'credits',
    },
    {
      id: 'game-archive',
      label: 'Game Archive',
      detail: archiveUnlocked
        ? `${progress.saved} saved`
        : `${progress.saved}/5 saved`,
      unlocked: archiveUnlocked,
      progressRatio: Math.min(1, progress.saved / 5),
      iconKind: 'archive',
    },
  ];
}
