import { useId, useMemo, useRef } from 'react';
import {
  Crown,
  ExternalLink,
  History,
  Plus,
  RotateCcw,
  Star,
  X,
} from 'lucide-react';
import { CoachAvatar } from '@/shared/coach/Coach';
import { BotAvatar } from '@/shared/icons/bots/BotAvatar';
import { PlayerAvatar } from '@/shared/icons';
import { triggerHaptic } from '@/shared/lib/nativeMotion';
import { useDialogMotion } from './useDialogMotion';
import {
  computeGameOverStats,
  useGameOverOpening,
  type GameOverTone,
} from './gameOverSummary';
import styles from './MobileGameOverModal.module.css';

export type GameOverAvatar =
  { kind: 'player' } | { kind: 'bot'; botId: string };

export interface GameOverParticipant {
  name: string;
  rating?: string | number;
  avatar: GameOverAvatar;
}

export interface GameOverPrimaryAction {
  label: string;
  icon?: 'review' | 'rematch' | 'new';
  onClick: () => void;
}

export type GameOverSecondaryAction =
  | {
      kind?: 'button';
      label: string;
      icon?: 'rematch' | 'new';
      onClick: () => void;
    }
  | {
      kind: 'link';
      label: string;
      href: string;
    };

export interface MobileGameOverModalProps {
  open: boolean;
  onDismiss: () => void;
  dialogClassName?: string;
  title: string;
  subtitle: string;
  tone: GameOverTone;
  white: GameOverParticipant;
  black: GameOverParticipant;
  winner: 'w' | 'b' | null;
  score: string;
  initialFen?: string;
  currentFen: string;
  moveFens?: readonly string[];
  movesCount: number;
  timeControlLabel?: string;
  coachMessage: string;
  saveError?: boolean;
  primaryAction: GameOverPrimaryAction;
  secondaryActions: readonly GameOverSecondaryAction[];
  historyAction?: {
    label: string;
    onClick: () => void;
  };
}

function formatDisplayScore(score: string): string {
  if (score === '1-0') return '1 - 0';
  if (score === '0-1') return '0 - 1';
  if (score === '1/2-1/2') return '½ - ½';
  return score;
}

function scoreAriaLabel(score: string): string {
  if (score === '1-0') return 'Score 1 to 0, White wins';
  if (score === '0-1') return 'Score 0 to 1, Black wins';
  if (score === '1/2-1/2') return 'Score half to half, Draw';
  return `Score ${score}`;
}

function PrimaryIcon({ kind }: { kind: GameOverPrimaryAction['icon'] }) {
  if (kind === 'rematch') return <RotateCcw size={18} aria-hidden="true" />;
  if (kind === 'new') return <Plus size={18} aria-hidden="true" />;
  return (
    <span className={styles.primaryStar} aria-hidden="true">
      <Star size={14} fill="currentColor" strokeWidth={2.2} />
    </span>
  );
}

function SecondaryIcon({ kind }: { kind?: 'rematch' | 'new' }) {
  if (kind === 'rematch') return <RotateCcw size={16} aria-hidden="true" />;
  if (kind === 'new') return <Plus size={16} aria-hidden="true" />;
  return null;
}

function ParticipantCard({
  participant,
  side,
  state,
}: {
  participant: GameOverParticipant;
  side: 'w' | 'b';
  state: 'winner' | 'loser' | 'draw';
}) {
  const isWinner = state === 'winner';
  const isLoser = state === 'loser';
  return (
    <div
      className={`${styles.playerCard} ${isWinner ? styles.playerWinner : ''} ${isLoser ? styles.playerLoser : ''}`}
      data-side={side}
      data-outcome-state={state}
    >
      <div className={styles.avatarWrap}>
        {isWinner && <span className={styles.winnerPulse} aria-hidden="true" />}
        <span
          className={`${styles.avatarFrame} ${side === 'w' ? styles.sideWhite : styles.sideBlack}`}
          aria-hidden="true"
        >
          {participant.avatar.kind === 'bot' ? (
            <BotAvatar
              botId={participant.avatar.botId}
              name={participant.name}
              className={styles.botAvatarImg}
            />
          ) : (
            <PlayerAvatar
              size={52}
              radius={10}
              framed={false}
              className={styles.playerAvatarImg}
            />
          )}
        </span>
        {isWinner && (
          <span className={styles.winnerCrown} aria-hidden="true">
            <Crown size={12} fill="currentColor" strokeWidth={2.2} />
          </span>
        )}
      </div>
      <div className={styles.playerMeta}>
        <span className={styles.playerNameRow}>
          <span
            className={`${styles.sidePip} ${side === 'w' ? styles.sidePipWhite : styles.sidePipBlack}`}
            aria-hidden="true"
          />
          <strong className={styles.playerName} title={participant.name}>
            {participant.name}
          </strong>
        </span>
        {participant.rating !== undefined && participant.rating !== '' && (
          <span className={styles.playerRating}>{participant.rating}</span>
        )}
      </div>
    </div>
  );
}

