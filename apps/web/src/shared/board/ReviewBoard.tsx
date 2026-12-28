import type { Visuals } from '@/shared/coach/VisualCoaching';
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { Chess, type Square } from 'chess.js';
import { Chessboard, type ChessboardOptions } from 'react-chessboard';
import { BoardArrow } from './BoardArrow';
import { Piece } from './Piece';
import { parseFenPlacement } from './premove';

const PIECE_NAMES: Record<string, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

const FILES = 'abcdefgh';

const pieces: ChessboardOptions['pieces'] = Object.fromEntries(
  [...'wb'].flatMap((color) =>
    [...'pnbrqk'].map((type) => [
      color + type.toUpperCase(),
      () => <Piece type={type} color={color} />,
    ]),
  ),
);

type Props = {
  chess: Chess;
  className: string;
  move: string | null;
  parentFen?: string;
  arrow?: string;
  visuals?: Visuals;
  badge: React.ReactNode;
  flipped?: boolean;
  showRanks?: boolean;
  rotateTopPieces?: boolean;
  locked?: boolean;
  displayFen?: string;
  draggableColor?: 'w' | 'b';
  premoveSquares?: ReadonlySet<string>;
  onCancelPremove?: () => void;
  selected: string | null;
  destinations: readonly Square[];
  onSquare: (square: string) => void;
  onDrop: (from: string, to: string) => boolean;
};

type Position = { fen: string; move: string | null; parentFen?: string };
type Travel = { from: string; to: string };
type Slide = Travel & { piece: string };

function moveTravel(
  previous: Position,
  current: Position,
  drop: string | null,
) {
  const forward = current.parentFen === previous.fen;
  if (!forward && previous.parentFen !== current.fen) return null;
  const step = forward ? current : previous;
  if (!step.move || !step.parentFen) return null;
  const from = step.move.slice(0, 2);
  const to = step.move.slice(2, 4);
  const direction = (from: string, to: string): Travel =>
    forward ? { from, to } : { from: to, to: from };
  const travel = forward && drop === from + to ? [] : [direction(from, to)];
  const mover = new Chess(step.parentFen).get(from as Square);
  if (
    mover?.type === 'k' &&
    Math.abs(from.charCodeAt(0) - to.charCodeAt(0)) === 2
  ) {
    const kingSide = to[0] === 'g';
    travel.push(
      direction(
        (kingSide ? 'h' : 'a') + from[1],
        (kingSide ? 'f' : 'd') + from[1],
      ),
    );
  }
  return travel;
}

