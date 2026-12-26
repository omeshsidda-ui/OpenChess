import {
  COMING_SOON_FEATURES,
  type ComingSoonFeatureId,
} from '@/shared/lib/appCatalog';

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
      className={`oc-coming-soon oc-coming-soon-${variant}`}
      aria-labelledby="coming-soon-title"
    >
      <span className="oc-coming-soon-badge">Coming Soon</span>

      <h2 id="coming-soon-title">{feature.title}</h2>
      <p className="oc-coming-soon-subtitle">{feature.subtitle}</p>
      <p className="oc-coming-soon-copy">{feature.description}</p>

      <div className="oc-coming-soon-source">
        <span>Planned open-source integration</span>
        <strong>{feature.sourceLabel}</strong>
      </div>

      <div className="oc-coming-soon-actions">
        <button
          type="button"
          className={
            variant === 'desktop'
              ? 'desktop-primary'
              : 'review-game oc-coming-soon-primary'
          }
          onClick={primaryIsBots ? onPlayBots : onGameReview}
        >
          {primaryIsBots ? 'Play Bots' : 'Game Review'}
        </button>
        <button
          type="button"
          className={
            variant === 'desktop'
              ? 'desktop-secondary'
              : 'oc-coming-soon-secondary'
          }
          onClick={primaryIsBots ? onGameReview : onPlayBots}
        >
          {primaryIsBots ? 'Game Review' : 'Play Bots'}
        </button>
      </div>
    </section>
  );
}
