import coachAvatar from '@/shared/coach/coach.svg';
import type { ImportedGame } from '@/shared/data';
import {
  DailyPuzzleCalendarIcon,
  OpeningsBookIcon,
  PlayBotsCharacterIcon,
  PuzzleTierBadge,
} from '@/shared/icons';
import { PuzzlesWoodlandScene } from './MobileHomeArt';
import type { TrainingProgress } from './TrainingProgress';
import styles from './MobileHomeHero.module.css';

export function MobileHomeHero({
  progress,
  resume,
  resumeGame,
  onPuzzles,
  onDailyPuzzle,
  onPlayBots,
  onReview,
  onOpenings,
}: {
  progress: TrainingProgress;
  resume: { id: string; ply: number } | null;
  resumeGame?: ImportedGame;
  onPuzzles: () => void;
  onDailyPuzzle: () => void;
  onPlayBots: () => void;
  onReview: () => void;
  onOpenings: () => void;
}) {
  const pct = Math.max(
    8,
    Math.min(100, Math.round((progress.levelProgress || 0) * 100)),
  );
  const reviewSubtitle =
    resume && resumeGame
      ? `${resumeGame.white} vs ${resumeGame.black}`
      : 'Leo · Coach';

  return (
    <section
      className={styles.rail}
      aria-label="Featured activities"
      data-home-carousel="true"
    >
      <button type="button" className={styles.puzzlesHero} onClick={onPuzzles}>
        <PuzzlesWoodlandScene className={styles.puzzlesArt} />
        <span className={styles.puzzlesTop}>
          <PuzzleTierBadge
            tierId={progress.tierId}
            level={progress.level}
            size={32}
            className={styles.tierBadge}
          />
          <strong className={styles.puzzlesTitle}>Puzzles</strong>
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

      <button type="button" className={styles.card} onClick={onDailyPuzzle}>
        <span className={styles.cardArt}>
          <DailyPuzzleCalendarIcon size={60} />
        </span>
        <strong className={styles.cardTitle}>Daily Puzzle</strong>
        <small className={styles.cardSub}>
          {progress.dailySolvedToday ? 'Solved today' : 'Today’s tactic'}
        </small>
      </button>

      <button type="button" className={styles.card} onClick={onPlayBots}>
        <span className={styles.cardArt}>
          <PlayBotsCharacterIcon size={60} />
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
            width={54}
            height={54}
            className={styles.coachAvatar}
          />
        </span>
        <strong className={styles.cardTitle}>Game Review</strong>
        <small className={styles.cardSub}>{reviewSubtitle}</small>
      </button>

      <button type="button" className={styles.card} onClick={onOpenings}>
        <span className={styles.cardArt}>
          <OpeningsBookIcon size={58} />
        </span>
        <strong className={styles.cardTitle}>Openings</strong>
        <small className={styles.cardSub}>ECO Explorer</small>
      </button>
    </section>
  );
}
