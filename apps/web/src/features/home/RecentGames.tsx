import { useState } from 'react';
import type { Provider } from '@/shared/data';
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
