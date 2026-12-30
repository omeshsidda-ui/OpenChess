import { EndgamesKingCrownIcon, TrainDumbbellIcon } from '@/shared/icons';
import {
  COMING_SOON_FEATURES,
  type ComingSoonFeatureId,
} from '@/shared/lib/appCatalog';
import styles from './ComingSoonCard.module.css';

export function ComingSoonCard({
  featureId,
  variant = 'desktop',
  onPlayBots,
  onGameReview,
}: {
  featureId: ComingSoonFeatureId;
  variant?: 'desktop' | 'mobile';
  onPlayBots: () => void;
  onGameReview: () => void;
}) {
  const feature = COMING_SOON_FEATURES[featureId];
  const primaryIsBots = feature.primaryCta === 'play-bots';

  return (
    <section
      className={`${styles.card} ${variant === 'desktop' ? styles.desktop : styles.mobile}`}
      aria-labelledby="coming-soon-title"
    >
      <div className={styles.heroRow}>
        <span className={styles.heroIcon} aria-hidden="true">
          {featureId === 'train' ? (
            <TrainDumbbellIcon size={56} />
          ) : (
            <EndgamesKingCrownIcon size={56} />
          )}
        </span>
        <div className={styles.heroHead}>
          <span className={styles.badge}>Coming Soon</span>
          <h2 id="coming-soon-title">{feature.title}</h2>
        </div>
      </div>
      <p className={styles.subtitle}>{feature.subtitle}</p>
      <p className={styles.copy}>{feature.description}</p>

      <div className={styles.source}>
        <span>Planned open-source integration</span>
        <strong>{feature.sourceLabel}</strong>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={variant === 'desktop' ? 'desktop-primary' : styles.primary}
          onClick={primaryIsBots ? onPlayBots : onGameReview}
        >
          {primaryIsBots ? 'Play Bots' : 'Game Review'}
        </button>
        <button
          type="button"
          className={
            variant === 'desktop' ? 'desktop-secondary' : styles.secondary
          }
          onClick={primaryIsBots ? onGameReview : onPlayBots}
        >
          {primaryIsBots ? 'Game Review' : 'Play Bots'}
        </button>
      </div>
    </section>
  );
}
