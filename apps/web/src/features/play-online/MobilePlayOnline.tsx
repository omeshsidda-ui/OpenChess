import type { ImportedGame } from '@/shared/data';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Menu,
  Search,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import wordmark from '@/shared/assets/openchess-wordmark.webp';
import { START_FEN, formatClockMs } from '@/shared/board/playGameShared';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { getScrollBehavior } from '@/shared/board/boardPreferences';
import { computeCapturedPieces } from '@/shared/board/capturedPieces';
import { CapturedPiecesRow } from '@/shared/board/CapturedPiecesRow';
import { EndGameKingBadges } from '@/shared/board/EndGameKingBadges';
import { renderSanWithFigurine } from '@/shared/board/renderSanFigurine';
import {
  resolveDisplayedPosition,
  useLiveMoveBrowser,
} from '@/shared/board/useLiveMoveBrowser';
import { CoachAvatar } from '@/shared/coach/Coach';
import type { LichessAccountControl } from './LichessAccountUI';
import { PlayerAvatar } from '@/shared/icons';
import { BotClock } from '@/shared/board/playBoardShared';
import { MobileSettingsSheet } from '@/shared/components/AppSettings';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import {
  MobileGameOverModal,
  type GameOverSecondaryAction,
} from '@/shared/components/MobileGameOverModal';
import { buildCoachGameOverTeaser } from '@/shared/components/gameOverSummary';
import {
  MobilePlayOnlineSetup,
  type OnlineSeekConfig,
} from './MobilePlayOnlineSetup';
import { OnlineOptionsPopover } from './OnlineOptionsPopover';
import {
  SETUP_INITIAL_CHESS,
  formatOutcomeHeadline,
  useCopyLink,
  useOnlinePlayViewModel,
  type LichessGameControl,
} from './playOnlineShared';
import { PromotionOverlay } from '@/shared/board/PromotionOverlay';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import '@/shared/styles/mobile-guided.css';
import '@/shared/styles/play-workspace.css';
import './lichess-online.css';

export { MobilePlayOnlineSetup, type OnlineSeekConfig };

function formatRating(
  player: LichessGameControl['whitePlayer'],
): string | undefined {
  if (!player || typeof player.rating !== 'number') return undefined;
  return `${player.rating}${player.provisional ? '?' : ''}`;
}

