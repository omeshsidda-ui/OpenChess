import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Chess, type Square } from 'chess.js';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
} from 'lucide-react';
import { formatClockMs, type MoveLogEntry } from './playGameShared';
import { renderSanWithFigurine } from './renderSanFigurine';
import type { LiveMoveBrowser } from './useLiveMoveBrowser';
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
    onPremoveQueued?: () => void;
    onIllegalDrop?: () => void;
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
      if (!dests.includes(to as Square)) {
        if (from !== to) options?.onIllegalDrop?.();
        return false;
      }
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
      options?.onPremoveQueued?.();
      return true;
    }

    if (locked) return false;
    const legal = chess.moves({ square: from as Square, verbose: true });
    const match = legal.find((candidate) => candidate.to === to);
    if (!match) {
      if (from !== to) options?.onIllegalDrop?.();
      return false;
    }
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
      options?.onPremoveQueued?.();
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

function subscribeDocTheme(onChange: () => void) {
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

function readDocTheme(): 'dark' | 'light' {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function BotClock({
  ms,
  active,
  side,
  ariaLabel,
}: {
  ms: number;
  active: boolean;
  side?: 'w' | 'b';
  ariaLabel?: string;
}) {
  const low = ms <= 20_000;
  const sideCls = side === 'w' ? ' side-w' : side === 'b' ? ' side-b' : '';
  return (
    <span
      className={`bot-clock${sideCls}${active ? ' active' : ''}${low ? ' low' : ''}`}
      aria-label={ariaLabel ?? `Clock ${formatClockMs(ms)}`}
    >
      <Clock size={14} aria-hidden="true" />
      <span>{formatClockMs(ms)}</span>
    </span>
  );
}

export function DesktopLiveMovePanel({
  moves,
  browser,
  emptyText = 'Make your move on the board.',
}: {
  moves: readonly MoveLogEntry[];
  browser: LiveMoveBrowser;
  emptyText?: string;
}) {
  const movesRef = useRef<HTMLDivElement>(null);
  const theme = useSyncExternalStore<'dark' | 'light'>(
    subscribeDocTheme,
    readDocTheme,
    () => 'dark',
  );
  const pairs = useMemo(() => pairBotMoves(moves), [moves]);
  const {
    displayedPly,
    isLive,
    hasUnseenLiveMove,
    canGoBack,
    canGoForward,
    goBack,
    goForward,
    jumpTo,
    jumpToLive,
  } = browser;
  const totalMoves = moves.length;

  useEffect(() => {
    const el = movesRef.current;
    if (!el) return;
    if (isLive) {
      el.scrollTop = el.scrollHeight;
      return;
    }
    const active = el.querySelector<HTMLElement>('.is-selected');
    if (active) {
      const frame = el.getBoundingClientRect();
      const row = active.getBoundingClientRect();
      if (row.bottom > frame.bottom)
        el.scrollTop += row.bottom - frame.bottom + 4;
      if (row.top < frame.top) el.scrollTop += row.top - frame.top - 4;
    }
  }, [totalMoves, displayedPly, isLive]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable ||
          target.closest('dialog[open]')
        ) {
          return;
        }
      }
      if (event.key === 'ArrowLeft') {
        if (canGoBack) {
          event.preventDefault();
          goBack();
        }
      } else if (event.key === 'ArrowRight') {
        if (canGoForward) {
          event.preventDefault();
          goForward();
        }
      } else if (event.key === 'Home') {
        if (totalMoves > 0) {
          event.preventDefault();
          jumpTo(0);
        }
      } else if (event.key === 'End') {
        if (!isLive) {
          event.preventDefault();
          jumpToLive();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    canGoBack,
    canGoForward,
    goBack,
    goForward,
    isLive,
    jumpTo,
    jumpToLive,
    totalMoves,
  ]);

  return (
    <div className="desktop-live-move-panel">
      {!isLive && (
        <div className="desktop-live-pill-bar">
          <button
            type="button"
            className={`desktop-live-pill${hasUnseenLiveMove ? ' has-new' : ''}`}
            onClick={jumpToLive}
          >
            <span className="desktop-live-pill-dot" aria-hidden="true" />
            <span>{hasUnseenLiveMove ? 'New move · Live' : 'Live'}</span>
          </button>
        </div>
      )}
      <div
        className="desktop-play-moves desktop-live-move-list"
        ref={movesRef}
        aria-label="Game moves"
      >
        {pairs.length ? (
          pairs.map((pair, idx) => (
            <div
              className={`move-pair${idx % 2 === 1 ? ' is-alt' : ''}`}
              key={pair.number}
            >
              <span className="move-number">{pair.number}.</span>
              {pair.white && (
                <button
                  type="button"
                  className={`move-row move-w${pair.white.ply === displayedPly ? ' is-selected is-last' : ''}`}
                  aria-current={
                    pair.white.ply === displayedPly ? 'step' : undefined
                  }
                  onClick={() => jumpTo(pair.white!.ply)}
                >
                  <strong>
                    {renderSanWithFigurine(pair.white.san, theme)}
                  </strong>
                </button>
              )}
              {pair.black ? (
                <button
                  type="button"
                  className={`move-row move-b${pair.black.ply === displayedPly ? ' is-selected is-last' : ''}`}
                  aria-current={
                    pair.black.ply === displayedPly ? 'step' : undefined
                  }
                  onClick={() => jumpTo(pair.black!.ply)}
                >
                  <strong>
                    {renderSanWithFigurine(pair.black.san, theme)}
                  </strong>
                </button>
              ) : (
                <span
                  className="move-row move-b move-empty"
                  aria-hidden="true"
                />
              )}
            </div>
          ))
        ) : (
          <p className="empty">{emptyText}</p>
        )}
      </div>
      <div
        className="desktop-live-transport"
        role="group"
        aria-label="Move navigation"
      >
        <button
          type="button"
          aria-label="First move"
          disabled={!canGoBack}
          onClick={() => jumpTo(0)}
        >
          <ChevronsLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Previous move"
          disabled={!canGoBack}
          onClick={goBack}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Next move"
          disabled={!canGoForward}
          onClick={goForward}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Last move"
          disabled={!canGoForward}
          onClick={jumpToLive}
        >
          <ChevronsRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
