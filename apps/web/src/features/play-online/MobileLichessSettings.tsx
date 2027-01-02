import { ArrowUpRight, Check, LogOut, RefreshCw } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Piece } from '@/shared/board/Piece';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import {
  formatProg,
  formatRating,
  HOME_RATING_CATEGORIES,
  type LichessAccountControl,
} from './LichessAccountUI';
import { navigateToLichess } from './onlineEntry';
import styles from './MobileLichessSettings.module.css';

function RecentGameSync({ account }: { account: LichessAccountControl }) {
  const heading = useId();
  const { syncing, syncError, syncResult } = account;
  const checkedAt = syncResult ? new Date(syncResult.checkedAt) : null;

  return (
    <section className={styles.sync} aria-labelledby={heading}>
      <h2 id={heading} className={styles.heading}>
        Recent game sync
      </h2>
      <p className={styles.copy}>
        Bring up to five recent finished Lichess games into this browser. Saved
        games and reviews stay in this browser.
      </p>
      <div className={styles.syncAction}>
        <p className={styles.status} role="status">
          {syncing && 'Checking Lichess for recent games…'}
          {!syncing && !checkedAt && 'No sync completed in this session.'}
          {!syncing && syncResult && checkedAt && (
            <>
              {syncResult.count === 0
                ? 'No recent games found'
                : `${syncResult.count} recent ${syncResult.count === 1 ? 'game' : 'games'} checked`}
              {' · '}
              <time dateTime={checkedAt.toISOString()}>
                {checkedAt.toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </time>
            </>
          )}
        </p>
        <button
          type="button"
          className={styles.action}
          disabled={syncing}
          onClick={() => void account.syncRecentGames()}
        >
          <RefreshCw size={16} aria-hidden="true" />
          {syncing ? 'Syncing…' : syncError ? 'Retry sync' : 'Sync now'}
        </button>
      </div>
      {syncError && (
        <p className={styles.error} role="alert">
          {syncError}
        </p>
      )}
      <label className={styles.preference}>
        <span>Auto-sync recent games</span>
        <span className={styles.switch}>
          <input
            type="checkbox"
            role="switch"
            checked={account.autoSync}
            onChange={(event) => account.setAutoSync(event.target.checked)}
          />
          <span className={styles.track} aria-hidden="true" />
        </span>
      </label>
    </section>
  );
}

function Ratings({ account }: { account: LichessAccountControl }) {
  const heading = useId();
  const [refreshed, setRefreshed] = useState(false);

  return (
    <section className={styles.ratings} aria-labelledby={heading}>
      <div className={styles.ratingsHeader}>
        <h2 id={heading} className={styles.heading}>
          Lichess ratings
        </h2>
        <button
          type="button"
          className={styles.quiet}
          disabled={account.refreshing}
          onClick={() => {
            setRefreshed(false);
            void account.refreshRatings().then(setRefreshed);
          }}
        >
          <RefreshCw size={15} aria-hidden="true" />
          {account.refreshing ? 'Refreshing…' : 'Refresh ratings'}
        </button>
      </div>
      <dl className={styles.ratingList}>
        {HOME_RATING_CATEGORIES.map(({ key, label }) => {
          const perf = account.ratings?.[key];
          const value = formatRating(perf);
          const progress = value === '—' ? null : formatProg(perf?.prog);
          return (
            <div key={key}>
              <dt>{label}</dt>
              <dd>
                <span aria-hidden="true">{value}</span>
                {progress && (
                  <>
                    {' '}
                    <span
                      aria-hidden="true"
                      className={`lichess-prog ${progress.tone}`}
                    >
                      {progress.text}
                    </span>
                  </>
                )}
                <span className="sr-only">
                  {value === '—'
                    ? 'No rating yet'
                    : `${perf?.rating}${perf?.prov ? ', provisional' : ''}`}
                  {progress &&
                    `, rating ${progress.tone === 'pos' ? 'increased' : 'decreased'} by ${Math.abs(Number(progress.text))} points`}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
      <p className={styles.copy}>? Provisional · — No rating yet</p>
      {account.refreshError && (
        <p className={styles.error} role="alert">
          {account.refreshError}
        </p>
      )}
      <p className="sr-only" role="status">
        {account.refreshing
          ? 'Refreshing Lichess ratings…'
          : refreshed && !account.refreshError
            ? 'Ratings refreshed.'
            : ''}
      </p>
    </section>
  );
}

export function MobileLichessSettings({
  account,
  onDisconnect,
}: {
  account: LichessAccountControl;
  onDisconnect: () => void;
}) {
  const heading = useId();
  const [loginFailed, setLoginFailed] = useState(false);
  const [startingLogin, setStartingLogin] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const profile = account.status === 'signed_in' ? account.profile : null;
  const connecting =
    startingLogin ||
    account.status === 'authenticating' ||
    (!profile && account.refreshing);
  const error =
    account.error ??
    (!profile ? account.refreshError : null) ??
    (loginFailed ? 'Could not start Lichess sign-in. Try again.' : null);

  useEffect(() => {
    const reset = () => setStartingLogin(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  function connect() {
    setLoginFailed(false);
    setStartingLogin(true);
    void account.login({ navigate: navigateToLichess }).catch(() => {
      setLoginFailed(true);
      setStartingLogin(false);
    });
  }

  return (
    <>
      <section
        className={`mobile-lichess-settings ${styles.hero}`}
        aria-labelledby={heading}
      >
        <div className={styles.identity}>
          <div className={styles.motif} aria-hidden="true">
            <Piece color="w" type="n" />
          </div>
          <div className={styles.identityCopy}>
            <h2 id={heading} className={styles.heading}>
              Lichess account
            </h2>
            {profile ? (
              <>
                <p className={styles.handle}>
                  {profile.title && (
                    <span className="lichess-title-tag">{profile.title}</span>
                  )}{' '}
                  @{profile.username}
                </p>
                <p className={styles.connection}>
                  <Check size={14} aria-hidden="true" /> Connected
                </p>
              </>
            ) : (
              <p className={styles.copy}>
                Connect to play online and see your Lichess ratings.
              </p>
            )}
          </div>
        </div>
        {!profile && (
          <p className={styles.copy}>Game Review works without an account.</p>
        )}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        {profile ? (
          <button
            className={styles.quiet}
            type="button"
            onClick={() => setConfirmDisconnect(true)}
          >
            <LogOut size={16} aria-hidden="true" />
            Disconnect
          </button>
        ) : (
          <button
            className={styles.connect}
            type="button"
            disabled={connecting}
            onClick={connect}
          >
            {connecting ? 'Connecting to Lichess…' : 'Connect Lichess'}
            <ArrowUpRight size={17} aria-hidden="true" />
          </button>
        )}
      </section>
      {profile && (
        <>
          <RecentGameSync account={account} />
          <Ratings account={account} />
          <ConfirmActionDialog
            open={confirmDisconnect}
            title="Disconnect Lichess?"
            message="This signs out in this browser and stops any active online game stream here. Your cached games and saved reviews stay in this browser."
            confirmLabel="Disconnect"
            danger
            onConfirm={() => {
              setConfirmDisconnect(false);
              onDisconnect();
              void account.logout();
            }}
            onCancel={() => setConfirmDisconnect(false)}
          />
        </>
      )}
    </>
  );
}
