import type { ImportedGame } from '@/shared/data';
import type { OnlineSeekConfig } from './MobilePlayOnlineSetup';
import { useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeft,
  ArrowUpDown,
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
import { computeCapturedPieces } from '@/shared/board/capturedPieces';
import { CapturedPiecesRow } from '@/shared/board/CapturedPiecesRow';
import { EndGameKingBadges } from '@/shared/board/EndGameKingBadges';
import {
  resolveDisplayedPosition,
  useLiveMoveBrowser,
  type LiveMoveBrowser,
} from '@/shared/board/useLiveMoveBrowser';
import { BotClock, DesktopLiveMovePanel } from '@/shared/board/playBoardShared';
import {
  OnlineOutcomePlayers,
  SETUP_INITIAL_CHESS,
  formatOutcomeHeadline,
  useOnlinePlayViewModel,
  type LichessGameControl,
} from './playOnlineShared';
import { PlayOnlineSetup } from './PlayOnlineSetup';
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

function PlayOnlineLive({
  game,
  browser,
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
  browser: LiveMoveBrowser;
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

      <DesktopLiveMovePanel moves={game.moves} browser={browser} />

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

  const browser = useLiveMoveBrowser({
    movesLength: game.moves.length,
    resetKey: game.gameId,
  });

  const displayed = useMemo(
    () =>
      resolveDisplayedPosition(
        game.moves,
        game.initialFen,
        browser.displayedPly,
      ),
    [browser.displayedPly, game.initialFen, game.moves],
  );

  const displayedFen = !vm.inMatch
    ? SETUP_INITIAL_CHESS.fen()
    : browser.isLive
      ? game.fen
      : displayed.fen;

  const historicalChess = useMemo(() => {
    try {
      return new Chess(displayed.fen);
    } catch {
      return new Chess();
    }
  }, [displayed.fen]);

  const capturedSummary = useMemo(
    () => computeCapturedPieces(game.initialFen, displayedFen),
    [displayedFen, game.initialFen],
  );

  const capturesFor = (color: 'w' | 'b') =>
    color === 'w'
      ? {
          groups: capturedSummary.byWhite,
          advantage: capturedSummary.whiteAdvantage,
          pieceColor: 'b' as const,
        }
      : {
          groups: capturedSummary.byBlack,
          advantage: capturedSummary.blackAdvantage,
          pieceColor: 'w' as const,
        };

  const topCaptures = capturesFor(vm.topColor);
  const bottomCaptures = capturesFor(vm.bottomColor);
  const showEndBadges =
    vm.inMatch &&
    game.status === 'gameover' &&
    Boolean(game.outcome) &&
    browser.isLive;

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
          <div className="desktop-player-copy">
            <div className="desktop-player-title-line">
              <PlayerBarIdentity
                player={vm.topPlayer}
                fallback={vm.topFallback}
                titleText={vm.topLabel}
              />
            </div>
            {vm.inMatch && (
              <CapturedPiecesRow
                className="captured-pieces-row"
                groups={topCaptures.groups}
                advantage={topCaptures.advantage}
                pieceColor={topCaptures.pieceColor}
              />
            )}
          </div>
          {vm.topClockMs !== null && (
            <BotClock
              ms={vm.topClockMs}
              side={vm.topColor}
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
              chess={
                !vm.inMatch
                  ? SETUP_INITIAL_CHESS
                  : browser.isLive
                    ? vm.board.chess
                    : historicalChess
              }
              move={
                !vm.inMatch
                  ? null
                  : browser.isLive
                    ? (vm.lastMove?.uci ?? null)
                    : (displayed.move?.uci ?? null)
              }
              parentFen={
                !vm.inMatch
                  ? undefined
                  : browser.isLive
                    ? vm.lastParentFen
                    : displayed.parentFen
              }
              badge={null}
              locked={
                !browser.isLive ||
                game.status !== 'playing' ||
                Boolean(vm.board.promotion) ||
                (!vm.board.premoveActive &&
                  (game.turn !== game.playerColor ||
                    Boolean(game.pendingMoveUci)))
              }
              displayFen={
                vm.inMatch && browser.isLive ? vm.board.displayFen : undefined
              }
              draggableColor={
                vm.inMatch && browser.isLive
                  ? vm.board.draggableColor
                  : undefined
              }
              premoveSquares={
                vm.inMatch && browser.isLive
                  ? vm.board.premoveSquares
                  : undefined
              }
              onCancelPremove={
                vm.inMatch && browser.isLive && vm.board.premoveQueue.length > 0
                  ? vm.board.clearPremoves
                  : undefined
              }
              selected={vm.inMatch && browser.isLive ? vm.board.selected : null}
              destinations={
                vm.inMatch && browser.isLive ? vm.board.destinations : []
              }
              onSquare={
                vm.inMatch && browser.isLive ? vm.board.clickSquare : () => {}
              }
              onDrop={
                vm.inMatch && browser.isLive
                  ? vm.board.attemptMove
                  : () => false
              }
            />
            {showEndBadges && game.outcome && (
              <EndGameKingBadges
                className="play-online-end-badges"
                fen={displayedFen}
                flipped={vm.flipped}
                winner={game.outcome.winner}
                reason={game.outcome.reason}
              />
            )}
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
          <div className="desktop-player-copy">
            <div className="desktop-player-title-line">
              <PlayerBarIdentity
                player={vm.bottomPlayer}
                fallback={vm.bottomFallback}
                titleText={vm.bottomLabel}
              />
            </div>
            {vm.inMatch && (
              <CapturedPiecesRow
                className="captured-pieces-row"
                groups={bottomCaptures.groups}
                advantage={bottomCaptures.advantage}
                pieceColor={bottomCaptures.pieceColor}
              />
            )}
          </div>
          {vm.bottomClockMs !== null && (
            <BotClock
              ms={vm.bottomClockMs}
              side={vm.bottomColor}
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
            Play Online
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
            browser={browser}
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
