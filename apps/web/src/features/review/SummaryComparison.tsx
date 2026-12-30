import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { MoveNode, ReviewData } from './ReviewWorkspace';
import { PlayerAvatar } from '@/shared/icons';
import {
  MOVE_LABELS,
  countMoveLabels,
  renderMoveLabelIcon,
  type ReviewMoveLabel,
} from './moveLabels';
import './summary-comparison.css';

type SummaryComparisonProps = {
  nodes: Readonly<Record<string, MoveNode>>;
  mainline: readonly string[];
  review: ReviewData;
  white?: string;
  black?: string;
  variant?: 'mobile' | 'desktop';
  skillsSlot?: React.ReactNode;
};

export function SummaryComparison({
  nodes,
  mainline,
  review,
  white,
  black,
  variant = 'mobile',
  skillsSlot,
}: SummaryComparisonProps) {
  const [expanded, setExpanded] = React.useState(false);
  const moves = mainline
    .slice(1)
    .map((id) => nodes[id])
    .filter(Boolean);

  const players = (['w', 'b'] as const).map((side) => {
    const played = moves.filter(
      (node) =>
        node.parentId && nodes[node.parentId]?.fen.split(' ')[1] === side,
    );
    const labelCounts = countMoveLabels(
      played.map((node) => review.moves[node.id]?.label),
    );
    const isWhite = side === 'w';
    const accuracy = isWhite ? review.accuracy.white : review.accuracy.black;
    const color = isWhite ? 'White' : 'Black';
    return {
      side,
      color,
      name: (isWhite ? white : black) || color,
      played,
      labelCounts,
      accuracy,
    };
  });
  const [whitePlayer, blackPlayer] = players;
  const leader =
    whitePlayer.accuracy == null ||
    blackPlayer.accuracy == null ||
    whitePlayer.accuracy === blackPlayer.accuracy
      ? null
      : whitePlayer.accuracy > blackPlayer.accuracy
        ? 'w'
        : 'b';

  const count = (player: typeof whitePlayer, label: ReviewMoveLabel) =>
    player.labelCounts.scored ? player.labelCounts.counts[label] : '—';

  const showAll = variant === 'desktop' || expanded;

  return (
    <section
      className={
        variant === 'desktop'
          ? 'oc-comparison desktop-comparison'
          : 'oc-comparison'
      }
      aria-label="Player comparison"
    >
      <div className="ms-row ms-players">
        <span>Players</span>
        {players.map(({ side, color, name }) => (
          <div key={side} title={name} aria-label={`${color}, ${name}`}>
            <strong>{name}</strong>
            <div className={side === leader ? 'ms-avatar ahead' : 'ms-avatar'}>
              <PlayerAvatar size="100%" radius={0} framed={false} />
            </div>
          </div>
        ))}
      </div>
      <div className="ms-row ms-accuracy">
        <span>Accuracy</span>
        {players.map(({ color, accuracy }) => (
          <b
            key={color}
            aria-label={`${color} accuracy ${accuracy ?? 'unavailable'}`}
          >
            {accuracy?.toFixed(1) ?? '—'}
          </b>
        ))}
      </div>
      {skillsSlot}
      <div
        id="ms-grades"
        className={variant === 'desktop' ? 'desktop-grades' : undefined}
        aria-label={variant === 'desktop' ? 'Move grades' : undefined}
      >
        {MOVE_LABELS.filter((c) => showAll || c.compact).map((c) => (
          <div
            key={c.key}
            className={`ms-row ms-grade ${c.key}${variant === 'desktop' ? ' desktop-grade-row' : ''}`}
            data-verdict={c.key}
          >
            <span>{c.label}</span>
            <b>{count(whitePlayer, c.key)}</b>
            <i aria-hidden="true">
              {renderMoveLabelIcon(c.key, variant === 'desktop' ? 13 : 14)}
            </i>
            <b>{count(blackPlayer, c.key)}</b>
          </div>
        ))}
      </div>
      {variant === 'mobile' && (
        <button
          type="button"
          className="ms-toggle"
          aria-expanded={expanded}
          aria-controls="ms-grades"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Show less' : 'All move types'} <ChevronDown size={18} />
        </button>
      )}
    </section>
  );
}
