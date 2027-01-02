import { navigateToLichess } from './onlineEntry';
import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import { ArrowLeft, Link2, Search } from 'lucide-react';
import { RatingCategoryIcon } from '@/shared/icons';
import {
  LICHESS_SEEK_POOLS,
  type LichessColorPreference,
  type LichessSeekPoolPreset,
} from './lichess';
import type { LichessPlayerSummary, useLichessGame } from './useLichessGame';
import type { LichessAccountControl } from './LichessAccountUI';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { Piece } from '@/shared/board/Piece';
import { usePlayBoardInteraction } from '@/shared/board/playBoardShared';
import { START_FEN } from '@/shared/board/playGameShared';
import { usePremovePreference } from '@/shared/board/premove';
import { triggerHaptic } from '@/shared/lib/nativeMotion';

export type LichessGameControl = ReturnType<typeof useLichessGame>;

export interface FriendTimePreset {
  id: string;
  label: string;
  speed: 'blitz' | 'rapid';
  limitSeconds: number;
  incrementSeconds: number;
}

export const FRIEND_TIME_PRESETS: readonly FriendTimePreset[] = [
  {
    id: '3+0',
    label: '3+0 Blitz',
    speed: 'blitz',
    limitSeconds: 180,
    incrementSeconds: 0,
  },
  {
    id: '3+2',
    label: '3+2 Blitz',
    speed: 'blitz',
    limitSeconds: 180,
    incrementSeconds: 2,
  },
  {
    id: '5+0',
    label: '5+0 Blitz',
    speed: 'blitz',
    limitSeconds: 300,
    incrementSeconds: 0,
  },
  {
    id: '5+3',
    label: '5+3 Blitz',
    speed: 'blitz',
    limitSeconds: 300,
    incrementSeconds: 3,
  },
  {
    id: '10+0',
    label: '10+0 Rapid',
    speed: 'rapid',
    limitSeconds: 600,
    incrementSeconds: 0,
  },
  {
    id: '15+10',
    label: '15+10 Rapid',
    speed: 'rapid',
    limitSeconds: 900,
    incrementSeconds: 10,
  },
];

export const FEATURED_SEEK_IDS = ['10+0', '15+10', '30+0'] as const;
export const FEATURED_POOLS = LICHESS_SEEK_POOLS.filter((pool) =>
  (FEATURED_SEEK_IDS as readonly string[]).includes(pool.id),
);
export const RAPID_POOLS = LICHESS_SEEK_POOLS.filter(
  (p) => p.speed === 'rapid',
);
export const CLASSICAL_POOLS = LICHESS_SEEK_POOLS.filter(
  (p) => p.speed === 'classical',
);
const BLITZ_FRIEND_PRESETS = FRIEND_TIME_PRESETS.filter(
  (p) => p.speed === 'blitz',
);
const RAPID_FRIEND_PRESETS = FRIEND_TIME_PRESETS.filter(
  (p) => p.speed === 'rapid',
);
export const SETUP_INITIAL_CHESS = new Chess();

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

export function useCopyLink(active: boolean) {
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  if (!active && copiedUrl !== null) {
    setCopiedUrl(null);
  }

  const copyLink = async (url: string) => {
    try {
      if (!navigator.clipboard?.writeText) return;
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
    } catch {
      /* Clipboard permission denied or unavailable; keep link visible for manual copy. */
    }
  };

  return { copiedUrl: active ? copiedUrl : null, copyLink };
}

