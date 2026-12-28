import { BotAvatar } from '@/features/bots/avatars/BotAvatar';
import coachAvatar from '@/shared/coach/coach.svg';
import type { ImportedGame } from '@/shared/data';
import { OpeningsBoardTargetIcon, PuzzlePiece3DIcon } from './MobileHomeArt';
import type { TrainingProgress } from './TrainingProgress';
import styles from './MobileHomeSignedOut.module.css';

export function MobileHomeSignedOut({
  progress,
  resume,
  resumeGame,
  onPuzzles,
  onPlayBots,
  onReview,
  onOpenings,
}: {
  progress: TrainingProgress;
  resume: { id: string; ply: number } | null;
  resumeGame?: ImportedGame;
  onPuzzles: () => void;
  onPlayBots: () => void;
  onReview: () => void;
  onOpenings: () => void;
}) {
  const puzzleSubtitle =
    progress.xp > 0
      ? `${progress.tier} · Lv ${progress.level}`
      : 'Play to Solve';
  const reviewSubtitle =
    resume && resumeGame
      ? `${resumeGame.white} vs ${resumeGame.black}`
      : 'Free local coach';

  return (
    <section className={styles.grid} aria-label="Quick start modes">
      <button type="button" className={styles.tile} onClick={onPuzzles}>
        <span className={styles.art}>
          <PuzzlePiece3DIcon size={64} />
        </span>
        <strong className={styles.title}>Puzzles</strong>
        <small className={styles.subtitle}>{puzzleSubtitle}</small>
      </button>

      <button type="button" className={styles.tile} onClick={onPlayBots}>
        <span className={styles.art}>
          <BotAvatar botId="pip" className={styles.botPortrait} />
        </span>
        <strong className={styles.title}>Play Bots</strong>
        <small className={styles.subtitle}>Pip · 800</small>
      </button>

      <button type="button" className={styles.tile} onClick={onReview}>
        <span className={styles.art}>
          <img
            src={coachAvatar}
            alt=""
            aria-hidden="true"
            width={62}
            height={62}
            className={styles.coachPortrait}
          />
        </span>
        <strong className={styles.title}>Game Review</strong>
        <small className={styles.subtitle}>{reviewSubtitle}</small>
      </button>

      <button type="button" className={styles.tile} onClick={onOpenings}>
        <span className={styles.art}>
          <OpeningsBoardTargetIcon size={60} />
        </span>
        <strong className={styles.title}>Openings</strong>
        <small className={styles.subtitle}>ECO Explorer</small>
      </button>
    </section>
  );
}