export function MobileGameOverModal({
  open,
  onDismiss,
  dialogClassName,
  title,
  subtitle,
  tone,
  white,
  black,
  winner,
  score,
  initialFen,
  currentFen,
  moveFens,
  movesCount,
  timeControlLabel,
  coachMessage,
  saveError,
  primaryAction,
  secondaryActions,
  historyAction,
}: MobileGameOverModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const subtitleId = useId();

  const { requestClose } = useDialogMotion(dialogRef, open, onDismiss, 160);
  const openingName = useGameOverOpening(open, initialFen, moveFens);

  const stats = useMemo(
    () =>
      computeGameOverStats({
        initialFen,
        currentFen,
        movesCount,
        timeControlLabel,
        openingName,
      }),
    [initialFen, currentFen, movesCount, timeControlLabel, openingName],
  );

  const whiteState =
    winner === 'w' ? 'winner' : winner === 'b' ? 'loser' : 'draw';
  const blackState =
    winner === 'b' ? 'winner' : winner === 'w' ? 'loser' : 'draw';

  const classes = ['mobile-game-over-modal', styles.dialog, dialogClassName]
    .filter(Boolean)
    .join(' ');

  return (
    <dialog
      ref={dialogRef}
      className={classes}
      data-tone={tone}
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
          aria-label="Close game result"
          onClick={() => {
            triggerHaptic('light');
            requestClose();
          }}
        >
          <X size={20} strokeWidth={2.4} aria-hidden="true" />
        </button>

        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <p id={subtitleId} className={styles.subtitle}>
            {subtitle}
          </p>
          {saveError && (
            <small className={styles.saveError} role="alert">
              Could not save this game to history.
            </small>
          )}
        </header>

        <section className={styles.matchup} aria-label="Match result">
          <ParticipantCard participant={white} side="w" state={whiteState} />
          <div className={styles.scoreColumn}>
            <span
              className={styles.scorePill}
              aria-label={scoreAriaLabel(score)}
            >
              {formatDisplayScore(score)}
            </span>
          </div>
          <ParticipantCard participant={black} side="b" state={blackState} />
        </section>

        <section className={styles.statsGrid} aria-label="Quick game summary">
          {stats.map((tile) => (
            <div key={tile.id} className={styles.statTile}>
              <span className={styles.statLabel}>{tile.label}</span>
              <strong className={styles.statValue} title={tile.value}>
                {tile.value}
              </strong>
            </div>
          ))}
        </section>

        {secondaryActions.length > 0 && (
          <div
            className={`${styles.secondaryRow} ${secondaryActions.length === 1 ? styles.secondarySingle : ''}`}
          >
            {secondaryActions.map((action) =>
              action.kind === 'link' ? (
                <a
                  key={action.label}
                  className={styles.secondaryBtn}
                  href={action.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>{action.label}</span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              ) : (
                <button
                  key={action.label}
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => {
                    triggerHaptic('light');
                    action.onClick();
                  }}
                >
                  <SecondaryIcon kind={action.icon} />
                  <span>{action.label}</span>
                </button>
              ),
            )}
          </div>
        )}

        <div className={styles.coachRow}>
          <CoachAvatar />
          <div className={styles.coachBubble}>
            <p>{coachMessage}</p>
          </div>
        </div>

        <button
          type="button"
          className={styles.primaryBtn}
          onClick={() => {
            triggerHaptic('light');
            primaryAction.onClick();
          }}
        >
          <PrimaryIcon kind={primaryAction.icon ?? 'review'} />
          <span>{primaryAction.label}</span>
        </button>

        {historyAction && (
          <button
            type="button"
            className={styles.historyBtn}
            onClick={() => {
              triggerHaptic('light');
              historyAction.onClick();
            }}
          >
            <History size={16} aria-hidden="true" />
            <span>{historyAction.label}</span>
          </button>
        )}
      </div>
    </dialog>
  );
}
