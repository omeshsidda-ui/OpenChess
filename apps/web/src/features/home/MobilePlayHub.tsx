import { useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import type { LichessAccountControl } from '@/features/play-online/LichessAccountUI';
import type { OnlineSeekConfig } from '@/features/play-online/MobilePlayOnline';
import type { LichessGameControl } from '@/features/play-online/PlayOnlinePanel';
import {
  CLASSICAL_POOLS,
  OnlineIncomingBanners,
  RAPID_POOLS,
} from '@/features/play-online/playOnlineShared';
import { Piece } from '@/shared/board/Piece';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import { triggerHaptic } from '@/shared/lib/nativeMotion';
import { prefetchMobileScreen } from '@/shared/lib/screenPrefetch';
import {
  BotMonitorIcon,
  ChallengeHandPawnIcon,
  FriendsDuoIcon,
  PassAndPlayPhoneIcon,
  RatingCategoryIcon,
} from '@/shared/icons';
import styles from './MobilePlayHub.module.css';

function shortPoolLabel(id: string): string {
  const [mins, inc] = id.split('+');
  return inc === '0' ? `${mins} min` : `${mins} + ${inc}`;
}

export function MobilePlayHub({
  account,
  game,
  config,
  theme,
  onConfigChange,
  onEnterOnlineLive,
  onConnectLichess,
  onPlayFriend,
  onPlayBots,
  onPassAndPlay,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  config: OnlineSeekConfig;
  theme: 'light' | 'dark';
  onConfigChange: (next: OnlineSeekConfig) => void;
  onEnterOnlineLive: () => void;
  onConnectLichess: () => void;
  onPlayFriend: () => void;
  onPlayBots: () => void;
  onPassAndPlay: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDialogElement>(null);
  const { requestClose } = useDialogMotion(pickerRef, pickerOpen, () =>
    setPickerOpen(false),
  );

  const signedIn = account.status === 'signed_in' && account.profile !== null;
  const effectiveSide = config.rated ? 'random' : config.colorPref;

  function handleStartGame() {
    triggerHaptic('light');
    if (!signedIn) {
      onConnectLichess();
      return;
    }
    void game.startSeek({
      time: config.pool.timeMinutes,
      increment: config.pool.incrementSeconds,
      rated: config.rated,
      color: config.rated ? 'random' : config.colorPref,
    });
    onEnterOnlineLive();
  }

  return (
    <div className={styles.page}>
      <div className={styles.heroStage} aria-hidden="true">
        <ChallengeHandPawnIcon size={82} />
      </div>

      {signedIn && game.error && (
        <p className="lichess-inline-error" role="alert">
          {game.error}
        </p>
      )}

      {signedIn && (
        <OnlineIncomingBanners
          account={account}
          game={game}
          onEnterLive={onEnterOnlineLive}
        />
      )}

      <div className={styles.controls}>
        <button
          type="button"
          className={`mobile-play-tc-trigger ${styles.timeTrigger}`}
          aria-expanded={pickerOpen}
          aria-label={`Choose time control: ${shortPoolLabel(config.pool.id)}`}
          onClick={() => setPickerOpen(true)}
        >
          <span className={styles.timeCenter}>
            <RatingCategoryIcon
              kind={config.pool.speed === 'classical' ? 'classical' : 'rapid'}
              size={24}
            />
            <strong>{shortPoolLabel(config.pool.id)}</strong>
          </span>
          <ChevronDown
            size={19}
            className={styles.timeChevron}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          className={`mobile-play-start-btn ${styles.startBtn}`}
          onPointerDown={() => void prefetchMobileScreen('play-online')}
          onClick={handleStartGame}
        >
          Start Game
        </button>

        <div className={styles.modeStack}>
          <button
            type="button"
            className={styles.modeRow}
            onPointerDown={() => void prefetchMobileScreen('play-online')}
            onClick={onPlayFriend}
          >
            <span className={styles.modeIcon} aria-hidden="true">
              <FriendsDuoIcon size={28} />
            </span>
            <strong>Play a Friend</strong>
          </button>

          <button
            type="button"
            className={styles.modeRow}
            onPointerDown={() => void prefetchMobileScreen('play-bots')}
            onClick={onPlayBots}
          >
            <span className={styles.modeIcon} aria-hidden="true">
              <BotMonitorIcon size={28} />
            </span>
            <strong>Play Bots</strong>
          </button>

          <button
            type="button"
            className={styles.modeRow}
            onPointerDown={() => void prefetchMobileScreen('pass-and-play')}
            onClick={onPassAndPlay}
          >
            <span className={styles.modeIcon} aria-hidden="true">
              <PassAndPlayPhoneIcon size={28} />
            </span>
            <strong>Pass &amp; Play</strong>
          </button>
        </div>

        <p className={styles.note}>
          {signedIn
            ? `${config.rated ? 'Rated' : 'Casual'} Lichess matchmaking · ${config.pool.label}`
            : 'Sign in with Lichess for live matchmaking, or play Bots & Pass & Play offline.'}
        </p>
      </div>

      {pickerOpen && (
        <dialog
          ref={pickerRef}
          className={`mobile-sheet mobile-play-time-sheet ${theme}`}
          aria-labelledby="mobile-hub-choose-time"
          onCancel={(event) => {
            event.preventDefault();
            requestClose();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) requestClose();
          }}
        >
          <div className="mobile-sheet-handle" aria-hidden="true" />
          <div className={styles.sheetHeader}>
            <button
              type="button"
              className={styles.sheetClose}
              aria-label="Close time picker"
              onClick={() => requestClose()}
            >
              <X size={21} />
            </button>
            <h2 id="mobile-hub-choose-time" className={styles.sheetTitle}>
              Choose Time
            </h2>
            <span className={styles.sheetSpacer} aria-hidden="true" />
          </div>

          <div className={styles.sheetBody}>
            <div className={styles.poolGroup}>
              <span className={styles.poolLabel}>
                <RatingCategoryIcon kind="rapid" size={18} />
                <span>Rapid</span>
              </span>
              <div className={styles.poolGrid}>
                {RAPID_POOLS.map((pool) => {
                  const active = config.pool.id === pool.id;
                  return (
                    <button
                      key={pool.id}
                      type="button"
                      className={`${styles.poolPill} ${active ? styles.poolSelected : ''}`}
                      aria-pressed={active}
                      onClick={() => onConfigChange({ ...config, pool })}
                    >
                      {shortPoolLabel(pool.id)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.poolGroup}>
              <span className={styles.poolLabel}>
                <RatingCategoryIcon kind="classical" size={18} />
                <span>Classical</span>
              </span>
              <div className={styles.poolGrid}>
                {CLASSICAL_POOLS.map((pool) => {
                  const active = config.pool.id === pool.id;
                  return (
                    <button
                      key={pool.id}
                      type="button"
                      className={`${styles.poolPill} ${active ? styles.poolSelected : ''}`}
                      aria-pressed={active}
                      onClick={() => onConfigChange({ ...config, pool })}
                    >
                      {shortPoolLabel(pool.id)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.poolGroup}>
              <span className={styles.poolLabel}>
                <span>Match Type</span>
              </span>
              <div className={styles.twoGrid}>
                <button
                  type="button"
                  className={`${styles.poolPill} ${config.rated ? styles.poolSelected : ''}`}
                  aria-pressed={config.rated}
                  onClick={() => onConfigChange({ ...config, rated: true })}
                >
                  Rated
                </button>
                <button
                  type="button"
                  className={`${styles.poolPill} ${!config.rated ? styles.poolSelected : ''}`}
                  aria-pressed={!config.rated}
                  onClick={() => onConfigChange({ ...config, rated: false })}
                >
                  Casual
                </button>
              </div>
            </div>

            <div className={styles.poolGroup}>
              <span className={styles.poolLabel}>
                <span>{config.rated ? 'Side (Random for Rated)' : 'Side'}</span>
              </span>
              <div className={styles.poolGrid}>
                {(
                  [
                    ['random', 'Random'],
                    ['white', 'White'],
                    ['black', 'Black'],
                  ] as const
                ).map(([value, label]) => {
                  const active = effectiveSide === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={config.rated && value !== 'random'}
                      className={`${styles.poolPill} ${styles.sidePill} ${active ? styles.poolSelected : ''}`}
                      aria-pressed={active}
                      onClick={() =>
                        onConfigChange({ ...config, colorPref: value })
                      }
                    >
                      {value !== 'random' && (
                        <span className={styles.sidePiece} aria-hidden="true">
                          <Piece
                            color={value === 'white' ? 'w' : 'b'}
                            type="k"
                          />
                        </span>
                      )}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              className={styles.doneBtn}
              onClick={() => requestClose()}
            >
              Done
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
