import { getPuzzlePathProgress } from './puzzles';
import type { PathCoord } from './scenery/PondTreeAndClouds';

export const NODE_BURST_MS = 420;
export const KNIGHT_HOP_DELAY_MS = 80;
export const KNIGHT_HOP_DURATION_MS = 520;
export const XP_ROLL_DELAY_MS = 160;
export const XP_ROLL_DURATION_MS = 580;
export const CELEBRATION_MODAL_DELAY_MS = 760;
export const SCENERY_COOLDOWN_MS = 700;

export interface KnightHopVector {
  /** Offset from destination tile to starting tile (used as CSS 0% transform). */
  dx: number;
  dy: number;
  /** Cleared node level where the radial burst + shockwave anchors. */
  burstLevel: number;
}

/**
 * Computes the exact isometric jump vector for the knight hopping onto `toLevel`.
 * For multi-level jumps in one session, hops cleanly from the adjacent prior stone
 * (`toLevel - 1`) so the parabolic arc always stays crisp and readable along
 * `ISO_STEP_X = 52, ISO_STEP_Y = 44`.
 */
export function computeKnightHopVector(
  nodes: readonly PathCoord[],
  fromLevel: number,
  toLevel: number,
): KnightHopVector | null {
  if (toLevel <= fromLevel) return null;
  const target = nodes.find((node) => node.lvl === toLevel);
  if (!target) return null;
  const startLevel = Math.max(fromLevel, toLevel - 1);
  const start = nodes.find((node) => node.lvl === startLevel);
  if (!start) return null;
  return {
    dx: start.x - target.x,
    dy: start.y - target.y,
    burstLevel: startLevel,
  };
}

/** Ease-out cubic integer interpolation for rolling XP / points counters. */
export function interpolatePoints(
  from: number,
  to: number,
  progress: number,
): number {
  const t = Math.max(0, Math.min(1, progress));
  const eased = 1 - (1 - t) ** 3;
  return Math.round(from + (to - from) * eased);
}

/** Derives integer XP bar width percentage (0..100) for any point total. */
export function computeAnimatedXpPercent(points: number): number {
  const { levelProgress } = getPuzzlePathProgress(points);
  return Math.max(0, Math.min(100, Math.round(levelProgress * 100)));
}

/** Enforces a clean per-prop cooldown so rapid scenery taps never spam audio or clip motion. */
export function canTriggerScenery(
  lastTriggeredAt: number | undefined,
  now: number,
  cooldownMs = SCENERY_COOLDOWN_MS,
): boolean {
  if (lastTriggeredAt === undefined) return true;
  return now - lastTriggeredAt >= cooldownMs;
}
