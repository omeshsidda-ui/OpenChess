import { ArrowUp, Equal, Flame, Medal, Minus, Plus } from 'lucide-react';
import type { PerfStats } from '@/features/play-online/lichessStats';
import { formatHighlightDate, type AvgOpponentStats } from './statsModel';
import styles from './StatsHighlightsList.module.css';

function GamesCheckerMini() {
  return (
    <span className={`${styles.badge} ${styles.badgeGames}`} aria-hidden="true">
      <svg viewBox="0 0 12 12" width="11" height="11">
        <rect x="0" y="0" width="6" height="6" fill="currentColor" />
        <rect x="6" y="6" width="6" height="6" fill="currentColor" />
      </svg>
    </span>
  );
}

export function StatsHighlightsList({
  perfStats,
  fallbackPeak,
  localAvgOpponent,
  localSampleNote,
}: {
  perfStats?: PerfStats | null;
  fallbackPeak?: number;
  localAvgOpponent: AvgOpponentStats;
  localSampleNote?: string;
}) {
  const peak = perfStats?.peak ?? fallbackPeak;
  const peakDate = formatHighlightDate(perfStats?.peakAt);
  const bestWin = perfStats?.bestWin;
  const bestStreak = perfStats?.bestWinStreak;
  const allOpp = perfStats?.avgOpponent ?? localAvgOpponent.all;

  const hasHighlights =
    (peak !== undefined && peak > 0) ||
    bestWin !== undefined ||
    (bestStreak !== undefined && bestStreak > 0);

  return (
    <div className={styles.stack}>
      {hasHighlights && (
        <section className={styles.card} aria-label="Highlights">
          <h3 className={styles.cardTitle}>Highlights</h3>
          <div className={styles.rows}>
            {peak !== undefined && peak > 0 && (
              <div className={styles.row}>
                <span className={styles.lead}>
                  <ArrowUp
                    size={18}
                    className={styles.plainIcon}
                    aria-hidden="true"
                  />
                  <span className={styles.rowText}>
                    <strong>Highest Rating</strong>
                    {peakDate && <small>{peakDate}</small>}
                  </span>
                </span>
                <strong className={styles.rowValue}>
                  {peak.toLocaleString()}
                </strong>
              </div>
            )}

            {bestWin && (
              <div className={styles.row}>
                <span className={styles.lead}>
                  <Medal
                    size={18}
                    className={styles.plainIcon}
                    aria-hidden="true"
                  />
                  <span className={styles.rowText}>
                    <strong>Best Win</strong>
                    <small>{bestWin.opponent}</small>
                  </span>
                </span>
                <strong className={styles.rowValue}>
                  {bestWin.opponentRating.toLocaleString()}
                </strong>
              </div>
            )}

            {bestStreak !== undefined && bestStreak > 0 && (
              <div className={styles.row}>
                <span className={styles.lead}>
                  <Flame
                    size={18}
                    className={styles.plainIcon}
                    aria-hidden="true"
                  />
                  <span className={styles.rowText}>
                    <strong>Best Win Streak</strong>
                  </span>
                </span>
                <strong className={styles.rowValue}>{bestStreak}</strong>
              </div>
            )}
          </div>
        </section>
      )}

      <section className={styles.card} aria-label="Average Opponent Rating">
        <div className={styles.cardHead}>
          <h3 className={styles.cardTitle}>Average Opponent Rating</h3>
          {localSampleNote && (
            <small className={styles.note}>{localSampleNote}</small>
          )}
        </div>
        <div className={styles.rows}>
          <div className={styles.row}>
            <span className={styles.lead}>
              <GamesCheckerMini />
              <span className={styles.rowText}>
                <strong>All Games</strong>
              </span>
            </span>
            <strong className={styles.rowValue}>
              {allOpp !== null ? allOpp.toLocaleString() : '—'}
            </strong>
          </div>

          <div className={styles.row}>
            <span className={styles.lead}>
              <span
                className={`${styles.badge} ${styles.badgeWin}`}
                aria-hidden="true"
              >
                <Plus size={12} strokeWidth={3.4} />
              </span>
              <span className={styles.rowText}>
                <strong>When you win</strong>
              </span>
            </span>
            <strong className={styles.rowValue}>
              {localAvgOpponent.win !== null
                ? localAvgOpponent.win.toLocaleString()
                : '—'}
            </strong>
          </div>

          <div className={styles.row}>
            <span className={styles.lead}>
              <span
                className={`${styles.badge} ${styles.badgeDraw}`}
                aria-hidden="true"
              >
                <Equal size={12} strokeWidth={3.2} />
              </span>
              <span className={styles.rowText}>
                <strong>When you draw</strong>
              </span>
            </span>
            <strong className={styles.rowValue}>
              {localAvgOpponent.draw !== null
                ? localAvgOpponent.draw.toLocaleString()
                : '—'}
            </strong>
          </div>

          <div className={styles.row}>
            <span className={styles.lead}>
              <span
                className={`${styles.badge} ${styles.badgeLoss}`}
                aria-hidden="true"
              >
                <Minus size={12} strokeWidth={3.4} />
              </span>
              <span className={styles.rowText}>
                <strong>When you lose</strong>
              </span>
            </span>
            <strong className={styles.rowValue}>
              {localAvgOpponent.loss !== null
                ? localAvgOpponent.loss.toLocaleString()
                : '—'}
            </strong>
          </div>
        </div>
      </section>
    </div>
  );
}
