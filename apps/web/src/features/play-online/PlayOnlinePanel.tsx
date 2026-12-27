import type { ImportedGame } from '@/shared/data';
import { onlineEntry } from './onlineEntry';
import type { OnlineSeekConfig } from './MobilePlayOnline';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  Flag,
  Handshake,
  Settings,
  X,
} from 'lucide-react';
import type { LichessColorPreference, LichessSeekPoolPreset } from './lichess';
import type { LichessPlayerSummary } from './useLichessGame';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import type { LichessAccountControl } from './LichessAccountUI';
import { Piece } from '@/shared/board/Piece';
import { BotClock, pairBotMoves } from '@/shared/board/playBoardShared';
import {
  CLASSICAL_POOLS,
  FEATURED_POOLS,
  OnlineFriendSetup,
  OnlineIncomingBanners,
  OnlineOutcomePlayers,
  OnlineSignedOutCard,
  OnlinePoolNote,
  RAPID_POOLS,
  SETUP_INITIAL_CHESS,
  formatOutcomeHeadline,
  useCopyLink,
  useOnlinePlayViewModel,
  type LichessGameControl,
} from './playOnlineShared';
import { PromotionOverlay } from '@/shared/board/PromotionOverlay';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import '@/shared/styles/play-workspace.css';
import './lichess-online.css';

export type { LichessGameControl } from './playOnlineShared';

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

