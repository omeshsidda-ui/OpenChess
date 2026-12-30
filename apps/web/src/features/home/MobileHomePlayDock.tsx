import { triggerHaptic } from '@/shared/lib/nativeMotion';
import { prefetchMobileScreen } from '@/shared/lib/screenPrefetch';
import styles from './MobileHomePlayDock.module.css';

export function MobileHomePlayDock({ onPlay }: { onPlay: () => void }) {
  return (
    <div className={styles.dock}>
      <button
        type="button"
        className={`mobile-home-play-cta ${styles.playBtn}`}
        onPointerDown={() => {
          void prefetchMobileScreen('play-online');
          void prefetchMobileScreen('play-bots');
        }}
        onClick={() => {
          triggerHaptic('light');
          onPlay();
        }}
      >
        Play
      </button>
    </div>
  );
}
