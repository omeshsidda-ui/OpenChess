import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  Flag,
  Handshake,
  Link2,
  RefreshCw,
  Search,
  Settings,
  Star,
  Swords,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  LICHESS_SEEK_POOLS,
  type LichessColorPreference,
  type LichessSeekPoolPreset,
} from '../lichess';
import { formatClockMs } from '../useBotGame';
import type { LichessPlayerSummary, useLichessGame } from '../useLichessGame';
import { BoardSoundsButton, type BoardSoundsControl } from './BoardSoundsButton';
import type { LichessAccountControl } from './LichessAccountUI';
import { Piece } from './Piece';
import {
  BotClock,
  pairBotMoves,
  usePlayBoardInteraction,
} from './PlayBotsSetup';
import { ReviewBoard } from './ReviewBoard';
import './lichess-online.css';

export type LichessGameControl = ReturnType<typeof useLichessGame>;

export interface FriendTimePreset {
  id: string;
  label: string;
  speed: 'blitz' | 'rapid';
  limitSeconds: number;
  incrementSeconds: number;
}

export const FRIEND_TIME_PRESETS: readonly FriendTimePreset[] = [
  { id: '3+0', label: '3+0 Blitz', speed: 'blitz', limitSeconds: 180, incrementSeconds: 0 },
  { id: '3+2', label: '3+2 Blitz', speed: 'blitz', limitSeconds: 180, incrementSeconds: 2 },
  { id: '5+0', label: '5+0 Blitz', speed: 'blitz', limitSeconds: 300, incrementSeconds: 0 },
  { id: '5+3', label: '5+3 Blitz', speed: 'blitz', limitSeconds: 300, incrementSeconds: 3 },
  { id: '10+0', label: '10+0 Rapid', speed: 'rapid', limitSeconds: 600, incrementSeconds: 0 },
  { id: '15+10', label: '15+10 Rapid', speed: 'rapid', limitSeconds: 900, incrementSeconds: 10 },
];

export const FEATURED_SEEK_IDS = ['10+0', '15+10', '30+0'] as const;

export function formatPlayerLabel(
  player: LichessPlayerSummary | null,
  fallback: string,
): string {
  if (!player) return fallback;
  const prefix = player.title ? `${player.title} ` : '';
  const rating =
    typeof player.rating === 'number'
      ? ` (${player.rating}${player.provisional ? '?' : ''})`
      : '';
  return `${prefix}${player.name}${rating}`;
}

export function formatOutcomeHeadline(
  outcome: NonNullable<LichessGameControl['outcome']>,
  playerColor: 'w' | 'b',
): string {
  if (outcome.reason === 'aborted' || outcome.reason === 'noStart') {
    return 'Game Aborted';
  }
  if (!outcome.winner) return 'Draw';
  return outcome.winner === playerColor ? 'You Won!' : 'You Lost';
}

function PlayerBarIdentity({
  player,
  fallback,
  titleText,
}: {
  player: LichessPlayerSummary | null;
  fallback: string;
  titleText: string;
}) {
  if (!player) {
    return (
      <span className="play-online-player-identity" title={titleText}>
        <strong className="play-online-player-name">{fallback}</strong>
      </span>
    );
  }
  const ratingSuffix =
    typeof player.rating === 'number'
      ? ` (${player.rating}${player.provisional ? '?' : ''})`
      : '';
  return (
    <span className="play-online-player-identity" title={titleText}>
      {player.title && (
        <span className="lichess-title-tag">{player.title}</span>
      )}
      <strong className="play-online-player-name">{player.name}</strong>
      {ratingSuffix && (
        <span className="play-online-player-rating">{ratingSuffix}</span>
      )}
    </span>
  );
}

