import { useEffect, useId, useMemo, useRef, type CSSProperties } from 'react';
import { Check, Crown, Lock, X } from 'lucide-react';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import { prefersReducedMotion, triggerHaptic } from '@/shared/lib/nativeMotion';
import { PUZZLE_TIERS, type PuzzlePathProgress } from './puzzles';
import { TierBadge } from './PuzzlePathScenery';
import styles from './PuzzleTierRoadmapSheet.module.css';

export interface PuzzleTierRoadmapSheetProps {
  open: boolean;
  progress: PuzzlePathProgress;
  onClose: () => void;
}

export function PuzzleTierRoadmapSheet({
  open,
  progress,
  onClose,
}: PuzzleTierRoadmapSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const currentRowRef = useRef<HTMLLIElement>(null);
  const titleId = useId();
  const { requestClose } = useDialogMotion(dialogRef, open, onClose, 220);

  const tierMilestones = useMemo(() => {
    let cumulative = 0;
    return PUZZLE_TIERS.map((tier, index) => {
      const startPoints = cumulative;
      const span = tier.levels * tier.pointsPerLevel;
      cumulative += span;
      return {
        tier,
        index,
        startPoints,
        endPoints: cumulative,
        span,
      };
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const row = currentRowRef.current;
    if (!row || typeof row.scrollIntoView !== 'function') return;
    const id = requestAnimationFrame(() => {
      row.scrollIntoView({
        block: 'nearest',
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    });
    return () => cancelAnimationFrame(id);
  }, [open, progress.tierIndex]);

  const totalCyclePoints =
    tierMilestones[tierMilestones.length - 1]?.endPoints ?? 0;

  return (
    <dialog
      ref={dialogRef}
      className={`mobile-sheet ${styles.sheet}`}
      aria-labelledby={titleId}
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
      <div
        className={`mobile-sheet-handle ${styles.handle}`}
        aria-hidden="true"
      />

      <header className={`mobile-sheet-header ${styles.header}`}>
        <div className={styles.titleBlock}>
          <h2 id={titleId}>Puzzle Tiers</h2>
          <p className={styles.headerSub}>
            {progress.prestige > 0
              ? `Prestige ${progress.prestige} · ${progress.totalPoints.toLocaleString()} XP`
              : `${PUZZLE_TIERS.length} Tiers · ${progress.totalPoints.toLocaleString()} XP`}
          </p>
        </div>
        <button
          type="button"
          className="mobile-sheet-close"
          aria-label="Close tier roadmap"
          onClick={() => {
            triggerHaptic('light');
            requestClose();
          }}
        >
          <X size={20} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </header>

      <ol className={styles.list} aria-label="All 8 puzzle tiers">
        {tierMilestones.map(({ tier, index, startPoints, span }) => {
          const isCompleted = index < progress.tierIndex;
          const isCurrent = index === progress.tierIndex;
          const isLocked = index > progress.tierIndex;
          const badgeLevel = isCurrent
            ? progress.level
            : isCompleted
              ? tier.levels
              : 1;
          const tierFillPct = isCompleted
            ? 100
            : isCurrent
              ? Math.max(
                  5,
                  Math.min(
                    100,
                    Math.round(
                      (((progress.level - 1) * tier.pointsPerLevel +
                        progress.levelPoints) /
                        span) *
                        100,
                    ),
                  ),
                )
              : 0;

          return (
            <li
              key={tier.id}
              ref={isCurrent ? currentRowRef : undefined}
              className={`${styles.row}${isCurrent ? ` ${styles.rowCurrent}` : ''}${isCompleted ? ` ${styles.rowCompleted}` : ''}${isLocked ? ` ${styles.rowLocked}` : ''}`}
              data-tier-row={tier.id}
              data-tier-state={
                isCurrent ? 'current' : isCompleted ? 'completed' : 'locked'
              }
              aria-current={isCurrent ? 'step' : undefined}
              style={
                {
                  '--row-accent': tier.accent,
                  '--row-light': tier.accentLight,
                } as CSSProperties
              }
            >
              <div className={styles.badgeCol}>
                <TierBadge tier={tier} level={badgeLevel} size="md" />
              </div>

              <div className={styles.infoCol}>
                <div className={styles.rowTop}>
                  <strong className={styles.tierName}>{tier.name}</strong>
                  <span className={styles.ratingRange}>
                    {tier.targetRatingMin}–{tier.targetRatingMax} Elo
                  </span>
                </div>

                <div className={styles.rowMeta}>
                  {isCurrent ? (
                    <span>
                      Level {progress.level}/{tier.levels} ·{' '}
                      {progress.levelPoints}/{progress.levelPointsRequired} XP
                    </span>
                  ) : isCompleted ? (
                    <span>All {tier.levels} levels cleared</span>
                  ) : (
                    <span>
                      {tier.levels} levels · unlocks at{' '}
                      {(
                        progress.prestige * totalCyclePoints +
                        startPoints
                      ).toLocaleString()}{' '}
                      XP
                    </span>
                  )}
                </div>

                <div className={styles.progressTrack} aria-hidden="true">
                  <div
                    className={styles.progressFill}
                    style={{ width: `${tierFillPct}%` }}
                  />
                </div>
              </div>

              <div className={styles.statusCol} aria-hidden="true">
                {isCompleted ? (
                  <span className={styles.statusDone}>
                    <Check size={14} strokeWidth={3} />
                  </span>
                ) : isCurrent ? (
                  <span className={styles.statusNow}>Now</span>
                ) : (
                  <span className={styles.statusLocked}>
                    <Lock size={14} strokeWidth={2.2} />
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <div className={styles.prestigeCard} data-testid="prestige-roadmap-card">
        <span className={styles.prestigeIcon} aria-hidden="true">
          <Crown size={18} strokeWidth={2.2} />
        </span>
        <div className={styles.prestigeCopy}>
          <strong>
            {progress.prestige > 0
              ? `Prestige ${progress.prestige} Active`
              : 'Prestige Mastery'}
          </strong>
          <p>
            Clear Legend Level 20 ({totalCyclePoints.toLocaleString()} XP per
            cycle) to earn a Prestige crest and climb all 8 tiers again.
          </p>
        </div>
      </div>
    </dialog>
  );
}
