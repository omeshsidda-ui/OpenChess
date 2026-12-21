import type { ImportedGame } from '@/shared/data';
import { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Flag,
  Lightbulb,
  RefreshCw,
  Undo2,
} from 'lucide-react';
import { BoardSoundsButton, type BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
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
  onBack,
  onNew,
  onFinishedHistory,
}: {
  botGame: BotGameControl;
  boardSounds: BoardSoundsControl;
  theme: 'dark' | 'light';
  onBack: () => void;
  onNew: () => void;
  onFinishedHistory: (entry: ImportedGame) => void;
}) {
  const entry = botGame.savedGame;
  const stripRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDialogElement>(null);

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
      behavior: 'smooth',
    });
  }, [botGame.moves.length]);

  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    if (botGame.status === 'gameover' && botGame.outcome) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [botGame.status, botGame.outcome]);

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
        <button aria-label="Flip board" onClick={botGame.flipBoard}>
          <RefreshCw size={18} />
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
          {botColor === 'w' && botGame.botThinking
            ? `${botGame.activeBot.name} is thinking…`
            : 'Your move'}
        </div>
      )}

      <div className="guided-controls">
        <button
          type="button"
          className="guided-tool"
          onClick={botGame.flipBoard}
        >
          <RefreshCw size={20} aria-hidden="true" />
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
          onClick={botGame.resign}
        >
          <Flag size={20} aria-hidden="true" />
          <span>Resign</span>
        </button>
      </div>

      <PromotionOverlay
        promotion={board.promotion}
        turnColor={board.promotionColor}
        onChoose={board.choosePromotion}
        onCancel={board.cancelPromotion}
      />

      <dialog
        ref={modalRef}
        className="mobile-play-modal"
        aria-labelledby="mobile-play-gameover-title"
        onCancel={(event) => {
          event.preventDefault();
          onNew();
        }}
      >
        {botGame.outcome && (
          <div className="mobile-play-modal-body">
            <div className="play-outcome-top">
              <strong>{botGame.outcome.termination}</strong>
              <span className="play-outcome-result">
                {botGame.outcome.result}
              </span>
            </div>
            <h2 id="mobile-play-gameover-title">{botGame.outcome.message}</h2>
            <p>
              {botGame.activeBot.name} ({botGame.activeBot.elo}) ·{' '}
              {botGame.moves.length} plies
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