function PlayOnlineSetup({
  account,
  game,
  subView,
  onSubViewChange,
  selectedPool,
  onSelectPool,
  rated,
  onRatedChange,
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
  rated: boolean;
  onRatedChange: (next: boolean) => void;
  colorPref: LichessColorPreference;
  onColorPref: (color: LichessColorPreference) => void;
  onPlayBots?: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const { copiedUrl, copyLink } = useCopyLink(game.status === 'challenging');
  const effectiveSide = rated ? 'random' : colorPref;

  if (onlineEntry(account.status, !!account.profile).gate) {
    return (
      <div className="desktop-play-card-body">
        <OnlineSignedOutCard
          account={account}
          ctaClass="desktop-primary play-online-connect-cta"
          onPlayBots={onPlayBots}
        />
      </div>
    );
  }

  if (game.status === 'seeking') {
    return (
      <div className="desktop-play-card-body">
        <div className="play-online-waiting-card" role="status">
          <h2>Searching for opponent…</h2>
          <p>
            {selectedPool.label} · {rated ? 'Rated' : 'Casual'} ·{' '}
            {effectiveSide === 'random'
              ? 'Random side'
              : effectiveSide === 'white'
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
              <button type="button" onClick={() => void copyLink(challengeUrl)}>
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

  return (
    <div className="desktop-play-card-body">
      {game.error && (
        <p className="lichess-inline-error" role="alert">
          {game.error}
        </p>
      )}

      <OnlineIncomingBanners account={account} game={game} />

      {subView === 'seek' ? (
        <div className="play-online-setup">
          <button
            type="button"
            className="play-online-tc-trigger"
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen((open) => !open)}
          >
            <span
              className="play-online-tc-trigger-spacer"
              aria-hidden="true"
            />
            <span className="play-online-tc-trigger-left">
              <Clock size={17} aria-hidden="true" />
              <span>
                {selectedPool.label} · {rated ? 'Rated' : 'Casual'}
              </span>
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
              {FEATURED_POOLS.map((pool) => (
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
                  {RAPID_POOLS.map((pool) => (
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
                  {CLASSICAL_POOLS.map((pool) => (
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
                    onClick={() => onRatedChange(true)}
                  >
                    Rated
                  </button>
                  <button
                    type="button"
                    className={`play-pill${!rated ? ' selected' : ''}`}
                    aria-pressed={!rated}
                    onClick={() => onRatedChange(false)}
                  >
                    Casual
                  </button>
                </div>
              </div>

              <div className="play-online-pool-group">
                <span className="play-online-pool-label">
                  {rated ? 'Side (random for rated)' : 'Side'}
                </span>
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
                      disabled={rated && value !== 'random'}
                      className={`play-pill play-side-pill${effectiveSide === value ? ' selected' : ''}`}
                      aria-pressed={effectiveSide === value}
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
            <span>Start Game</span>
          </button>

          <button
            type="button"
            className="play-online-secondary-btn"
            onClick={() => onSubViewChange('friend')}
          >
            <span>Play a Friend</span>
          </button>

          <OnlinePoolNote />
        </div>
      ) : (
        <OnlineFriendSetup
          variant="desktop"
          game={game}
          onBackToSeek={() => onSubViewChange('seek')}
        />
      )}
    </div>
  );
}

function PlayOnlineLive({
  game,
  modalDismissed,
  opponentName,
  incomingDrawOffer,
  sentDrawOffer,
  canClaimVictory,
  onFinishedHistory,
  onLeaveGame,
  onRequestAbort,
  onRequestResign,
}: {
  game: LichessGameControl;
  modalDismissed: boolean;
  opponentName: string;
  incomingDrawOffer: boolean;
  sentDrawOffer: boolean;
  canClaimVictory: boolean;
  onFinishedHistory?: (entry: ImportedGame) => void;
  onLeaveGame: () => void;
  onRequestAbort: () => void;
  onRequestResign: () => void;
}) {
  const movesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = movesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [game.moves.length]);

  const pairs = useMemo(() => pairBotMoves(game.moves), [game.moves]);
  const lastPly = game.moves.at(-1)?.ply;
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
            {game.savedGame && onFinishedHistory && (
              <button
                type="button"
                className="desktop-secondary"
                onClick={() => onFinishedHistory(game.savedGame!)}
              >
                View in Games
              </button>
            )}
            <div className="play-outcome-row">
              <button
                type="button"
                className={
                  game.savedGame ? 'desktop-secondary' : 'desktop-primary'
                }
                onClick={onLeaveGame}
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
          {canClaimVictory && (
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
          <ArrowUpDown size={17} aria-hidden="true" />
          <span>Flip</span>
        </button>
        <button
          type="button"
          disabled={
            game.status !== 'playing' ||
            !game.canResign ||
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
          onClick={onRequestAbort}
        >
          <X size={17} aria-hidden="true" />
          <span>Abort</span>
        </button>
        <button
          type="button"
          className="danger"
          disabled={game.status !== 'playing' || !game.canResign}
          onClick={onRequestResign}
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
  seekConfig,
  onSeekConfigChange,
  boardSounds,
  reviewTitleRef,
  playModeSwitcher,
  onBack,
  onFinishedHistory,
  onOpenSettings,
  onPlayBots,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  seekConfig: OnlineSeekConfig;
  onSeekConfigChange: (next: OnlineSeekConfig) => void;
  boardSounds?: BoardSoundsControl;
  reviewTitleRef: React.RefObject<HTMLHeadingElement | null>;
  playModeSwitcher?: React.ReactNode;
  onBack: () => void;
  onFinishedHistory?: (entry: ImportedGame) => void;
  onOpenSettings: () => void;
  onPlayBots: () => void;
}) {
  const { pool: selectedPool, rated, colorPref } = seekConfig;
  const isLive = game.status === 'playing' || game.status === 'gameover';
  const effectiveSubView = isLive ? 'seek' : seekConfig.subView;
  const setSelectedPool = (pool: LichessSeekPoolPreset) =>
    onSeekConfigChange({ ...seekConfig, pool });
  const setSubView = (nextSubView: 'seek' | 'friend') =>
    onSeekConfigChange({ ...seekConfig, subView: nextSubView });
  const setRated = (nextRated: boolean) =>
    onSeekConfigChange({ ...seekConfig, rated: nextRated });
  const setColorPref = (nextColorPref: LichessColorPreference) =>
    onSeekConfigChange({ ...seekConfig, colorPref: nextColorPref });
  const [dismissedOutcomeKey, setDismissedOutcomeKey] = useState<string | null>(
    null,
  );
  const [confirmAction, setConfirmAction] = useState<{
    gameId: string | null;
    kind: 'resign' | 'abort';
  } | null>(null);
  const outcomeModalRef = useRef<HTMLDialogElement>(null);

  const outcomeKey =
    game.status === 'gameover' && game.outcome
      ? `${game.gameId ?? ''}:${game.outcome.reason}`
      : null;
  const modalDismissed =
    outcomeKey !== null && dismissedOutcomeKey === outcomeKey;
  const outcomeOpen = outcomeKey !== null && !modalDismissed;
  const confirmAbort =
    game.status === 'playing' &&
    confirmAction?.kind === 'abort' &&
    confirmAction.gameId === game.gameId;
  const confirmResign =
    game.status === 'playing' &&
    confirmAction?.kind === 'resign' &&
    confirmAction.gameId === game.gameId;

  const { requestClose: requestCloseOutcome } = useDialogMotion(
    outcomeModalRef,
    outcomeOpen,
    () => setDismissedOutcomeKey(outcomeKey),
    160,
  );

  const handleLeaveGame = () => {
    if (seekConfig.subView !== 'seek') {
      onSeekConfigChange({ ...seekConfig, subView: 'seek' });
    }
    game.leaveGame();
  };

  const vm = useOnlinePlayViewModel({
    account,
    game,
    pool: selectedPool,
    colorPref,
    rated,
  });

  return (
    <main className="desktop-workspace play-workspace play-online-workspace">
      <section className="board-column" aria-label="Chess board">
        <div className="player play-player">
          <span
            className={`desktop-player-icon side-${vm.topColor}`}
            aria-hidden="true"
          >
            <Piece color={vm.topColor} type="p" />
          </span>
          <PlayerBarIdentity
            player={vm.topPlayer}
            fallback={vm.topFallback}
            titleText={vm.topLabel}
          />
          {vm.topClockMs !== null && (
            <BotClock
              ms={vm.topClockMs}
              active={game.status === 'playing' && game.turn === vm.topColor}
            />
          )}
        </div>

        <div className="board-wrap play-no-rail play-online-board-wrap">
          <div className="board-area">
            <ReviewBoard
              flipped={vm.flipped}
              showRanks
              className="chessboard"
              chess={vm.inMatch ? vm.board.chess : SETUP_INITIAL_CHESS}
              move={vm.inMatch ? (vm.lastMove?.uci ?? null) : null}
              parentFen={vm.inMatch ? vm.lastParentFen : undefined}
              badge={null}
              locked={
                game.status !== 'playing' ||
                Boolean(vm.board.promotion) ||
                (!vm.board.premoveActive &&
                  (game.turn !== game.playerColor ||
                    Boolean(game.pendingMoveUci)))
              }
              displayFen={vm.inMatch ? vm.board.displayFen : undefined}
              draggableColor={vm.inMatch ? vm.board.draggableColor : undefined}
              premoveSquares={vm.inMatch ? vm.board.premoveSquares : undefined}
              onCancelPremove={
                vm.inMatch && vm.board.premoveQueue.length > 0
                  ? vm.board.clearPremoves
                  : undefined
              }
              selected={vm.inMatch ? vm.board.selected : null}
              destinations={vm.inMatch ? vm.board.destinations : []}
              onSquare={vm.inMatch ? vm.board.clickSquare : () => {}}
              onDrop={vm.inMatch ? vm.board.attemptMove : () => false}
            />
          </div>

          <dialog
            ref={outcomeModalRef}
            className="play-online-outcome-modal"
            aria-labelledby="play-online-outcome-title"
            onCancel={(event) => {
              event.preventDefault();
              requestCloseOutcome();
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                requestCloseOutcome();
              }
            }}
          >
            {game.outcome && (
              <div className="play-online-outcome-modal-inner">
                <button
                  type="button"
                  className="play-online-modal-close"
                  aria-label="Close game result"
                  onClick={() => requestCloseOutcome()}
                >
                  <X size={18} aria-hidden="true" />
                </button>
                <h2
                  id="play-online-outcome-title"
                  className="play-online-modal-title"
                >
                  {formatOutcomeHeadline(game.outcome, game.playerColor)}
                </h2>
                <p className="play-online-modal-sub">{game.outcome.message}</p>
                <OnlineOutcomePlayers
                  whiteName={game.whitePlayer?.name ?? 'White'}
                  blackName={game.blackPlayer?.name ?? 'Black'}
                  result={game.outcome.result}
                  blackAlignEnd
                />
                <div className="play-online-modal-actions">
                  {game.savedGame && (
                    <button
                      type="button"
                      className="desktop-primary"
                      onClick={game.reviewFinishedGame}
                    >
                      <span>Review Game</span>
                    </button>
                  )}
                  {game.savedGame && onFinishedHistory && (
                    <button
                      type="button"
                      className="desktop-secondary"
                      onClick={() => onFinishedHistory(game.savedGame!)}
                    >
                      View in Games
                    </button>
                  )}
                  <div className="play-online-modal-secondary">
                    <button
                      type="button"
                      className={
                        game.savedGame ? 'desktop-secondary' : 'desktop-primary'
                      }
                      onClick={handleLeaveGame}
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

        <div className="player play-player white-player">
          <span
            className={`desktop-player-icon side-${vm.bottomColor}`}
            aria-hidden="true"
          >
            <Piece color={vm.bottomColor} type="p" />
          </span>
          <PlayerBarIdentity
            player={vm.bottomPlayer}
            fallback={vm.bottomFallback}
            titleText={vm.bottomLabel}
          />
          {vm.bottomClockMs !== null && (
            <BotClock
              ms={vm.bottomClockMs}
              active={game.status === 'playing' && game.turn === vm.bottomColor}
            />
          )}
        </div>

        <PromotionOverlay
          promotion={vm.board.promotion}
          turnColor={vm.board.promotionColor}
          onChoose={vm.board.choosePromotion}
          onCancel={vm.board.cancelPromotion}
        />
      </section>

      <section
        className="desktop-review-card"
        aria-labelledby="desktop-play-online-title"
      >
        <header className="desktop-review-header">
          <button
            type="button"
            aria-label="Back"
            onClick={() => {
              if (game.status === 'seeking') {
                game.cancelSeek();
              } else if (game.status === 'challenging') {
                void game.cancelOutgoingChallenge();
              } else if (!vm.inMatch && effectiveSubView === 'friend') {
                setSubView('seek');
              } else {
                onBack();
              }
            }}
          >
            <ArrowLeft size={19} aria-hidden="true" />
          </button>
          <h1 id="desktop-play-online-title" tabIndex={-1} ref={reviewTitleRef}>
            {onlineEntry(account.status, !!account.profile).heading}
          </h1>
          {boardSounds && <BoardSoundsButton sounds={boardSounds} />}
          <button
            type="button"
            aria-label="Play settings"
            onClick={onOpenSettings}
          >
            <Settings size={18} aria-hidden="true" />
          </button>
        </header>

        {!vm.inMatch &&
          game.status !== 'seeking' &&
          game.status !== 'challenging' &&
          playModeSwitcher}

        {vm.inMatch ? (
          <PlayOnlineLive
            game={game}
            modalDismissed={modalDismissed}
            opponentName={vm.opponentName}
            incomingDrawOffer={Boolean(vm.incomingDrawOffer)}
            sentDrawOffer={Boolean(vm.sentDrawOffer)}
            canClaimVictory={Boolean(vm.canClaimVictory)}
            onFinishedHistory={onFinishedHistory}
            onLeaveGame={handleLeaveGame}
            onRequestAbort={() =>
              setConfirmAction({ gameId: game.gameId, kind: 'abort' })
            }
            onRequestResign={() =>
              setConfirmAction({ gameId: game.gameId, kind: 'resign' })
            }
          />
        ) : (
          <PlayOnlineSetup
            account={account}
            game={game}
            subView={effectiveSubView}
            onSubViewChange={setSubView}
            selectedPool={selectedPool}
            onSelectPool={setSelectedPool}
            rated={rated}
            onRatedChange={setRated}
            colorPref={colorPref}
            onColorPref={setColorPref}
            onPlayBots={onPlayBots}
          />
        )}
      </section>
      <ConfirmActionDialog
        open={confirmAbort && game.status === 'playing' && game.canAbort}
        title="Abort game?"
        message="Abort this online game before moves are played?"
        confirmLabel="Abort Game"
        danger
        onConfirm={() => {
          setConfirmAction(null);
          void game.abort();
        }}
        onCancel={() => setConfirmAction(null)}
      />
      <ConfirmActionDialog
        open={confirmResign && game.status === 'playing'}
        title="Resign game?"
        message={`Resign your online match against ${vm.opponentName}?`}
        confirmLabel="Confirm Resign"
        danger
        onConfirm={() => {
          setConfirmAction(null);
          void game.resign();
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </main>
  );
}
