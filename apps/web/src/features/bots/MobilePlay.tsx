import type { ImportedGame } from '@/shared/data';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Flag,
  Lightbulb,
  Settings,
  Undo2,
  X,
} from 'lucide-react';
import { BoardSoundsButton, type BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { getScrollBehavior } from '@/shared/board/boardPreferences';
import { MobileSettingsSheet } from '@/shared/components/AppSettings';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import { START_FEN } from '@/shared/board/playGameShared';
import { BotAvatar } from './avatars/BotAvatar';
import { Piece } from '@/shared/board/Piece';
import {
  BotClock,
  usePlayBoardInteraction,
  type BotGameControl,
} from '@/shared/board/playBoardShared';
import { usePremovePreference } from '@/shared/board/premove';
import { PromotionOverlay } from '@/shared/board/PromotionOverlay';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import './play-bots.css';
import '@/features/review/mobile-guided.css';

export function MobilePlayLive({
  botGame,
  boardSounds,
  theme,
  onThemeChange,
  onBack,
  onNew,
  onFinishedHistory,
}: {
  botGame: BotGameControl;
  boardSounds: BoardSoundsControl;
  theme: 'dark' | 'light';
  onThemeChange?: () => void;
  onBack: () => void;
  onNew: () => void;
  onFinishedHistory: (entry: ImportedGame) => void;
}) {
  const entry = botGame.savedGame;
  const stripRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDialogElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [modalDismissed, setModalDismissed] = useState(false);

  useEffect(() => {
    if (botGame.status !== 'gameover') setModalDismissed(false);
    if (botGame.status !== 'playing') setConfirmResign(false);
  }, [botGame.status]);

  const premove = usePremovePreference();
  const board = usePlayBoardInteraction(
    botGame.fen,
    botGame.status !== 'playing' || botGame.turn !== botGame.playerColor,
    botGame.playPlayerMove,
    {
      premove: {
        enabled: premove.enabled,
        active:
          botGame.status === 'playing' && botGame.turn !== botGame.playerColor,
        playerColor: botGame.playerColor,
        canExecute:
          botGame.status === 'playing' && botGame.turn === botGame.playerColor,
        resetKey: `${botGame.matchId ?? 'none'}:${botGame.status}`,
      },
    },
  );

  useEffect(() => {
    const strip = stripRef.current;
    const latest = strip?.querySelector<HTMLElement>('.active');
    if (!strip || !latest) return;
    strip.scrollTo({
      left: latest.offsetLeft - (strip.clientWidth - latest.clientWidth) / 2,
      behavior: getScrollBehavior(),
    });
  }, [botGame.moves.length]);

  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    if (botGame.status === 'gameover' && botGame.outcome && !modalDismissed) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [botGame.status, botGame.outcome, modalDismissed]);

  const botColor: 'w' | 'b' = botGame.playerColor === 'w' ? 'b' : 'w';
  const topIsPlayer = botGame.flipped
    ? botGame.playerColor === 'w'
    : botGame.playerColor === 'b';
  const topColor: 'w' | 'b' = botGame.flipped ? 'w' : 'b';
  const bottomColor: 'w' | 'b' = botGame.flipped ? 'b' : 'w';

  const lastMove = botGame.moves.at(-1);
  const lastParentFen =
    botGame.moves.length >= 2
      ? botGame.moves[botGame.moves.length - 2].fen
      : botGame.moves.length === 1
        ? START_FEN
        : undefined;

  const renderPlayerContent = (isPlayer: boolean, color: 'w' | 'b') => (
    <>
      <span
        className={`mobile-play-avatar${isPlayer ? '' : ` is-bot side-${color}`}`}
        aria-hidden="true"
      >
        {isPlayer ? (
          <Piece color={color} type="p" />
        ) : (
          <BotAvatar botId={botGame.activeBot.id} />
        )}
      </span>
      <span className="mobile-play-name">
        <strong>
          {isPlayer
            ? 'You'
            : `${botGame.activeBot.name} (${botGame.activeBot.elo})`}
        </strong>
        {!isPlayer && botGame.botThinking && <small>Thinking…</small>}
        {isPlayer && botGame.hint && (
          <small>Hint: {botGame.hint.san}</small>
        )}
      </span>
      {botGame.clocks && (
        <BotClock
          ms={botGame.clocks[color]}
          active={botGame.status === 'playing' && botGame.turn === color}
        />
      )}
    </>
  );

  return (
    <div
      className={`guided mobile-play-live ${theme}`}
      data-flipped={botGame.flipped}
    >
      <header className="guided-header">
        <button aria-label="Back" onClick={onBack}>
          <ArrowLeft size={20} />
        </button>
        <strong>Play Bots</strong>
        <BoardSoundsButton sounds={boardSounds} />
        <button
          type="button"
          aria-label="Settings"
          onClick={() => setSettingsOpen(true)}
        >
          <Settings size={18} aria-hidden="true" />
        </button>
      </header>

      <div className="guided-eval">
        <span className="mobile-play-meta">
          {botGame.activeMode === 'friendly' ? 'Friendly' : 'Challenge'} ·{' '}
          {botGame.activeTimeControl.label}
        </span>
      </div>

      <section className="guided-coach" aria-label="Players and clocks">
        <div className="mobile-play-player-row">
          {renderPlayerContent(topIsPlayer, topColor)}
        </div>
        <div className="mobile-play-player-row">
          {renderPlayerContent(!topIsPlayer, bottomColor)}
        </div>
      </section>

      <ReviewBoard
        flipped={botGame.flipped}
        showRanks
        className="guided-board"
        chess={board.chess}
        move={lastMove?.uci ?? null}
        parentFen={lastParentFen}
        badge={null}
        arrow={botGame.hint?.uci}
        locked={
          botGame.status !== 'playing' ||
          Boolean(board.promotion) ||
          (!board.premoveActive && botGame.turn !== botGame.playerColor)
        }
        displayFen={board.displayFen}
        draggableColor={board.draggableColor}
        premoveSquares={board.premoveSquares}
        onCancelPremove={
          board.premoveQueue.length > 0 ? board.clearPremoves : undefined
        }
        selected={board.selected}
        destinations={board.destinations}
        onSquare={board.clickSquare}
        onDrop={board.attemptMove}
      />

      {botGame.moves.length ? (
        <div className="guided-scrubber">
          <div className="guided-strip" ref={stripRef} aria-label="Moves">
            {botGame.moves.map((m, i) => (
              <button
                key={m.id}
                type="button"
                className={i === botGame.moves.length - 1 ? 'active' : undefined}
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
          {botColor === 'w'
            ? `${botGame.activeBot.name} is thinking…`
            : 'Your move'}
        </div>
      )}

      <div className="guided-controls">
        {botGame.status === 'gameover' && modalDismissed ? (
          <>
            <button
              type="button"
              className="guided-secondary"
              onClick={() => setModalDismissed(false)}
            >
              Result
            </button>
            <button
              type="button"
              className="guided-secondary"
              onClick={botGame.rematch}
            >
              Rematch
            </button>
            <button
              type="button"
              className="guided-primary"
              onClick={botGame.reviewFinishedGame}
            >
              Review Game
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="guided-tool"
              onClick={botGame.flipBoard}
            >
              <ArrowUpDown size={20} aria-hidden="true" />
              <span>Flip</span>
            </button>
            <button
              type="button"
              className="guided-tool"
              disabled={!botGame.canHint || botGame.hintLoading}
              onClick={botGame.requestHint}
            >
              <Lightbulb size={20} aria-hidden="true" />
              <span>{botGame.hintLoading ? 'Hint…' : 'Hint'}</span>
            </button>
            <button
              type="button"
              className="guided-tool"
              disabled={!botGame.canTakeback}
              onClick={() => {
                board.clearPremoves();
                botGame.takeback();
              }}
            >
              <Undo2 size={20} aria-hidden="true" />
              <span>Takeback</span>
            </button>
            <button
              type="button"
              className="guided-tool danger"
              disabled={botGame.status !== 'playing'}
              onClick={() => setConfirmResign(true)}
            >
              <Flag size={20} aria-hidden="true" />
              <span>Resign</span>
            </button>
          </>
        )}
      </div>

      <PromotionOverlay
        promotion={board.promotion}
        turnColor={board.promotionColor}
        onChoose={board.choosePromotion}
        onCancel={board.cancelPromotion}
      />

      <MobileSettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        boardSounds={boardSounds}
        theme={theme}
        onThemeChange={onThemeChange}
      />

      <ConfirmActionDialog
        open={confirmResign && botGame.status === 'playing'}
        title="Resign game?"
        message={`Resign your match against ${botGame.activeBot.name}?`}
        confirmLabel="Confirm Resign"
        danger
        onConfirm={() => {
          setConfirmResign(false);
          botGame.resign();
        }}
        onCancel={() => setConfirmResign(false)}
      />

      <dialog
        ref={modalRef}
        className="mobile-play-modal"
        aria-labelledby="mobile-play-gameover-title"
        onCancel={(event) => {
          event.preventDefault();
          setModalDismissed(true);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setModalDismissed(true);
        }}
      >
        {botGame.outcome && (
          <div className="mobile-play-modal-body">
            <button
              type="button"
              className="play-online-modal-close"
              aria-label="Close game result"
              onClick={() => setModalDismissed(true)}
            >
              <X size={18} aria-hidden="true" />
            </button>
            <div className="play-outcome-top">
              <strong>{botGame.outcome.termination}</strong>
              <span className="play-outcome-result">
                {botGame.outcome.result}
              </span>
            </div>
            <h2 id="mobile-play-gameover-title">{botGame.outcome.message}</h2>
            <p>
              {botGame.activeBot.name} ({botGame.activeBot.elo}) ·{' '}
              {Math.ceil(botGame.moves.length / 2)}{' '}
              {Math.ceil(botGame.moves.length / 2) === 1 ? 'move' : 'moves'}
            </p>
            <div className="mobile-play-modal-actions">
              <button
                type="button"
                className="review-game"
                onClick={botGame.reviewFinishedGame}
              >
                Review Game
              </button>
              {botGame.saveError && (
                <p role="status">Could not save this game to history.</p>
              )}
              {entry && (
                <button type="button" className="mobile-play-history" onClick={() => onFinishedHistory(entry)}>
                  View in Games
                </button>
              )}
              <div className="mobile-play-modal-secondary">
                <button type="button" onClick={botGame.rematch}>
                  Rematch
                </button>
                <button
                  type="button"
                  onClick={onNew}
                >
                  Change Bot
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
