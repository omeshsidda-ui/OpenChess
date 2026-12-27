import { ArrowLeft } from 'lucide-react';
import { ComingSoonCard } from '@/shared/components/ComingSoonCard';
import type { ComingSoonFeatureId } from './navConfig';
import '@/shared/styles/library-shared.css';

export function DesktopComingSoonView({
  featureId,
  onBack,
  onPlayBots,
  onGameReview,
}: {
  featureId: ComingSoonFeatureId;
  onBack: () => void;
  onPlayBots: () => void;
  onGameReview: () => void;
}) {
  return (
    <main className="desktop-library desktop-coming-soon-page">
      <div className="desktop-coming-soon-header">
        <button type="button" className="desktop-secondary" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back
        </button>
      </div>
      <ComingSoonCard
        featureId={featureId}
        variant="desktop"
        onPlayBots={onPlayBots}
        onGameReview={onGameReview}
      />
    </main>
  );
}
