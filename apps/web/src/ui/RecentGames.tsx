import { useState } from 'react';
import { ChevronRight, RefreshCw } from 'lucide-react';
import type { ImportedGame, Provider } from '../data';
import { playerColor, type RecentGames } from '../useRecentGames';
import './recent-games.css';

const providers = ['chess.com', 'lichess'] as const;
const names = { 'chess.com': 'Chess.com', lichess: 'Lichess' };

function timeControl(raw?: string) {
  if (!raw) return '';
  const match = /^(\d+)(?:\+(\d+))?$/.exec(raw);
  if (!match) return raw;
  const seconds = Number(match[1]);
  const base = seconds % 60 ? seconds + 's' : seconds / 60 + ' min';
  return Number(match[2]) ? base + ' + ' + match[2] + 's' : base;
}

export function RecentList({
  recent,
  saved,
  onOpen,
  onImport,
  all = false,
  manageOnly = false,
  reviewPill = false,
}: {
  recent: RecentGames;
  saved: ImportedGame[];
  onOpen(game: ImportedGame): void;
  onImport(source: Provider): void;
  all?: boolean;
  manageOnly?: boolean;
  reviewPill?: boolean;
}) {
  const { feeds, messages } = recent;
  const [filter, setFilter] = useState<Provider | 'all'>('all');
  const [manage, setManage] = useState(false);
  const [error, setError] = useState('');
  const active = feeds.length === 2 ? filter : 'all';
  const entries = feeds
    .filter((feed) => active === 'all' || feed.source === active)
    .flatMap(({ games, username, source }) =>
      games.map((game) => ({ game, username, source })),
    )
    .sort((a, b) =>
      (b.game.playedAt ?? '').localeCompare(a.game.playedAt ?? ''),
    )
    .slice(0, all ? 10 : 5);
  if (!feeds.length && !manageOnly) return null;
  return (
    <section className="recent-list" aria-label="Recent games">
      <div className="recent-heading">
        <strong>{manageOnly ? 'Public usernames' : 'Recent games'}</strong>
        {!manageOnly && (
          <>
            <button aria-expanded={manage} onClick={() => setManage(!manage)}>
              {manage ? 'Done' : 'Manage'}
            </button>
            <button aria-label="Refresh games" onClick={recent.refresh}>
              <RefreshCw size={18} />
            </button>
          </>
        )}
      </div>
      {(manageOnly || manage) && (
        <>
          {providers.map((source) => {
            const feed = feeds.find((f) => f.source === source);
            return (
              <div className="recent-account" key={source}>
                <button onClick={() => onImport(source)}>
                  {feed
                    ? names[source] + ' · ' + feed.username
                    : 'Add ' + names[source]}
                </button>
                {feed && (
                  <button
                    aria-label={'Remove ' + names[source]}
                    onClick={() =>
                      void recent
                        .remove(source)
                        .catch(() =>
                          setError('Could not remove this username.'),
                        )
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
        </>
      )}
      {!manageOnly && (
        <>
          {feeds.length === 2 && (
            <div className="recent-tabs">
              {(['all', ...providers] as const).map((key) => (
                <button
                  key={key}
                  aria-pressed={active === key}
                  onClick={() => setFilter(key)}
                >
                  {key === 'all' ? 'All' : names[key]}
                </button>
              ))}
            </div>
          )}
          {feeds.map(
            (feed) =>
              messages[feed.source] && (
                <p role="status" key={feed.source}>
                  {names[feed.source]} · {messages[feed.source]}
                </p>
              ),
          )}
          <div className="recent-rows">
            {entries.map(({ game, username, source }) => {
              const color = playerColor(game, username);
              const opponent = color === 'white' ? game.black : game.white;
              const result = !color
                ? game.result
                : game.result === '1/2-1/2'
                  ? 'Draw'
                  : (game.result === '1-0') === (color === 'white')
                    ? 'Win'
                    : 'Loss';
              const stored = saved.find((item) => item.id === game.id);
              const accuracy = color && stored?.accuracy?.[color];
              return (
                <button
                  key={game.id}
                  onClick={() => {
                    try {
                      onOpen(stored ?? game);
                    } catch {
                      setError(
                        'Unable to open this game. Try importing the PGN.',
                      );
                    }
                  }}
                >
                  <b data-result={result}>{result}</b>
                  <span>
                    <strong>
                      {color
                        ? 'vs ' + opponent
                        : game.white + ' vs ' + game.black}
                    </strong>
                    <small>
                      {[
                        names[source],
                        timeControl(game.timeControl),
                        game.playedAt &&
                          new Date(game.playedAt).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          }),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </span>
                  {accuracy != null && <small>{accuracy.toFixed(1)}%</small>}
                  {reviewPill ? (
                    <span className="desktop-review-pill">Review</span>
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>
              );
            })}
          </div>
          {error && !manage && <p role="alert">{error}</p>}
          {feeds.some((f) => f.source === 'chess.com') && (
            <small>
              Chess.com games may appear late. Paste a PGN to review now.
            </small>
          )}
        </>
      )}
    </section>
  );
}
