import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import {
  REVIEW_STRENGTH_OPTIONS,
  normalizeReviewStrength,
  readReviewStrength,
  subscribeReviewStrength,
  writeReviewStrength,
} from './reviewStrength';

type ReviewStrengthSelectProps = {
  className?: string;
  icon?: ReactNode;
};

/** Compact accessible native select for choosing and persisting review strength. */
export function ReviewStrengthSelect({
  className,
  icon,
}: ReviewStrengthSelectProps) {
  const strength = useSyncExternalStore(
    subscribeReviewStrength,
    readReviewStrength,
    () => 'quick' as const,
  );

  useEffect(() => {
    const sync = () => writeReviewStrength(readReviewStrength());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  return (
    <label className={className}>
      {icon}
      <span>Review strength</span>
      <select
        value={strength}
        onChange={(event) => {
          const next = normalizeReviewStrength(event.target.value);
          writeReviewStrength(next);
        }}
      >
        {REVIEW_STRENGTH_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
