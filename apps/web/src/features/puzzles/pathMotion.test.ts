import { describe, expect, it } from 'vitest';
import {
  SCENERY_COOLDOWN_MS,
  canTriggerScenery,
  computeAnimatedXpPercent,
  computeKnightHopVector,
  interpolatePoints,
} from './pathMotion';
import { mergePendingPathEvent } from './puzzleSessionModel';
import { PUZZLE_TIERS } from './puzzles';
import {
  ISO_STEP_X,
  ISO_STEP_Y,
  buildPathNodes,
} from './scenery/PondTreeAndClouds';

describe('pathMotion helpers', () => {
  it('computes exact isometric hop vectors along ISO_STEP_X=52, ISO_STEP_Y=44', () => {
    const nodes = buildPathNodes(20);
    // Level 1 -> Level 2 moves up-left (-52, -44), so start relative to target is (+52, +44)
    expect(computeKnightHopVector(nodes, 1, 2)).toEqual({
      dx: ISO_STEP_X,
      dy: ISO_STEP_Y,
      burstLevel: 1,
    });
    // Level 5 -> Level 6 bends up-right (+52, -44), so start relative to target is (-52, +44)
    expect(computeKnightHopVector(nodes, 5, 6)).toEqual({
      dx: -ISO_STEP_X,
      dy: ISO_STEP_Y,
      burstLevel: 5,
    });
    // Multi-level jump hops cleanly from adjacent prior stone
    expect(computeKnightHopVector(nodes, 1, 4)).toEqual({
      dx: ISO_STEP_X,
      dy: ISO_STEP_Y,
      burstLevel: 3,
    });
    // Same or lower level returns null
    expect(computeKnightHopVector(nodes, 3, 3)).toBeNull();
    expect(computeKnightHopVector(nodes, 4, 2)).toBeNull();
  });

  it('interpolates rolling points smoothly with ease-out cubic clamping', () => {
    expect(interpolatePoints(10, 50, 0)).toBe(10);
    expect(interpolatePoints(10, 50, -0.5)).toBe(10);
    expect(interpolatePoints(10, 50, 0.5)).toBe(45);
    expect(interpolatePoints(10, 50, 1)).toBe(50);
    expect(interpolatePoints(10, 50, 1.5)).toBe(50);
  });

  it('derives clamped animated XP bar percentages from points', () => {
    expect(computeAnimatedXpPercent(0)).toBe(0);
    expect(computeAnimatedXpPercent(20)).toBe(50); // Wood: 40 pts/level
    expect(computeAnimatedXpPercent(40)).toBe(0); // Wrapped into Level 2
    expect(computeAnimatedXpPercent(60)).toBe(50);
  });

  it('enforces per-prop scenery tap cooldowns cleanly', () => {
    expect(canTriggerScenery(undefined, 1000)).toBe(true);
    expect(canTriggerScenery(1000, 1000 + SCENERY_COOLDOWN_MS - 1)).toBe(false);
    expect(canTriggerScenery(1000, 1000 + SCENERY_COOLDOWN_MS)).toBe(true);
  });

  it('accumulates PendingPathEvent across multiple solves with prestige > tier > level precedence', () => {
    // First solve within Wood Lv 1 (0 -> 25 pts): no celebration modal yet
    const first = mergePendingPathEvent(null, 0, 25, 1);
    expect(first).toMatchObject({
      id: 1,
      fromPoints: 0,
      toPoints: 25,
      fromLevel: 1,
      toLevel: 1,
      celebrationKind: null,
    });

    // Second solve crosses into Wood Lv 2 (25 -> 50 pts): preserves fromPoints=0, upgrades to 'level'
    const second = mergePendingPathEvent(first, 25, 50, 2);
    expect(second).toMatchObject({
      id: 2,
      fromPoints: 0,
      toPoints: 50,
      fromLevel: 1,
      toLevel: 2,
      celebrationKind: 'level',
    });

    // Tier promotion Wood (800 pts) -> Stone (820 pts)
    const tierUp = mergePendingPathEvent(null, 790, 820, 3);
    expect(tierUp).toMatchObject({
      fromTierIndex: 0,
      toTierIndex: 1,
      celebrationKind: 'tier',
    });

    // Full 8-tier cycle completion triggers Prestige
    const cyclePoints = PUZZLE_TIERS.reduce(
      (sum, t) => sum + t.levels * t.pointsPerLevel,
      0,
    );
    const prestige = mergePendingPathEvent(
      null,
      cyclePoints - 10,
      cyclePoints + 25,
      4,
    );
    expect(prestige).toMatchObject({
      fromPrestige: 0,
      toPrestige: 1,
      celebrationKind: 'prestige',
    });
  });
});
