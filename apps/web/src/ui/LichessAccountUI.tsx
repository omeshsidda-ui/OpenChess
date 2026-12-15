import {
  ChevronRight,
  Crown,
  LogOut,
  Puzzle,
  RefreshCw,
  Timer,
  Zap,
} from 'lucide-react';
import type { LichessNowPlayingGame, LichessPerf } from '../lichess';
import type { useLichessAccount } from '../useLichessAccount';
import { Piece } from './Piece';
import './lichess-online.css';

export type LichessAccountControl = ReturnType<typeof useLichessAccount>;

const RATING_CATEGORIES = [
  { key: 'rapid', label: 'Rapid', Icon: Timer },
  { key: 'bullet', label: 'Bullet', Icon: Zap },
  { key: 'blitz', label: 'Blitz', Icon: Zap },
  { key: 'classical', label: 'Classical', Icon: Crown },
  { key: 'puzzle', label: 'Puzzles', Icon: Puzzle },
] as const;

const HOME_RATING_CATEGORIES = RATING_CATEGORIES.filter(
  (c) => c.key !== 'bullet',
);

function formatProg(prog: number | undefined): { text: string; tone: 'pos' | 'neg' } | null {
  if (!prog) return null;
  return {
    text: prog > 0 ? `+${prog}` : String(prog),
    tone: prog > 0 ? 'pos' : 'neg',
  };
}

function formatRating(perf: LichessPerf | undefined): string {
  if (!perf || typeof perf.rating !== 'number') return '—';
  return `${perf.rating}${perf.prov ? '?' : ''}`;
}

