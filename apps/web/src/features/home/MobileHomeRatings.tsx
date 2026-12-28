import type { LichessPerf } from '@/features/play-online/lichess';
import type { LichessAccountControl } from '@/features/play-online/LichessAccountUI';
import type { StatsPerf } from '@/features/play-online/lichessStats';
import { RatingCategoryIcon, type RatingIconKind } from './MobileHomeArt';
import styles from './MobileHomeRatings.module.css';

type RatingTileDef = {
  key: 'rapid' | 'bullet' | 'blitz' | 'correspondence' | 'classical' | 'puzzle';
  label: string;
  statsPerf?: StatsPerf;
  icon: RatingIconKind;
};

const RATING_TILES: readonly RatingTileDef[] = [
  { key: 'rapid', label: 'Rapid', statsPerf: 'rapid', icon: 'rapid' },
  { key: 'bullet', label: 'Bullet', icon: 'bullet' },
  { key: 'blitz', label: 'Blitz', statsPerf: 'blitz', icon: 'blitz' },
  { key: 'correspondence', label: 'Daily', icon: 'correspondence' },
  {
    key: 'classical',
    label: 'Classical',
    statsPerf: 'classical',
    icon: 'classical',
  },
  { key: 'puzzle', label: 'Puzzles', statsPerf: 'puzzle', icon: 'puzzle' },
];

function formatRating(perf: LichessPerf | undefined): string {
  if (!perf || typeof perf.rating !== 'number') return '—';
  return `${perf.rating}${perf.prov ? '?' : ''}`;
}

function formatProg(
  prog: number | undefined,
): { text: string; tone: 'pos' | 'neg' } | null {
  if (!prog) return null;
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
  const { profile, ratings, stats } = account;

  return (
    <section
      className={`mobile-lichess-home ${styles.section}`}
      aria-label="Lichess player stats"
    >
      <div className={styles.head}>
        <div className={styles.headLeft}>
          <h2 className={styles.heading}>Ratings</h2>
          <button
            type="button"
            className={styles.profilePill}
            onClick={() => onStats()}
          >
            @{profile.username}
          </button>
          {stats && (
            <span className={styles.wdl} aria-label="Win draw loss record">
              <b>{stats.win}W</b>·{stats.draw}D·<em>{stats.loss}L</em>
            </span>
          )}
        </div>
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
          const prog = formatProg(perf?.prog);
          const ratingText = formatRating(perf);
          return (
            <button
              key={key}
              type="button"
              className={`mobile-lichess-rating-card ${styles.tile}`}
              data-perf={key}
              onClick={() => onStats(statsPerf)}
            >
              <span className={styles.icon} aria-hidden="true">
                <RatingCategoryIcon kind={icon} size={26} />
              </span>
              <span className={styles.valueRow}>
                <strong className={styles.rating}>{ratingText}</strong>
                {prog && (
                  <em
                    className={
                      prog.tone === 'pos' ? styles.progPos : styles.progNeg
                    }
                  >
                    {prog.text}
                  </em>
                )}
              </span>
              <span className={styles.label}>{label}</span>
            </button>
          );
        })}

        <button
          type="button"
          className={`mobile-lichess-rating-card ${styles.tile}`}
          onClick={() => onStats()}
        >
          <span className={styles.icon} aria-hidden="true">
            <RatingCategoryIcon kind="all-stats" size={26} />
          </span>
          <strong className={styles.allStatsTitle}>All Stats</strong>
          <span className={styles.label}>Charts</span>
        </button>
      </div>
    </section>
  );
}
