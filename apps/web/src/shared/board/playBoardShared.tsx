import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Clock } from 'lucide-react';
import {
  formatClockMs,
  type BotMoveEntry,
  type useBotGame,
} from '@/features/bots/useBotGame';
import {
  getPremoveDestinations,
  isPremovePromotion,
  projectPremoveBoard,
  resolveLegalPremoveUci,
  type PromotionPiece,
  type QueuedPremove,
} from './premove';

export type BotGameControl = ReturnType<typeof useBotGame>;
export type PlayBotsStep = 'pick' | 'options';

export interface PremoveBoardOptions {
  enabled: boolean;
  active: boolean;
  playerColor: 'w' | 'b';
  canExecute: boolean;
  resetKey?: string | number;
}

export function pairBotMoves(moves: readonly BotMoveEntry[]) {
  const pairs: {
    number: number;
    white?: BotMoveEntry;
    black?: BotMoveEntry;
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

export function usePlayBoardInteraction(
  fen: string,
  locked: boolean,
  onMove: (uci: string) => boolean,
  options?: {
    autoPromoteQueen?: boolean;
    premove?: PremoveBoardOptions;
  },
) {
  const [selected, setSelected] = useState<string | null>(null);
  const [promotion, setPromotion] = useState<{
    from: string;
    to: string;
    isPremove?: boolean;
  } | null>(null);
  const [premoveQueue, setPremoveQueue] = useState<QueuedPremove[]>([]);
  const executedPremoveRef = useRef<string | null>(null);

  const premoveEnabled = Boolean(options?.premove?.enabled);
  const premoveActive = premoveEnabled && Boolean(options?.premove?.active);
  const premoveCanExecute =
    premoveEnabled && Boolean(options?.premove?.canExecute);
  const premovePlayerColor = options?.premove?.playerColor;
  const premoveResetKey = options?.premove?.resetKey;

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  useEffect(() => {
    setSelected(null);
    setPromotion(null);
    executedPremoveRef.current = null;
  }, [fen]);

  useEffect(() => {
    if (!premoveEnabled) {
      setPremoveQueue([]);
      setPromotion((prev) => (prev?.isPremove ? null : prev));
    }
  }, [premoveEnabled]);

  useEffect(() => {
    setPremoveQueue([]);
    setSelected(null);
    setPromotion((prev) => (prev?.isPremove ? null : prev));
  }, [premoveResetKey]);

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
    executedPremoveRef.current = key;

    const uci = resolveLegalPremoveUci(chess, next);
    if (!uci) {
      setPremoveQueue([]);
      return;
    }
    const accepted = onMove(uci);
    setPremoveQueue(accepted ? rest : []);
  }, [chess, fen, onMove, premoveCanExecute, premoveQueue]);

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
    setPremoveQueue([]);
    setSelected(null);
    setPromotion((prev) => (prev?.isPremove ? null : prev));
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
        setPromotion({ from, to, isPremove: true });
        return false;
      }
      setPremoveQueue((prev) => [
        ...prev,
        { from: from as Square, to: to as Square },
      ]);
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
      setPromotion({ from, to });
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
        setPremoveQueue([]);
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
      setPremoveQueue((prev) => [
        ...prev,
        {
          from: promotion.from as Square,
          to: promotion.to as Square,
          promotion: piece as PromotionPiece,
        },
      ]);
      setPromotion(null);
      return;
    }
    onMove(promotion.from + promotion.to + piece);
    setPromotion(null);
  };

  const cancelPromotion = () => setPromotion(null);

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
