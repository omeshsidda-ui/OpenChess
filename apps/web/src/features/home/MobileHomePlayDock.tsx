import { useRef, useState } from 'react';
import { Bot, ChevronRight, Globe, Handshake, Users, X } from 'lucide-react';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import { prefetchMobileScreen } from '@/shared/lib/screenPrefetch';
import styles from './MobileHomePlayDock.module.css';

export function MobileHomePlayDock({
  onPlayOnline,
  onPlayBots,
  onPassAndPlay,
  onPlayFriend,
}: {
  onPlayOnline: () => void;
  onPlayBots: () => void;
  onPassAndPlay: () => void;
  onPlayFriend: () => void;
}) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { requestClose } = useDialogMotion(dialogRef, open, () =>
    setOpen(false),
  );

  function choose(action: () => void) {
    setOpen(false);
    action();
  }

  return (
    <>
      <div className={styles.dock}>
        <button
          type="button"
          className={`mobile-home-play-cta ${styles.playBtn}`}
          onPointerDown={() => {
            void prefetchMobileScreen('play-online');
            void prefetchMobileScreen('play-bots');
          }}
          onClick={() => setOpen(true)}
        >
          Play
        </button>
      </div>

      {open && (
        <dialog
          ref={dialogRef}
          className="mobile-sheet"
          aria-label="Play Chess"
          onCancel={(event) => {
            event.preventDefault();
            requestClose();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) requestClose();
          }}
        >
          <div className="mobile-sheet-handle" aria-hidden="true" />
          <section className={`mobile-sheet-actions ${styles.sheetContent}`}>
            <div className="mobile-sheet-header">
              <strong>Play Chess</strong>
              <button
                type="button"
                className="mobile-sheet-close"
                aria-label="Close play options"
                onClick={() => requestClose()}
              >
                <X />
              </button>
            </div>

            <div className={`mobile-mode-list ${styles.modeList}`}>
              <button
                type="button"
                className={`play-mode is-primary ${styles.modeBtn} ${styles.modePrimary}`}
                onPointerDown={() => void prefetchMobileScreen('play-online')}
                onClick={() => choose(onPlayOnline)}
              >
                <span className={styles.modeIcon} aria-hidden="true">
                  <Globe size={22} />
                </span>
                <span className={styles.modeCopy}>
                  <strong>Play Online</strong>
                  <small>Find an opponent on Lichess</small>
                </span>
                <ChevronRight size={19} aria-hidden="true" />
              </button>

              <button
                type="button"
                className={`play-mode ${styles.modeBtn}`}
                onPointerDown={() => void prefetchMobileScreen('play-bots')}
                onClick={() => choose(onPlayBots)}
              >
                <span className={styles.modeIcon} aria-hidden="true">
                  <Bot size={22} />
                </span>
                <span className={styles.modeCopy}>
                  <strong>Play Bots</strong>
                  <small>Practice offline, from beginner to master</small>
                </span>
                <ChevronRight size={19} aria-hidden="true" />
              </button>

              <button
                type="button"
                className={`play-mode ${styles.modeBtn}`}
                onPointerDown={() => void prefetchMobileScreen('pass-and-play')}
                onClick={() => choose(onPassAndPlay)}
              >
                <span className={styles.modeIcon} aria-hidden="true">
                  <Users size={22} />
                </span>
                <span className={styles.modeCopy}>
                  <strong>Pass &amp; Play</strong>
                  <small>Two-player chess on one device</small>
                </span>
                <ChevronRight size={19} aria-hidden="true" />
              </button>

              <button
                type="button"
                className={`play-mode ${styles.modeBtn}`}
                onPointerDown={() => void prefetchMobileScreen('play-online')}
                onClick={() => choose(onPlayFriend)}
              >
                <span className={styles.modeIcon} aria-hidden="true">
                  <Handshake size={22} />
                </span>
                <span className={styles.modeCopy}>
                  <strong>Play a Friend</strong>
                  <small>Create a Blitz or Rapid challenge link</small>
                </span>
                <ChevronRight size={19} aria-hidden="true" />
              </button>
            </div>
          </section>
        </dialog>
      )}
    </>
  );
}