export function LichessSettingsPanel({
  account,
  onDisconnect,
}: {
  account: LichessAccountControl;
  onDisconnect?: () => void;
}) {
  const signedIn = account.status === 'signed_in' && account.profile !== null;
  const authenticating = account.status === 'authenticating';

  return (
    <section
      className="lichess-settings-panel"
      aria-labelledby="lichess-settings-heading"
    >
      <div className="lichess-settings-head">
        <span className="lichess-settings-title" id="lichess-settings-heading">
          <Piece color="w" type="n" />
          <span>Lichess Account</span>
        </span>
        {signedIn && (
          <button
            type="button"
            aria-label="Refresh Lichess account"
            onClick={() => void account.refresh()}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        )}
      </div>

      {account.error && (
        <p className="lichess-inline-error" role="alert">
          {account.error}
        </p>
      )}

      {!signedIn ? (
        <>
          <p className="lichess-settings-copy">
            Connect with Lichess OAuth (PKCE) to play online, sync recent games,
            and show your ratings on Home. Local Game Review stays account-free.
          </p>
          <button
            type="button"
            className="lichess-connect-btn"
            disabled={authenticating}
            onClick={() => void account.login()}
          >
            {authenticating ? 'Connecting to Lichess…' : 'Connect Lichess'}
          </button>
        </>
      ) : (
        <>
          <div className="lichess-settings-user">
            <div className="lichess-user-identity">
              {account.profile?.title && (
                <span className="lichess-title-tag">{account.profile.title}</span>
              )}
              <strong className="lichess-username">
                @{account.profile?.username}
              </strong>
            </div>
            {account.syncing && (
              <small className="lichess-settings-copy">Syncing games…</small>
            )}
          </div>

          <div className="lichess-rating-badges" aria-label="Lichess ratings">
            {HOME_RATING_CATEGORIES.map(({ key, label, Icon }) => {
              const perf = account.ratings?.[key];
              const prog = formatProg(perf?.prog);
              return (
                <div className="lichess-rating-badge" data-perf={key} key={key}>
                  <span className="lichess-badge-label">
                    <Icon size={13} aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  <strong>
                    {formatRating(perf)}
                    {prog && (
                      <em className={`lichess-prog ${prog.tone}`}>
                        {prog.text}
                      </em>
                    )}
                  </strong>
                </div>
              );
            })}
          </div>

          <label className="lichess-autosync-row">
            <span>Auto-sync recent games</span>
            <input
              type="checkbox"
              role="switch"
              checked={account.autoSync}
              onChange={(event) => account.setAutoSync(event.target.checked)}
            />
          </label>

          <div className="lichess-settings-actions">
            <button
              type="button"
              onClick={() => void account.syncRecentGames()}
              disabled={account.syncing}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>{account.syncing ? 'Syncing…' : 'Sync recent'}</span>
            </button>
            <button
              type="button"
              className="lichess-disconnect-btn"
              onClick={() => {
                onDisconnect?.();
                void account.logout();
              }}
            >
              <LogOut size={14} aria-hidden="true" />
              <span>Disconnect</span>
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export function LichessHomeHeader({
  account,
  onResumeGame,
}: {
  account: LichessAccountControl;
  onResumeGame: (game: LichessNowPlayingGame | null) => void;
}) {
  if (account.status !== 'signed_in' || !account.profile) return null;

  const { profile, ratings, stats, activeGame } = account;
  const hasActiveGame = (stats?.playing ?? 0) > 0 || activeGame !== null;

  return (
    <>
      {hasActiveGame && (
        <div className="lichess-resume-banner" role="region" aria-label="Active online game">
          <div className="lichess-resume-info">
            <span className="lichess-live-dot" aria-hidden="true" />
            <div className="lichess-resume-copy">
              <strong>
                {activeGame
                  ? `${activeGame.isMyTurn ? 'Your turn' : 'Active game'} vs ${activeGame.opponent.username}`
                  : 'Active Lichess game in progress'}
              </strong>
              <span>
                {activeGame
                  ? `${activeGame.speed[0].toUpperCase()}${activeGame.speed.slice(1)} · ${activeGame.rated ? 'Rated' : 'Casual'}`
                  : `${stats?.playing ?? 1} game currently active`}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="desktop-primary"
            onClick={() => onResumeGame(activeGame)}
          >
            Resume Active Game
          </button>
        </div>
      )}

      <section
        className="lichess-home-strip"
        aria-label="Lichess player stats"
      >
        <div className="lichess-home-strip-top">
          <div className="lichess-user-identity">
            <span className="lichess-home-avatar" aria-hidden="true">
              <Piece color="w" type="p" />
            </span>
            {profile.title && (
              <span className="lichess-title-tag">{profile.title}</span>
            )}
            <strong className="lichess-username">@{profile.username}</strong>
          </div>
          {stats && (
            <div className="lichess-home-wdl" aria-label="Win draw loss record">
              <span>
                <b className="w">{stats.win}</b>W
              </span>
              <span>·</span>
              <span>
                <b>{stats.draw}</b>D
              </span>
              <span>·</span>
              <span>
                <b className="l">{stats.loss}</b>L
              </span>
              <span>({stats.all} games)</span>
            </div>
          )}
        </div>

        <div className="lichess-home-ratings">
          {HOME_RATING_CATEGORIES.map(({ key, label, Icon }) => {
            const perf = ratings?.[key];
            const prog = formatProg(perf?.prog);
            return (
              <div
                className="lichess-home-rating-card"
                data-perf={key}
                key={key}
              >
                <span className="lichess-home-rating-label">
                  <Icon size={13} aria-hidden="true" />
                  <span>{label}</span>
                </span>
                <div className="lichess-home-rating-value">
                  <strong>{formatRating(perf)}</strong>
                  {prog && (
                    <span className={`lichess-prog ${prog.tone}`}>
                      {prog.text}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

export function MobileLichessHomeHeader({
  account,
  onResumeGame,
}: {
  account: LichessAccountControl;
  onResumeGame: (game: LichessNowPlayingGame | null) => void;
}) {
  if (account.status !== 'signed_in' || !account.profile) return null;

  const { profile, ratings, stats, activeGame } = account;
  const hasActiveGame = (stats?.playing ?? 0) > 0 || activeGame !== null;

  return (
    <div className="mobile-lichess-home-wrap">
      {hasActiveGame && (
        <div
          className="lichess-resume-banner is-mobile"
          role="region"
          aria-label="Active online game"
        >
          <div className="lichess-resume-info">
            <span className="lichess-live-dot" aria-hidden="true" />
            <div className="lichess-resume-copy">
              <strong>
                {activeGame
                  ? `${activeGame.isMyTurn ? 'Your turn' : 'Active game'} vs ${activeGame.opponent.username}`
                  : 'Active Lichess game'}
              </strong>
              <span>
                {activeGame
                  ? `${activeGame.speed[0].toUpperCase()}${activeGame.speed.slice(1)} · ${activeGame.rated ? 'Rated' : 'Casual'}`
                  : `${stats?.playing ?? 1} game in progress`}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="mobile-resume-online-btn"
            onClick={() => onResumeGame(activeGame)}
          >
            Resume Online Game
          </button>
        </div>
      )}

      <section
        className="mobile-lichess-home"
        aria-label="Lichess player stats"
      >
        <div className="lichess-home-strip-top">
          <div className="lichess-user-identity">
            <span className="lichess-home-avatar" aria-hidden="true">
              <Piece color="w" type="p" />
            </span>
            <div className="mobile-lichess-identity-copy">
              <div className="mobile-lichess-name-line">
                {profile.title && (
                  <span className="lichess-title-tag">{profile.title}</span>
                )}
                <strong className="lichess-username">@{profile.username}</strong>
              </div>
              {stats && (
                <div className="lichess-home-wdl" aria-label="Win draw loss record">
                  <span>
                    <b className="w">{stats.win}</b>W
                  </span>
                  <span>·</span>
                  <span>
                    <b>{stats.draw}</b>D
                  </span>
                  <span>·</span>
                  <span>
                    <b className="l">{stats.loss}</b>L
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mobile-lichess-ratings-head">
          <span>Ratings</span>
        </div>

        <div className="mobile-lichess-ratings" aria-label="Ratings">
          {HOME_RATING_CATEGORIES.map(({ key, label, Icon }) => {
            const perf = ratings?.[key];
            const prog = formatProg(perf?.prog);
            return (
              <div
                className="mobile-lichess-rating-card"
                data-perf={key}
                key={key}
              >
                <span className="mobile-lichess-rating-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <div className="mobile-lichess-rating-num">
                  <strong>{formatRating(perf)}</strong>
                  {prog && (
                    <em className={`lichess-prog ${prog.tone}`}>{prog.text}</em>
                  )}
                </div>
                <span className="mobile-lichess-rating-label">{label}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function MobileLichessSettingsGroup({
  account,
  onDisconnect,
}: {
  account: LichessAccountControl;
  onDisconnect?: () => void;
}) {
  const signedIn = account.status === 'signed_in' && account.profile !== null;
  const authenticating = account.status === 'authenticating';

  return (
    <>
      <h2 id="mobile-lichess-settings-heading">Lichess Account</h2>
      <div
        className="ios-group mobile-lichess-settings"
        role="region"
        aria-labelledby="mobile-lichess-settings-heading"
      >
        {account.error && (
          <p className="lichess-inline-error mobile-lichess-error" role="alert">
            {account.error}
          </p>
        )}

        {!signedIn ? (
          <>
            <div className="pref mobile-lichess-row">
              <span className="mobile-lichess-piece-icon" aria-hidden="true">
                <Piece color="w" type="n" />
              </span>
              <span className="mobile-lichess-row-copy">
                <strong>Lichess Account</strong>
                <small>Play online &amp; auto-sync games</small>
              </span>
            </div>
            <button
              type="button"
              className="pref mobile-lichess-connect-row"
              disabled={authenticating}
              onClick={() => void account.login()}
            >
              <span>
                {authenticating ? 'Connecting to Lichess…' : 'Connect Lichess'}
              </span>
              <ChevronRight className="ios-chevron" aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <div className="pref mobile-lichess-row">
              <span className="mobile-lichess-piece-icon" aria-hidden="true">
                <Piece color="w" type="n" />
              </span>
              <span className="lichess-user-identity">
                {account.profile?.title && (
                  <span className="lichess-title-tag">
                    {account.profile.title}
                  </span>
                )}
                <strong className="lichess-username">
                  @{account.profile?.username}
                </strong>
              </span>
              <button
                type="button"
                className="mobile-lichess-refresh-btn"
                aria-label="Refresh Lichess account"
                onClick={() => void account.refresh()}
              >
                <RefreshCw size={16} aria-hidden="true" />
              </button>
            </div>

            <div
              className="mobile-lichess-settings-ratings"
              aria-label="Lichess ratings"
            >
              {HOME_RATING_CATEGORIES.map(({ key, label }) => {
                const perf = account.ratings?.[key];
                const prog = formatProg(perf?.prog);
                return (
                  <div className="lichess-rating-badge" data-perf={key} key={key}>
                    <span>{label}</span>
                    <strong>
                      {formatRating(perf)}
                      {prog && (
                        <em className={`lichess-prog ${prog.tone}`}>
                          {prog.text}
                        </em>
                      )}
                    </strong>
                  </div>
                );
              })}
            </div>

            <label className="pref">
              <span>Auto-sync recent games</span>
              <input
                type="checkbox"
                role="switch"
                checked={account.autoSync}
                onChange={(event) => account.setAutoSync(event.target.checked)}
              />
            </label>

            <button
              type="button"
              className="pref"
              onClick={() => void account.syncRecentGames()}
              disabled={account.syncing}
            >
              <RefreshCw aria-hidden="true" />
              <span>{account.syncing ? 'Syncing…' : 'Sync recent'}</span>
              <ChevronRight aria-hidden="true" />
            </button>

            <button
              type="button"
              className="pref mobile-lichess-disconnect-row"
              onClick={() => {
                onDisconnect?.();
                void account.logout();
              }}
            >
              <LogOut aria-hidden="true" />
              <span>Disconnect</span>
            </button>
          </>
        )}
      </div>
    </>
  );
}