export function PlayOnlineSetup({
  account,
  game,
  subView,
  onSubViewChange,
  selectedPool,
  onSelectPool,
  colorPref,
  onColorPref,
  onPlayBots,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  subView: 'seek' | 'friend';
  onSubViewChange: (view: 'seek' | 'friend') => void;
  selectedPool: LichessSeekPoolPreset;
  onSelectPool: (pool: LichessSeekPoolPreset) => void;
  colorPref: LichessColorPreference;
  onColorPref: (color: LichessColorPreference) => void;
  onPlayBots?: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [rated, setRated] = useState(true);
  const [friendPreset, setFriendPreset] = useState<FriendTimePreset>(
    FRIEND_TIME_PRESETS[4], // 10+0 Rapid
  );
  const [friendRated, setFriendRated] = useState(false);
  const [friendColor, setFriendColor] = useState<LichessColorPreference>('random');
  const [friendUsername, setFriendUsername] = useState('');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (game.status !== 'challenging') {
      setCopiedUrl(null);
    }
  }, [game.status]);

  const copyLink = async (url: string) => {
    try {
      if (!navigator.clipboard?.writeText) return;
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
    } catch {
      /* Clipboard permission denied or unavailable; keep link visible for manual copy. */
    }
  };

  if (account.status !== 'signed_in' || !account.profile) {
    const authenticating = account.status === 'authenticating';
    return (
      <div className="desktop-play-card-body">
        <div className="play-online-signed-out">
          <div className="play-online-signed-out-head">
            <span className="play-online-signed-out-icon" aria-hidden="true">
              <Zap size={22} />
            </span>
            <div>
              <h2>Play Online on Lichess</h2>
            </div>
          </div>
          <p>
            Connect your free Lichess account with OAuth PKCE to seek Rapid or
            Classical matches, challenge friends by link, and auto-review
            finished games locally.
          </p>
          {account.error && (
            <p className="lichess-inline-error" role="alert">
              {account.error}
            </p>
          )}
          <button
            type="button"
            className="desktop-primary play-online-connect-cta"
            disabled={authenticating}
            onClick={() => void account.login()}
          >
            {authenticating ? 'Connecting to Lichess…' : 'Connect Lichess'}
          </button>
          {onPlayBots && (
            <button
              type="button"
              className="play-online-secondary-btn"
              onClick={onPlayBots}
            >
              Play Bots Offline Instead
            </button>
          )}
        </div>
      </div>
    );
  }

  if (game.status === 'seeking') {
    return (
      <div className="desktop-play-card-body">
        <div className="play-online-waiting-card" role="status">
          <div className="play-online-waiting-badge" aria-hidden="true">
            <Swords size={22} />
          </div>
          <h2>Searching for opponent…</h2>
          <p>
            {selectedPool.label} · {rated ? 'Rated' : 'Casual'} ·{' '}
            {colorPref === 'random'
              ? 'Random side'
              : colorPref === 'white'
                ? 'White'
                : 'Black'}
          </p>
          <button
            type="button"
            className="desktop-secondary play-online-cancel-btn"
            onClick={game.cancelSeek}
          >
            Cancel Search
          </button>
        </div>
      </div>
    );
  }

  if (game.status === 'challenging') {
    const challengeUrl = game.openChallenge?.url;
    return (
      <div className="desktop-play-card-body">
        <div className="play-online-waiting-card" role="status">
          <div className="play-online-waiting-badge" aria-hidden="true">
            {challengeUrl ? <Link2 size={22} /> : <Users size={22} />}
          </div>
          <h2>
            {challengeUrl
              ? 'Challenge Link Ready'
              : `Challenging ${game.outgoingChallenge?.destUser?.name ?? 'friend'}…`}
          </h2>
          <p>
            {challengeUrl
              ? 'Share this Lichess link with a friend. The game starts automatically when they join.'
              : 'Waiting for your opponent to accept on Lichess.'}
          </p>
          {challengeUrl && (
            <div className="play-online-link-box">
              <code title={challengeUrl}>{challengeUrl}</code>
              <button
                type="button"
                onClick={() => void copyLink(challengeUrl)}
              >
                {copiedUrl === challengeUrl ? (
                  <>
                    <Check size={14} aria-hidden="true" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} aria-hidden="true" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          )}
          <button
            type="button"
            className="desktop-secondary play-online-cancel-btn"
            onClick={() => void game.cancelOutgoingChallenge()}
          >
            Cancel Challenge
          </button>
        </div>
      </div>
    );
  }

  const featuredPools = LICHESS_SEEK_POOLS.filter((pool) =>
    (FEATURED_SEEK_IDS as readonly string[]).includes(pool.id),
  );
  const rapidPools = LICHESS_SEEK_POOLS.filter((p) => p.speed === 'rapid');
  const classicalPools = LICHESS_SEEK_POOLS.filter(
    (p) => p.speed === 'classical',
  );
  const blitzFriendPresets = FRIEND_TIME_PRESETS.filter(
    (p) => p.speed === 'blitz',
  );
  const rapidFriendPresets = FRIEND_TIME_PRESETS.filter(
    (p) => p.speed === 'rapid',
  );

  return (
    <div className="desktop-play-card-body">
      {game.error && (
        <p className="lichess-inline-error" role="alert">
          {game.error}
        </p>
      )}

      {account.activeGame && (
        <div className="play-online-incoming-card">
          <div className="play-online-incoming-copy">
            <strong>
              Active game vs {account.activeGame.opponent.username}
            </strong>
            <small>
              {account.activeGame.isMyTurn ? 'Your turn' : 'Opponent turn'} ·{' '}
              {account.activeGame.speed}
            </small>
          </div>
          <div className="play-online-incoming-actions">
            <button
              type="button"
              className="accept"
              onClick={() => {
                if (account.activeGame) {
                  void game.connectToGame(account.activeGame.gameId);
                }
              }}
            >
              Resume
            </button>
          </div>
        </div>
      )}

      {game.incomingChallenges.length > 0 && (
        <div
          className="play-online-incoming-list"
          aria-label="Incoming challenges"
        >
          {game.incomingChallenges.map((challenge) => (
            <div className="play-online-incoming-card" key={challenge.id}>
              <div className="play-online-incoming-copy">
                <strong>
                  {challenge.challenger?.name ?? 'Lichess player'}
                  {challenge.challenger?.rating
                    ? ` (${challenge.challenger.rating})`
                    : ''}
                </strong>
                <small>
                  {challenge.timeControl?.show ?? challenge.speed} ·{' '}
                  {challenge.rated ? 'Rated' : 'Casual'}
                </small>
              </div>
              <div className="play-online-incoming-actions">
                <button
                  type="button"
                  className="accept"
                  onClick={() => void game.acceptIncomingChallenge(challenge.id)}
                >
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void game.declineIncomingChallenge(challenge.id)
                  }
                >
                  Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subView === 'seek' ? (
        <div className="play-online-setup">
          <button
            type="button"
            className="play-online-tc-trigger"
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen((open) => !open)}
          >
            <span className="play-online-tc-trigger-spacer" aria-hidden="true" />
            <span className="play-online-tc-trigger-left">
              <Clock size={17} aria-hidden="true" />
              <span>{selectedPool.label}</span>
            </span>
            <span className="play-online-tc-chevron" aria-hidden="true">
              {pickerOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </span>
          </button>

          {!pickerOpen && (
            <div
              className="play-online-quick-row"
              role="group"
              aria-label="Quick time controls"
            >
              {featuredPools.map((pool) => (
                <button
                  key={pool.id}
                  type="button"
                  className={`play-pill${selectedPool.id === pool.id ? ' selected' : ''}`}
                  aria-pressed={selectedPool.id === pool.id}
                  onClick={() => onSelectPool(pool)}
                >
                  {pool.id}
                </button>
              ))}
            </div>
          )}

          {pickerOpen && (
            <div className="play-online-picker-drawer">
              <div className="play-online-pool-group">
                <span className="play-online-pool-label">
                  <Clock
                    size={13}
                    className="play-online-cat-icon is-rapid"
                    aria-hidden="true"
                  />
                  <span>Rapid</span>
                </span>
                <div className="play-online-pool-grid">
                  {rapidPools.map((pool) => (
                    <button
                      key={pool.id}
                      type="button"
                      className={`play-pill${selectedPool.id === pool.id ? ' selected' : ''}`}
                      aria-pressed={selectedPool.id === pool.id}
                      onClick={() => onSelectPool(pool)}
                    >
                      {pool.id}
                    </button>
                  ))}
                </div>
              </div>

              <div className="play-online-pool-group">
                <span className="play-online-pool-label">
                  <Crown
                    size={13}
                    className="play-online-cat-icon is-classical"
                    aria-hidden="true"
                  />
                  <span>Classical</span>
                </span>
                <div className="play-online-pool-grid">
                  {classicalPools.map((pool) => (
                    <button
                      key={pool.id}
                      type="button"
                      className={`play-pill${selectedPool.id === pool.id ? ' selected' : ''}`}
                      aria-pressed={selectedPool.id === pool.id}
                      onClick={() => onSelectPool(pool)}
                    >
                      {pool.id}
                    </button>
                  ))}
                </div>
              </div>

              <div className="play-online-pool-group">
                <span className="play-online-pool-label">Match type</span>
                <div className="play-pill-grid play-mode-grid">
                  <button
                    type="button"
                    className={`play-pill${rated ? ' selected' : ''}`}
                    aria-pressed={rated}
                    onClick={() => setRated(true)}
                  >
                    Rated
                  </button>
                  <button
                    type="button"
                    className={`play-pill${!rated ? ' selected' : ''}`}
                    aria-pressed={!rated}
                    onClick={() => setRated(false)}
                  >
                    Casual
                  </button>
                </div>
              </div>

              <div className="play-online-pool-group">
                <span className="play-online-pool-label">Side</span>
                <div className="play-pill-grid play-side-grid">
                  {(
                    [
                      ['random', 'Random'],
                      ['white', 'White'],
                      ['black', 'Black'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      className={`play-pill play-side-pill${colorPref === value ? ' selected' : ''}`}
                      aria-pressed={colorPref === value}
                      onClick={() => onColorPref(value)}
                    >
                      {value === 'random' ? (
                        <span
                          className="play-random-swatch"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="play-side-piece" aria-hidden="true">
                          <Piece
                            color={value === 'white' ? 'w' : 'b'}
                            type="k"
                          />
                        </span>
                      )}
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            className="desktop-primary play-online-start-btn"
            onClick={() =>
              void game.startSeek({
                time: selectedPool.timeMinutes,
                increment: selectedPool.incrementSeconds,
                rated,
                color: rated ? 'random' : colorPref,
              })
            }
          >
            <Swords size={18} aria-hidden="true" />
            <span>Start Game</span>
          </button>

          <button
            type="button"
            className="play-online-secondary-btn"
            onClick={() => onSubViewChange('friend')}
          >
            <Users size={17} aria-hidden="true" />
            <span>Play a Friend</span>
          </button>

          <p className="play-mode-note">
            Lichess Board API public seeks support Rapid &amp; Classical. Blitz
            is available in Play a Friend.
          </p>
        </div>
      ) : (
        <div className="play-online-setup play-online-friend-setup">
          <div className="play-online-subview-header">
            <span className="play-online-subview-title">
              <Users size={17} aria-hidden="true" />
              <h2>Play a Friend</h2>
            </span>
            <button
              type="button"
              className="play-online-subview-back"
              onClick={() => onSubViewChange('seek')}
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span>Public Seeks</span>
            </button>
          </div>

          <div className="play-online-pool-group">
            <span className="play-online-pool-label">
              <Zap
                size={13}
                className="play-online-cat-icon is-blitz"
                aria-hidden="true"
              />
              <span>Blitz</span>
            </span>
            <div className="play-online-pool-grid">
              {blitzFriendPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`play-pill${friendPreset.id === preset.id ? ' selected' : ''}`}
                  aria-pressed={friendPreset.id === preset.id}
                  onClick={() => setFriendPreset(preset)}
                >
                  {preset.id}
                </button>
              ))}
            </div>
          </div>

          <div className="play-online-pool-group">
            <span className="play-online-pool-label">
              <Clock
                size={13}
                className="play-online-cat-icon is-rapid"
                aria-hidden="true"
              />
              <span>Rapid</span>
            </span>
            <div className="play-online-pool-grid">
              {rapidFriendPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`play-pill${friendPreset.id === preset.id ? ' selected' : ''}`}
                  aria-pressed={friendPreset.id === preset.id}
                  onClick={() => setFriendPreset(preset)}
                >
                  {preset.id}
                </button>
              ))}
            </div>
          </div>

          <div className="play-online-pool-group">
            <span className="play-online-pool-label">Match type &amp; side</span>
            <div className="play-pill-grid play-mode-grid">
              <button
                type="button"
                className={`play-pill${friendRated ? ' selected' : ''}`}
                aria-pressed={friendRated}
                onClick={() => setFriendRated(true)}
              >
                Rated
              </button>
              <button
                type="button"
                className={`play-pill${!friendRated ? ' selected' : ''}`}
                aria-pressed={!friendRated}
                onClick={() => setFriendRated(false)}
              >
                Casual
              </button>
            </div>
            <div className="play-pill-grid play-side-grid">
              {(
                [
                  ['random', 'Random'],
                  ['white', 'White'],
                  ['black', 'Black'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`play-pill play-side-pill${friendColor === value ? ' selected' : ''}`}
                  aria-pressed={friendColor === value}
                  onClick={() => setFriendColor(value)}
                >
                  {value === 'random' ? (
                    <span
                      className="play-random-swatch"
                      aria-hidden="true"
                    />
                  ) : (
                    <span className="play-side-piece" aria-hidden="true">
                      <Piece
                        color={value === 'white' ? 'w' : 'b'}
                        type="k"
                      />
                    </span>
                  )}
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="desktop-primary play-online-start-btn play-online-friend-cta"
            onClick={() =>
              void game.createOpenChallengeLink({
                limitSeconds: friendPreset.limitSeconds,
                incrementSeconds: friendPreset.incrementSeconds,
                rated: friendRated,
                color: friendColor,
              })
            }
          >
            <Link2 size={17} aria-hidden="true" />
            <span>Create Challenge Link</span>
          </button>

          <form
            className="play-online-friend-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!friendUsername.trim()) return;
              void game.challengeUser(friendUsername, {
                limitSeconds: friendPreset.limitSeconds,
                incrementSeconds: friendPreset.incrementSeconds,
                rated: friendRated,
                color: friendColor,
              });
            }}
          >
            <span className="play-online-pool-label">Or challenge user</span>
            <div className="play-online-input-row">
              <div className="play-online-search-field">
                <Search size={15} aria-hidden="true" />
                <input
                  type="text"
                  aria-label="Lichess username"
                  placeholder="Lichess username"
                  value={friendUsername}
                  onChange={(event) => setFriendUsername(event.target.value)}
                />
              </div>
              <button type="submit" disabled={!friendUsername.trim()}>
                Challenge
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function PlayOnlineLive({
  game,
  modalDismissed,
}: {
  game: LichessGameControl;
  modalDismissed: boolean;
}) {
  const movesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = movesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [game.moves.length]);

  const pairs = useMemo(() => pairBotMoves(game.moves), [game.moves]);
  const lastPly = game.moves.at(-1)?.ply;
  const opponent =
    game.playerColor === 'w' ? game.blackPlayer : game.whitePlayer;
  const opponentName = opponent?.name || 'Opponent';
  const incomingDrawOffer =
    game.drawOffer && game.drawOffer.by !== game.playerColor;
  const sentDrawOffer =
    game.drawOffer && game.drawOffer.by === game.playerColor;
  const speedText = game.speed
    ? `${game.speed.charAt(0).toUpperCase()}${game.speed.slice(1)}`
    : null;
  const modeBadge = speedText
    ? `${speedText} · ${game.rated ? 'Rated' : 'Casual'}`
    : null;

  return (
    <div className="desktop-play-live">
      {game.error && (
        <p className="lichess-inline-error" role="alert">
          {game.error}
        </p>
      )}

      {game.outcome && modalDismissed ? (
        <div className="play-outcome-card" role="status">
          <div className="play-outcome-top">
            <strong>{game.outcome.termination}</strong>
            <span className="play-outcome-result">{game.outcome.result}</span>
          </div>
          <h2>{game.outcome.message}</h2>
          <div className="play-outcome-actions">
            {game.savedGame && (
              <button
                type="button"
                className="desktop-primary"
                onClick={game.reviewFinishedGame}
              >
                Review Game
              </button>
            )}
            <div className="play-outcome-row">
              <button
                type="button"
                className={game.savedGame ? 'desktop-secondary' : 'desktop-primary'}
                onClick={game.leaveGame}
              >
                New Game
              </button>
              {game.gameUrl && (
                <a
                  className="play-online-external-link"
                  href={game.gameUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>Lichess</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`play-status-banner${game.turn === game.playerColor && game.status === 'playing' ? ' thinking' : ''}`}
          role="status"
        >
          <span className="play-status-main">
            {game.status === 'playing' && !game.reconnecting && (
              <span
                className={`play-status-dot${game.turn === game.playerColor ? ' active' : ''}`}
                aria-hidden="true"
              />
            )}
            <span>
              {game.outcome
                ? game.outcome.message
                : game.reconnecting
                  ? 'Reconnecting to Lichess…'
                  : game.turn === game.playerColor
                    ? 'Your turn'
                    : `${opponentName} to move`}
            </span>
          </span>
          {modeBadge && (
            <span className="play-status-mode-pill">{modeBadge}</span>
          )}
        </div>
      )}

      {incomingDrawOffer && (
        <div className="play-draw-offer-banner" role="alert">
          <span>Opponent offered a draw</span>
          <div className="play-draw-offer-actions">
            <button
              type="button"
              className="accept"
              onClick={() => void game.acceptDraw()}
            >
              Accept
            </button>
            <button type="button" onClick={() => void game.declineDraw()}>
              Decline
            </button>
          </div>
        </div>
      )}

      {sentDrawOffer && (
        <div className="play-hint-banner" role="status">
          Draw offer sent
        </div>
      )}

      {game.opponentGone?.gone && game.status === 'playing' && (
        <div className="play-draw-offer-banner" role="status">
          <span>Opponent disconnected</span>
          {game.opponentGone.claimWinInSeconds === 0 && (
            <div className="play-draw-offer-actions">
              <button
                type="button"
                className="accept"
                onClick={() => void game.claimVictory()}
              >
                Claim Victory
              </button>
            </div>
          )}
        </div>
      )}

      <div
        className="desktop-play-moves"
        ref={movesRef}
        aria-label="Game moves"
      >
        {pairs.length ? (
          pairs.map((pair) => (
            <div className="move-pair" key={pair.number}>
              <span className="move-number">{pair.number}.</span>
              {pair.white && (
                <span
                  className={`move-row move-w${pair.white.ply === lastPly ? ' is-last' : ''}`}
                >
                  <strong>{pair.white.san}</strong>
                </span>
              )}
              {pair.black && (
                <span
                  className={`move-row move-b${pair.black.ply === lastPly ? ' is-last' : ''}`}
                >
                  <strong>{pair.black.san}</strong>
                </span>
              )}
            </div>
          ))
        ) : (
          <p className="empty">Make your move on the board.</p>
        )}
      </div>

      <div className="desktop-play-actions">
        <button type="button" onClick={game.flipBoard}>
          <RefreshCw size={17} aria-hidden="true" />
          <span>Flip</span>
        </button>
        <button
          type="button"
          disabled={
            game.status !== 'playing' ||
            game.drawOffer?.by === game.playerColor
          }
          onClick={() => void game.offerDraw()}
        >
          <Handshake size={17} aria-hidden="true" />
          <span>Draw</span>
        </button>
        <button
          type="button"
          disabled={game.status !== 'playing' || !game.canAbort}
          onClick={() => void game.abort()}
        >
          <X size={17} aria-hidden="true" />
          <span>Abort</span>
        </button>
        <button
          type="button"
          className="danger"
          disabled={game.status !== 'playing' || !game.canResign}
          onClick={() => void game.resign()}
        >
          <Flag size={17} aria-hidden="true" />
          <span>Resign</span>
        </button>
      </div>
    </div>
  );
}

export function DesktopPlayOnlineView({
  account,
  game,
  boardSounds,
  reviewTitleRef,
  onBack,
  onOpenSettings,
  onPlayBots,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  boardSounds?: BoardSoundsControl;
  reviewTitleRef: React.RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onOpenSettings: () => void;
  onPlayBots: () => void;
}) {
  const [selectedPool, setSelectedPool] = useState<LichessSeekPoolPreset>(
    LICHESS_SEEK_POOLS[0],
  );
  const [subView, setSubView] = useState<'seek' | 'friend'>('seek');
  const [colorPref, setColorPref] = useState<LichessColorPreference>('random');
  const [modalDismissed, setModalDismissed] = useState(false);

  useEffect(() => {
    setModalDismissed(false);
  }, [game.gameId, game.status === 'gameover']);

  useEffect(() => {
    if (game.status === 'playing' || game.status === 'gameover') {
      setSubView('seek');
    }
  }, [game.status]);

  const inMatch = game.status === 'playing' || game.status === 'gameover';
  const playBoard = usePlayBoardInteraction(
    game.fen,
    game.status !== 'playing' ||
      game.turn !== game.playerColor ||
      Boolean(game.pendingMoveUci),
    game.playPlayerMove,
  );
  const setupChess = useMemo(() => new Chess(), []);

  const flipped = inMatch ? game.flipped : colorPref === 'black';
  const topColor: 'w' | 'b' = flipped ? 'w' : 'b';
  const bottomColor: 'w' | 'b' = flipped ? 'b' : 'w';

  const previewMs = selectedPool.timeMinutes * 60_000;
  const topClockMs = inMatch ? game.clocks?.[topColor] ?? null : previewMs;
  const bottomClockMs = inMatch
    ? game.clocks?.[bottomColor] ?? null
    : previewMs;

  const setupSelfPlayer: LichessPlayerSummary | null = account.profile
    ? {
        name: `@${account.profile.username}`,
        rating: account.ratings?.[selectedPool.speed]?.rating,
      }
    : null;

  const topPlayer = inMatch
    ? topColor === 'w'
      ? game.whitePlayer
      : game.blackPlayer
    : flipped
      ? setupSelfPlayer
      : null;

  const bottomPlayer = inMatch
    ? bottomColor === 'w'
      ? game.whitePlayer
      : game.blackPlayer
    : flipped
      ? null
      : setupSelfPlayer;

  const topFallback = inMatch
    ? topColor === 'w'
      ? 'White'
      : 'Black'
    : flipped
      ? 'You'
      : 'Opponent';

  const bottomFallback = inMatch
    ? bottomColor === 'w'
      ? 'White'
      : 'Black'
    : flipped
      ? 'Opponent'
      : 'You';

  const topLabel = formatPlayerLabel(topPlayer, topFallback);
  const bottomLabel = formatPlayerLabel(bottomPlayer, bottomFallback);

  const lastMove = game.moves.at(-1);
  const lastParentFen =
    game.moves.length >= 2
      ? game.moves[game.moves.length - 2].fen
      : undefined;

  return (
    <main className="desktop-workspace play-online-workspace">
      <section className="board-column" aria-label="Chess board">
        <div className="player play-player">
          <span
            className={`desktop-player-icon side-${topColor}`}
            aria-hidden="true"
          >
            <Piece color={topColor} type="p" />
          </span>
          <PlayerBarIdentity
            player={topPlayer}
            fallback={topFallback}
            titleText={topLabel}
          />
          {topClockMs !== null && (
            <BotClock
              ms={topClockMs}
              active={game.status === 'playing' && game.turn === topColor}
            />
          )}
        </div>

        <div className="board-wrap play-no-rail play-online-board-wrap">
          <div className="board-area">
            <ReviewBoard
              flipped={flipped}
              showRanks
              className="chessboard"
              chess={inMatch ? playBoard.chess : setupChess}
              move={inMatch ? lastMove?.uci ?? null : null}
              parentFen={inMatch ? lastParentFen : undefined}
              badge={null}
              locked={
                !inMatch ||
                game.status !== 'playing' ||
                game.turn !== game.playerColor ||
                Boolean(playBoard.promotion) ||
                Boolean(game.pendingMoveUci)
              }
              selected={inMatch ? playBoard.selected : null}
              destinations={inMatch ? playBoard.destinations : []}
              onSquare={inMatch ? playBoard.clickSquare : () => {}}
              onDrop={inMatch ? playBoard.attemptMove : () => false}
            />
          </div>

          {game.status === 'gameover' && game.outcome && !modalDismissed && (
            <div className="play-online-modal-backdrop">
              <div
                className="play-online-outcome-modal"
                role="dialog"
                aria-labelledby="play-online-outcome-title"
              >
                <button
                  type="button"
                  className="play-online-modal-close"
                  aria-label="Close game result"
                  onClick={() => setModalDismissed(true)}
                >
                  <X size={18} />
                </button>
                <div
                  className={`play-online-outcome-icon${
                    game.outcome.winner === game.playerColor
                      ? ' is-win'
                      : game.outcome.winner
                        ? ' is-loss'
                        : ''
                  }`}
                  aria-hidden="true"
                >
                  <Trophy size={24} />
                </div>
                <h2
                  id="play-online-outcome-title"
                  className="play-online-modal-title"
                >
                  {formatOutcomeHeadline(game.outcome, game.playerColor)}
                </h2>
                <p className="play-online-modal-sub">
                  {game.outcome.message}
                </p>
                <div className="play-online-modal-players">
                  <span className="play-online-modal-player">
                    <span
                      className="play-online-color-sq side-w"
                      aria-hidden="true"
                    />
                    <span className="play-online-modal-player-name">
                      {game.whitePlayer?.name ?? 'White'}
                    </span>
                  </span>
                  <span className="play-outcome-result">
                    {game.outcome.result}
                  </span>
                  <span className="play-online-modal-player is-black">
                    <span
                      className="play-online-color-sq side-b"
                      aria-hidden="true"
                    />
                    <span className="play-online-modal-player-name">
                      {game.blackPlayer?.name ?? 'Black'}
                    </span>
                  </span>
                </div>
                <div className="play-online-modal-actions">
                  {game.savedGame && (
                    <button
                      type="button"
                      className="desktop-primary"
                      onClick={game.reviewFinishedGame}
                    >
                      <Star size={17} fill="currentColor" aria-hidden="true" />
                      <span>Review Game</span>
                    </button>
                  )}
                  <div className="play-online-modal-secondary">
                    <button
                      type="button"
                      className={game.savedGame ? 'desktop-secondary' : 'desktop-primary'}
                      onClick={game.leaveGame}
                    >
                      New Game
                    </button>
                    {game.gameUrl && (
                      <a
                        className="play-online-external-link"
                        href={game.gameUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span>Lichess</span>
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="player play-player white-player">
          <span
            className={`desktop-player-icon side-${bottomColor}`}
            aria-hidden="true"
          >
            <Piece color={bottomColor} type="p" />
          </span>
          <PlayerBarIdentity
            player={bottomPlayer}
            fallback={bottomFallback}
            titleText={bottomLabel}
          />
          {bottomClockMs !== null && (
            <BotClock
              ms={bottomClockMs}
              active={game.status === 'playing' && game.turn === bottomColor}
            />
          )}
        </div>

        {playBoard.promotion && (
          <div
            className="promotion-overlay"
            role="dialog"
            aria-label="Choose promotion piece"
          >
            <div className="promotion-box">
              <strong>Promote pawn</strong>
              <div>
                {['q', 'r', 'b', 'n'].map((piece) => (
                  <button
                    key={piece}
                    aria-label={`Promote to ${{ q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[piece]}`}
                    onClick={() => playBoard.choosePromotion(piece)}
                  >
                    <Piece type={piece} color={playBoard.chess.turn()} />
                  </button>
                ))}
              </div>
              <button onClick={playBoard.cancelPromotion}>Cancel</button>
            </div>
          </div>
        )}
      </section>

      <section
        className="desktop-review-card"
        aria-labelledby="desktop-play-online-title"
      >
        <header className="desktop-review-header">
          <button
            aria-label="Back"
            onClick={() => {
              if (game.status === 'seeking') {
                game.cancelSeek();
              } else if (game.status === 'challenging') {
                void game.cancelOutgoingChallenge();
              } else if (!inMatch && subView === 'friend') {
                setSubView('seek');
              } else {
                onBack();
              }
            }}
          >
            <ArrowLeft size={19} />
          </button>
          <h1 id="desktop-play-online-title" tabIndex={-1} ref={reviewTitleRef}>
            Play Online
          </h1>
          {boardSounds && <BoardSoundsButton sounds={boardSounds} />}
          <button aria-label="Play settings" onClick={onOpenSettings}>
            <Settings size={18} />
          </button>
        </header>

        {inMatch ? (
          <PlayOnlineLive game={game} modalDismissed={modalDismissed} />
        ) : (
          <PlayOnlineSetup
            account={account}
            game={game}
            subView={subView}
            onSubViewChange={setSubView}
            selectedPool={selectedPool}
            onSelectPool={setSelectedPool}
            colorPref={colorPref}
            onColorPref={setColorPref}
            onPlayBots={onPlayBots}
          />
        )}
      </section>
    </main>
  );
}
