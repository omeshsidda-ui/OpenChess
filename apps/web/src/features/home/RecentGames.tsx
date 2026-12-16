import { useState } from 'react';
import { RefreshCw, Timer, Zap } from 'lucide-react';
import type { ImportedGame, Provider } from '@/shared/data';
import { pgnHeader } from '@/shared/data/imports';
import { playerColor, type RecentGames } from './useRecentGames';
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

function isFastTimeControl(raw?: string) {
  const match = raw ? /^(\d+)/.exec(raw) : null;
  return match ? Number(match[1]) < 600 : false;
}

function compactTimeControl(raw?: string) {
  if (!raw) return '';
  const match = /^(\d+)(?:\+(\d+))?$/.exec(raw);
  if (!match) return raw;
  const seconds = Number(match[1]);
  const inc = Number(match[2] || 0);
  if (seconds % 60) return inc ? `${seconds}s+${inc}` : `${seconds}s`;
  const mins = seconds / 60;
  return inc ? `${mins}+${inc}` : `${mins} min`;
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
    <section
      className={`recent-list${reviewPill ? ' is-desktop' : ''}`}
      aria-label="Recent games"
    >
      <div className="recent-heading">
        <strong>{manageOnly ? 'Public usernames' : 'Recent games'}</strong>
        {!manageOnly && (
          <>
            <button aria-expanded={manage} onClick={() => setManage(!manage)}>
              {manage ? 'Done' : 'Manage'}
            </button>
            <button aria-label="Refresh games" onClick={() => recent.refresh()}>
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
                <p className={messages[feed.source] === 'Refreshing…' ? 'recent-refreshing' : undefined} role="status" key={feed.source}>
                  {names[feed.source]} · {messages[feed.source]}
                </p>
              ),
          )}
          <div className="recent-rows">
            {reviewPill && entries.length > 0 && (
              <div className="recent-table-head" aria-hidden="true">
                <span></span>
                <span>Players</span>
                <span>Result</span>
                <span>Accuracy</span>
                <span>Date</span>
                <span></span>
              </div>
            )}
            {entries.map(({ game, username, source }) => {
              const color = playerColor(game, username);
              const opponent = color === 'white' ? game.black : game.white;
              const whiteRating = pgnHeader(game.pgn, 'WhiteElo');
              const blackRating = pgnHeader(game.pgn, 'BlackElo');
              const opponentRating = color === 'white' ? blackRating : whiteRating;
              const result = game.result === '1/2-1/2'
                ? 'Draw'
                : color && (game.result === '1-0' || game.result === '0-1')
                  ? (game.result === '1-0') === (color === 'white') ? 'Win' : 'Loss'
                  : game.result === '*' ? '—' : game.result;
              const stored = saved.find((item) => item.id === game.id);
              const accuracy = color && stored?.accuracy?.[color];
              const TcIcon = isFastTimeControl(game.timeControl) ? Zap : Timer;
              const tcLabel = compactTimeControl(game.timeControl);
              const shortDate = game.playedAt
                ? new Date(game.playedAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })
                : '';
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
                  {reviewPill ? (
                    <>
                      <span className="recent-tc">
                        <TcIcon size={15} aria-hidden="true" />
                        <span>{tcLabel || names[source]}</span>
                      </span>
                      <span className="recent-players">
                        <span
                          className={`recent-player-line${color === 'white' ? ' is-self' : ''}`}
                        >
                          <span
                            className="recent-sq is-white"
                            aria-hidden="true"
                          />
                          <strong>{game.white}{whiteRating && ` (${whiteRating})`}</strong>
                        </span>
                        <span
                          className={`recent-player-line${color === 'black' ? ' is-self' : ''}`}
                        >
                          <span
                            className="recent-sq is-black"
                            aria-hidden="true"
                          />
                          <strong>{game.black}{blackRating && ` (${blackRating})`}</strong>
                        </span>
                      </span>
                      <b data-result={result}>{result}</b>
                      <span className="recent-acc-col">
                        {accuracy != null ? (
                          <strong className="recent-acc">
                            {accuracy.toFixed(1)}%
                          </strong>
                        ) : (
                          <span className="recent-acc-empty">—</span>
                        )}
                      </span>
                      <span className="recent-date-col">
                        <small className="recent-date">
                          {shortDate || names[source]}
                        </small>
                      </span>
                      <span className="desktop-review-pill">Review</span>
                    </>
                  ) : (
                    <>
                      <b className="recent-outcome" data-result={result}>{result}</b>
                      <span>
                        <strong>
                          {color
                            ? 'vs ' + opponent + (opponentRating ? ` (${opponentRating})` : '')
                            : game.white + ' vs ' + game.black}
                        </strong>
                        <small>
                          {[
                            names[source],
                            timeControl(game.timeControl),
                            game.playedAt &&
                              new Date(game.playedAt).toLocaleString(
                                undefined,
                                {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: 'numeric',
                                  minute: '2-digit',
                                },
                              ),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </small>
                      </span>
                      {accuracy != null && (
                        <small>{accuracy.toFixed(1)}%</small>
                      )}
                      <span className="recent-review-action">Review</span>
                    </>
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