export function MobilePlayOnlineLive({
  account,
  game,
  config,
  boardSounds,
  theme,
  onThemeChange,
  onBack,
  onFinishedHistory,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  config: OnlineSeekConfig;
  boardSounds: BoardSoundsControl;
  theme: 'dark' | 'light';
  onThemeChange?: () => void;
  onBack: () => void;
  onFinishedHistory?: (entry: ImportedGame) => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const optionsTriggerRef = useRef<HTMLButtonElement>(null);
  const [dismissedOutcomeKey, setDismissedOutcomeKey] = useState<string | null>(
    null,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [optionsOpenFor, setOptionsOpenFor] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    gameId: string | null;
    kind: 'resign' | 'abort';
  } | null>(null);
  const { copiedUrl, copyLink } = useCopyLink(game.status === 'challenging');

  const browser = useLiveMoveBrowser({
    movesLength: game.moves.length,
    resetKey: game.gameId,
  });

  const inMatchStatus = game.status === 'playing' || game.status === 'gameover';
  const matchKey = inMatchStatus ? (game.gameId ?? 'live') : null;
  const optionsOpen = matchKey !== null && optionsOpenFor === matchKey;
  const confirmAbort =
    game.status === 'playing' &&
    confirmAction?.kind === 'abort' &&
    confirmAction.gameId === game.gameId;
  const confirmResign =
    game.status === 'playing' &&
    confirmAction?.kind === 'resign' &&
    confirmAction.gameId === game.gameId;
  const outcomeKey =
    game.status === 'gameover' && game.outcome
      ? `${game.gameId ?? ''}:${game.outcome.reason}`
      : null;

  useEffect(() => {
    const strip = stripRef.current;
    const latest = strip?.querySelector<HTMLElement>('.active');
    if (!strip || !latest) return;
    strip.scrollTo({
      left: latest.offsetLeft - (strip.clientWidth - latest.clientWidth) / 2,
      behavior: getScrollBehavior(),
    });
  }, [game.moves.length, browser.displayedPly]);

  const vm = useOnlinePlayViewModel({
    account,
    game,
    pool: config.pool,
    colorPref: config.colorPref,
    rated: config.rated,
    boardSounds,
  });

  const modalOpen = outcomeKey !== null && dismissedOutcomeKey !== outcomeKey;
  const dismissModal = () => setDismissedOutcomeKey(outcomeKey);
  const reopenModal = () => setDismissedOutcomeKey(null);
  const moveFens = useMemo(() => game.moves.map((m) => m.fen), [game.moves]);

  useEffect(() => {
    if (
      !vm.inMatch ||
      optionsOpen ||
      settingsOpen ||
      confirmResign ||
      confirmAbort ||
      modalOpen
    ) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
          target.closest('[role="menu"], dialog[open]'))
      ) {
        return;
      }
      if (event.key === 'ArrowLeft' && browser.canGoBack) {
        event.preventDefault();
        browser.goBack();
      } else if (event.key === 'ArrowRight' && browser.canGoForward) {
        event.preventDefault();
        browser.goForward();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    browser,
    confirmAbort,
    confirmResign,
    modalOpen,
    optionsOpen,
    settingsOpen,
    vm.inMatch,
  ]);

  const historicalPos = useMemo(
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
      : historicalPos.fen;

  const historicalChess = useMemo(() => {
    try {
      return new Chess(historicalPos.fen);
    } catch {
      return new Chess();
    }
  }, [historicalPos.fen]);

  const capturedSummary = useMemo(
    () => computeCapturedPieces(game.initialFen, displayedFen),
    [displayedFen, game.initialFen],
  );

  const topCaptures =
    vm.topColor === 'w'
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

  const bottomCaptures =
    vm.bottomColor === 'w'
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

  const handleNewGame = () => {
    game.leaveGame();
    onBack();
  };

  const speedLabel = game.speed
    ? `${game.speed[0].toUpperCase()}${game.speed.slice(1)}`
    : config.pool.label;

  const isGameOver = vm.inMatch && game.status === 'gameover';
  const showEndBadges = isGameOver && browser.isLive && Boolean(game.outcome);

  return (
    <main
      className={`guided mobile-play-live mobile-play-online ${theme}`}
      data-flipped={vm.flipped}
    >
      <header className="guided-header">
        <button type="button" aria-label="Go back" onClick={handleBack}>
          <ChevronLeft size={26} strokeWidth={2.3} aria-hidden="true" />
        </button>
        <div className="mobile-online-brand">
          <img
            className="mobile-online-wordmark"
            src={wordmark}
            width={126}
            height={38}
            alt="OpenChess"
          />
          <h1 className="sr-only">Play Online</h1>
        </div>
        <div className="mobile-online-header-tools">
          {game.status === 'gameover' && !modalOpen && (
            <button
              type="button"
              aria-label="Show game result"
              onClick={reopenModal}
            >
              <Trophy size={20} aria-hidden="true" />
            </button>
          )}
          {game.status === 'gameover' && game.savedGame && (
            <button
              type="button"
              aria-label="Review Game"
              onClick={game.reviewFinishedGame}
            >
              <Search size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {vm.inMatch && game.moves.length ? (
        <div className="guided-scrubber">
          <div className="guided-strip" ref={stripRef} aria-label="Moves">
            {game.moves.map((m) => {
              const active = m.ply === browser.displayedPly;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={active ? 'active' : undefined}
                  aria-current={active ? 'step' : undefined}
                  onClick={() => browser.jumpTo(m.ply)}
                >
                  {m.ply % 2 === 1 && <small>{Math.ceil(m.ply / 2)}.</small>}
                  {renderSanWithFigurine(m.san, theme)}
                </button>
              );
            })}
          </div>
          {!browser.isLive && game.status === 'playing' && (
            <button
              type="button"
              className="mobile-online-live-pill"
              onClick={browser.jumpToLive}
            >
              Live
            </button>
          )}
        </div>
      ) : (
        <div className="guided-eval">
          <span className="mobile-play-meta">
            {game.status === 'seeking'
              ? `Searching · ${config.pool.label} · ${config.rated ? 'Rated' : 'Casual'}`
              : game.status === 'challenging'
                ? 'Play a Friend · Waiting for opponent'
                : `${speedLabel} · ${game.rated ? 'Rated' : 'Casual'}${
                    game.status === 'playing' && game.reconnecting
                      ? ' · Reconnecting…'
                      : vm.sentDrawOffer
                        ? ' · Draw offer sent'
                        : game.status === 'playing'
                          ? game.turn === game.playerColor
                            ? ' · Your move'
                            : ` · ${vm.opponentName} to move`
                          : ''
                  }`}
          </span>
        </div>
      )}

      <section
        className="mobile-online-player-slot is-top"
        aria-label={game.status === 'seeking' ? 'Coach tip' : 'Top player'}
      >
        {game.status === 'seeking' ? (
          <div className="mobile-online-seeking-coach">
            <CoachAvatar />
            <div className="coach-bubble">
              <p>
                Safeguard your king and connect your rooks early by castling.
              </p>
            </div>
          </div>
        ) : (
          <div className="mobile-play-player-row">
            <span
              className={`mobile-play-avatar side-${vm.topColor}`}
              aria-hidden="true"
            >
              <PlayerAvatar size={48} radius={5} />
            </span>
            <div className="mobile-play-identity">
              <span className="mobile-play-name">
                <strong title={vm.topLabel}>
                  {vm.inMatch && vm.topPlayer?.title && (
                    <span className="lichess-title-tag">
                      {vm.topPlayer.title}
                    </span>
                  )}{' '}
                  {vm.inMatch
                    ? (vm.topPlayer?.name ??
                      (vm.topColor === 'w' ? 'White' : 'Black'))
                    : vm.topLabel}
                </strong>
                {vm.inMatch && typeof vm.topPlayer?.rating === 'number' && (
                  <small>
                    ({vm.topPlayer.rating}
                    {vm.topPlayer.provisional ? '?' : ''})
                  </small>
                )}
              </span>
              <CapturedPiecesRow
                groups={vm.inMatch ? topCaptures.groups : []}
                advantage={vm.inMatch ? topCaptures.advantage : 0}
                pieceColor={topCaptures.pieceColor}
              />
            </div>
            {vm.inMatch && vm.topClockMs !== null ? (
              <BotClock
                ms={vm.topClockMs}
                active={game.status === 'playing' && game.turn === vm.topColor}
              />
            ) : (
              vm.topClockMs !== null && (
                <span className="mobile-play-preview-clock">
                  {formatClockMs(vm.topClockMs)}
                </span>
              )
            )}
          </div>
        )}
      </section>

      <ReviewBoard
        flipped={vm.flipped}
        showRanks
        className="guided-board"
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
              : (historicalPos.move?.uci ?? null)
        }
        parentFen={
          !vm.inMatch
            ? undefined
            : browser.isLive
              ? vm.lastParentFen
              : historicalPos.parentFen
        }
        badge={null}
        locked={
          !browser.isLive ||
          game.status !== 'playing' ||
          Boolean(vm.board.promotion) ||
          (!vm.board.premoveActive &&
            (game.turn !== game.playerColor || Boolean(game.pendingMoveUci)))
        }
        displayFen={
          browser.isLive && vm.inMatch ? vm.board.displayFen : undefined
        }
        draggableColor={vm.inMatch ? vm.board.draggableColor : undefined}
        premoveSquares={
          browser.isLive && vm.inMatch ? vm.board.premoveSquares : undefined
        }
        onCancelPremove={
          browser.isLive && vm.inMatch && vm.board.premoveQueue.length > 0
            ? vm.board.clearPremoves
            : undefined
        }
        selected={browser.isLive && vm.inMatch ? vm.board.selected : null}
        destinations={browser.isLive && vm.inMatch ? vm.board.destinations : []}
        onSquare={
          browser.isLive && vm.inMatch ? vm.board.clickSquare : () => {}
        }
        onDrop={
          browser.isLive && vm.inMatch ? vm.board.attemptMove : () => false
        }
      />

      {showEndBadges && game.outcome && (
        <EndGameKingBadges
          className="mobile-online-end-badges"
          fen={displayedFen}
          flipped={vm.flipped}
          winner={game.outcome.winner}
          reason={game.outcome.reason}
        />
      )}

      {!vm.inMatch && (
        <div className="mobile-online-board-overlay" role="status">
          {game.status === 'seeking' ? (
            <div className="mobile-online-searching-stage">
              <strong>Searching…</strong>
            </div>
          ) : (
            <div className="mobile-online-waiting-pill">
              <strong>
                {game.status === 'challenging'
                  ? game.openChallenge?.url
                    ? 'Challenge Link Ready'
                    : `Challenging ${game.outgoingChallenge?.destUser?.name ?? 'friend'}…`
                  : game.error
                    ? 'Unable to connect'
                    : 'Preparing match…'}
              </strong>
              <span>
                {game.status === 'challenging'
                  ? game.openChallenge?.url
                    ? 'Share this link with a friend to start'
                    : 'Waiting for opponent to accept on Lichess'
                  : (game.error ?? '')}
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
          )}
        </div>
      )}

      {game.status === 'playing' &&
        game.reconnecting &&
        game.moves.length > 0 && (
          <div className="mobile-online-reconnect-pill" role="status">
            Reconnecting to Lichess…
          </div>
        )}

      {(vm.incomingDrawOffer ||
        vm.sentDrawOffer ||
        vm.canClaimVictory ||
        (game.opponentGone?.gone &&
          game.status === 'playing' &&
          !vm.canClaimVictory) ||
        (vm.inMatch && game.error)) && (
        <div
          className="mobile-online-float-alert"
          role={vm.incomingDrawOffer || game.error ? 'alert' : 'status'}
        >
          {game.error ? (
            <span>{game.error}</span>
          ) : vm.incomingDrawOffer ? (
            <>
              <div className="mobile-online-draw-copy">
                <div>
                  <strong>Opponent offered a draw</strong>
                  <small>Agree to end the game ½–½?</small>
                </div>
              </div>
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
          ) : vm.canClaimVictory ? (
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
          ) : game.opponentGone?.gone && game.status === 'playing' ? (
            <span>Opponent disconnected</span>
          ) : (
            <span>Draw offer sent</span>
          )}
        </div>
      )}

      <section
        className="mobile-online-player-slot is-bottom"
        aria-label="Your player bar"
      >
        <div className="mobile-play-player-row">
          <span
            className={`mobile-play-avatar side-${vm.bottomColor}`}
            aria-hidden="true"
          >
            <PlayerAvatar size={48} radius={5} />
          </span>
          <div className="mobile-play-identity">
            <span className="mobile-play-name">
              <strong title={vm.bottomLabel}>
                {vm.inMatch && vm.bottomPlayer?.title && (
                  <span className="lichess-title-tag">
                    {vm.bottomPlayer.title}
                  </span>
                )}{' '}
                {vm.inMatch
                  ? (vm.bottomPlayer?.name ??
                    (vm.bottomColor === 'w' ? 'White' : 'Black'))
                  : vm.bottomLabel}
              </strong>
              {vm.inMatch && typeof vm.bottomPlayer?.rating === 'number' && (
                <small>
                  ({vm.bottomPlayer.rating}
                  {vm.bottomPlayer.provisional ? '?' : ''})
                </small>
              )}
            </span>
            <CapturedPiecesRow
              groups={vm.inMatch ? bottomCaptures.groups : []}
              advantage={vm.inMatch ? bottomCaptures.advantage : 0}
              pieceColor={bottomCaptures.pieceColor}
            />
          </div>
          {vm.inMatch && vm.bottomClockMs !== null ? (
            <BotClock
              ms={vm.bottomClockMs}
              active={game.status === 'playing' && game.turn === vm.bottomColor}
            />
          ) : (
            vm.bottomClockMs !== null && (
              <span className="mobile-play-preview-clock">
                {config.pool.id.includes('+')
                  ? config.pool.id
                  : `${config.pool.timeMinutes} min`}
              </span>
            )
          )}
        </div>
      </section>

      <div
        className={`guided-controls${vm.inMatch ? ' mobile-online-bar' : ''}`}
        data-mode={isGameOver ? 'gameover' : vm.inMatch ? 'live' : 'waiting'}
      >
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
        ) : game.status === 'idle' ? (
          <button
            type="button"
            className="guided-secondary mobile-online-cancel-btn"
            onClick={onBack}
          >
            <ChevronLeft size={20} aria-hidden="true" />
            <span>Back to Setup</span>
          </button>
        ) : (
          <>
            <button
              ref={optionsTriggerRef}
              type="button"
              className={`guided-tool${optionsOpen ? ' is-open' : ''}`}
              aria-haspopup="menu"
              aria-expanded={optionsOpen}
              onClick={() =>
                setOptionsOpenFor((current) =>
                  current === matchKey ? null : matchKey,
                )
              }
            >
              <Menu size={21} aria-hidden="true" />
              <span>Options</span>
            </button>
            {isGameOver && (
              <button
                type="button"
                className="mobile-online-review-pill"
                aria-label={game.savedGame ? 'Review Game' : 'New Game'}
                onClick={
                  game.savedGame ? game.reviewFinishedGame : handleNewGame
                }
              >
                <span className="mobile-online-review-star" aria-hidden="true">
                  <Star size={16} fill="currentColor" strokeWidth={2} />
                </span>
                <span className="sr-only">
                  {game.savedGame ? 'Review Game' : 'New Game'}
                </span>
              </button>
            )}
            <button
              type="button"
              className="guided-tool"
              aria-label="Back one move"
              disabled={!browser.canGoBack}
              onClick={browser.goBack}
            >
              <ChevronLeft size={22} aria-hidden="true" />
              <span>Back</span>
            </button>
            <button
              type="button"
              className={`guided-tool${browser.hasUnseenLiveMove ? ' has-unseen' : ''}`}
              disabled={!browser.canGoForward}
              aria-label={
                browser.hasUnseenLiveMove
                  ? 'Forward one move, new move available'
                  : 'Forward one move'
              }
              onClick={browser.goForward}
            >
              <ChevronRight size={22} aria-hidden="true" />
              <span>Forward</span>
            </button>
          </>
        )}
      </div>

      <OnlineOptionsPopover
        open={optionsOpen && vm.inMatch}
        game={game}
        boardSounds={boardSounds}
        triggerRef={optionsTriggerRef}
        onClose={() => setOptionsOpenFor(null)}
        onOpenSettings={() => setSettingsOpen(true)}
        onRequestAbort={() =>
          setConfirmAction({ gameId: game.gameId, kind: 'abort' })
        }
        onRequestResign={() =>
          setConfirmAction({ gameId: game.gameId, kind: 'resign' })
        }
        onNewGame={handleNewGame}
        onShowResult={isGameOver ? reopenModal : undefined}
      />

      <PromotionOverlay
        promotion={vm.board.promotion}
        turnColor={vm.board.promotionColor}
        onChoose={vm.board.choosePromotion}
        onCancel={vm.board.cancelPromotion}
      />

      <MobileSettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        boardSounds={boardSounds}
        theme={theme}
        onThemeChange={onThemeChange}
      />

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

      {game.outcome &&
        (() => {
          const outcome = game.outcome;
          const tone = !outcome.winner
            ? 'draw'
            : outcome.winner === game.playerColor
              ? 'win'
              : 'loss';
          const hasReview = Boolean(game.savedGame);
          const speedLabel = game.speed
            ? game.speed.charAt(0).toUpperCase() + game.speed.slice(1)
            : config.pool.label;
          const secondaryActions: GameOverSecondaryAction[] = [];
          if (hasReview) {
            secondaryActions.push({
              label: 'New Game',
              icon: 'new',
              onClick: handleNewGame,
            });
          }
          if (game.gameUrl) {
            secondaryActions.push({
              kind: 'link',
              label: 'Lichess',
              href: game.gameUrl,
            });
          }
          return (
            <MobileGameOverModal
              open={modalOpen}
              onDismiss={dismissModal}
              dialogClassName="mobile-online-modal"
              title={formatOutcomeHeadline(outcome, game.playerColor)}
              subtitle={outcome.message}
              tone={tone}
              white={{
                name: game.whitePlayer?.name ?? 'White',
                rating: formatRating(game.whitePlayer),
                avatar: { kind: 'player' },
              }}
              black={{
                name: game.blackPlayer?.name ?? 'Black',
                rating: formatRating(game.blackPlayer),
                avatar: { kind: 'player' },
              }}
              winner={outcome.winner}
              score={outcome.result}
              initialFen={START_FEN}
              currentFen={game.fen}
              moveFens={moveFens}
              movesCount={game.moves.length}
              timeControlLabel={speedLabel}
              coachMessage={buildCoachGameOverTeaser({
                tone,
                reason: outcome.reason,
                movesCount: game.moves.length,
                hasReview,
              })}
              primaryAction={
                hasReview
                  ? {
                      label: 'Game Review',
                      icon: 'review',
                      onClick: () => {
                        dismissModal();
                        game.reviewFinishedGame();
                      },
                    }
                  : {
                      label: 'New Game',
                      icon: 'new',
                      onClick: handleNewGame,
                    }
              }
              secondaryActions={secondaryActions}
              historyAction={
                game.savedGame && onFinishedHistory
                  ? {
                      label: 'View in Games',
                      onClick: () => {
                        dismissModal();
                        onFinishedHistory(game.savedGame!);
                      },
                    }
                  : undefined
              }
            />
          );
        })()}
    </main>
  );
}