export function useOnlinePlayViewModel({
  account,
  game,
  pool,
  colorPref,
  rated = true,
  boardSounds,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  pool: LichessSeekPoolPreset;
  colorPref: LichessColorPreference;
  rated?: boolean;
  boardSounds?: BoardSoundsControl;
}) {
  const inMatch = game.status === 'playing' || game.status === 'gameover';
  const premove = usePremovePreference();
  const board = usePlayBoardInteraction(
    game.fen,
    game.status !== 'playing' ||
      !game.gameReady ||
      game.turn !== game.playerColor ||
      Boolean(game.pendingMoveUci),
    game.playPlayerMove,
    {
      premove: {
        enabled: premove.enabled,
        active:
          game.status === 'playing' &&
          game.gameReady &&
          (game.turn !== game.playerColor || Boolean(game.pendingMoveUci)),
        playerColor: game.playerColor,
        canExecute:
          game.status === 'playing' &&
          game.gameReady &&
          game.turn === game.playerColor &&
          !game.pendingMoveUci,
        resetKey: `${game.gameId ?? 'none'}:${game.status}:${game.moveRollbackCount}`,
      },
      onPremoveQueued: () => {
        boardSounds?.play?.('premove');
        triggerHaptic('light');
      },
      onIllegalDrop: () => {
        boardSounds?.play?.('illegal');
        triggerHaptic('error');
      },
    },
  );

  const flipped = inMatch ? game.flipped : !rated && colorPref === 'black';
  const topColor: 'w' | 'b' = flipped ? 'w' : 'b';
  const bottomColor: 'w' | 'b' = flipped ? 'b' : 'w';
  const previewMs = pool.timeMinutes * 60_000;
  const topClockMs = inMatch ? (game.clocks?.[topColor] ?? null) : previewMs;
  const bottomClockMs = inMatch
    ? (game.clocks?.[bottomColor] ?? null)
    : previewMs;

  const setupSelfPlayer: LichessPlayerSummary | null = account.profile
    ? {
        name: `@${account.profile.username}`,
        rating: account.ratings?.[pool.speed]?.rating,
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

  const opponent =
    game.playerColor === 'w' ? game.blackPlayer : game.whitePlayer;

  return {
    inMatch,
    board,
    flipped,
    topColor,
    bottomColor,
    topClockMs,
    bottomClockMs,
    topPlayer,
    bottomPlayer,
    topFallback,
    bottomFallback,
    topLabel: formatPlayerLabel(topPlayer, topFallback),
    bottomLabel: formatPlayerLabel(bottomPlayer, bottomFallback),
    opponentName: opponent?.name || 'Opponent',
    incomingDrawOffer:
      game.status === 'playing' &&
      game.drawOffer &&
      game.drawOffer.by !== game.playerColor,
    sentDrawOffer:
      game.status === 'playing' &&
      game.drawOffer &&
      game.drawOffer.by === game.playerColor,
    canClaimVictory:
      game.status === 'playing' &&
      game.opponentGone?.gone &&
      game.opponentGone.claimWinInSeconds === 0,
    lastMove: game.moves.at(-1),
    lastParentFen:
      game.moves.length >= 2
        ? game.moves[game.moves.length - 2].fen
        : game.moves.length === 1
          ? START_FEN
          : undefined,
  };
}

export function OnlinePoolNote() {
  return (
    <p className="play-mode-note">
      Choose Rapid or Classical for a public game. For Blitz, choose Play a
      Friend.
    </p>
  );
}

export function OnlineSignedOutCard({
  account,
  cardClass,
  ctaClass,
  onPlayBots,
}: {
  account: LichessAccountControl;
  cardClass?: string;
  ctaClass: string;
  onPlayBots?: () => void;
}) {
  const [loginFailed, setLoginFailed] = useState(false);
  const [startingLogin, setStartingLogin] = useState(false);
  const authenticating = startingLogin || account.status === 'authenticating';

  useEffect(() => {
    const onPageShow = () => setStartingLogin(false);
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  function connect() {
    setLoginFailed(false);
    setStartingLogin(true);
    void account.login({ navigate: navigateToLichess }).catch(() => {
      setLoginFailed(true);
      setStartingLogin(false);
    });
  }
  const error = account.error ?? account.refreshError ?? account.syncError;
  return (
    <div
      className={
        cardClass
          ? `play-online-signed-out ${cardClass}`
          : 'play-online-signed-out'
      }
    >
      <h2>Play on Lichess</h2>
      <p>
        Connect your free account to find a match, challenge a friend and sync
        your ratings and games.
      </p>
      {(error || loginFailed) && (
        <p className="lichess-inline-error" role="alert">
          {error ?? 'Could not start Lichess sign-in. Try again.'}
        </p>
      )}
      <button
        type="button"
        className={ctaClass}
        disabled={authenticating}
        onClick={connect}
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
  );
}

export function OnlineIncomingBanners({
  account,
  game,
  onEnterLive,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  onEnterLive?: () => void;
}) {
  const localActive =
    !account.activeGame && game.status === 'playing' && Boolean(game.gameId);
  const localOpponent =
    game.playerColor === 'w'
      ? (game.blackPlayer?.name ?? 'Opponent')
      : (game.whitePlayer?.name ?? 'Opponent');

  return (
    <>
      {account.activeGame ? (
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
                  onEnterLive?.();
                }
              }}
            >
              Resume
            </button>
          </div>
        </div>
      ) : (
        localActive && (
          <div className="play-online-incoming-card">
            <div className="play-online-incoming-copy">
              <strong>Active game vs {localOpponent}</strong>
              <small>
                {game.turn === game.playerColor ? 'Your turn' : 'Opponent turn'}
                {game.speed ? ` · ${game.speed}` : ''}
              </small>
            </div>
            <div className="play-online-incoming-actions">
              <button
                type="button"
                className="accept"
                onClick={() => onEnterLive?.()}
              >
                Resume
              </button>
            </div>
          </div>
        )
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
                    onEnterLive?.();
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
    </>
  );
}

export function OnlineFriendSetup({
  variant,
  game,
  initialUsername = '',
  onBackToSeek,
  onEnterLive,
}: {
  variant: 'desktop' | 'mobile';
  game: LichessGameControl;
  initialUsername?: string;
  onBackToSeek?: () => void;
  onEnterLive?: () => void;
}) {
  const [friendPreset, setFriendPreset] = useState<FriendTimePreset>(
    FRIEND_TIME_PRESETS[4], // 10+0 Rapid
  );
  const [friendRated, setFriendRated] = useState(false);
  const [friendColor, setFriendColor] =
    useState<LichessColorPreference>('random');
  const [friendUsername, setFriendUsername] = useState(initialUsername);

  const isMobile = variant === 'mobile';

  return (
    <div
      className={
        isMobile
          ? 'play-online-setup mobile-online-friend'
          : 'play-online-setup play-online-friend-setup'
      }
    >
      {!isMobile && onBackToSeek && (
        <div className="play-online-subview-header">
          <button
            type="button"
            className="play-online-subview-back"
            onClick={onBackToSeek}
          >
            <ArrowLeft size={18} aria-hidden="true" />
            <span>Public Seeks</span>
          </button>
          <h2>Play a Friend</h2>
        </div>
      )}

      <div className="play-online-pool-group">
        <span className="play-online-pool-label">
          <RatingCategoryIcon kind="blitz" size={16} />
          <span>Blitz</span>
        </span>
        <div className="play-online-pool-grid">
          {BLITZ_FRIEND_PRESETS.map((preset) => (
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
          <RatingCategoryIcon kind="rapid" size={16} />
          <span>Rapid</span>
        </span>
        <div className="play-online-pool-grid">
          {RAPID_FRIEND_PRESETS.map((preset) => (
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
              {!isMobile &&
                (value === 'random' ? (
                  <span className="play-random-swatch" aria-hidden="true" />
                ) : (
                  <span className="play-side-piece" aria-hidden="true">
                    <Piece color={value === 'white' ? 'w' : 'b'} type="k" />
                  </span>
                ))}
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        className={
          isMobile
            ? 'review-game mobile-online-cta'
            : 'desktop-primary play-online-start-btn play-online-friend-cta'
        }
        onClick={() => {
          void game.createOpenChallengeLink({
            limitSeconds: friendPreset.limitSeconds,
            incrementSeconds: friendPreset.incrementSeconds,
            rated: friendRated,
            color: friendColor,
          });
          onEnterLive?.();
        }}
      >
        {!isMobile && <Link2 size={17} aria-hidden="true" />}
        {isMobile ? (
          'Create Challenge Link'
        ) : (
          <span>Create Challenge Link</span>
        )}
      </button>

      <form
        className={
          isMobile
            ? 'play-online-friend-form mobile-online-friend-form'
            : 'play-online-friend-form'
        }
        onSubmit={(event) => {
          event.preventDefault();
          if (!friendUsername.trim()) return;
          void game.challengeUser(friendUsername, {
            limitSeconds: friendPreset.limitSeconds,
            incrementSeconds: friendPreset.incrementSeconds,
            rated: friendRated,
            color: friendColor,
          });
          onEnterLive?.();
        }}
      >
        <span className="play-online-pool-label">Or challenge user</span>
        <div className="play-online-input-row">
          {isMobile ? (
            <span className="play-online-search-field">
              <Search size={16} aria-hidden="true" />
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
            </span>
          ) : (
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
          )}
          <button type="submit" disabled={!friendUsername.trim()}>
            Challenge
          </button>
        </div>
      </form>
    </div>
  );
}

export function OnlineOutcomePlayers({
  whiteName,
  blackName,
  result,
  blackAlignEnd,
}: {
  whiteName: string;
  blackName: string;
  result: string;
  blackAlignEnd?: boolean;
}) {
  return (
    <div className="play-online-modal-players">
      <span className="play-online-modal-player">
        <span className="play-online-color-sq side-w" aria-hidden="true" />
        <span className="play-online-modal-player-name">{whiteName}</span>
      </span>
      <span className="play-outcome-result">{result}</span>
      <span
        className={
          blackAlignEnd
            ? 'play-online-modal-player is-black'
            : 'play-online-modal-player'
        }
      >
        <span className="play-online-color-sq side-b" aria-hidden="true" />
        <span className="play-online-modal-player-name">{blackName}</span>
      </span>
    </div>
  );
}