export const ReviewBoard = memo(function ReviewBoard({
  chess,
  className,
  move,
  parentFen,
  arrow,
  visuals,
  badge,
  flipped = false,
  showRanks,
  rotateTopPieces,
  locked,
  displayFen,
  draggableColor,
  premoveSquares,
  onCancelPremove,
  selected,
  destinations,
  onSquare,
  onDrop,
}: Props) {
  const id = 'review-board-' + useId().replace(/[^a-z0-9-]/gi, '');
  const boardRef = useRef<HTMLDivElement>(null);
  const [droppedMove, setDroppedMove] = useState<{
    fen: string;
    uci: string;
  } | null>(null);
  const onSquareRef = useRef(onSquare);
  const onDropRef = useRef(onDrop);
  useLayoutEffect(() => {
    onSquareRef.current = onSquare;
    onDropRef.current = onDrop;
  }, [onSquare, onDrop]);
  const [focusedSquare, setFocusedSquare] = useState<string>('e1');
  const activeTabSquare = selected ?? focusedSquare;
  const fen = chess.fen();
  const activeFen = displayFen ?? fen;
  const displayPieces = useMemo(
    () => (displayFen ? parseFenPlacement(displayFen).pieces : null),
    [displayFen],
  );
  const dragColor = draggableColor ?? chess.turn();
  const marks = !selected && visuals?.layers.coach ? visuals.marks : [];
  const legalArrow = useMemo(() => {
    if (
      !arrow ||
      !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(arrow) ||
      chess.isGameOver()
    )
      return;
    const square = arrow.slice(0, 2) as Square;
    if (
      chess
        .moves({ square, verbose: true })
        .some((candidate) => candidate.lan === arrow)
    )
      return arrow;
  }, [chess, arrow]);
  const best =
    selected || visuals?.layers.best === false ? undefined : legalArrow;
  const focus = !selected && visuals?.focus;
  const direction = flipped ? -1 : 1;
  const current = { fen, move, parentFen };
  const [frame, setFrame] = useState({
    position: current,
    flipped,
    slides: [] as Slide[],
  });
  if (frame.flipped !== flipped) {
    setFrame({ position: current, flipped, slides: [] });
    if (droppedMove !== null) setDroppedMove(null);
  } else if (
    frame.position.fen !== fen ||
    frame.position.parentFen !== parentFen ||
    frame.position.move !== move
  ) {
    const dropUci =
      droppedMove?.fen === frame.position.fen ? droppedMove.uci : null;
    const travel = moveTravel(frame.position, current, dropUci);
    const arrivals =
      travel?.flatMap((step) => {
        const piece = chess.get(step.to as Square);
        return piece
          ? [{ ...step, piece: piece.color + piece.type.toUpperCase() }]
          : [];
      }) ?? [];
    const continuing = travel
      ? frame.slides.filter((slide) => {
          const piece = chess.get(slide.to as Square);
          return (
            piece &&
            piece.color + piece.type.toUpperCase() === slide.piece &&
            !travel.some((step) => step.to === slide.to)
          );
        })
      : [];
    setFrame({
      position: current,
      flipped,
      slides: [...continuing, ...arrivals],
    });
    if (droppedMove !== null) setDroppedMove(null);
  }

  useEffect(() => {
    if (!frame.slides.length) return;
    const slides = frame.slides;
    const timer = window.setTimeout(() => {
      setFrame((active) =>
        active.slides === slides ? { ...active, slides: [] } : active,
      );
    }, 260);
    return () => window.clearTimeout(timer);
  }, [frame.slides]);

  const handleDrop = useCallback(
    ({
      sourceSquare,
      targetSquare,
    }: {
      sourceSquare: string;
      targetSquare: string | null;
    }) => {
      if (locked || !targetSquare) return false;
      if (!onDropRef.current(sourceSquare, targetSquare)) {
        setDroppedMove((prev) => (prev ? null : prev));
        return false;
      }
      setDroppedMove({ fen, uci: sourceSquare + targetSquare });
      return true;
    },
    [locked, fen],
  );

  const handleSquareClick = useCallback(
    ({ square }: { square: string }) => {
      if (!locked) onSquareRef.current(square);
    },
    [locked],
  );

  const handleCanDragPiece = useCallback(
    ({ square }: { square: string | null }) => {
      if (!square) return false;
      const piece = displayPieces
        ? displayPieces[square as Square]
        : chess.get(square as Square);
      return piece?.color === dragColor;
    },
    [displayPieces, chess, dragColor],
  );

  const handleSlideEnd = useCallback(
    (travel: Slide) => {
      setFrame((active) => ({
        ...active,
        slides: active.slides.filter((slide) => slide !== travel),
      }));
    },
    [setFrame],
  );

  const slides = frame.slides;

  const chessboardOptions = useMemo<ChessboardOptions>(
    () => ({
      id,
      pieces,
      position: activeFen,
      boardOrientation: flipped ? 'black' : 'white',
      showNotation: false,
      showAnimations: false,
      allowDragging: !locked,
      allowDrawingArrows: false,
      dragActivationDistance: 5,
      canDragPiece: handleCanDragPiece,
      onPieceDrop: handleDrop,
      onSquareClick: handleSquareClick,
      squareRenderer: ({ square, piece: displayedPiece, children }) => {
        const piece = displayPieces
          ? displayPieces[square as Square]
          : chess.get(square as Square);
        const file = square.charCodeAt(0) - 97;
        const rank = Number(square[1]);
        const last = move?.slice(2, 4) === square;
        const light = (file + rank) % 2 === 0;
        const isPremove = premoveSquares?.has(square) ?? false;
        const pieceType = piece
          ? piece.color + piece.type.toUpperCase()
          : undefined;
        const travel =
          !displayFen && piece
            ? slides.find(({ to }) => to === square)
            : undefined;
        // react-chessboard updates its draggable pieces in an effect.
        const artwork =
          pieceType === displayedPiece?.pieceType
            ? children
            : piece && (
                <div data-piece={pieceType}>
                  <Piece type={piece.type} color={piece.color} />
                </div>
              );
        const motion = travel
          ? ({
              '--piece-x': `${(travel.from.charCodeAt(0) - square.charCodeAt(0)) * direction * 100}%`,
              '--piece-y': `${(rank - Number(travel.from[1])) * direction * 100}%`,
            } as CSSProperties)
          : undefined;
        const pieceLabel = piece
          ? ` ${piece.color === 'w' ? 'white' : 'black'} ${PIECE_NAMES[piece.type] ?? piece.type}`
          : '';
        return (
          <div
            role="button"
            tabIndex={square === activeTabSquare ? 0 : -1}
            data-square-btn={square}
            aria-disabled={locked}
            aria-label={`${square}${pieceLabel}`}
            data-origin={move?.slice(0, 2) === square || undefined}
            data-edge={file === (flipped ? 0 : 7) || undefined}
            className={`square ${light ? 'square-light' : 'square-dark'}${selected === square ? ' selected' : ''}${isPremove ? ' premove-square' : ''}${last ? ' last-square' : ''}${piece ? ' occupied' : ''}`}
            onFocus={() => setFocusedSquare(square)}
            onKeyDown={(event) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                if (!event.repeat && !locked) onSquareRef.current(square);
                return;
              }
              let nextFile = file;
              let nextRank = rank;
              if (event.key === 'ArrowRight') nextFile += direction;
              else if (event.key === 'ArrowLeft') nextFile -= direction;
              else if (event.key === 'ArrowUp') nextRank += direction;
              else if (event.key === 'ArrowDown') nextRank -= direction;
              else if (event.key === 'Home') nextFile = flipped ? 7 : 0;
              else if (event.key === 'End') nextFile = flipped ? 0 : 7;
              else return;
              event.preventDefault();
              event.stopPropagation();
              const clampedFile = Math.max(0, Math.min(7, nextFile));
              const clampedRank = Math.max(1, Math.min(8, nextRank));
              const nextSquare = `${FILES[clampedFile]}${clampedRank}`;
              setFocusedSquare(nextSquare);
              boardRef.current
                ?.querySelector<HTMLElement>(
                  `[data-square-btn="${nextSquare}"]`,
                )
                ?.focus();
            }}
            onClick={(event) => {
              if (event.detail === 0) {
                event.stopPropagation();
                if (!locked) onSquareRef.current(square);
              }
            }}
          >
            {focus === square && (
              <span
                className="teaching-mark"
                data-role="focus"
                aria-hidden="true"
              />
            )}
            {destinations.includes(square as Square) && (
              <span className="destination" />
            )}
            {showRanks && file === (flipped ? 7 : 0) && (
              <span className="guided-rank" aria-hidden="true">
                {rank}
              </span>
            )}
            {showRanks && rank === (flipped ? 8 : 1) && (
              <span className="guided-file" aria-hidden="true">
                {square[0]}
              </span>
            )}
            {last && badge && (
              <span className="last-badge" aria-hidden="true">
                {badge}
              </span>
            )}
            <div
              className={travel ? 'review-piece sliding' : 'review-piece'}
              style={motion}
              onAnimationEnd={
                travel
                  ? (event) => {
                      if (event.target !== event.currentTarget) return;
                      handleSlideEnd(travel);
                    }
                  : undefined
              }
            >
              {artwork}
            </div>
          </div>
        );
      },
    }),
    [
      id,
      activeFen,
      flipped,
      locked,
      handleCanDragPiece,
      handleDrop,
      handleSquareClick,
      handleSlideEnd,
      displayPieces,
      chess,
      move,
      premoveSquares,
      displayFen,
      slides,
      direction,
      activeTabSquare,
      selected,
      focus,
      destinations,
      showRanks,
      badge,
    ],
  );

  return (
    <div
      ref={boardRef}
      className={`${className} review-board`}
      data-rotate-color={rotateTopPieces ? (flipped ? 'w' : 'b') : undefined}
      onContextMenu={
        onCancelPremove
          ? (event) => {
              event.preventDefault();
              onCancelPremove();
            }
          : undefined
      }
      onKeyDown={
        onCancelPremove
          ? (event) => {
              if (event.key === 'Escape') onCancelPremove();
            }
          : undefined
      }
    >
      <Chessboard options={chessboardOptions} />
      <BoardArrow move={best} flipped={flipped} />
      {marks.map(
        (mark) =>
          mark.arrow &&
          mark.arrow !== best && (
            <BoardArrow
              key={mark.arrow}
              role={mark.role === 'plan' ? 'plan' : 'idea'}
              move={mark.arrow}
              flipped={flipped}
            />
          ),
      )}
      {marks.length > 0 && (
        <span className="mark-description">
          {marks.map((m) => m.description).join('. ')}
        </span>
      )}
    </div>
  );
});
