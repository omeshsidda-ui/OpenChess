import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Layers,
  RefreshCw,
  RotateCw,
  Star,
  X,
} from 'lucide-react';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { computeCapturedPieces } from '@/shared/board/capturedPieces';
import { CapturedPiecesRow } from '@/shared/board/CapturedPiecesRow';
import { BotClock } from '@/shared/board/playBoardShared';
import { renderSanWithFigurine } from '@/shared/board/renderSanFigurine';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import type { ImportedGame } from '@/shared/data';
import { useLiveWatchGame } from './useLiveWatchGame';
import {
  WATCH_TV_CHANNELS,
  type WatchTarget,
  type WatchTvChannelKey,
} from './watchTypes';
import sharedStyles from './WatchShared.module.css';
import styles from './MobileWatchBoard.module.css';
import '@/shared/styles/base-board.css';
import '@/shared/styles/mobile-sheet.css';

const EMPTY_DESTINATIONS: readonly Square[] = [];
const NOOP_SQUARE = () => {};
const NOOP_DROP = () => false;

export function MobileWatchBoard({
  target,
  isActive,
  theme,
  boardSounds,
  onBack,
  onSwitchTvChannel,
  onReviewGame,
}: {
  target: WatchTarget;
  isActive: boolean;
  theme: 'dark' | 'light';
  boardSounds?: BoardSoundsControl;
  onBack: () => void;
  onSwitchTvChannel: (channel: WatchTvChannelKey) => void;
  onReviewGame: (pgn: string, entry: ImportedGame) => void;
}) {
  const live = useLiveWatchGame({
    target,
    isActive,
    boardSounds,
    onReviewGame,
  });
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const { requestClose } = useDialogMotion(dialogRef, switcherOpen, () =>
    setSwitcherOpen(false),
  );

  const chess = useMemo(() => {
    try {
      return new Chess(live.displayFen);
    } catch {
      return new Chess();
    }
  }, [live.displayFen]);

  const captured = useMemo(
    () =>
      computeCapturedPieces(
        live.game?.initialFen ??
          'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        live.displayFen,
      ),
    [live.game?.initialFen, live.displayFen],
  );

  useEffect(() => {
    if (live.viewingLive && stripRef.current) {
      stripRef.current.scrollLeft = stripRef.current.scrollWidth;
    }
  }, [live.game?.moves.length, live.viewingLive]);

  const topColor = live.flipped ? 'w' : 'b';
  const bottomColor = live.flipped ? 'b' : 'w';
  const topPlayer = topColor === 'w' ? live.game?.white : live.game?.black;
  const bottomPlayer =
    bottomColor === 'w' ? live.game?.white : live.game?.black;
  const activeTurn = chess.turn();
  const isOngoing =
    live.streamStatus === 'live' &&
    (live.game?.status === '*' || live.game?.status === 'started');

  const topClock = live.clocksMs
    ? topColor === 'w'
      ? live.clocksMs.w
      : live.clocksMs.b
    : undefined;
  const bottomClock = live.clocksMs
    ? bottomColor === 'w'
      ? live.clocksMs.w
      : live.clocksMs.b
    : undefined;

  const canSwitch = live.game?.source === 'tv' || live.roundBoards.length > 1;

  return (
    <div className={styles.watchLiveShell}>
      <header className={styles.topBar}>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="Back"
          onClick={onBack}
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </button>

        <div className={styles.topTitle}>
          <strong>{live.game?.title ?? 'Live Watch'}</strong>
          <small>
            {live.error ??
              live.game?.openingName ??
              live.game?.subtitle ??
              (live.streamStatus === 'connecting'
                ? 'Connecting…'
                : 'Live stream')}
          </small>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          {live.streamStatus === 'error' ? (
            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Reconnect live stream"
              onClick={live.reconnect}
            >
              <RefreshCw size={18} aria-hidden="true" />
            </button>
          ) : (
            <span
              className={`${styles.statusToast} ${
                live.streamStatus === 'live' ? styles.statusToastLive : ''
              }`}
            >
              {live.streamStatus === 'live' && (
                <span className={sharedStyles.liveDot} aria-hidden="true" />
              )}
              {live.streamStatus === 'live'
                ? 'LIVE'
                : live.streamStatus === 'reconnecting'
                  ? 'RETRY'
                  : live.streamStatus === 'finished'
                    ? 'END'
                    : 'SYNC'}
            </span>
          )}
          {boardSounds && (
            <BoardSoundsButton
              sounds={boardSounds}
              className={styles.iconBtn}
            />
          )}
          <button
            type="button"
            className={styles.iconBtn}
            aria-label="Flip board"
            onClick={live.toggleFlip}
          >
            <RotateCw size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Fixed-height Eval Track (0 px board movement when toggled!) */}
      <div
        className={`${styles.evalTrack} ${!live.evalEnabled ? styles.evalTrackHidden : ''}`}
        aria-hidden={!live.evalEnabled || undefined}
      >
        <div className={styles.evalBar}>
          <div
            className={styles.evalFill}
            style={{ width: `${live.evalState.whitePercent}%` }}
          />
        </div>
        <span className={styles.evalText}>{live.evalState.displayText}</span>
      </div>

      {/* Top player bar */}
      <div className={styles.playerBar}>
        <div className={styles.playerInfo}>
          <span className={styles.playerLine}>
            {topPlayer?.title && (
              <span className={sharedStyles.titleBadge}>{topPlayer.title}</span>
            )}
            <span className={styles.playerName}>
              {topPlayer?.name ?? (topColor === 'w' ? 'White' : 'Black')}
            </span>
            {topPlayer?.rating !== undefined && (
              <span className={styles.playerRating}>({topPlayer.rating})</span>
            )}
          </span>
          <CapturedPiecesRow
            groups={topColor === 'w' ? captured.byWhite : captured.byBlack}
            advantage={
              topColor === 'w'
                ? captured.whiteAdvantage
                : captured.blackAdvantage
            }
            pieceColor={topColor === 'w' ? 'b' : 'w'}
          />
        </div>
        {topClock !== undefined && (
          <BotClock
            ms={topClock}
            active={isOngoing && activeTurn === topColor}
          />
        )}
      </div>

      {/* Fixed-geometry chessboard */}
      <div className={styles.boardStage}>
        <div className={`${styles.boardBox} guided-board`}>
          <ReviewBoard
            chess={chess}
            className="board"
            move={live.displayLastMove ?? null}
            flipped={live.flipped}
            locked
            badge={null}
            selected={null}
            destinations={EMPTY_DESTINATIONS}
            onSquare={NOOP_SQUARE}
            onDrop={NOOP_DROP}
          />
        </div>
      </div>

      {/* Bottom player bar */}
      <div className={styles.playerBar}>
        <div className={styles.playerInfo}>
          <span className={styles.playerLine}>
            {bottomPlayer?.title && (
              <span className={sharedStyles.titleBadge}>
                {bottomPlayer.title}
              </span>
            )}
            <span className={styles.playerName}>
              {bottomPlayer?.name ?? (bottomColor === 'w' ? 'White' : 'Black')}
            </span>
            {bottomPlayer?.rating !== undefined && (
              <span className={styles.playerRating}>
                ({bottomPlayer.rating})
              </span>
            )}
          </span>
          <CapturedPiecesRow
            groups={bottomColor === 'w' ? captured.byWhite : captured.byBlack}
            advantage={
              bottomColor === 'w'
                ? captured.whiteAdvantage
                : captured.blackAdvantage
            }
            pieceColor={bottomColor === 'w' ? 'b' : 'w'}
          />
        </div>
        {bottomClock !== undefined && (
          <BotClock
            ms={bottomClock}
            active={isOngoing && activeTurn === bottomColor}
          />
        )}
      </div>

      {/* Move strip */}
      <div ref={stripRef} className={styles.moveStrip} aria-label="Moves">
        {!live.viewingLive && (
          <button
            type="button"
            className={styles.livePill}
            onClick={live.jumpToLive}
          >
            Live
          </button>
        )}
        {live.game && live.game.moves.length > 0 ? (
          live.game.moves.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              className={`${styles.moveBtn} ${
                idx === live.browseIndex ? styles.moveBtnActive : ''
              }`}
              onClick={() => live.jumpToPly(idx + 1)}
            >
              {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}
              {renderSanWithFigurine(m.san, theme)}
            </button>
          ))
        ) : (
          <span className={styles.playerRating}>Waiting for moves…</span>
        )}
      </div>

      {/* Bottom 5-button action bar */}
      <div className={styles.actionBar}>
        <button
          type="button"
          className={styles.actionBtn}
          disabled={!canSwitch}
          onClick={() => setSwitcherOpen(true)}
        >
          <Layers size={18} aria-hidden="true" />
          <span>{live.game?.source === 'tv' ? 'Channels' : 'Boards'}</span>
        </button>

        <button
          type="button"
          className={`${styles.actionBtn} ${live.evalEnabled ? styles.actionBtnActive : ''}`}
          disabled={live.evalState.lockedByOnlineGame}
          title={
            live.evalState.lockedByOnlineGame
              ? 'Eval disabled during online game'
              : 'Toggle local Stockfish eval bar'
          }
          onClick={live.toggleEval}
        >
          <Activity size={18} aria-hidden="true" />
          <span>{live.evalState.lockedByOnlineGame ? 'Locked' : 'Eval'}</span>
        </button>

        <button
          type="button"
          className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
          disabled={!live.game || live.reviewLoading}
          onClick={() => void live.openInReview()}
        >
          <Star size={18} aria-hidden="true" />
          <span>{live.reviewLoading ? 'Loading…' : 'Review'}</span>
        </button>

        <button
          type="button"
          className={styles.actionBtn}
          disabled={!live.canStepBack}
          aria-label="Previous move"
          onClick={live.stepBack}
        >
          <ChevronLeft size={20} aria-hidden="true" />
          <span>Back</span>
        </button>

        <button
          type="button"
          className={styles.actionBtn}
          disabled={!live.canStepForward}
          aria-label="Next move"
          onClick={live.stepForward}
        >
          <ChevronRight size={20} aria-hidden="true" />
          <span>Next</span>
        </button>
      </div>

      {switcherOpen && (
        <dialog
          ref={dialogRef}
          className="mobile-sheet"
          aria-label={
            live.game?.source === 'tv' ? 'Switch TV channel' : 'Switch board'
          }
          onCancel={(e) => {
            e.preventDefault();
            requestClose();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) requestClose();
          }}
        >
          <div className="mobile-sheet-handle" aria-hidden="true" />
          <section className="mobile-sheet-actions">
            <div className="mobile-sheet-header">
              <strong>
                {live.game?.source === 'tv'
                  ? 'Lichess TV Channels'
                  : 'Round Boards'}
              </strong>
              <button
                type="button"
                className="mobile-sheet-close"
                aria-label="Close"
                onClick={() => requestClose()}
              >
                <X />
              </button>
            </div>
            <div className={styles.sheetList}>
              {live.game?.source === 'tv'
                ? WATCH_TV_CHANNELS.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      className={`${styles.sheetRow} ${
                        live.game?.channel === c.key
                          ? styles.sheetRowActive
                          : ''
                      }`}
                      onClick={() => {
                        onSwitchTvChannel(c.key);
                        requestClose();
                      }}
                    >
                      <span>{c.label}</span>
                    </button>
                  ))
                : live.roundBoards.map((board) => (
                    <button
                      key={board.id}
                      type="button"
                      className={`${styles.sheetRow} ${
                        live.game?.gameId === board.id
                          ? styles.sheetRowActive
                          : ''
                      }`}
                      onClick={() => {
                        live.selectBoard(board.id);
                        requestClose();
                      }}
                    >
                      <span>
                        {board.white.name} vs {board.black.name}
                      </span>
                      <span>{board.status}</span>
                    </button>
                  ))}
            </div>
          </section>
        </dialog>
      )}
    </div>
  );
}
