import type { Visuals } from '@/shared/coach/VisualCoaching';
import { useEffect, useId, useMemo, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Chess, type Square } from 'chess.js';
import { Chessboard, type ChessboardOptions } from 'react-chessboard';
import { BoardArrow } from './BoardArrow';
import { Piece } from './Piece';
import { parseFenPlacement } from './premove';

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

function moveTravel(previous: Position, current: Position, drop: string | null) {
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
  if (mover?.type === 'k' && Math.abs(from.charCodeAt(0) - to.charCodeAt(0)) === 2) {
    const kingSide = to[0] === 'g';
    travel.push(direction((kingSide ? 'h' : 'a') + from[1], (kingSide ? 'f' : 'd') + from[1]));
  }
  return travel;
}

export function ReviewBoard({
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
  const drop = useRef<string | null>(null);
  const fen = chess.fen();
  const activeFen = displayFen ?? fen;
  const displayPieces = useMemo(
    () => (displayFen ? parseFenPlacement(displayFen).pieces : null),
    [displayFen],
  );
  const dragColor = draggableColor ?? chess.turn();
  const marks = !selected && visuals?.layers.coach ? visuals.marks : [];
  const legalArrow = useMemo(() => {
    if (!arrow || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(arrow) || chess.isGameOver()) return;
    const square = arrow.slice(0, 2) as Square;
    if (chess.moves({ square, verbose: true }).some(candidate => candidate.lan === arrow))
      return arrow;
  }, [chess, arrow]);
  const best = selected || visuals?.layers.best === false ? undefined : legalArrow;
  const focus = !selected && visuals?.focus;
  const direction = flipped ? -1 : 1;
  useLayoutEffect(() => { drop.current = null; }, [fen]);
  const current = { fen, move, parentFen };
  const [frame, setFrame] = useState({ position: current, flipped, slides: [] as Slide[] });
  if (frame.flipped !== flipped) {
    setFrame({ position: current, flipped, slides: [] });
  } else if (frame.position.fen !== fen || frame.position.parentFen !== parentFen || frame.position.move !== move) {
    const travel = moveTravel(frame.position, current, drop.current);
    const arrivals = travel?.flatMap((step) => {
      const piece = chess.get(step.to as Square);
      return piece ? [{ ...step, piece: piece.color + piece.type.toUpperCase() }] : [];
    }) ?? [];
    const continuing = travel ? frame.slides.filter((slide) => {
      const piece = chess.get(slide.to as Square);
      return piece && piece.color + piece.type.toUpperCase() === slide.piece &&
        !travel.some((step) => step.to === slide.to);
    }) : [];
    setFrame({ position: current, flipped, slides: [...continuing, ...arrivals] });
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

  return (
    <div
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
      <Chessboard options={{
        id,
        pieces,
        position: activeFen,
        boardOrientation: flipped ? 'black' : 'white',
        showNotation: false,
        showAnimations: false,
        allowDragging: !locked,
        allowDrawingArrows: false,
        dragActivationDistance: 5,
        canDragPiece: ({ square }) => {
          if (!square) return false;
          const piece = displayPieces
            ? displayPieces[square as Square]
            : chess.get(square as Square);
          return piece?.color === dragColor;
        },
        onPieceDrop: ({ sourceSquare, targetSquare }) => {
          if (locked || !targetSquare) return false;
          drop.current = null;
          if (!onDrop(sourceSquare, targetSquare)) return false;
          drop.current = sourceSquare + targetSquare;
          return true;
        },
        onSquareClick: ({ square }) => {
          if (!locked) onSquare(square);
        },
        squareRenderer: ({ square, piece: displayedPiece, children }) => {
          const piece = displayPieces
            ? displayPieces[square as Square]
            : chess.get(square as Square);
          const file = square.charCodeAt(0) - 97;
          const rank = Number(square[1]);
          const last = move?.slice(2, 4) === square;
          const light = (file + rank) % 2 === 0;
          const isPremove = premoveSquares?.has(square) ?? false;
          const pieceType = piece ? piece.color + piece.type.toUpperCase() : undefined;
          const travel = !displayFen && piece ? frame.slides.find(({ to }) => to === square) : undefined;
          // react-chessboard updates its draggable pieces in an effect.
          const artwork = pieceType === displayedPiece?.pieceType ? children : piece && (
            <div data-piece={pieceType}>
              <Piece type={piece.type} color={piece.color} />
            </div>
          );
          const motion = travel ? {
            '--piece-x': `${(travel.from.charCodeAt(0) - square.charCodeAt(0)) * direction * 100}%`,
            '--piece-y': `${(rank - Number(travel.from[1])) * direction * 100}%`,
          } as CSSProperties : undefined;
          return (
            <div
              role="button"
              tabIndex={0}
              aria-disabled={locked}
              aria-label={`${square}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`}
              data-origin={move?.slice(0, 2) === square || undefined}
              data-edge={file === (flipped ? 0 : 7) || undefined}
              className={`square ${light ? 'square-light' : 'square-dark'}${selected === square ? ' selected' : ''}${isPremove ? ' premove-square' : ''}${last ? ' last-square' : ''}${piece ? ' occupied' : ''}`}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
                event.preventDefault();
                if (!event.repeat && !locked) onSquare(square);
              }}
              onClick={(event) => {
                if (event.detail === 0) {
                  event.stopPropagation();
                  if (!locked) onSquare(square);
                }
              }}
            >
              {focus === square && (
                <span className="teaching-mark" data-role="focus" aria-hidden="true" />
              )}
              {destinations.includes(square as Square) && <span className="destination" />}
              {showRanks && file === (flipped ? 7 : 0) && <span className="guided-rank" aria-hidden="true">{rank}</span>}
              {showRanks && rank === (flipped ? 8 : 1) && <span className="guided-file" aria-hidden="true">{square[0]}</span>}
              {last && badge && <span className="last-badge" aria-hidden="true">{badge}</span>}
              <div
                className={travel ? 'review-piece sliding' : 'review-piece'}
                style={motion}
                onAnimationEnd={travel ? (event) => {
                  if (event.target !== event.currentTarget) return;
                  setFrame((frame) => ({
                    ...frame,
                    slides: frame.slides.filter((slide) => slide !== travel),
                  }));
                } : undefined}
              >
                {artwork}
              </div>
            </div>
          );
        },
      }} />
      <BoardArrow move={best} flipped={flipped} />
      {marks.map(mark => mark.arrow && mark.arrow !== best && (
        <BoardArrow key={mark.arrow} role={mark.role === 'plan' ? 'plan' : 'idea'}
          move={mark.arrow} flipped={flipped} />
      ))}
      {marks.length > 0 && (
        <span className="mark-description">{marks.map(m => m.description).join('. ')}</span>
      )}
    </div>
  );
}
