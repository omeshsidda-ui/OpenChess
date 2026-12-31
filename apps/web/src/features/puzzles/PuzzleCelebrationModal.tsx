import { useId, useRef, type CSSProperties } from 'react';
import { Crown, Map, Sparkles, X } from 'lucide-react';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import { triggerHaptic } from '@/shared/lib/nativeMotion';
import type { PuzzleTier } from './puzzles';
import type { PuzzleCelebrationKind } from './puzzleSessionModel';
import { TierBadge } from './PuzzlePathScenery';
import styles from './PuzzleCelebrationModal.module.css';

export interface PuzzleCelebrationModalProps {
  open: boolean;
  kind: PuzzleCelebrationKind;
  tier: PuzzleTier;
  previousTier?: PuzzleTier | null;
  level: number;
  prestige: number;
  pointsEarned: number;
  totalPoints: number;
  targetRating: number;
  onClose: () => void;
  onViewRoadmap?: () => void;
}

const BURST_MOTES = [
  { dx: '-82px', dy: '-58px', rot: '-34deg', color: '#fad541', delay: '20ms' },
  { dx: '-44px', dy: '-86px', rot: '22deg', color: '#8bd658', delay: '40ms' },
  { dx: '0px', dy: '-96px', rot: '0deg', color: '#ffffff', delay: '10ms' },
  { dx: '46px', dy: '-84px', rot: '-26deg', color: '#7ad4f5', delay: '50ms' },
  { dx: '84px', dy: '-54px', rot: '38deg', color: '#fad541', delay: '30ms' },
  { dx: '92px', dy: '4px', rot: '52deg', color: '#ff8a9e', delay: '60ms' },
  { dx: '68px', dy: '56px', rot: '-42deg', color: '#8bd658', delay: '45ms' },
  { dx: '-70px', dy: '54px', rot: '40deg', color: '#7ad4f5', delay: '35ms' },
  { dx: '-90px', dy: '6px', rot: '-50deg', color: '#ffbe4f', delay: '55ms' },
  { dx: '18px', dy: '72px', rot: '18deg', color: '#ffffff', delay: '65ms' },
] as const;

export function PuzzleCelebrationModal({
  open,
  kind,
  tier,
  previousTier,
  level,
  prestige,
  pointsEarned,
  totalPoints,
  targetRating,
  onClose,
  onViewRoadmap,
}: PuzzleCelebrationModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const subtitleId = useId();
  const { requestClose } = useDialogMotion(dialogRef, open, onClose, 180);

  const kicker =
    kind === 'prestige'
      ? 'Full Path Mastered'
      : kind === 'tier'
        ? 'Tier Promotion'
        : 'Level Up';

  const title =
    kind === 'prestige'
      ? `Prestige ${prestige}!`
      : kind === 'tier'
        ? `${tier.name} Tier!`
        : `${tier.name} · Level ${level}`;

  const subtitle =
    kind === 'prestige'
      ? 'All 8 tactical tiers conquered. Your Prestige crest shines as a fresh climb begins.'
      : kind === 'tier'
        ? previousTier
          ? `Promoted from ${previousTier.name} to ${tier.name} · Target puzzles ~${targetRating} Elo.`
          : `Welcome to ${tier.name} Tier · Target puzzles ~${targetRating} Elo.`
        : `Your Knight advanced on the ${tier.name} path · Target puzzles ~${targetRating} Elo.`;

  return (
    <dialog
      ref={dialogRef}
      className={`puzzle-celebration-modal ${styles.dialog}`}
      data-kind={kind}
      data-tier={tier.id}
      style={
        {
          '--cel-accent': tier.accent,
          '--cel-light': tier.accentLight,
        } as CSSProperties
      }
      aria-labelledby={titleId}
      aria-describedby={subtitleId}
      onCancel={(event) => {
        event.preventDefault();
        triggerHaptic('light');
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          triggerHaptic('light');
          requestClose();
        }
      }}
    >
      <div className={styles.body}>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Close celebration"
          onClick={() => {
            triggerHaptic('light');
            requestClose();
          }}
        >
          <X size={20} strokeWidth={2.4} aria-hidden="true" />
        </button>

        {/* Intro (0-650ms) burst + seamless 2.4s low-power idle float/shimmer crest */}
        <div className={styles.stage} aria-hidden="true">
          <div className={styles.burstRing} />
          <div className={styles.sunburst} />
          <div className={styles.motesLayer}>
            {BURST_MOTES.map((mote, idx) => (
              <span
                key={idx}
                className={styles.mote}
                style={
                  {
                    '--mx': mote.dx,
                    '--my': mote.dy,
                    '--mrot': mote.rot,
                    '--mcol': mote.color,
                    '--mdelay': mote.delay,
                  } as CSSProperties
                }
              />
            ))}
          </div>
          <div className={styles.idleHalo} />
          <div className={styles.emblemIntro}>
            <div className={styles.emblemIdle}>
              <div className={styles.crestMedallion}>
                <TierBadge tier={tier} level={level} size="lg" />
                <span className={styles.sheen} />
              </div>
              {kind === 'prestige' && (
                <span className={styles.prestigeCrown}>
                  <Crown size={15} fill="currentColor" strokeWidth={2.2} />
                </span>
              )}
            </div>
          </div>
        </div>

        <div className={styles.copy}>
          <span className={styles.kicker}>
            <Sparkles size={13} aria-hidden="true" />
            {kicker}
          </span>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <p id={subtitleId} className={styles.subtitle}>
            {subtitle}
          </p>
        </div>

        <div className={styles.metrics} aria-label="Milestone summary">
          <div className={styles.metricTile}>
            <span>Earned</span>
            <strong className={styles.metricGain}>+{pointsEarned} XP</strong>
          </div>
          <div className={styles.metricTile}>
            <span>Total XP</span>
            <strong>{totalPoints.toLocaleString()}</strong>
          </div>
          <div className={styles.metricTile}>
            <span>Target</span>
            <strong>~{targetRating}</strong>
          </div>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => {
              triggerHaptic('light');
              requestClose();
            }}
          >
            Continue
          </button>
          {onViewRoadmap && (
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => {
                triggerHaptic('light');
                requestClose(onViewRoadmap);
              }}
            >
              <Map size={16} aria-hidden="true" />
              <span>View 8-Tier Roadmap</span>
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
