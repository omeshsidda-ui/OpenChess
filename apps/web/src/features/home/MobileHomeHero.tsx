import { BotAvatar } from '@/features/bots/avatars/BotAvatar';
import coachAvatar from '@/shared/coach/coach.svg';
import type { ImportedGame } from '@/shared/data';
import {
  DailyPuzzleCalendarIcon,
  OpeningsBoardTargetIcon,
  PuzzlesWoodlandScene,
} from './MobileHomeArt';
import type { TrainingProgress } from './TrainingProgress';
import styles from './MobileHomeHero.module.css';

export function MobileHomeHero({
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
  const pct = Math.max(
    6,
    Math.min(100, Math.round((progress.levelProgress || 0) * 100)),
  );
  const reviewSubtitle =
    resume && resumeGame
      ? `${resumeGame.white} vs ${resumeGame.black}`
      : 'Leo · Free coach';

  return (
    <section
      className={styles.rail}
      aria-label="Featured activities"
      data-home-carousel="true"
    >
      <button type="button" className={styles.puzzlesHero} onClick={onPuzzles}>
        <PuzzlesWoodlandScene className={styles.puzzlesArt} />
        <span className={styles.puzzlesTop}>
          <span className={styles.tierBadge} aria-hidden="true">
            {progress.level}
          </span>
          <span className={styles.puzzlesHeading}>
            <strong>Puzzles</strong>
            <small>{progress.tier} Path</small>
          </span>
        </span>
        <span className={styles.puzzlesBottom}>
          <span className={styles.progressTrack} aria-hidden="true">
            <span
              className={styles.progressFill}
              style={{ width: `${pct}%` }}
            />
          </span>
          <span className={styles.solveBtn}>Solve!</span>
        </span>
      </button>

      <button type="button" className={styles.card} onClick={onPuzzles}>
        <span className={styles.cardArt}>
          <DailyPuzzleCalendarIcon size={54} />
        </span>
        <strong className={styles.cardTitle}>Daily Puzzle</strong>
        <small className={styles.cardSub}>
          {progress.dailySolvedToday ? 'Solved today' : 'Today’s tactic'}
        </small>
      </button>

      <button type="button" className={styles.card} onClick={onPlayBots}>
        <span className={styles.cardArt}>
          <BotAvatar botId="pip" className={styles.botAvatar} />
        </span>
        <strong className={styles.cardTitle}>Play Bots</strong>
        <small className={styles.cardSub}>Pip · 800</small>
      </button>

      <button type="button" className={styles.card} onClick={onReview}>
        <span className={styles.cardArt}>
          <img
            src={coachAvatar}
            alt=""
            aria-hidden="true"
            width={52}
            height={52}
            className={styles.coachAvatar}
          />
        </span>
        <strong className={styles.cardTitle}>
          {resume ? 'Continue' : 'Game Review'}
        </strong>
        <small className={styles.cardSub}>{reviewSubtitle}</small>
      </button>

      <button type="button" className={styles.card} onClick={onOpenings}>
        <span className={styles.cardArt}>
          <OpeningsBoardTargetIcon size={52} />
        </span>
        <strong className={styles.cardTitle}>Openings</strong>
        <small className={styles.cardSub}>ECO Explorer</small>
      </button>
    </section>
  );
}
