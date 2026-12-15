import type React from 'react';
import { BookOpen, Check, Star, ThumbsUp } from 'lucide-react';
import type { MoveLabel } from '@openchess/review-engine';

export type ReviewMoveLabel = Exclude<MoveLabel, 'unscored'>;

export type MoveLabelMeta = {
  key: ReviewMoveLabel;
  label: string;
  verdict: string;
  compact: boolean;
  chartMarked: boolean;
  highlight: boolean;
  mistake: boolean;
};

export const MOVE_LABELS: readonly MoveLabelMeta[] = [
  {
    key: 'brilliant',
    label: 'Brilliant',
    verdict: 'brilliant',
    compact: true,
    chartMarked: true,
    highlight: true,
    mistake: false,
  },
  {
    key: 'great',
    label: 'Great',
    verdict: 'a great move',
    compact: true,
    chartMarked: true,
    highlight: true,
    mistake: false,
  },
  {
    key: 'best',
    label: 'Best',
    verdict: 'the best move',
    compact: true,
    chartMarked: false,
    highlight: false,
    mistake: false,
  },
  {
    key: 'excellent',
    label: 'Excellent',
    verdict: 'excellent',
    compact: false,
    chartMarked: false,
    highlight: false,
    mistake: false,
  },
  {
    key: 'good',
    label: 'Good',
    verdict: 'a good move',
    compact: false,
    chartMarked: false,
    highlight: false,
    mistake: false,
  },
  {
    key: 'book',
    label: 'Book',
    verdict: 'a book move',
    compact: false,
    chartMarked: false,
    highlight: false,
    mistake: false,
  },
  {
    key: 'inaccuracy',
    label: 'Inaccuracy',
    verdict: 'an inaccuracy',
    compact: false,
    chartMarked: true,
    highlight: false,
    mistake: true,
  },
  {
    key: 'mistake',
    label: 'Mistake',
    verdict: 'a mistake',
    compact: true,
    chartMarked: true,
    highlight: false,
    mistake: true,
  },
  {
    key: 'miss',
    label: 'Miss',
    verdict: 'a miss',
    compact: true,
    chartMarked: true,
    highlight: false,
    mistake: true,
  },
  {
    key: 'blunder',
    label: 'Blunder',
    verdict: 'a blunder',
    compact: true,
    chartMarked: true,
    highlight: false,
    mistake: true,
  },
] as const;

const META_BY_KEY = Object.fromEntries(
  MOVE_LABELS.map((item) => [item.key, item]),
) as Record<ReviewMoveLabel, MoveLabelMeta>;

export function normalizeMoveLabel(
  label: string | null | undefined,
): ReviewMoveLabel | null {
  if (!label) return null;
  const normalized = label.toLowerCase();
  return Object.prototype.hasOwnProperty.call(META_BY_KEY, normalized)
    ? (normalized as ReviewMoveLabel)
    : null;
}

export function getMoveLabelMeta(
  label: string | null | undefined,
): MoveLabelMeta | null {
  const key = normalizeMoveLabel(label);
  return key ? META_BY_KEY[key] : null;
}

export function renderMoveLabelIcon(
  label: ReviewMoveLabel,
  size = 15,
): React.ReactNode {
  switch (label) {
    case 'brilliant':
      return '!!';
    case 'great':
      return '!';
    case 'best':
      return <Star size={size} fill="currentColor" aria-hidden="true" />;
    case 'excellent':
      return (
        <ThumbsUp
          size={Math.max(10, size - 1)}
          strokeWidth={2.4}
          aria-hidden="true"
        />
      );
    case 'good':
      return <Check size={size} strokeWidth={2.7} aria-hidden="true" />;
    case 'book':
      return <BookOpen size={size} strokeWidth={2.3} aria-hidden="true" />;
    case 'inaccuracy':
      return '?!';
    case 'mistake':
      return '?';
    case 'miss':
      return '×';
    case 'blunder':
      return '??';
  }
}

export function isHighlightLabel(label: string | null | undefined): boolean {
  const meta = getMoveLabelMeta(label);
  return Boolean(meta?.highlight);
}

export function isMistakeLabel(label: string | null | undefined): boolean {
  const meta = getMoveLabelMeta(label);
  return Boolean(meta?.mistake);
}

export function countMoveLabels(
  labels: readonly (string | null | undefined)[],
) {
  const counts = Object.fromEntries(
    MOVE_LABELS.map((item) => [item.key, 0]),
  ) as Record<ReviewMoveLabel, number>;
  let scored = 0;
  for (const label of labels) {
    const key = normalizeMoveLabel(label);
    if (!key) continue;
    counts[key] += 1;
    scored += 1;
  }
  return { scored, counts };
}
