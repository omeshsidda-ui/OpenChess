import { describe, expect, it } from 'vitest';
import {
  buildProfileMilestones,
  countryCodeToFlag,
  formatJoinedMonth,
} from './profileMilestones';
import type { TrainingProgress } from './TrainingProgress';

function makeProgress(
  overrides: Partial<TrainingProgress> = {},
): TrainingProgress {
  return {
    credits: 0,
    skills: 0,
    reviewed: 0,
    saved: 0,
    tier: 'Wood',
    tierId: 'wood',
    level: 1,
    levelProgress: 0,
    xp: 0,
    streak: 0,
    dailySolvedToday: false,
    ...overrides,
  };
}

describe('profileMilestones helpers', () => {
  it('formats UTC joined month safely and ignores invalid timestamps', () => {
    expect(formatJoinedMonth(Date.UTC(2023, 4, 15))).toBe('May 2023');
    expect(formatJoinedMonth(undefined)).toBeNull();
    expect(formatJoinedMonth(0)).toBeNull();
    expect(formatJoinedMonth(Number.NaN)).toBeNull();
  });

  it('converts valid ISO-2 country codes to flag emoji and rejects invalid values', () => {
    expect(countryCodeToFlag('US')).toBe('🇺🇸');
    expect(countryCodeToFlag('in')).toBe('🇮🇳');
    expect(countryCodeToFlag('_earth')).toBeNull();
    expect(countryCodeToFlag('USA')).toBeNull();
    expect(countryCodeToFlag('')).toBeNull();
    expect(countryCodeToFlag(undefined)).toBeNull();
  });

  it('returns honest locked milestones with progress hints when local progress is empty', () => {
    const milestones = buildProfileMilestones(makeProgress());
    expect(milestones).toHaveLength(6);
    expect(milestones.every((m) => !m.unlocked)).toBe(true);
    expect(milestones.find((m) => m.id === 'puzzle-path')?.detail).toBe(
      'Solve 1st puzzle',
    );
    expect(milestones.find((m) => m.id === 'daily-streak')?.detail).toBe(
      '0/3 days',
    );
    expect(milestones.find((m) => m.id === 'first-review')?.detail).toBe(
      '0/1 reviewed',
    );
  });

  it('unlocks milestones accurately across streak tiers and local counts', () => {
    const mid = buildProfileMilestones(
      makeProgress({
        xp: 120,
        tier: 'Bronze',
        tierId: 'bronze',
        level: 4,
        levelProgress: 0.5,
        streak: 7,
        reviewed: 3,
        skills: 2,
        credits: 8,
        saved: 6,
      }),
    );
    expect(mid.every((m) => m.unlocked)).toBe(true);
    expect(mid.find((m) => m.id === 'puzzle-path')?.detail).toBe(
      'Bronze · Lv 4',
    );
    expect(mid.find((m) => m.id === 'daily-streak')?.detail).toBe(
      '7d · Next 14d',
    );
    expect(mid.find((m) => m.id === 'tactics-credits')?.detail).toBe(
      '8 credits',
    );

    const master = buildProfileMilestones(makeProgress({ streak: 16 }));
    expect(master.find((m) => m.id === 'daily-streak')?.detail).toBe(
      '16d master streak',
    );
    const twoDay = buildProfileMilestones(makeProgress({ streak: 2 }));
    expect(twoDay.find((m) => m.id === 'daily-streak')?.unlocked).toBe(false);
    expect(twoDay.find((m) => m.id === 'daily-streak')?.detail).toBe(
      '2/3 days',
    );
  });
});
