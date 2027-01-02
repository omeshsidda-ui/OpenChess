import { useId, useState } from 'react';
import type { Feed, Provider } from '@/shared/data';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import styles from './MobileAccounts.module.css';
import type { RecentGames } from './useRecentGames';
import './recent-games.css';

const providers = ['chess.com', 'lichess'] as const;
const names: Record<Provider, string> = {
  'chess.com': 'Chess.com',
  lichess: 'Lichess',
};

export function PublicUsernamesManager({
  recent,
  onImport,
}: {
  recent: RecentGames;
  onImport(source: Provider): void;
}) {
  const { feeds } = recent;
  const [error, setError] = useState('');

  return (
    <section className="recent-list" aria-label="Public usernames">
      <div className="recent-heading">
        <strong>Public usernames</strong>
      </div>
      {providers.map((source) => {
        const feed = feeds.find((f) => f.source === source);
        return (
          <div className="recent-account" key={source}>
            <button type="button" onClick={() => onImport(source)}>
              {feed
                ? `${names[source]} · ${feed.username}`
                : `Add ${names[source]}`}
            </button>
            {feed && (
              <button
                type="button"
                aria-label={`Remove ${names[source]}`}
                onClick={() =>
                  void recent
                    .remove(source)
                    .catch(() => setError('Could not remove this username.'))
                }
              >
                Remove
              </button>
            )}
          </div>
        );
      })}
      <small>
        Only this browser remembers your usernames. Removing one keeps saved
        reviews. OpenChess is independent and unaffiliated with Chess.com or
        Lichess.
      </small>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export function MobilePublicGameLookup({
  recent,
  connectedUsername,
  autoSync,
  onImport,
}: {
  recent: RecentGames;
  connectedUsername?: string;
  autoSync: boolean;
  onImport(source: Provider): void;
}) {
  const heading = useId();
  const [target, setTarget] = useState<Feed | null>(null);
  const [removing, setRemoving] = useState<Provider | null>(null);
  const [error, setError] = useState('');
  const connectedName = connectedUsername?.toLowerCase();
  const currentTarget =
    target &&
    recent.feeds.some(
      (feed) =>
        feed.source === target.source && feed.username === target.username,
    )
      ? target
      : null;

  async function remove(feed: Feed) {
    setTarget(null);
    setRemoving(feed.source);
    setError('');
    try {
      await recent.remove(feed.source, feed.username);
    } catch {
      setError(
        `Could not remove the ${names[feed.source]} username. Try again.`,
      );
    } finally {
      setRemoving(null);
    }
  }

  return (
    <section className={styles.lookup} aria-labelledby={heading}>
      <h2 id={heading} className={styles.heading}>
        Public game lookup
      </h2>
      <p className={styles.copy}>
        Find games by public username without signing in. Each provider can
        remember one username in this browser.
      </p>
      <ul className={styles.providers}>
        {providers.map((source) => {
          const feed = recent.feeds.find((entry) => entry.source === source);
          const sameAsConnection =
            source === 'lichess' &&
            connectedName &&
            feed?.username.toLowerCase() === connectedName;
          return (
            <li className={styles.provider} key={source}>
              <div className={styles.providerIdentity}>
                <strong>{names[source]}</strong>
                {feed && <span>@{feed.username}</span>}
              </div>
              <div className={styles.actions}>
                <button
                  type="button"
                  aria-label={
                    feed && !sameAsConnection
                      ? `Edit username for ${names[source]}`
                      : `Find games on ${names[source]}`
                  }
                  onClick={() => onImport(source)}
                  disabled={removing !== null}
                >
                  {feed && !sameAsConnection ? 'Edit username' : 'Find games'}
                </button>
                {feed && (
                  <button
                    type="button"
                    aria-label={`Remove ${names[source]}`}
                    onClick={() => {
                      setError('');
                      setTarget(feed);
                    }}
                    disabled={removing !== null}
                  >
                    {removing === source ? 'Removing…' : 'Remove'}
                  </button>
                )}
              </div>
              {sameAsConnection && (
                <p className={styles.copy}>
                  Lichess sync already uses this username.
                </p>
              )}
              {source === 'lichess' &&
                connectedName &&
                !sameAsConnection &&
                feed && (
                  <p className={styles.copy}>
                    Syncing Lichess games can replace this feed with games from
                    @{connectedUsername}.
                  </p>
                )}
            </li>
          );
        })}
      </ul>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <ConfirmActionDialog
        open={currentTarget !== null}
        title="Remove public username?"
        message={
          currentTarget
            ? `Cached recent games for @${currentTarget.username} on ${names[currentTarget.source]} will be removed from this browser. Saved games and reviews stay here.${
                currentTarget.source === 'lichess' && connectedName
                  ? autoSync
                    ? ' Your Lichess account stays connected. Automatic sync can add its recent games again.'
                    : ' Your Lichess account stays connected. You can sync its games again.'
                  : ''
              }`
            : ''
        }
        confirmLabel="Remove username"
        danger
        onConfirm={() => {
          if (currentTarget) void remove(currentTarget);
        }}
        onCancel={() => setTarget(null)}
      />
    </section>
  );
}
