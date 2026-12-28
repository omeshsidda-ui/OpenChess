import { Users } from 'lucide-react';
import wordmark from '@/shared/assets/openchess-wordmark.webp';
import { NeutralPawnAvatar, StreakFlameIcon } from './MobileHomeArt';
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
            aria-label={username ? `@${username}` : 'Profile & Stats'}
            onClick={onStats}
          >
            <NeutralPawnAvatar size={30} radius={6} />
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
        <img src={wordmark} width={124} height={37} alt="OpenChess" />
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
