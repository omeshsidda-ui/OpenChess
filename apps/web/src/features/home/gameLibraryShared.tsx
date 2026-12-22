import { ChevronRight } from 'lucide-react';
import type { ImportedGame } from '@/shared/data';
import { SAMPLE_GAMES } from '@/app/navConfig';
import { Piece } from '@/shared/board/Piece';

export function filterSavedGames(
  saved: readonly ImportedGame[],
  query: string,
  filter: string,
): ImportedGame[] {
  const trimmed = query.trim().toLowerCase();
  return saved.filter(
    (entry) =>
      (filter === 'all' || entry.source === filter) &&
      (!trimmed ||
        [entry.white, entry.black]
          .join(' ')
          .toLowerCase()
          .includes(trimmed)),
  );
}

export function resolveResumableGame(
  saved: readonly ImportedGame[],
  resume: { id: string; ply: number } | null,
) {
  const resumable = saved.find((entry) => entry.id === resume?.id);
  const canResume = Boolean(
    resume && (resumable || resume.id === 'openchess-demo'),
  );
  return { resumable, canResume };
}

export function SavedGameAccuracy({
  accuracy,
}: {
  accuracy: ImportedGame['accuracy'];
}) {
  if (!accuracy || (accuracy.white == null && accuracy.black == null)) {
    return null;
  }
  return (
    <span className="game-accuracy" aria-label="White and Black accuracy">
      {[accuracy.white, accuracy.black].map((score, i) => (
        <span key={i}>{score == null ? '—' : score.toFixed(1) + '%'}</span>
      ))}
    </span>
  );
}

export function SampleGamesItems({
  onOpen,
  onDemo,
  ariaLabelOnButton,
  hideCountFromAssistive,
}: {
  onOpen: (game: ImportedGame) => void;
  onDemo?: () => void;
  ariaLabelOnButton?: boolean;
  hideCountFromAssistive?: boolean;
}) {
  return (
    <>
      {onDemo && (
        <div className="game-line">
          <button
            type="button"
            aria-label={ariaLabelOnButton ? 'Scholar’s Mate' : undefined}
            onClick={onDemo}
          >
            <span className="sample-piece">
              <Piece type="k" color="w" />
            </span>
            <span className="players">
              <strong>Scholar’s Mate</strong>
              <small aria-hidden={hideCountFromAssistive || undefined}>
                4 moves
              </small>
            </span>
            <span
              className="game-chevron"
              aria-hidden={hideCountFromAssistive || undefined}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </span>
          </button>
        </div>
      )}
      {SAMPLE_GAMES.map(({ title, game, count, piece }) => (
        <div className="game-line" key={title}>
          <button
            type="button"
            aria-label={ariaLabelOnButton ? title : undefined}
            onClick={() => onOpen(game)}
          >
            <span className="sample-piece">
              <Piece type={piece} color="w" />
            </span>
            <span className="players">
              <strong>{title}</strong>
              <small aria-hidden={hideCountFromAssistive || undefined}>
                {count} moves
              </small>
            </span>
            <span
              className="game-chevron"
              aria-hidden={hideCountFromAssistive || undefined}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </span>
          </button>
        </div>
      ))}
    </>
  );
}
