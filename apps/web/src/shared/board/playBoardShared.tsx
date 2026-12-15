import { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Clock } from 'lucide-react';
import {
  formatClockMs,
  type BotMoveEntry,
  type useBotGame,
} from '@/features/bots/useBotGame';

export type BotGameControl = ReturnType<typeof useBotGame>;
export type PlayBotsStep = 'pick' | 'options';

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
  options?: { autoPromoteQueen?: boolean },
) {
  const [selected, setSelected] = useState<string | null>(null);
  const [promotion, setPromotion] = useState<{
    from: string;
    to: string;
  } | null>(null);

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
  }, [fen]);

  const destinations = useMemo(
    () =>
      selected
        ? chess
            .moves({ square: selected as Square, verbose: true })
            .map((m) => m.to)
        : [],
    [chess, selected],
  );

  const attemptMove = (from: string, to: string) => {
    if (locked || promotion) return false;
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
    if (locked || promotion) return;
    if (selected && destinations.includes(square as Square)) {
      attemptMove(selected, square);
      return;
    }
    const piece = chess.get(square as Square);
    setSelected(piece?.color === chess.turn() ? square : null);
  };

  const choosePromotion = (piece: string) => {
    if (!promotion) return;
    onMove(promotion.from + promotion.to + piece);
    setPromotion(null);
  };

  const cancelPromotion = () => setPromotion(null);

  return {
    chess,
    selected,
    destinations,
    promotion,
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
