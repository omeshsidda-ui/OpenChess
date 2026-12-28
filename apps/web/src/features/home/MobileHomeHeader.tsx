import { Users } from 'lucide-react';
import { Piece } from '@/shared/board/Piece';
import wordmark from '@/shared/assets/openchess-wordmark.webp';
import { StreakFlameIcon } from './MobileHomeArt';
import styles from './MobileHomeHeader.module.css';

export function MobileHomeHeader({
  signedIn,
  username,
  streak,
  onStats,
  onSignIn,
  onPuzzles,
  onAccounts,
}: {
  signedIn: boolean;
  username?: string;
  streak: number;
  onStats: () => void;
  onSignIn: () => void;
  onPuzzles: () => void;
  onAccounts: () => void;
}) {
  return (
    <header className={`library-header ${styles.header}`}>
      {signedIn ? (
        <div className={styles.leftCluster}>
          <button
            type="button"
            className={styles.avatarBtn}
            aria-label={
              username ? `Profile for @${username}` : 'Profile & Stats'
            }
            onClick={onStats}
          >
            <span className={styles.avatarTile} aria-hidden="true">
              <Piece color="w" type="p" />
            </span>
          </button>
          <button
            type="button"
            className={styles.streakBtn}
            aria-label={`Puzzle streak: ${streak} days`}
            onClick={onPuzzles}
          >
            <StreakFlameIcon active={streak > 0} size={18} />
            <span className={styles.streakCount}>{streak}</span>
          </button>
        </div>
      ) : (
        <div className={styles.leftCluster}>
          <button
            type="button"
            className={styles.secondaryAction}
            onClick={onStats}
          >
            <span>Profile &amp; Stats</span>
            <b aria-hidden="true">Stats</b>
          </button>
        </div>
      )}

      <h1 className={styles.brand}>
        <img src={wordmark} width={128} height={38} alt="OpenChess" />
      </h1>

      <div className={styles.rightCluster}>
        {signedIn ? (
          <button
            type="button"
            className={styles.iconBtn}
            aria-label="Accounts"
            onClick={onAccounts}
          >
            <Users size={20} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            className={styles.primaryAction}
            onClick={onSignIn}
          >
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
}
