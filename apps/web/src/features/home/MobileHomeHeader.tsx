import wordmark from '@/shared/assets/openchess-wordmark.webp';
import { FriendsDuoIcon, PlayerAvatar, StreakFlameIcon } from '@/shared/icons';
import { prefetchMobileScreen } from '@/shared/lib/screenPrefetch';
import styles from './MobileHomeHeader.module.css';

export function MobileHomeHeader({
  signedIn,
  username,
  streak,
  onProfile,
  onSignIn,
  onPuzzles,
  onFriends,
}: {
  signedIn: boolean;
  username?: string;
  streak: number;
  onProfile: () => void;
  onSignIn: () => void;
  onPuzzles: () => void;
  onFriends: () => void;
}) {
  return (
    <header className={`library-header ${styles.header}`}>
      {signedIn ? (
        <div className={styles.leftCluster}>
          <button
            type="button"
            className={styles.avatarBtn}
            aria-label={username ? `@${username}` : 'Profile'}
            onPointerDown={() => void prefetchMobileScreen('profile')}
            onFocus={() => void prefetchMobileScreen('profile')}
            onClick={onProfile}
          >
            <PlayerAvatar size={30} radius={6} />
          </button>
          <button
            type="button"
            className={styles.streakBtn}
            aria-label={`Puzzle streak: ${streak} days`}
            onClick={onPuzzles}
          >
            <StreakFlameIcon active={streak > 0} streak={streak} size={20} />
            <span className={styles.streakCount}>{streak}</span>
          </button>
        </div>
      ) : (
        <div className={styles.leftCluster}>
          <button
            type="button"
            className={styles.secondaryAction}
            onPointerDown={() => void prefetchMobileScreen('profile')}
            onFocus={() => void prefetchMobileScreen('profile')}
            onClick={onProfile}
          >
            <span>Profile</span>
            <b aria-hidden="true">Profile</b>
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
            aria-label="Friends"
            onClick={onFriends}
          >
            <FriendsDuoIcon size={26} />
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
