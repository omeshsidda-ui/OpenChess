import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Flag,
  Handshake,
  RefreshCw,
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
import { BoardSoundsButton, type BoardSoundsControl } from './BoardSoundsButton';
import type { LichessAccountControl } from './LichessAccountUI';
import { Piece } from './Piece';
import { BotClock, usePlayBoardInteraction } from './PlayBotsSetup';
import {
  FEATURED_SEEK_IDS,
  FRIEND_TIME_PRESETS,
  formatOutcomeHeadline,
  formatPlayerLabel,
  type FriendTimePreset,
  type LichessGameControl,
} from './PlayOnlinePanel';
import { ReviewBoard } from './ReviewBoard';
import './mobile-guided.css';
import './lichess-online.css';

export interface OnlineSeekConfig {
  pool: LichessSeekPoolPreset;
  rated: boolean;
  colorPref: LichessColorPreference;
  subView: 'seek' | 'friend';
}

export function MobilePlayOnlineSetup({
  account,
  game,
  config,
  onConfigChange,
  theme,
  onEnterLive,
  onPlayBots,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  config: OnlineSeekConfig;
  onConfigChange: (next: OnlineSeekConfig) => void;
  theme: 'dark' | 'light';
  onEnterLive: () => void;
  onPlayBots: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const subView = config.subView;
  const setSubView = (next: 'seek' | 'friend') =>
    onConfigChange({ ...config, subView: next });
  const [friendPreset, setFriendPreset] = useState<FriendTimePreset>(
    FRIEND_TIME_PRESETS[4], // 10+0 Rapid
  );
  const [friendRated, setFriendRated] = useState(false);
  const [friendColor, setFriendColor] =
    useState<LichessColorPreference>('random');
  const [friendUsername, setFriendUsername] = useState('');
  const pickerRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = pickerRef.current;
    if (!dialog) return;
    if (pickerOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [pickerOpen]);

  if (account.status !== 'signed_in' || !account.profile) {
    const authenticating = account.status === 'authenticating';
    return (
      <div className="mobile-play-online-setup">
        <div className="play-online-signed-out mobile-online-card">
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
            Classical games, challenge friends by link, and auto-review
            finished games locally.
          </p>
          {account.error && (
            <p className="lichess-inline-error" role="alert">
              {account.error}
            </p>
          )}
          <button
            type="button"
            className="review-game mobile-online-cta"
            disabled={authenticating}
            onClick={() => void account.login()}
          >
            {authenticating ? 'Connecting to Lichess…' : 'Connect Lichess'}
          </button>
          <button
            type="button"
            className="play-online-secondary-btn"
            onClick={onPlayBots}
          >
            Play Bots Offline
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

  const sideText =
    config.colorPref === 'random'
      ? 'Random'
      : config.colorPref === 'white'
        ? 'White'
        : 'Black';

  return (
    <div className="mobile-play-online-setup">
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
                  onEnterLive();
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
                  onClick={() => {
                    void game.acceptIncomingChallenge(challenge.id);
                    onEnterLive();
                  }}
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
        <div className="play-online-setup mobile-online-seek">
          <button
            type="button"
            className="play-online-tc-trigger mobile-online-tc-btn"
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen(true)}
          >
            <span className="play-online-tc-trigger-left">
              <Clock size={18} aria-hidden="true" />
              <span className="mobile-online-tc-copy">
                <strong>{config.pool.label}</strong>
                <small>
                  {config.rated ? 'Rated' : 'Casual'} · {sideText}
                </small>
              </span>
            </span>
            <ChevronDown size={18} aria-hidden="true" />
          </button>

          <div
            className="play-online-quick-row"
            role="group"
            aria-label="Quick time controls"
          >
            {featuredPools.map((pool) => (
              <button
                key={pool.id}
                type="button"
                className={`play-pill${config.pool.id === pool.id ? ' selected' : ''}`}
                aria-pressed={config.pool.id === pool.id}
                onClick={() => onConfigChange({ ...config, pool })}
              >
                {pool.id}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="review-game mobile-online-cta"
            onClick={() => {
              void game.startSeek({
                time: config.pool.timeMinutes,
                increment: config.pool.incrementSeconds,
                rated: config.rated,
                color: config.rated ? 'random' : config.colorPref,
              });
              onEnterLive();
            }}
          >
            <Swords size={19} aria-hidden="true" />
            <span>Start Game</span>
          </button>

          <button
            type="button"
            className="mobile-mode-card mobile-online-friend-btn"
            onClick={() => setSubView('friend')}
          >
            <span
              className="desktop-play-mode-icon mode-play-online"
              aria-hidden="true"
            >
              <Users size={21} />
            </span>
            <span className="mobile-mode-copy">
              <strong>Play a Friend</strong>
              <small>Create a Blitz or Rapid challenge link</small>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>

          <p className="play-mode-note">
            Lichess Board API public seeks support Rapid &amp; Classical. Blitz
            is available in Play a Friend.
          </p>
        </div>
      ) : (
        <div className="play-online-setup mobile-online-friend">
          <div className="play-online-subview-header">
            <button type="button" onClick={() => setSubView('seek')}>
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Public Seeks</span>
            </button>
            <h2>Play a Friend</h2>
          </div>

          <div className="play-online-pool-group">
            <span className="play-online-pool-label">Blitz</span>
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
            <span className="play-online-pool-label">Rapid</span>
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
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="review-game mobile-online-cta"
            onClick={() => {
              void game.createOpenChallengeLink({
                limitSeconds: friendPreset.limitSeconds,
                incrementSeconds: friendPreset.incrementSeconds,
                rated: friendRated,
                color: friendColor,
              });
              onEnterLive();
            }}
          >
            Create Challenge Link
          </button>

          <form
            className="play-online-friend-form mobile-online-friend-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!friendUsername.trim()) return;
              void game.challengeUser(friendUsername, {
                limitSeconds: friendPreset.limitSeconds,
                incrementSeconds: friendPreset.incrementSeconds,
                rated: friendRated,
                color: friendColor,
              });
              onEnterLive();
            }}
          >
            <span className="play-online-pool-label">Or challenge user</span>
            <div className="play-online-input-row">
              <input
                type="text"
                aria-label="Lichess username"
                placeholder="Lichess username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={friendUsername}
                onChange={(event) => setFriendUsername(event.target.value)}
              />
              <button type="submit" disabled={!friendUsername.trim()}>
                Challenge
              </button>
            </div>
          </form>
        </div>
      )}

      <dialog
        ref={pickerRef}
        className={`mobile-sheet play-options-sheet mobile-online-time-sheet ${theme}`}
        aria-labelledby="mobile-choose-time-title"
        onCancel={(event) => {
          event.preventDefault();
          setPickerOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setPickerOpen(false);
        }}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        <div className="mobile-sheet-header">
          <h2 id="mobile-choose-time-title">Choose Time</h2>
          <button
            type="button"
            className="mobile-sheet-close"
            aria-label="Close time picker"
            onClick={() => setPickerOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="mobile-online-sheet-body">
          <div className="play-online-pool-group">
            <span className="play-online-pool-label">Rapid</span>
            <div className="play-online-pool-grid">
              {rapidPools.map((pool) => (
                <button
                  key={pool.id}
                  type="button"
                  className={`play-pill${config.pool.id === pool.id ? ' selected' : ''}`}
                  aria-pressed={config.pool.id === pool.id}
                  onClick={() => onConfigChange({ ...config, pool })}
                >
                  {pool.id}
                </button>
              ))}
            </div>
          </div>

          <div className="play-online-pool-group">
            <span className="play-online-pool-label">Classical</span>
            <div className="play-online-pool-grid">
              {classicalPools.map((pool) => (
                <button
                  key={pool.id}
                  type="button"
                  className={`play-pill${config.pool.id === pool.id ? ' selected' : ''}`}
                  aria-pressed={config.pool.id === pool.id}
                  onClick={() => onConfigChange({ ...config, pool })}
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
                className={`play-pill${config.rated ? ' selected' : ''}`}
                aria-pressed={config.rated}
                onClick={() => onConfigChange({ ...config, rated: true })}
              >
                Rated
              </button>
              <button
                type="button"
                className={`play-pill${!config.rated ? ' selected' : ''}`}
                aria-pressed={!config.rated}
                onClick={() => onConfigChange({ ...config, rated: false })}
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
                  className={`play-pill play-side-pill${config.colorPref === value ? ' selected' : ''}`}
                  aria-pressed={config.colorPref === value}
                  onClick={() =>
                    onConfigChange({ ...config, colorPref: value })
                  }
                >
                  {value === 'random' ? (
                    <span className="play-random-swatch" aria-hidden="true" />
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
            className="review-game play-start-btn"
            onClick={() => setPickerOpen(false)}
          >
            Done
          </button>
        </div>
      </dialog>
    </div>
  );
}

export function MobilePlayOnlineLive({
  account,
  game,
  config,
  boardSounds,
  theme,
  onBack,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  config: OnlineSeekConfig;
  boardSounds: BoardSoundsControl;
  theme: 'dark' | 'light';
  onBack: () => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDialogElement>(null);
  const [modalDismissed, setModalDismissed] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  useEffect(() => {
    setModalDismissed(false);
  }, [game.gameId, game.status === 'gameover']);

  useEffect(() => {
    if (game.status !== 'challenging') setCopiedUrl(null);
  }, [game.status]);

  useEffect(() => {
    const strip = stripRef.current;
    const latest = strip?.querySelector<HTMLElement>('.active');
    if (!strip || !latest) return;
    strip.scrollTo({
      left: latest.offsetLeft - (strip.clientWidth - latest.clientWidth) / 2,
      behavior: 'smooth',
    });
  }, [game.moves.length]);

  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    if (game.status === 'gameover' && game.outcome && !modalDismissed) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [game.status, game.outcome, modalDismissed]);

  const inMatch = game.status === 'playing' || game.status === 'gameover';
  const board = usePlayBoardInteraction(
    game.fen,
    !inMatch ||
      game.status !== 'playing' ||
      game.turn !== game.playerColor ||
      Boolean(game.pendingMoveUci),
    game.playPlayerMove,
  );
  const setupChess = useMemo(() => new Chess(), []);

  const flipped = inMatch ? game.flipped : config.colorPref === 'black';
  const topColor: 'w' | 'b' = flipped ? 'w' : 'b';
  const bottomColor: 'w' | 'b' = flipped ? 'b' : 'w';
  const previewMs = config.pool.timeMinutes * 60_000;
  const topClockMs = inMatch ? game.clocks?.[topColor] ?? null : previewMs;
  const bottomClockMs = inMatch
    ? game.clocks?.[bottomColor] ?? null
    : previewMs;

  const topLabel = inMatch
    ? formatPlayerLabel(
        topColor === 'w' ? game.whitePlayer : game.blackPlayer,
        topColor === 'w' ? 'White' : 'Black',
      )
    : flipped
      ? account.profile
        ? `@${account.profile.username}`
        : 'You'
      : 'Opponent';

  const bottomLabel = inMatch
    ? formatPlayerLabel(
        bottomColor === 'w' ? game.whitePlayer : game.blackPlayer,
        bottomColor === 'w' ? 'White' : 'Black',
      )
    : flipped
      ? 'Opponent'
      : account.profile
        ? `@${account.profile.username}`
        : 'You';

  const opponent =
    game.playerColor === 'w' ? game.blackPlayer : game.whitePlayer;
  const opponentName = opponent?.name || 'Opponent';
  const incomingDrawOffer =
    game.status === 'playing' &&
    game.drawOffer &&
    game.drawOffer.by !== game.playerColor;
  const sentDrawOffer =
    game.status === 'playing' &&
    game.drawOffer &&
    game.drawOffer.by === game.playerColor;
  const canClaimVictory =
    game.status === 'playing' &&
    game.opponentGone?.gone &&
    game.opponentGone.claimWinInSeconds === 0;

  const lastMove = game.moves.at(-1);
  const lastParentFen =
    game.moves.length >= 2
      ? game.moves[game.moves.length - 2].fen
      : undefined;

  const copyLink = async (url: string) => {
    try {
      if (!navigator.clipboard?.writeText) return;
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
    } catch {
      /* Clipboard permission denied or unavailable; keep link visible for manual copy. */
    }
  };

  const handleBack = () => {
    if (game.status === 'seeking') {
      game.cancelSeek();
    } else if (game.status === 'challenging') {
      void game.cancelOutgoingChallenge();
    } else if (game.status === 'gameover') {
      game.leaveGame();
    }
    onBack();
  };

  const speedLabel = game.speed
    ? `${game.speed[0].toUpperCase()}${game.speed.slice(1)}`
    : config.pool.label;

  return (
    <div
      className={`guided mobile-play-live mobile-play-online ${theme}`}
      data-flipped={flipped}
    >
      <header className="guided-header">
        <button aria-label="Back" onClick={handleBack}>
          <ArrowLeft size={20} />
        </button>
        <strong>Play Online</strong>
        <BoardSoundsButton sounds={boardSounds} />
        <button
          aria-label="Flip board"
          disabled={!inMatch}
          onClick={game.flipBoard}
        >
          <RefreshCw size={18} />
        </button>
      </header>

      <div className="guided-eval">
        <span className="mobile-play-meta">
          {game.status === 'seeking'
            ? `Searching · ${config.pool.label} · ${config.rated ? 'Rated' : 'Casual'}`
            : game.status === 'challenging'
              ? 'Play a Friend · Waiting for opponent'
              : `${speedLabel} · ${game.rated ? 'Rated' : 'Casual'}${
                  game.reconnecting
                    ? ' · Reconnecting…'
                    : sentDrawOffer
                      ? ' · Draw offer sent'
                      : ''
                }`}
        </span>
      </div>

      <section className="guided-coach" aria-label="Players and clocks">
        <div className="mobile-play-player-row">
          <span className="mobile-play-avatar" aria-hidden="true">
            <Piece color={topColor} type="p" />
          </span>
          <span className="mobile-play-name">
            <strong title={topLabel}>{topLabel}</strong>
          </span>
          {topClockMs !== null && (
            <BotClock
              ms={topClockMs}
              active={game.status === 'playing' && game.turn === topColor}
            />
          )}
        </div>
        <div className="mobile-play-player-row">
          <span className="mobile-play-avatar" aria-hidden="true">
            <Piece color={bottomColor} type="p" />
          </span>
          <span className="mobile-play-name">
            <strong title={bottomLabel}>{bottomLabel}</strong>
          </span>
          {bottomClockMs !== null && (
            <BotClock
              ms={bottomClockMs}
              active={game.status === 'playing' && game.turn === bottomColor}
            />
          )}
        </div>
      </section>

      <ReviewBoard
        flipped={flipped}
        showRanks
        className="guided-board"
        chess={inMatch ? board.chess : setupChess}
        move={inMatch ? lastMove?.uci ?? null : null}
        parentFen={inMatch ? lastParentFen : undefined}
        badge={null}
        locked={
          !inMatch ||
          game.status !== 'playing' ||
          game.turn !== game.playerColor ||
          Boolean(board.promotion) ||
          Boolean(game.pendingMoveUci)
        }
        selected={inMatch ? board.selected : null}
        destinations={inMatch ? board.destinations : []}
        onSquare={inMatch ? board.clickSquare : () => {}}
        onDrop={inMatch ? board.attemptMove : () => false}
      />

      {!inMatch && (
        <div className="mobile-online-board-overlay" role="status">
          <div className="mobile-online-waiting-pill">
            <span className="mobile-online-waiting-badge" aria-hidden="true">
              {game.status === 'challenging' ? (
                <Users size={22} />
              ) : (
                <Clock size={22} />
              )}
            </span>
            <strong>
              {game.status === 'seeking'
                ? 'Searching…'
                : game.status === 'challenging'
                  ? game.openChallenge?.url
                    ? 'Challenge Link Ready'
                    : `Challenging ${game.outgoingChallenge?.destUser?.name ?? 'friend'}…`
                  : game.error
                    ? 'Unable to connect'
                    : 'Preparing match…'}
            </strong>
            <span>
              {game.status === 'seeking'
                ? `${config.pool.label} · ${config.rated ? 'Rated' : 'Casual'}`
                : game.status === 'challenging'
                  ? game.openChallenge?.url
                    ? 'Share this link with a friend to start'
                    : 'Waiting for opponent to accept on Lichess'
                  : game.error ?? ''}
            </span>
            {game.status === 'challenging' && game.openChallenge?.url && (
              <div className="play-online-link-box mobile-online-link-box">
                <code title={game.openChallenge.url}>
                  {game.openChallenge.url}
                </code>
                <button
                  type="button"
                  onClick={() => void copyLink(game.openChallenge!.url)}
                >
                  {copiedUrl === game.openChallenge.url ? (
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
          </div>
        </div>
      )}

      {(incomingDrawOffer ||
        canClaimVictory ||
        (game.opponentGone?.gone &&
          game.status === 'playing' &&
          !canClaimVictory) ||
        (inMatch && game.error)) && (
        <div
          className="mobile-online-float-alert"
          role={incomingDrawOffer || game.error ? 'alert' : 'status'}
        >
          {game.error ? (
            <span>{game.error}</span>
          ) : incomingDrawOffer ? (
            <>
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
            </>
          ) : canClaimVictory ? (
            <>
              <span>Opponent disconnected</span>
              <div className="play-draw-offer-actions">
                <button
                  type="button"
                  className="accept"
                  onClick={() => void game.claimVictory()}
                >
                  Claim Victory
                </button>
              </div>
            </>
          ) : (
            <span>Opponent disconnected</span>
          )}
        </div>
      )}

      {inMatch && game.moves.length ? (
        <div className="guided-scrubber">
          <div className="guided-strip" ref={stripRef} aria-label="Moves">
            {game.moves.map((m, i) => (
              <button
                key={m.id}
                type="button"
                className={i === game.moves.length - 1 ? 'active' : undefined}
                tabIndex={-1}
              >
                {m.ply % 2 === 1 && <small>{Math.ceil(m.ply / 2)}.</small>}
                <span>{m.san}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="guided-context">
          {game.status === 'seeking'
            ? 'Searching for opponent…'
            : game.status === 'challenging'
              ? 'Waiting for friend…'
              : game.status === 'playing'
                ? game.turn === game.playerColor
                  ? 'Your move'
                  : `${opponentName} to move`
                : game.outcome?.message ?? 'Ready'}
        </div>
      )}

      <div className="guided-controls">
        {game.status === 'seeking' ? (
          <button
            type="button"
            className="guided-secondary mobile-online-cancel-btn"
            onClick={() => {
              game.cancelSeek();
              onBack();
            }}
          >
            <X size={18} aria-hidden="true" />
            <span>Cancel Search</span>
          </button>
        ) : game.status === 'challenging' ? (
          <>
            <button
              type="button"
              className="guided-secondary mobile-online-cancel-btn"
              onClick={() => {
                void game.cancelOutgoingChallenge();
                onBack();
              }}
            >
              <X size={18} aria-hidden="true" />
              <span>Cancel Challenge</span>
            </button>
          </>
        ) : game.status === 'idle' ? (
          <button
            type="button"
            className="guided-secondary mobile-online-cancel-btn"
            onClick={onBack}
          >
            <ArrowLeft size={18} aria-hidden="true" />
            <span>Back to Setup</span>
          </button>
        ) : game.status === 'gameover' && modalDismissed ? (
          <div className="mobile-online-gameover-bar">
            <button
              type="button"
              className={game.savedGame ? 'guided-secondary' : 'guided-primary'}
              onClick={() => {
                game.leaveGame();
                onBack();
              }}
            >
              New Game
            </button>
            {game.savedGame && (
              <button
                type="button"
                className="guided-primary"
                onClick={game.reviewFinishedGame}
              >
                Review Game
              </button>
            )}
          </div>
        ) : (
          <>
            <button
              type="button"
              className="guided-tool"
              onClick={game.flipBoard}
            >
              <RefreshCw size={20} aria-hidden="true" />
              <span>Flip</span>
            </button>
            <button
              type="button"
              className="guided-tool"
              disabled={
                game.status !== 'playing' ||
                game.drawOffer?.by === game.playerColor
              }
              onClick={() => void game.offerDraw()}
            >
              <Handshake size={20} aria-hidden="true" />
              <span>Draw</span>
            </button>
            <button
              type="button"
              className="guided-tool"
              disabled={game.status !== 'playing' || !game.canAbort}
              onClick={() => void game.abort()}
            >
              <X size={20} aria-hidden="true" />
              <span>Abort</span>
            </button>
            <button
              type="button"
              className="guided-tool danger"
              disabled={game.status !== 'playing' || !game.canResign}
              onClick={() => void game.resign()}
            >
              <Flag size={20} aria-hidden="true" />
              <span>Resign</span>
            </button>
          </>
        )}
      </div>

      {board.promotion && (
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
                  onClick={() => board.choosePromotion(piece)}
                >
                  <Piece type={piece} color={board.chess.turn()} />
                </button>
              ))}
            </div>
            <button onClick={board.cancelPromotion}>Cancel</button>
          </div>
        </div>
      )}

      <dialog
        ref={modalRef}
        className="mobile-play-modal mobile-online-modal"
        aria-labelledby="mobile-online-gameover-title"
        onCancel={(event) => {
          event.preventDefault();
          setModalDismissed(true);
        }}
      >
        {game.outcome && (
          <div className="mobile-play-modal-body">
            <button
              type="button"
              className="play-online-modal-close"
              aria-label="Close game result"
              onClick={() => setModalDismissed(true)}
            >
              <X size={18} />
            </button>
            <div className="play-online-outcome-icon" aria-hidden="true">
              <Trophy size={24} />
            </div>
            <h2 id="mobile-online-gameover-title">
              {formatOutcomeHeadline(game.outcome, game.playerColor)}
            </h2>
            <p>{game.outcome.message}</p>
            <div className="play-online-modal-players">
              <span>{game.whitePlayer?.name ?? 'White'}</span>
              <span className="play-outcome-result">{game.outcome.result}</span>
              <span>{game.blackPlayer?.name ?? 'Black'}</span>
            </div>
            <div className="mobile-play-modal-actions">
              {game.savedGame && (
                <button
                  type="button"
                  className="review-game"
                  onClick={game.reviewFinishedGame}
                >
                  Review Game
                </button>
              )}
              <div className="mobile-play-modal-secondary">
                <button
                  type="button"
                  className={game.savedGame ? undefined : 'review-game'}
                  onClick={() => {
                    game.leaveGame();
                    onBack();
                  }}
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
        )}
      </dialog>
    </div>
  );
}
