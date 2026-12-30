import type { ImportedGame } from '@/shared/data';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import { Chess, type Color } from 'chess.js';
import {
  ArrowUpDown,
  Flag,
  Handshake,
  Lightbulb,
  Undo2,
  X,
} from 'lucide-react';
import { Piece } from '@/shared/board/Piece';
import { PlayerAvatar } from '@/shared/icons';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import { PromotionOverlay } from '@/shared/board/PromotionOverlay';
import {
  BotClock,
  usePlayBoardInteraction,
} from '@/shared/board/playBoardShared';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { formatClockMs } from '@/shared/board/playGameShared';
import { triggerHaptic } from '@/shared/lib/nativeMotion';
import { useOnlineGameActive } from '@/shared/lib/onlineGameLock';
import type { PassAndPlayControl } from './usePassAndPlay';

export function PassDialog({
  title,
  className = '',
  onClose,
  children,
}: {
  title: string;
  className?: string;
  onClose: () => void;
  children: ReactNode | ((requestClose: () => void) => ReactNode);
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { requestClose } = useDialogMotion(ref, true, onClose, 160);
  return (
    <dialog
      ref={ref}
      className={`pass-dialog ${className}`}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <h2>{title}</h2>
      {typeof children === 'function'
        ? children(() => requestClose())
        : children}
    </dialog>
  );
}

export function playerName(game: PassAndPlayControl, side: Color) {
  return side === 'w' ? game.settings.white : game.settings.black;
}

export function PassPlayer({
  game,
  side,
  captures,
  desktop,
}: {
  game: PassAndPlayControl;
  side: Color;
  captures?: ReactNode;
  desktop?: boolean;
}) {
  const active = game.status === 'playing' && game.turn === side;
  const ms = game.clocks?.[side];
  return (
    <div className="pass-player" data-side={side} data-active={active}>
      <span className={`pass-avatar side-${side}`} aria-hidden="true">
        <PlayerAvatar size="100%" radius={5} />
      </span>
      <div className={desktop ? 'desktop-player-copy' : 'pass-player-identity'}>
        <div
          className={desktop ? 'desktop-player-title-line' : 'pass-player-line'}
        >
          <strong>{playerName(game, side)}</strong>
          {active && <span className="pass-turn" aria-label="To move" />}
        </div>
        {captures}
      </div>
      {ms !== undefined &&
        (desktop ? (
          <BotClock
            ms={ms}
            active={active}
            side={side}
            ariaLabel={`${side === 'w' ? 'White' : 'Black'} clock`}
          />
        ) : (
          <span
            className={`pass-clock${ms <= 20_000 ? ' low' : ''}`}
            aria-label={`${side === 'w' ? 'White' : 'Black'} clock`}
          >
            {formatClockMs(ms)}
          </span>
        ))}
    </div>
  );
}

export function PassBoard({
  game,
  boardSounds,
  mobile,
  historicalFen,
  historicalMoveUci,
  historicalParentFen,
  readOnly,
  endBadges,
}: {
  game: PassAndPlayControl;
  boardSounds?: BoardSoundsControl;
  mobile?: boolean;
  historicalFen?: string;
  historicalMoveUci?: string | null;
  historicalParentFen?: string;
  readOnly?: boolean;
  endBadges?: ReactNode;
}) {
  const online = useOnlineGameActive();
  const frame = useRef<HTMLDivElement>(null);
  const previousFlip = useRef(game.flipped);
  useLayoutEffect(() => {
    const changed = previousFlip.current !== game.flipped;
    previousFlip.current = game.flipped;
    if (
      !changed ||
      game.status !== 'playing' ||
      game.settings.flipMode !== 'auto-animated' ||
      document.documentElement.dataset.motion === 'off' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const board = frame.current?.querySelector('.review-board');
    const turn = game.flipped ? -1 : 1;
    const animation = board?.animate(
      [
        { transform: `rotate(${turn * 8}deg)`, opacity: 0.72 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 180, easing: 'ease-out' },
    );
    return () => animation?.cancel();
  }, [game.flipped, game.settings.flipMode, game.status]);

  const locked = Boolean(readOnly) || game.status !== 'playing';
  const displayedFen = historicalFen ?? game.fen;
  const board = usePlayBoardInteraction(displayedFen, locked, game.playMove, {
    onIllegalDrop: () => {
      boardSounds?.play?.('illegal');
      triggerHaptic('error');
    },
  });
  const move = readOnly
    ? (historicalMoveUci ?? null)
    : (game.moves.at(-1)?.uci ?? null);
  const parentFen = readOnly
    ? historicalParentFen
    : game.moves.length > 1
      ? game.moves.at(-2)?.fen
      : game.settings.fen;
  return (
    <div
      className={mobile ? 'guided-board pass-board' : 'board-area pass-board'}
      ref={frame}
    >
      <ReviewBoard
        className="chessboard"
        chess={board.chess}
        showRanks
        flipped={game.flipped}
        rotateTopPieces={game.settings.flipMode === 'rotate-top'}
        move={move}
        parentFen={parentFen}
        arrow={online || readOnly ? undefined : game.hint}
        badge={null}
        locked={locked || Boolean(board.promotion)}
        selected={readOnly ? null : board.selected}
        destinations={readOnly ? [] : board.destinations}
        onSquare={readOnly ? () => {} : board.clickSquare}
        onDrop={readOnly ? () => false : board.attemptMove}
      />
      {endBadges}
      {!locked && (
        <PromotionOverlay
          promotion={board.promotion}
          turnColor={game.turn}
          onChoose={board.choosePromotion}
          onCancel={board.cancelPromotion}
        />
      )}
    </div>
  );
}

export type PassConfirmation = 'draw' | 'resign' | 'new';

export function PassActions({
  game,
  onConfirm,
  mobile,
}: {
  game: PassAndPlayControl;
  onConfirm: (action: PassConfirmation) => void;
  mobile?: boolean;
}) {
  const online = useOnlineGameActive();
  return (
    <>
      <button type="button" onClick={game.flipBoard}>
        <ArrowUpDown size={17} aria-hidden="true" /> Flip
      </button>
      <button
        type="button"
        disabled={!game.moves.length || game.status !== 'playing'}
        onClick={game.takeback}
      >
        <Undo2 size={17} /> Takeback
      </button>
      {(!mobile || game.settings.hints) && (
        <button
          type="button"
          disabled={
            online ||
            !game.settings.hints ||
            game.hintLoading ||
            game.status !== 'playing'
          }
          onClick={() => void game.requestHint()}
        >
          <Lightbulb size={17} /> {game.hintLoading ? 'Hint…' : 'Hint'}
        </button>
      )}
      {(!mobile || !game.settings.hints) && (
        <button
          type="button"
          disabled={game.status !== 'playing'}
          onClick={() => onConfirm('draw')}
        >
          <Handshake size={17} aria-hidden="true" /> Draw
        </button>
      )}
      {!mobile && (
        <button
          type="button"
          className="danger"
          disabled={game.status !== 'playing'}
          onClick={() => onConfirm('resign')}
        >
          <Flag size={17} aria-hidden="true" /> Resign
        </button>
      )}
    </>
  );
}

export function PassConfirm({
  game,
  action,
  onClose,
  onNew,
  inline,
}: {
  game: PassAndPlayControl;
  action: PassConfirmation;
  onClose: () => void;
  onNew: () => void;
  inline?: boolean;
}) {
  const white = playerName(game, 'w');
  const black = playerName(game, 'b');
  const title =
    action === 'draw'
      ? 'Agree to Draw?'
      : action === 'resign'
        ? 'Resign?'
        : 'Start a New Game?';
  const renderContent = (dismiss: () => void) => (
    <>
      {action === 'draw' && (
        <p>
          {white} and {black} agree to end in a draw.
        </p>
      )}
      {action === 'new' && <p>The current game will be ended.</p>}
      <div className="pass-dialog-actions">
        {action === 'resign' ? (
          ([game.turn, game.turn === 'w' ? 'b' : 'w'] as const).map((side) => (
            <button
              key={side}
              type="button"
              className="pass-secondary"
              onClick={() => {
                onClose();
                game.resign(side);
              }}
            >
              Resign as {side === 'w' ? 'White' : 'Black'}
            </button>
          ))
        ) : (
          <button
            type="button"
            className="pass-primary"
            onClick={() => {
              onClose();
              if (action === 'draw') game.agreeDraw();
              else onNew();
            }}
          >
            {action === 'draw' ? 'Confirm Draw' : 'New Setup'}
          </button>
        )}
        <button type="button" className="pass-secondary" onClick={dismiss}>
          Cancel
        </button>
      </div>
    </>
  );
  return inline ? (
    <section className="pass-inline-confirm" role="dialog" aria-label={title}>
      <h2>{title}</h2>
      {renderContent(onClose)}
    </section>
  ) : (
    <PassDialog title={title} onClose={onClose}>
      {(requestClose) => renderContent(requestClose)}
    </PassDialog>
  );
}

export function PassOutcome({
  game,
  dismissed,
  onDismiss,
  onNew,
  onFinishedHistory,
  mobile,
}: {
  game: PassAndPlayControl;
  dismissed?: boolean;
  onDismiss?: () => void;
  onNew: () => void;
  onFinishedHistory: (entry: ImportedGame) => void;
  mobile?: boolean;
}) {
  const outcome = game.outcome;
  const entry = game.entry;
  if (!outcome || dismissed) return null;
  const close = onDismiss ?? onNew;
  return (
    <PassDialog
      title={outcome.message}
      className={mobile ? 'pass-outcome mobile-play-modal' : 'pass-outcome'}
      onClose={close}
    >
      {(requestClose) => (
        <>
          <button
            type="button"
            className="pass-close"
            aria-label="Close game result"
            onClick={requestClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
          <p>
            by {outcome.termination} · {outcome.result}
          </p>
          {mobile && (
            <div className="pass-mini" aria-hidden="true">
              {(() => {
                try {
                  const rows = new Chess(game.fen).board();
                  const ordered = game.flipped
                    ? rows
                        .slice()
                        .reverse()
                        .map((row) => row.slice().reverse())
                    : rows;
                  return ordered.flat().map((piece, index) => (
                    <span
                      key={index}
                      data-dark={
                        (Math.floor(index / 8) + (index % 8)) % 2 === 1
                      }
                    >
                      {piece && <Piece color={piece.color} type={piece.type} />}
                    </span>
                  ));
                } catch {
                  return null;
                }
              })()}
            </div>
          )}
          <p>
            {game.settings.white} · {game.settings.black}
          </p>
          {game.saveError && (
            <p role="status">Could not save this game to history.</p>
          )}
          <div className="pass-dialog-actions">
            <button
              type="button"
              className="pass-primary"
              disabled={!game.entry}
              onClick={game.reviewFinishedGame}
            >
              Review Game
            </button>
            {entry && (
              <button
                type="button"
                className="pass-secondary"
                onClick={() => onFinishedHistory(entry)}
              >
                View in Games
              </button>
            )}
            <div>
              <button
                type="button"
                className="pass-secondary"
                onClick={() => game.rematch()}
              >
                Rematch
              </button>
              <button
                type="button"
                className="pass-secondary"
                onClick={() => game.rematch(true)}
              >
                Swap &amp; Rematch
              </button>
            </div>
            <button type="button" className="pass-secondary" onClick={onNew}>
              New Setup
            </button>
          </div>
        </>
      )}
    </PassDialog>
  );
}

export function PassMoves({
  game,
  mobile,
}: {
  game: PassAndPlayControl;
  mobile?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const positionFields = game.settings.fen.split(/\s+/);
  const startNumber = Number(positionFields[5] || 1);
  const blackFirst = positionFields[1] === 'b';
  const plies = blackFirst ? [undefined, ...game.moves] : game.moves;
  const lastIndex = plies.length - 1;
  useEffect(() => {
    const el = ref.current;
    if (el) {
      if (mobile) el.scrollLeft = el.scrollWidth;
      else el.scrollTop = el.scrollHeight;
    }
  }, [game.moves.length, mobile]);
  return (
    <div
      ref={ref}
      className={mobile ? 'guided-strip pass-move-strip' : 'desktop-play-moves'}
      aria-label="Game moves"
    >
      {game.moves.length ? (
        plies.map(
          (white, i) =>
            i % 2 === 0 && (
              <div className="move-pair" key={i}>
                <span className="move-number">{startNumber + i / 2}.</span>
                <span
                  className={white && i === lastIndex ? 'is-last' : undefined}
                >
                  {white?.san ?? '…'}
                </span>
                <span
                  className={
                    plies[i + 1] && i + 1 === lastIndex ? 'is-last' : undefined
                  }
                >
                  {plies[i + 1]?.san}
                </span>
              </div>
            ),
        )
      ) : (
        <span>{playerName(game, game.turn)} to move</span>
      )}
    </div>
  );
}
