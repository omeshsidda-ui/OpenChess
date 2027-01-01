import { Equal, Minus, Plus } from 'lucide-react';
import type { OutcomeStats } from './statsModel';
import styles from './OutcomeBreakdownGrid.module.css';

function GamesCheckerBadge() {
  return (
    <span className={`${styles.badge} ${styles.badgeGames}`} aria-hidden="true">
      <svg viewBox="0 0 12 12" width="10" height="10">
        <rect x="0" y="0" width="6" height="6" fill="currentColor" />
        <rect x="6" y="6" width="6" height="6" fill="currentColor" />
      </svg>
    </span>
  );
}

export function OutcomeBreakdownGrid({
  outcomes,
  layout = 'grid',
  gamesLabel = 'Games',
}: {
  outcomes: OutcomeStats;
  layout?: 'grid' | 'row';
  gamesLabel?: string;
}) {
  return (
    <dl
      className={`${styles.container} ${layout === 'row' ? styles.row : styles.grid}`}
    >
      <div className={styles.cell}>
        <dd className={styles.value}>{outcomes.games.toLocaleString()}</dd>
        <dt className={styles.meta}>
          <GamesCheckerBadge />
          <span className={styles.label}>{gamesLabel}</span>
        </dt>
      </div>

      <div className={styles.cell}>
        <dd className={styles.value}>{outcomes.wins.toLocaleString()}</dd>
        <dt className={styles.meta}>
          <span
            className={`${styles.badge} ${styles.badgeWin}`}
            aria-hidden="true"
          >
            <Plus size={11} strokeWidth={3.4} />
          </span>
          <span className={styles.label}>Wins</span>
          <span className={styles.pct}>{outcomes.winPct}</span>
        </dt>
      </div>

      <div className={styles.cell}>
        <dd className={styles.value}>{outcomes.draws.toLocaleString()}</dd>
        <dt className={styles.meta}>
          <span
            className={`${styles.badge} ${styles.badgeDraw}`}
            aria-hidden="true"
          >
            <Equal size={11} strokeWidth={3.2} />
          </span>
          <span className={styles.label}>Draws</span>
          <span className={styles.pct}>{outcomes.drawPct}</span>
        </dt>
      </div>

      <div className={styles.cell}>
        <dd className={styles.value}>{outcomes.losses.toLocaleString()}</dd>
        <dt className={styles.meta}>
          <span
            className={`${styles.badge} ${styles.badgeLoss}`}
            aria-hidden="true"
          >
            <Minus size={11} strokeWidth={3.4} />
          </span>
          <span className={styles.label}>Losses</span>
          <span className={styles.pct}>{outcomes.lossPct}</span>
        </dt>
      </div>
    </dl>
  );
}
