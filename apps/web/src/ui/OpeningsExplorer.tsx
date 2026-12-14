import { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { BookOpen, Compass, RefreshCw, RotateCcw, Undo2 } from 'lucide-react';
import { loadOpeningIndex, type OpeningIndex } from '../bots';
import { ReviewBoard } from './ReviewBoard';

const POPULAR_OPENINGS: readonly {
  name: string;
  eco: string;
  moves: readonly string[];
}[] = [
  { name: 'Italian Game', eco: 'C50', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'] },
  { name: 'Ruy Lopez', eco: 'C60', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'] },
  { name: 'Sicilian Defense', eco: 'B20', moves: ['e4', 'c5'] },
  { name: 'French Defense', eco: 'C00', moves: ['e4', 'e6', 'd4', 'd5'] },
  { name: 'Queen’s Gambit', eco: 'D06', moves: ['d4', 'd5', 'c4'] },
  { name: 'King’s Indian', eco: 'E60', moves: ['d4', 'Nf6', 'c4', 'g6'] },
];

export type OpeningStep = {
  san: string;
  uci: string;
  fen: string;
};

export function useOpeningsExplorer() {
  const [book, setBook] = useState<OpeningIndex | null>(null);
  const [steps, setSteps] = useState<OpeningStep[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadOpeningIndex().then((loaded) => {
      if (active) setBook(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  const currentFen = steps.at(-1)?.fen;
  const chess = useMemo(() => {
    try {
      return new Chess(currentFen);
    } catch {
      return new Chess();
    }
  }, [currentFen]);

  const destinations = useMemo(
    () =>
      selected
        ? chess
            .moves({ square: selected as Square, verbose: true })
            .map((m) => m.to)
        : [],
    [chess, selected],
  );

  const opening = useMemo(() => {
    if (!book) return null;
    for (let i = steps.length - 1; i >= 0; i--) {
      const match = book.lookupOpeningPosition(steps[i].fen);
      if (match) return match;
    }
    return null;
  }, [book, steps]);

  const continuations = useMemo(() => {
    if (!book) return [];
    const ucis = book.openingBookMoves(chess.fen());
    const out: { uci: string; san: string; label?: string }[] = [];
    for (const uci of ucis.slice(0, 12)) {
      try {
        const probe = new Chess(chess.fen());
        const move = probe.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci[4],
        });
        const nextMatch = book.lookupOpeningPosition(probe.fen());
        out.push({
          uci,
          san: move.san,
          label: nextMatch ? `${nextMatch.eco} · ${nextMatch.name}` : undefined,
        });
      } catch {
        // Skip invalid entries
      }
    }
    return out;
  }, [book, chess]);

  function playUci(uci: string): boolean {
    try {
      const probe = new Chess(chess.fen());
      const move = probe.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || 'q',
      });
      setSteps((prev) => [
        ...prev,
        { san: move.san, uci: move.from + move.to + (move.promotion ?? ''), fen: probe.fen() },
      ]);
      setSelected(null);
      return true;
    } catch {
      return false;
    }
  }

  function attemptMove(from: string, to: string): boolean {
    const legal = chess.moves({ square: from as Square, verbose: true });
    const match = legal.find((m) => m.to === to);
    if (!match) return false;
    return playUci(from + to + (match.promotion ? 'q' : ''));
  }

  function clickSquare(square: string) {
    if (selected && destinations.includes(square as Square)) {
      attemptMove(selected, square);
      return;
    }
    const piece = chess.get(square as Square);
    setSelected(piece?.color === chess.turn() ? square : null);
  }

  function loadLine(sans: readonly string[]) {
    const probe = new Chess();
    const next: OpeningStep[] = [];
    for (const san of sans) {
      const move = probe.move(san);
      if (!move) break;
      next.push({
        san: move.san,
        uci: move.from + move.to + (move.promotion ?? ''),
        fen: probe.fen(),
      });
    }
    setSteps(next);
    setSelected(null);
  }

  function stepBack() {
    setSteps((prev) => prev.slice(0, -1));
    setSelected(null);
  }

  function reset() {
    setSteps([]);
    setSelected(null);
  }

  function toPgn() {
    const probe = new Chess();
    for (const step of steps) {
      probe.move(step.san);
    }
    const title = opening ? `${opening.eco} ${opening.name}` : 'Opening Study';
    return `[Event "${title}"]\n[White "White"]\n[Black "Black"]\n[Result "*"]\n\n${probe.pgn() || '*'}`;
  }

  return {
    chess,
    steps,
    flipped,
    setFlipped,
    selected,
    destinations,
    opening,
    continuations,
    playUci,
    attemptMove,
    clickSquare,
    loadLine,
    stepBack,
    reset,
    toPgn,
  };
}

export type OpeningsExplorerState = ReturnType<typeof useOpeningsExplorer>;

export function OpeningsPanel({
  state,
  variant = 'desktop',
  onExploreLine,
}: {
  state: OpeningsExplorerState;
  variant?: 'desktop' | 'mobile';
  onExploreLine: (pgn: string, ply: number) => void;
}) {
  const lineText = state.steps.length
    ? state.steps
        .map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s.san}` : s.san))
        .join(' ')
    : 'Starting position';

  return (
    <div className={`oc-openings-panel oc-openings-${variant}`}>
      {variant === 'mobile' && (
        <div className="oc-openings-board-wrap">
          <ReviewBoard
            flipped={state.flipped}
            showRanks
            className="chessboard"
            chess={state.chess}
            move={state.steps.at(-1)?.uci ?? null}
            parentFen={
              state.steps.length >= 2
                ? state.steps[state.steps.length - 2].fen
                : undefined
            }
            badge={null}
            selected={state.selected}
            destinations={state.destinations}
            onSquare={state.clickSquare}
            onDrop={state.attemptMove}
          />
        </div>
      )}

      <div className="oc-openings-status">
        <span className="oc-openings-badge">
          <BookOpen size={14} aria-hidden="true" />
          {state.opening ? state.opening.eco : 'ECO'}
        </span>
        <div className="oc-openings-title">
          <strong>
            {state.opening ? state.opening.name : 'Starting Position'}
          </strong>
          <small>{lineText}</small>
        </div>
      </div>

      <div className="oc-openings-toolbar">
        <button
          type="button"
          onClick={() => state.setFlipped(!state.flipped)}
          aria-label="Flip board"
        >
          <RefreshCw size={15} aria-hidden="true" />
          Flip
        </button>
        <button
          type="button"
          disabled={!state.steps.length}
          onClick={state.stepBack}
        >
          <Undo2 size={15} aria-hidden="true" />
          Back
        </button>
        <button
          type="button"
          disabled={!state.steps.length}
          onClick={state.reset}
        >
          <RotateCcw size={15} aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="oc-openings-section">
        <h3>Book moves</h3>
        {state.continuations.length ? (
          <div className="oc-openings-chips">
            {state.continuations.map((move) => (
              <button
                key={move.uci}
                type="button"
                className="oc-openings-chip"
                title={move.label}
                onClick={() => state.playUci(move.uci)}
              >
                <strong>{move.san}</strong>
                {move.label && <small>{move.label.split(' · ')[1]}</small>}
              </button>
            ))}
          </div>
        ) : (
          <p className="oc-openings-empty">
            No further CC0 book moves from this position. Explore with Stockfish
            to continue.
          </p>
        )}
      </div>

      <div className="oc-openings-section">
        <h3>Popular openings</h3>
        <div className="oc-openings-presets">
          {POPULAR_OPENINGS.map((item) => (
            <button
              key={item.eco + item.name}
              type="button"
              onClick={() => state.loadLine(item.moves)}
            >
              <span>{item.eco}</span>
              <strong>{item.name}</strong>
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        className={variant === 'desktop' ? 'desktop-primary' : 'review-game'}
        onClick={() => onExploreLine(state.toPgn(), state.steps.length)}
      >
        <Compass size={17} aria-hidden="true" />
        Explore with Engine
      </button>
    </div>
  );
}
