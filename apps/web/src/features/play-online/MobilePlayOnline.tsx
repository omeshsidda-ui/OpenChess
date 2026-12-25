import type { ImportedGame } from '@/shared/data';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  Flag,
  List,
  Search,
  Star,
  X,
} from 'lucide-react';
import wordmark from '@/shared/assets/openchess-wordmark.webp';
import { parseFenPlacement } from '@/shared/board/premove';
import type {
  LichessColorPreference,
  LichessSeekPoolPreset,
} from './lichess';
import { formatClockMs } from '@/features/bots/useBotGame';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { getScrollBehavior } from '@/shared/board/boardPreferences';
import { computeCapturedPieces } from '@/shared/board/capturedPieces';
import { CoachAvatar } from '@/shared/coach/Coach';
import type { LichessAccountControl } from './LichessAccountUI';
import { Piece } from '@/shared/board/Piece';
import { BotClock } from '@/shared/board/playBoardShared';
import { MobileSettingsSheet } from '@/shared/components/AppSettings';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import { OnlineCapturedRow } from './OnlineCapturedRow';
import { OnlineOptionsPopover } from './OnlineOptionsPopover';
import {
  resolveDisplayedPosition,
  useLiveMoveBrowser,
} from './useLiveMoveBrowser';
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
import '@/features/review/mobile-guided.css';
import '@/features/bots/play-bots.css';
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
    return (
      <div className="mobile-play-online-setup">
        <OnlineSignedOutCard
          account={account}
          cardClass="mobile-online-card"
          ctaClass="review-game mobile-online-cta"
          onPlayBots={onPlayBots}
        />
      </div>
    );
  }

  const effectiveSide = config.rated ? 'random' : config.colorPref;
  const sideText =
    effectiveSide === 'random'
      ? 'Random'
      : effectiveSide === 'white'
        ? 'White'
        : 'Black';

  return (
    <div className="mobile-play-online-setup">
      {game.error && (
        <p className="lichess-inline-error" role="alert">
          {game.error}
        </p>
      )}

      <OnlineIncomingBanners
        account={account}
        game={game}
        onEnterLive={onEnterLive}
      />

      {subView === 'seek' ? (
        <div className="play-online-setup mobile-online-seek">
          <div className="mobile-online-hero" aria-hidden="true">
            <Piece color="w" type="n" />
          </div>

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
            {FEATURED_POOLS.map((pool) => (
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
            <span>Start Game</span>
          </button>

          <button
            type="button"
            className="mobile-mode-card mobile-online-friend-btn"
            onClick={() => setSubView('friend')}
          >
            <span className="mobile-mode-copy">
              <strong>Play a Friend</strong>
              <small>Create a Blitz or Rapid challenge link</small>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="mobile-mode-card mobile-online-friend-btn mobile-online-bots-shortcut"
            onClick={onPlayBots}
          >
            <span className="mobile-mode-copy">
              <strong>Play Bots</strong>
              <small>Practice offline at your own pace</small>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>

          <OnlinePoolNote />
        </div>
      ) : (
        <OnlineFriendSetup
          variant="mobile"
          game={game}
          onBackToSeek={() => setSubView('seek')}
          onEnterLive={onEnterLive}
        />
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
            <span className="play-online-pool-label">
              <Clock size={13} className="play-online-cat-icon is-rapid" aria-hidden="true" />
              <span>Rapid</span>
            </span>
            <div className="play-online-pool-grid">
              {RAPID_POOLS.map((pool) => (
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
            <span className="play-online-pool-label">
              <Crown size={13} className="play-online-cat-icon is-classical" aria-hidden="true" />
              <span>Classical</span>
            </span>
            <div className="play-online-pool-grid">
              {CLASSICAL_POOLS.map((pool) => (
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
            <span className="play-online-pool-label">
              {config.rated ? 'Side (random for rated)' : 'Side'}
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
                  disabled={config.rated && value !== 'random'}
                  className={`play-pill play-side-pill${effectiveSide === value ? ' selected' : ''}`}
                  aria-pressed={effectiveSide === value}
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

function MiniFinalBoard({
  fen,
  flipped,
}: {
  fen: string;
  flipped: boolean;
}) {
  const squares = useMemo(() => {
    const chess = new Chess(fen);
    const board = chess.board();
    const cells: { key: string; dark: boolean; piece?: { color: 'w' | 'b'; type: string } }[] = [];
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const row = flipped ? 7 - r : r;
        const col = flipped ? 7 - c : c;
        const sq = board[row]?.[col];
        cells.push({
          key: `${row}-${col}`,
          dark: (row + col) % 2 === 1,
          piece: sq ? { color: sq.color, type: sq.type } : undefined,
        });
      }
    }
    return cells;
  }, [fen, flipped]);

  return (
    <div className="mobile-online-mini-board" aria-hidden="true">
      {squares.map((sq) => (
        <span key={sq.key} className={sq.dark ? 'is-dark' : 'is-light'}>
          {sq.piece && <Piece color={sq.piece.color} type={sq.piece.type} />}
        </span>
      ))}
    </div>
  );
}

function findKingSquare(fen: string, color: 'w' | 'b'): string | null {
  try {
    const { pieces } = parseFenPlacement(fen);
    for (const [sq, piece] of Object.entries(pieces)) {
      if (piece?.color === color && piece.type === 'k') return sq;
    }
  } catch {
    return null;
  }
  return null;
}

function squareBadgePosition(square: string, flipped: boolean): React.CSSProperties {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]);
  const col = flipped ? 7 - file : file;
  const row = flipped ? rank - 1 : 8 - rank;
  return {
    left: `${(col + 1) * 12.5}%`,
    top: `${row * 12.5}%`,
  };
}

function renderSanWithFigurine(san: string, theme: 'dark' | 'light') {
  if (/^[KQRBN]/.test(san)) {
    return (
      <span className="guided-san">
        <span className="guided-figurine">
          {san[0]}
          <Piece type={san[0]} color={theme === 'dark' ? 'w' : 'b'} />
        </span>
        {san.slice(1)}
      </span>
    );
  }
  return san;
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
  const modalRef = useRef<HTMLDialogElement>(null);
  const optionsTriggerRef = useRef<HTMLButtonElement>(null);
  const [modalDismissed, setModalDismissed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const { copiedUrl, copyLink } = useCopyLink(game.status === 'challenging');

  const browser = useLiveMoveBrowser({
    movesLength: game.moves.length,
    resetKey: game.gameId,
  });

  useEffect(() => {
    setModalDismissed(false);
  }, [game.gameId, game.status === 'gameover']);

  useEffect(() => {
    if (game.status !== 'playing') {
      setConfirmResign(false);
    }
    if (game.status !== 'playing' && game.status !== 'gameover') {
      setOptionsOpen(false);
    }
  }, [game.status]);

  useEffect(() => {
    const strip = stripRef.current;
    const latest = strip?.querySelector<HTMLElement>('.active');
    if (!strip || !latest) return;
    strip.scrollTo({
      left: latest.offsetLeft - (strip.clientWidth - latest.clientWidth) / 2,
      behavior: getScrollBehavior(),
    });
  }, [game.moves.length, browser.displayedPly]);

  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    if (game.status === 'gameover' && game.outcome && !modalDismissed) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [game.status, game.outcome, modalDismissed]);

  const vm = useOnlinePlayViewModel({
    account,
    game,
    pool: config.pool,
    colorPref: config.colorPref,
    rated: config.rated,
  });

  const modalOpen = game.status === 'gameover' && Boolean(game.outcome) && !modalDismissed;

  useEffect(() => {
    if (!vm.inMatch || optionsOpen || settingsOpen || confirmResign || modalOpen) {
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
    confirmResign,
    modalOpen,
    optionsOpen,
    settingsOpen,
    vm.inMatch,
  ]);

  const historicalPos = useMemo(
    () =>
      resolveDisplayedPosition(game.moves, game.initialFen, browser.displayedPly),
    [browser.displayedPly, game.initialFen, game.moves],
  );

  const displayedFen =
    !vm.inMatch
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
  const whiteKingSq = showEndBadges ? findKingSquare(displayedFen, 'w') : null;
  const blackKingSq = showEndBadges ? findKingSquare(displayedFen, 'b') : null;

  return (
    <div
      className={`guided mobile-play-live mobile-play-online ${theme}`}
      data-flipped={vm.flipped}
    >
      <header className="guided-header">
        <button aria-label="Go back" onClick={handleBack}>
          <ArrowLeft size={22} />
        </button>
        <div className="mobile-online-brand">
          <img
            className="mobile-online-wordmark"
            src={wordmark}
            width={126}
            height={38}
            alt="OpenChess"
          />
          <span className="sr-only">Play Online</span>
        </div>
        <div className="mobile-online-header-tools">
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
                    game.reconnecting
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
              <p>Safeguard your king and connect your rooks early by castling.</p>
            </div>
          </div>
        ) : (
          <div className="mobile-play-player-row">
            <span
              className={`mobile-play-avatar side-${vm.topColor}`}
              aria-hidden="true"
            >
              <Piece color={vm.topColor} type="p" />
            </span>
            <div className="mobile-play-identity">
              <span className="mobile-play-name">
                <strong title={vm.topLabel}>
                  {vm.inMatch && vm.topPlayer?.title && (
                    <span className="lichess-title-tag">{vm.topPlayer.title}</span>
                  )}{' '}
                  {vm.inMatch
                    ? vm.topPlayer?.name ?? (vm.topColor === 'w' ? 'White' : 'Black')
                    : vm.topLabel}
                </strong>
                {vm.inMatch && typeof vm.topPlayer?.rating === 'number' && (
                  <small>
                    ({vm.topPlayer.rating}
                    {vm.topPlayer.provisional ? '?' : ''})
                  </small>
                )}
              </span>
              <OnlineCapturedRow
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
              ? vm.lastMove?.uci ?? null
              : historicalPos.move?.uci ?? null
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
        displayFen={browser.isLive && vm.inMatch ? vm.board.displayFen : undefined}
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
        <div className="mobile-online-end-badges" aria-hidden="true">
          {(['w', 'b'] as const).map((side) => {
            const sq = side === 'w' ? whiteKingSq : blackKingSq;
            if (!sq || !game.outcome) return null;
            if (game.outcome.reason === 'aborted' || game.outcome.reason === 'noStart') {
              return null;
            }
            const winner = game.outcome.winner;
            const kind =
              winner === null ? 'draw' : winner === side ? 'winner' : 'loser';
            const loserSymbol =
              game.outcome.reason === 'mate' ? (
                '#'
              ) : game.outcome.reason === 'outoftime' || game.outcome.reason === 'timeout' ? (
                <Clock size={12} strokeWidth={2.6} />
              ) : (
                <Flag size={11} strokeWidth={2.6} fill="currentColor" />
              );
            return (
              <span
                key={side}
                className={`mobile-online-king-badge is-${kind}`}
                data-edge={
                  (vm.flipped ? sq[0] === 'a' : sq[0] === 'h') || undefined
                }
                style={squareBadgePosition(sq, vm.flipped)}
              >
                {kind === 'winner' ? (
                  <Crown size={12} strokeWidth={2.6} fill="currentColor" />
                ) : kind === 'loser' ? (
                  loserSymbol
                ) : (
                  '½'
                )}
              </span>
            );
          })}
        </div>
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
          )}
        </div>
      )}

      {vm.inMatch && game.reconnecting && game.moves.length > 0 && (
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
            <Piece color={vm.bottomColor} type="p" />
          </span>
          <div className="mobile-play-identity">
            <span className="mobile-play-name">
              <strong title={vm.bottomLabel}>
                {vm.inMatch && vm.bottomPlayer?.title && (
                  <span className="lichess-title-tag">{vm.bottomPlayer.title}</span>
                )}{' '}
                {vm.inMatch
                  ? vm.bottomPlayer?.name ??
                    (vm.bottomColor === 'w' ? 'White' : 'Black')
                  : vm.bottomLabel}
              </strong>
              {vm.inMatch && typeof vm.bottomPlayer?.rating === 'number' && (
                <small>
                  ({vm.bottomPlayer.rating}
                  {vm.bottomPlayer.provisional ? '?' : ''})
                </small>
              )}
            </span>
            <OnlineCapturedRow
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
            <ArrowLeft size={18} aria-hidden="true" />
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
              onClick={() => setOptionsOpen((open) => !open)}
            >
              <List size={20} aria-hidden="true" />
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
        onClose={() => setOptionsOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
        onRequestResign={() => setConfirmResign(true)}
        onNewGame={handleNewGame}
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
        open={confirmResign && game.status === 'playing'}
        title="Resign game?"
        message={`Resign your online match against ${vm.opponentName}?`}
        confirmLabel="Confirm Resign"
        danger
        onConfirm={() => {
          setConfirmResign(false);
          void game.resign();
        }}
        onCancel={() => setConfirmResign(false)}
      />

      <dialog
        ref={modalRef}
        className="mobile-play-modal mobile-online-modal"
        aria-labelledby="mobile-online-gameover-title"
        onCancel={(event) => {
          event.preventDefault();
          setModalDismissed(true);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setModalDismissed(true);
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
            <div className="mobile-online-modal-head">
              <h2 id="mobile-online-gameover-title">
                {formatOutcomeHeadline(game.outcome, game.playerColor)}
              </h2>
              <p>{game.outcome.message}</p>
            </div>
            <OnlineOutcomePlayers
              whiteName={game.whitePlayer?.name ?? 'White'}
              blackName={game.blackPlayer?.name ?? 'Black'}
              result={game.outcome.result}
            />
            <MiniFinalBoard fen={game.fen} flipped={vm.flipped} />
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
            <div className="mobile-online-modal-coach">
              <CoachAvatar />
              <div className="coach-bubble">
                <p>
                  Even in a tough game, there’s real value in review. This is a
                  good chance to see what stood out.
                </p>
              </div>
            </div>
            {game.savedGame && (
              <div className="mobile-play-modal-actions">
                <button
                  type="button"
                  className="review-game"
                  onClick={game.reviewFinishedGame}
                >
                  Review Game
                </button>
                {onFinishedHistory && (
                  <button
                    type="button"
                    className="mobile-play-modal-history-btn"
                    onClick={() => onFinishedHistory(game.savedGame!)}
                  >
                    View in Games
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
