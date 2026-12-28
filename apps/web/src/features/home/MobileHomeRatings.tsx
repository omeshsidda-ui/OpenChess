import type { LichessPerf } from '@/features/play-online/lichess';
import type { LichessAccountControl } from '@/features/play-online/LichessAccountUI';
import type { StatsPerf } from '@/features/play-online/lichessStats';
import { RatingCategoryIcon, type RatingIconKind } from '@/shared/icons';
import styles from './MobileHomeRatings.module.css';

type RatingTileDef = {
  key: 'rapid' | 'bullet' | 'blitz' | 'correspondence' | 'classical' | 'puzzle';
  label: string;
  statsPerf?: StatsPerf;
  icon: RatingIconKind;
};

const RATING_TILES: readonly RatingTileDef[] = [
  { key: 'rapid', label: 'Rapid', statsPerf: 'rapid', icon: 'rapid' },
  { key: 'bullet', label: 'Bullet', statsPerf: 'bullet', icon: 'bullet' },
  { key: 'blitz', label: 'Blitz', statsPerf: 'blitz', icon: 'blitz' },
  {
    key: 'correspondence',
    label: 'Daily',
    statsPerf: 'correspondence',
    icon: 'correspondence',
  },
  {
    key: 'classical',
    label: 'Classical',
    statsPerf: 'classical',
    icon: 'classical',
  },
  { key: 'puzzle', label: 'Puzzles', statsPerf: 'puzzle', icon: 'puzzle' },
];

export function formatRatingTileDisplay(
  perf: LichessPerf | undefined,
  label: string,
): { primary: string; secondary: string; played: boolean } {
  const hasGames =
    perf !== undefined &&
    typeof perf.rating === 'number' &&
    typeof perf.games === 'number' &&
    perf.games > 0;
  if (!hasGames) {
    return { primary: label, secondary: '–', played: false };
  }
  return {
    primary: `${perf.rating}${perf.prov ? '?' : ''}`,
    secondary: label,
    played: true,
  };
}

function formatProg(
  prog: number | undefined,
  played: boolean,
): { text: string; tone: 'pos' | 'neg' } | null {
  if (!played || !prog) return null;
  return {
    text: prog > 0 ? `+${prog}` : String(prog),
    tone: prog > 0 ? 'pos' : 'neg',
  };
}

export function MobileHomeRatings({
  account,
  onStats,
}: {
  account: LichessAccountControl;
  onStats: (perf?: StatsPerf) => void;
}) {
  if (account.status !== 'signed_in' || !account.profile) return null;
  const { ratings } = account;

  return (
    <section
      className={`mobile-lichess-home ${styles.section}`}
      aria-label="Lichess player stats"
    >
      <div className={styles.head}>
        <h2 className={styles.heading}>Ratings</h2>
        <button
          type="button"
          className={styles.viewAll}
          onClick={() => onStats()}
        >
          View All
        </button>
      </div>

      <div
        className={styles.rail}
        aria-label="Ratings"
        data-home-carousel="true"
      >
        {RATING_TILES.map(({ key, label, statsPerf, icon }) => {
          const perf = ratings?.[key];
          const display = formatRatingTileDisplay(perf, label);
          const prog = formatProg(perf?.prog, display.played);
          return (
            <button
              key={key}
              type="button"
              className={`mobile-lichess-rating-card ${styles.tile}`}
              data-perf={key}
              onClick={() => onStats(statsPerf)}
            >
              {prog && (
                <em
                  className={
                    prog.tone === 'pos' ? styles.progPos : styles.progNeg
                  }
                >
                  {prog.text}
                </em>
              )}
              <span className={styles.icon} aria-hidden="true">
                <RatingCategoryIcon kind={icon} size={28} />
              </span>
              <strong className={styles.rating}>{display.primary}</strong>
              <span className={styles.label}>{display.secondary}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
