import { Puzzles3DIcon } from './featureIcons';
import {
  BlitzBoltIcon,
  BulletIcon,
  ClassicalCrownIcon,
  DailySunIcon,
  RapidStopwatchIcon,
  StatsBarsIcon,
} from './timeControlIcons';
import type { RatingIconKind } from './types';

/** Unified dispatcher for Rating / Time-Control icons. */
export function RatingCategoryIcon({
  kind,
  size = 28,
  className,
}: {
  kind: RatingIconKind;
  size?: number;
  className?: string;
}) {
  if (kind === 'rapid')
    return <RapidStopwatchIcon size={size} className={className} />;
  if (kind === 'bullet')
    return <BulletIcon size={size} className={className} />;
  if (kind === 'blitz')
    return <BlitzBoltIcon size={size} className={className} />;
  if (kind === 'correspondence')
    return <DailySunIcon size={size} className={className} />;
  if (kind === 'classical')
    return <ClassicalCrownIcon size={size} className={className} />;
  if (kind === 'stats')
    return <StatsBarsIcon size={size} className={className} />;
  return <Puzzles3DIcon size={size} className={className} />;
}
