import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Clock } from 'lucide-react';
import { formatClockMs, type MoveLogEntry } from './playGameShared';
import {
  getPremoveDestinations,
  isPremovePromotion,
  projectPremoveBoard,
  resolveLegalPremoveUci,
  type PromotionPiece,
  type QueuedPremove,
} from './premove';

export interface PremoveBoardOptions {
  enabled: boolean;
  active: boolean;
  playerColor: 'w' | 'b';
  canExecute: boolean;
  resetKey?: string | number;
}

export function pairBotMoves(moves: readonly MoveLogEntry[]) {
  const pairs: {
    number: number;
    white?: MoveLogEntry;
    black?: MoveLogEntry;
  }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      number: i / 2 + 1,
      white: moves[i],
      black: moves[i + 1],
    });
  }
  return pairs;
}

const EMPTY_PREMOVES: QueuedPremove[] = [];

export function usePlayBoardInteraction(
  fen: string,
  locked: boolean,
  onMove: (uci: string) => boolean,
  options?: {
    autoPromoteQueen?: boolean;
    premove?: PremoveBoardOptions;
  },
) {
  const premoveEnabled = Boolean(options?.premove?.enabled);
  const premoveActive = premoveEnabled && Boolean(options?.premove?.active);
  const premoveCanExecute =
    premoveEnabled && Boolean(options?.premove?.canExecute);
  const premovePlayerColor = options?.premove?.playerColor;
  const premoveResetKey = options?.premove?.resetKey;

  const selectionKey = `${fen}|${premoveResetKey ?? ''}`;
  const premoveStateKey = premoveEnabled
    ? `on:${premoveResetKey ?? ''}`
    : 'off';

  const [selectionState, setSelectionState] = useState<{
    key: string;
    square: string | null;
  }>({ key: selectionKey, square: null });
  const [promotionState, setPromotionState] = useState<{
    fen: string;
    premoveKey: string;
    value: { from: string; to: string; isPremove?: boolean };
  } | null>(null);
  const [premoveQueueState, setPremoveQueueState] = useState<{
    key: string;
    queue: QueuedPremove[];
  }>({ key: premoveStateKey, queue: EMPTY_PREMOVES });
  const executedPremoveRef = useRef<string | null>(null);

  const selected =
    selectionState.key === selectionKey ? selectionState.square : null;
  const promotion =
    promotionState &&
    promotionState.fen === fen &&
    (!promotionState.value.isPremove ||
      promotionState.premoveKey === premoveStateKey)
      ? promotionState.value
      : null;
  const premoveQueue =
    premoveEnabled && premoveQueueState.key === premoveStateKey
      ? premoveQueueState.queue
      : EMPTY_PREMOVES;

  const setSelected = useCallback(
    (square: string | null) => setSelectionState({ key: selectionKey, square }),
    [selectionKey],
  );

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  useEffect(() => {
    executedPremoveRef.current = null;
  }, [fen]);

  const projected = useMemo(
    () =>
      premoveActive || premoveQueue.length > 0
        ? projectPremoveBoard(fen, premoveQueue)
        : null,
    [fen, premoveActive, premoveQueue],
  );

  const displayFen =
    premoveQueue.length > 0 && projected ? projected.displayFen : undefined;

  const premoveSquares = useMemo(() => {
    const squares = new Set<string>();
    for (const move of premoveQueue) {
      squares.add(move.from);
      squares.add(move.to);
    }
    return squares;
  }, [premoveQueue]);

  useEffect(() => {
    if (!premoveCanExecute || premoveQueue.length === 0) return;
    const [next, ...rest] = premoveQueue;
    const key = `${fen}|${next.from}${next.to}${next.promotion ?? ''}`;
    if (executedPremoveRef.current === key) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || executedPremoveRef.current === key) return;
      executedPremoveRef.current = key;

      const uci = resolveLegalPremoveUci(chess, next);
      if (!uci) {
        setPremoveQueueState({ key: premoveStateKey, queue: EMPTY_PREMOVES });
        return;
      }
      const accepted = onMove(uci);
      setPremoveQueueState({
        key: premoveStateKey,
        queue: accepted ? rest : EMPTY_PREMOVES,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [chess, fen, onMove, premoveCanExecute, premoveQueue, premoveStateKey]);

  const destinations = useMemo(() => {
    if (!selected) return [];
    if (premoveActive && projected && premovePlayerColor) {
      return getPremoveDestinations(
        projected.pieces,
        selected as Square,
        premovePlayerColor,
        projected.castling,
      );
    }
    return chess
      .moves({ square: selected as Square, verbose: true })
      .map((m) => m.to);
  }, [chess, premoveActive, premovePlayerColor, projected, selected]);

  const clearPremoves = useCallback(() => {
    setPremoveQueueState({ key: '', queue: EMPTY_PREMOVES });
    setSelectionState({ key: '', square: null });
    setPromotionState((prev) => (prev?.value.isPremove ? null : prev));
  }, []);

  useEffect(() => {
    if (premoveQueue.length === 0) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clearPremoves();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearPremoves, premoveQueue.length]);

  const attemptMove = (from: string, to: string) => {
    if (promotion) return false;
    if (premoveActive && projected && premovePlayerColor) {
      const dests = getPremoveDestinations(
        projected.pieces,
        from as Square,
        premovePlayerColor,
        projected.castling,
      );
      if (!dests.includes(to as Square)) return false;
      setSelected(null);
      if (
        isPremovePromotion(
          projected.pieces,
          from as Square,
          to as Square,
          premovePlayerColor,
        )
      ) {
        setPromotionState({
          fen,
          premoveKey: premoveStateKey,
          value: { from, to, isPremove: true },
        });
        return false;
      }
      setPremoveQueueState((prev) => ({
        key: premoveStateKey,
        queue: [
          ...(prev.key === premoveStateKey ? prev.queue : []),
          { from: from as Square, to: to as Square },
        ],
      }));
      return true;
    }

    if (locked) return false;
    const legal = chess.moves({ square: from as Square, verbose: true });
    const match = legal.find((candidate) => candidate.to === to);
    if (!match) return false;
    setSelected(null);
    if (match.promotion) {
      if (options?.autoPromoteQueen) {
        return onMove(from + to + 'q');
      }
      setPromotionState({
        fen,
        premoveKey: premoveStateKey,
        value: { from, to },
      });
      return false;
    }
    return onMove(from + to);
  };

  const clickSquare = (square: string) => {
    if (promotion) return;
    if (premoveActive && projected && premovePlayerColor) {
      if (selected && destinations.includes(square as Square)) {
        attemptMove(selected, square);
        return;
      }
      const piece = projected.pieces[square as Square];
      if (piece?.color === premovePlayerColor) {
        setSelected(selected === square ? null : square);
        return;
      }
      if (premoveQueue.length > 0) {
        setPremoveQueueState({ key: premoveStateKey, queue: EMPTY_PREMOVES });
      }
      setSelected(null);
      return;
    }

    if (locked) return;
    if (selected && destinations.includes(square as Square)) {
      attemptMove(selected, square);
      return;
    }
    const piece = chess.get(square as Square);
    setSelected(piece?.color === chess.turn() ? square : null);
  };

  const choosePromotion = (piece: string) => {
    if (!promotion) return;
    if (promotion.isPremove) {
      setPremoveQueueState((prev) => ({
        key: premoveStateKey,
        queue: [
          ...(prev.key === premoveStateKey ? prev.queue : []),
          {
            from: promotion.from as Square,
            to: promotion.to as Square,
            promotion: piece as PromotionPiece,
          },
        ],
      }));
      setPromotionState(null);
      return;
    }
    onMove(promotion.from + promotion.to + piece);
    setPromotionState(null);
  };

  const cancelPromotion = () => setPromotionState(null);

  return {
    chess,
    selected,
    destinations,
    promotion,
    promotionColor:
      promotion?.isPremove && premovePlayerColor
        ? premovePlayerColor
        : chess.turn(),
    premoveActive,
    premoveQueue,
    premoveSquares,
    displayFen,
    draggableColor:
      premoveActive && premovePlayerColor ? premovePlayerColor : chess.turn(),
    clearPremoves,
    attemptMove,
    clickSquare,
    choosePromotion,
    cancelPromotion,
  };
}

export function BotClock({ ms, active }: { ms: number; active: boolean }) {
  const low = ms <= 20_000;
  return (
    <span
      className={`bot-clock${active ? ' active' : ''}${low ? ' low' : ''}`}
      aria-label={`Clock ${formatClockMs(ms)}`}
    >
      <Clock size={14} aria-hidden="true" />
      <span>{formatClockMs(ms)}</span>
    </span>
  );
}
