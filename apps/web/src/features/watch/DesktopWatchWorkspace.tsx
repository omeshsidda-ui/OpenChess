import {
  Fragment,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { Chess, type Square } from 'chess.js';
import {
  Activity,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  RotateCw,
  Star,
} from 'lucide-react';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { computeCapturedPieces } from '@/shared/board/capturedPieces';
import { CapturedPiecesRow } from '@/shared/board/CapturedPiecesRow';
import { BotClock, pairBotMoves } from '@/shared/board/playBoardShared';
import { renderSanWithFigurine } from '@/shared/board/renderSanFigurine';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import type { ImportedGame } from '@/shared/data';
import { useLiveWatchGame } from './useLiveWatchGame';
import { useTvChannelGames, useWatchEventDetail } from './useWatchHub';
import {
  WATCH_TV_CHANNELS,
  type WatchTarget,
  type WatchTvChannelKey,
} from './watchTypes';
import sharedStyles from './WatchShared.module.css';
import styles from './DesktopWatch.module.css';
import '@/shared/styles/base-board.css';

const EMPTY_DESTINATIONS: readonly Square[] = [];
const NOOP_SQUARE = () => {};
const NOOP_DROP = () => false;

function subscribeTheme(onChange: () => void) {
  if (
    typeof MutationObserver === 'undefined' ||
    typeof document === 'undefined'
  ) {
    return () => {};
  }
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => observer.disconnect();
}

function readThemeSnapshot(): 'dark' | 'light' {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function DesktopWatchWorkspace({
  target,
  boardSounds,
  onBack,
  onSwitchTarget,
  onRegisterFlip,
  onReviewGame,
}: {
  target: WatchTarget;
  boardSounds?: BoardSoundsControl;
  onBack: () => void;
  onSwitchTarget: (next: WatchTarget) => void;
  onRegisterFlip?: (fn: (() => void) | null) => void;
  onReviewGame: (pgn: string, entry: ImportedGame) => void;
}) {
  const isBroadcast = target.source === 'broadcast';
  const eventDetail = useWatchEventDetail(
    isBroadcast ? target.tourId : undefined,
    isBroadcast ? target.roundId : undefined,
    isBroadcast,
  );
  const effectiveRoundId = target.roundId ?? eventDetail.selectedRoundId;
  const resolvedTarget: WatchTarget = useMemo(
    () => (isBroadcast ? { ...target, roundId: effectiveRoundId } : target),
    [isBroadcast, target, effectiveRoundId],
  );

  const live = useLiveWatchGame({
    target: resolvedTarget,
    isActive: true,
    boardSounds,
    onReviewGame,
  });

  const tvChannel = target.channel ?? 'best';
  const tvGames = useTvChannelGames(tvChannel, !isBroadcast);
  const [panelTab, setPanelTab] = useState<'list' | 'moves' | 'info'>('list');
  const theme = useSyncExternalStore<'dark' | 'light'>(
    subscribeTheme,
    readThemeSnapshot,
    () => 'dark',
  );

  useEffect(() => {
    onRegisterFlip?.(live.toggleFlip);
    return () => onRegisterFlip?.(null);
  }, [onRegisterFlip, live.toggleFlip]);

  const {
    canStepBack,
    canStepForward,
    jumpToLive,
    jumpToPly,
    stepBack,
    stepForward,
    viewingLive,
  } = live;
  const movesLength = live.game?.moves.length ?? 0;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const targetEl = event.target as HTMLElement | null;
      if (targetEl) {
        const tag = targetEl.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          targetEl.isContentEditable
        ) {
          return;
        }
      }
      if (event.key === 'ArrowLeft') {
        if (canStepBack) {
          event.preventDefault();
          stepBack();
        }
      } else if (event.key === 'ArrowRight') {
        if (canStepForward) {
          event.preventDefault();
          stepForward();
        }
      } else if (event.key === 'Home') {
        if (movesLength > 0) {
          event.preventDefault();
          jumpToPly(0);
        }
      } else if (event.key === 'End') {
        if (!viewingLive) {
          event.preventDefault();
          jumpToLive();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    canStepBack,
    canStepForward,
    movesLength,
    jumpToLive,
    jumpToPly,
    stepBack,
    stepForward,
    viewingLive,
  ]);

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
  const movePairs = useMemo(
    () => pairBotMoves(live.game?.moves ?? []),
    [live.game?.moves],
  );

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

  return (
    <main className={styles.workspace} aria-label="Live Watch">
      {/* Center stage: Stationary board + optional vertical Eval Bar */}
      <section className={styles.stageCol}>
        <div className={styles.stageInner}>
          <div className={styles.deskPlayerRow}>
            <div className={styles.deskPlayerLeft}>
              {topPlayer?.title && (
                <span className={sharedStyles.titleBadge}>
                  {topPlayer.title}
                </span>
              )}
              <span className={styles.deskPlayerName}>
                {topPlayer?.name ?? (topColor === 'w' ? 'White' : 'Black')}
              </span>
              {topPlayer?.rating !== undefined && (
                <span className={sharedStyles.ratingText}>
                  ({topPlayer.rating})
                </span>
              )}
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

          <div className={styles.boardAndEval}>
            {live.evalEnabled && (
              <div className={styles.vertEval} aria-label="Position evaluation">
                <div
                  className={styles.vertEvalFill}
                  style={{ height: `${live.evalState.whitePercent}%` }}
                />
                <span className={styles.vertEvalLabel}>
                  {live.evalState.displayText}
                </span>
              </div>
            )}
            <div className={styles.deskBoardBox}>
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

          <div className={styles.deskPlayerRow}>
            <div className={styles.deskPlayerLeft}>
              {bottomPlayer?.title && (
                <span className={sharedStyles.titleBadge}>
                  {bottomPlayer.title}
                </span>
              )}
              <span className={styles.deskPlayerName}>
                {bottomPlayer?.name ??
                  (bottomColor === 'w' ? 'White' : 'Black')}
              </span>
              {bottomPlayer?.rating !== undefined && (
                <span className={sharedStyles.ratingText}>
                  ({bottomPlayer.rating})
                </span>
              )}
              <CapturedPiecesRow
                groups={
                  bottomColor === 'w' ? captured.byWhite : captured.byBlack
                }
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
        </div>
      </section>

      {/* Right panel: Boards/Channels, Moves, Event Info + Review Game */}
      <aside className={styles.sidePanel} aria-label="Broadcast controls">
        <header className={styles.sideHeader}>
          <button
            type="button"
            className={styles.toolBtn}
            aria-label="Back to Watch Hub"
            onClick={onBack}
          >
            <ArrowLeft size={15} aria-hidden="true" />
          </button>
          <div className={styles.sideHeaderTitle}>
            <strong>
              {live.game?.title ??
                eventDetail.detail?.name ??
                'Lichess Live TV'}
            </strong>
            <small>
              {live.error ??
                live.game?.openingName ??
                live.game?.subtitle ??
                live.streamStatus}
            </small>
          </div>
          {live.streamStatus === 'live' ? (
            <span className={sharedStyles.liveBadge}>
              <span className={sharedStyles.liveDot} />
              LIVE
            </span>
          ) : (
            <button
              type="button"
              className={styles.toolBtn}
              aria-label="Reconnect"
              onClick={live.reconnect}
            >
              <RefreshCw size={14} aria-hidden="true" />
            </button>
          )}
        </header>

        {/* Channel selector (TV) or Round selector (Broadcast) */}
        {!isBroadcast ? (
          <div style={{ padding: '8px 10px 0' }}>
            <div
              className={`${sharedStyles.pillBar} ${styles.channelPillBar}`}
              aria-label="TV channels"
            >
              {WATCH_TV_CHANNELS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className={`${sharedStyles.pill} ${
                    tvChannel === c.key ? sharedStyles.pillActive : ''
                  }`}
                  onClick={() =>
                    onSwitchTarget({ source: 'tv', channel: c.key })
                  }
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          eventDetail.detail &&
          eventDetail.detail.rounds.length > 0 && (
            <div style={{ padding: '8px 10px 0' }}>
              <div
                className={`${sharedStyles.pillBar} ${styles.channelPillBar}`}
                aria-label="Rounds"
              >
                {eventDetail.detail.rounds.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`${sharedStyles.pill} ${
                      r.id === effectiveRoundId ? sharedStyles.pillActive : ''
                    }`}
                    onClick={() => {
                      eventDetail.selectRound(r.id);
                      onSwitchTarget({
                        source: 'broadcast',
                        tourId: target.tourId,
                        roundId: r.id,
                      });
                    }}
                  >
                    {r.name}
                    {r.ongoing ? ' ●' : ''}
                  </button>
                ))}
              </div>
            </div>
          )
        )}

        <div className={styles.sideTabs} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'list'}
            className={`${styles.sideTab} ${
              panelTab === 'list' ? styles.sideTabActive : ''
            }`}
            onClick={() => setPanelTab('list')}
          >
            {isBroadcast ? `Boards (${live.roundBoards.length})` : 'Top Games'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'moves'}
            className={`${styles.sideTab} ${
              panelTab === 'moves' ? styles.sideTabActive : ''
            }`}
            onClick={() => setPanelTab('moves')}
          >
            Moves
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === 'info'}
            className={`${styles.sideTab} ${
              panelTab === 'info' ? styles.sideTabActive : ''
            }`}
            onClick={() => setPanelTab('info')}
          >
            Info
          </button>
        </div>

        <div className={styles.sideBody}>
          {panelTab === 'list' &&
            (isBroadcast ? (
              live.roundBoards.length > 0 ? (
                live.roundBoards.map((board) => (
                  <button
                    key={board.id}
                    type="button"
                    className={sharedStyles.boardCard}
                    style={{
                      borderColor:
                        live.game?.gameId === board.id
                          ? 'var(--action)'
                          : undefined,
                    }}
                    onClick={() => live.selectBoard(board.id)}
                  >
                    <div className={sharedStyles.boardCardRow}>
                      <span className={sharedStyles.boardCardPlayer}>
                        {board.white.title && (
                          <span className={sharedStyles.titleBadge}>
                            {board.white.title}
                          </span>
                        )}
                        <span className={sharedStyles.rowTitleText}>
                          {board.white.name}
                        </span>
                      </span>
                      <span className={sharedStyles.ratingText}>
                        {board.white.rating ?? ''}
                      </span>
                    </div>
                    <div className={sharedStyles.boardCardRow}>
                      <span className={sharedStyles.boardCardPlayer}>
                        {board.black.title && (
                          <span className={sharedStyles.titleBadge}>
                            {board.black.title}
                          </span>
                        )}
                        <span className={sharedStyles.rowTitleText}>
                          {board.black.name}
                        </span>
                      </span>
                      <span className={sharedStyles.ratingText}>
                        {board.status !== '*'
                          ? board.status
                          : (board.black.rating ?? '')}
                      </span>
                    </div>
                  </button>
                ))
              ) : (
                <div className={sharedStyles.emptyBox}>
                  {eventDetail.loading
                    ? 'Loading round boards…'
                    : 'No boards available for this round yet.'}
                </div>
              )
            ) : (
              tvGames.games.map((g) => (
                <button
                  key={g.gameId}
                  type="button"
                  className={sharedStyles.boardCard}
                  style={{
                    borderColor:
                      live.game?.gameId === g.gameId
                        ? 'var(--action)'
                        : undefined,
                  }}
                  onClick={() =>
                    onSwitchTarget({
                      source: 'game',
                      gameId: g.gameId,
                      channel: tvChannel as WatchTvChannelKey,
                    })
                  }
                >
                  <div className={sharedStyles.boardCardRow}>
                    <span className={sharedStyles.boardCardPlayer}>
                      {g.title && (
                        <span className={sharedStyles.titleBadge}>
                          {g.title}
                        </span>
                      )}
                      <span className={sharedStyles.rowTitleText}>
                        {g.playerName}
                      </span>
                    </span>
                    <span className={sharedStyles.ratingText}>
                      {g.rating ?? ''}
                    </span>
                  </div>
                  <div className={sharedStyles.rowSub}>
                    {g.opponentName ? `vs ${g.opponentName}` : g.channelLabel}
                  </div>
                </button>
              ))
            ))}

          {panelTab === 'moves' && (
            <div className={styles.moveGrid}>
              {movePairs.length > 0 ? (
                movePairs.map((pair) => (
                  <Fragment key={pair.number}>
                    <span className={styles.moveNum}>{pair.number}.</span>
                    <button
                      type="button"
                      className={`${styles.moveCell} ${
                        pair.white && pair.white.ply - 1 === live.browseIndex
                          ? styles.moveCellActive
                          : ''
                      }`}
                      disabled={!pair.white}
                      onClick={() =>
                        pair.white && live.jumpToPly(pair.white.ply)
                      }
                    >
                      {pair.white
                        ? renderSanWithFigurine(pair.white.san, theme)
                        : ''}
                    </button>
                    <button
                      type="button"
                      className={`${styles.moveCell} ${
                        pair.black && pair.black.ply - 1 === live.browseIndex
                          ? styles.moveCellActive
                          : ''
                      }`}
                      disabled={!pair.black}
                      onClick={() =>
                        pair.black && live.jumpToPly(pair.black.ply)
                      }
                    >
                      {pair.black
                        ? renderSanWithFigurine(pair.black.san, theme)
                        : ''}
                    </button>
                  </Fragment>
                ))
              ) : (
                <div
                  className={sharedStyles.emptyBox}
                  style={{ gridColumn: '1 / -1' }}
                >
                  Moves will stream here as players move.
                </div>
              )}
            </div>
          )}

          {panelTab === 'info' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <strong>{live.game?.title ?? eventDetail.detail?.name}</strong>
              {live.game?.openingName && (
                <span className={sharedStyles.rowSub}>
                  Opening: {live.game.eco ? `${live.game.eco} · ` : ''}
                  {live.game.openingName}
                </span>
              )}
              {eventDetail.detail?.info.location && (
                <span className={sharedStyles.rowSub}>
                  Location: {eventDetail.detail.info.location}
                </span>
              )}
              {eventDetail.detail?.info.format && (
                <span className={sharedStyles.rowSub}>
                  Format: {eventDetail.detail.info.format}
                </span>
              )}
              {eventDetail.detail?.info.tc && (
                <span className={sharedStyles.rowSub}>
                  Time control: {eventDetail.detail.info.tc}
                </span>
              )}
              {eventDetail.detail?.info.standings && (
                <a
                  href={eventDetail.detail.info.standings}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.toolBtn}
                >
                  Official Standings{' '}
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>

        <footer className={styles.sideFooter}>
          <div className={styles.playbackRow}>
            <button
              type="button"
              className={styles.toolBtn}
              disabled={!live.canStepBack}
              aria-label="Previous move"
              onClick={live.stepBack}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.toolBtn}
              disabled={!live.canStepForward}
              aria-label="Next move"
              onClick={live.stepForward}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.toolBtn}
              aria-label="Flip board"
              onClick={live.toggleFlip}
            >
              <RotateCw size={15} aria-hidden="true" />
            </button>
            {boardSounds && (
              <BoardSoundsButton
                sounds={boardSounds}
                className={styles.toolBtn}
              />
            )}
            <button
              type="button"
              className={`${styles.toolBtn} ${live.evalEnabled ? styles.toolBtnActive : ''}`}
              disabled={live.evalState.lockedByOnlineGame}
              title={
                live.evalState.lockedByOnlineGame
                  ? 'Eval disabled during online game'
                  : 'Toggle local Stockfish eval bar'
              }
              onClick={live.toggleEval}
            >
              <Activity size={15} aria-hidden="true" />
              {live.evalState.lockedByOnlineGame ? 'Lock' : 'Eval'}
            </button>
          </div>

          <div className={styles.footerCtaRow}>
            {!live.viewingLive ? (
              <button
                type="button"
                className={styles.toolBtn}
                onClick={live.jumpToLive}
              >
                Jump to Live
              </button>
            ) : (
              <button type="button" className={styles.toolBtn} onClick={onBack}>
                Watch Hub
              </button>
            )}
            <button
              type="button"
              className={`${sharedStyles.primaryActionBtn} ${styles.footerPrimaryBtn}`}
              disabled={!live.game || live.reviewLoading}
              onClick={() => void live.openInReview()}
            >
              <Star size={15} aria-hidden="true" />
              {live.reviewLoading ? 'Loading…' : 'Review Game'}
            </button>
          </div>
        </footer>
      </aside>
    </main>
  );
}
