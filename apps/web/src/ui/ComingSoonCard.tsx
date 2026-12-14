import { ArrowRight, Bot, ChartNoAxesCombined, Sparkles } from 'lucide-react';
import {
  COMING_SOON_FEATURES,
  type ComingSoonFeatureId,
} from './navConfig';

export function ComingSoonCard({
  featureId,
  variant = 'desktop',
  onPlayBots,
  onGameReview,
  onSelectFeature,
}: {
  featureId: ComingSoonFeatureId;
  variant?: 'desktop' | 'mobile';
  onPlayBots: () => void;
  onGameReview: () => void;
  onSelectFeature?: (id: ComingSoonFeatureId) => void;
}) {
  const feature = COMING_SOON_FEATURES[featureId];
  const Icon = feature.Icon;
  const primaryIsBots = feature.primaryCta === 'play-bots';

  return (
    <section
      className={`oc-coming-soon oc-coming-soon-${variant}`}
      aria-labelledby="coming-soon-title"
    >
      <div className="oc-coming-soon-top">
        <span className="oc-coming-soon-icon" aria-hidden="true">
          <Icon size={26} />
        </span>
        <span className="oc-coming-soon-badge">
          <Sparkles size={13} aria-hidden="true" />
          Coming Soon
        </span>
      </div>

      <h2 id="coming-soon-title">{feature.title}</h2>
      <p className="oc-coming-soon-subtitle">{feature.subtitle}</p>
      <p className="oc-coming-soon-copy">{feature.description}</p>

      <div className="oc-coming-soon-source">
        <span>Planned open-source integration</span>
        <strong>{feature.sourceLabel}</strong>
      </div>

      {featureId === 'puzzles' && onSelectFeature && (
        <button
          type="button"
          className="oc-coming-soon-link"
          onClick={() => onSelectFeature('daily-puzzle')}
        >
          <span>Preview Daily Puzzle slot</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      )}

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
          {primaryIsBots ? (
            <Bot size={18} aria-hidden="true" />
          ) : (
            <ChartNoAxesCombined size={18} aria-hidden="true" />
          )}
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
          {primaryIsBots ? (
            <ChartNoAxesCombined size={17} aria-hidden="true" />
          ) : (
            <Bot size={17} aria-hidden="true" />
          )}
          {primaryIsBots ? 'Game Review' : 'Play Bots'}
        </button>
      </div>
    </section>
  );
}
