import { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  BookOpen,
  ChevronRight,
  Compass,
  RefreshCw,
  RotateCcw,
  Search,
  Undo2,
} from 'lucide-react';
import { loadOpeningIndex, type OpeningIndex } from '../bots';
import { ReviewBoard } from './ReviewBoard';

type OpeningDirectoryEntry = {
  name: string;
  eco: string;
  family: '1. e4' | '1. d4' | 'Flank';
  moves: readonly string[];
};

const POPULAR_OPENINGS: readonly OpeningDirectoryEntry[] = [
  { name: 'Italian Game', eco: 'C50', family: '1. e4', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'] },
  { name: 'Ruy Lopez', eco: 'C60', family: '1. e4', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'] },
  { name: 'Sicilian Defense', eco: 'B20', family: '1. e4', moves: ['e4', 'c5'] },
  { name: 'French Defense', eco: 'C00', family: '1. e4', moves: ['e4', 'e6', 'd4', 'd5'] },
  { name: 'Caro-Kann Defense', eco: 'B10', family: '1. e4', moves: ['e4', 'c6', 'd4', 'd5'] },
  { name: 'Scotch Game', eco: 'C44', family: '1. e4', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4'] },
  { name: 'Queen’s Gambit', eco: 'D06', family: '1. d4', moves: ['d4', 'd5', 'c4'] },
  { name: 'London System', eco: 'D02', family: '1. d4', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4'] },
  { name: 'Slav Defense', eco: 'D10', family: '1. d4', moves: ['d4', 'd5', 'c4', 'c6'] },
  { name: 'King’s Indian', eco: 'E60', family: '1. d4', moves: ['d4', 'Nf6', 'c4', 'g6'] },
  { name: 'Nimzo-Indian', eco: 'E20', family: '1. d4', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'] },
  { name: 'English Opening', eco: 'A10', family: 'Flank', moves: ['c4'] },
  { name: 'Réti Opening', eco: 'A04', family: 'Flank', moves: ['Nf3', 'd5', 'c4'] },
];

function formatMovesLine(moves: readonly string[]) {
  return moves
    .map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${san}` : san))
    .join(' ');
}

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
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState<'all' | OpeningDirectoryEntry['family']>('all');

  const lineText = state.steps.length
    ? formatMovesLine(state.steps.map((s) => s.san))
    : 'Starting position';

  const trimmed = query.trim().toLowerCase();
  const filteredOpenings = useMemo(
    () =>
      POPULAR_OPENINGS.filter((item) => {
        if (family !== 'all' && item.family !== family) return false;
        if (!trimmed) return true;
        return (
          item.name.toLowerCase().includes(trimmed) ||
          item.eco.toLowerCase().includes(trimmed) ||
          formatMovesLine(item.moves).toLowerCase().includes(trimmed)
        );
      }),
    [family, trimmed],
  );

  const statusAndToolbar = (
    <>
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
    </>
  );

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

      {variant === 'desktop' && (
        <div className="oc-openings-top">{statusAndToolbar}</div>
      )}

      <div className="oc-openings-scroll">
        {variant === 'mobile' && statusAndToolbar}

        <div className="oc-openings-section">
          <div className="oc-openings-section-head">
            <h3>Book moves</h3>
            {state.continuations.length > 0 && (
              <span>{state.continuations.length} lines</span>
            )}
          </div>
          {state.continuations.length ? (
            <div className="oc-openings-moves">
              {state.continuations.map((move) => (
                <button
                  key={move.uci}
                  type="button"
                  className="oc-openings-move-row"
                  title={move.label}
                  onClick={() => state.playUci(move.uci)}
                >
                  <strong className="oc-openings-san">{move.san}</strong>
                  <span className="oc-openings-move-name">
                    {move.label ? move.label.split(' · ')[1] : 'Book continuation'}
                  </span>
                  {move.label && (
                    <small className="oc-openings-move-eco">
                      {move.label.split(' · ')[0]}
                    </small>
                  )}
                  <ChevronRight size={14} aria-hidden="true" />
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
          <div className="oc-openings-section-head">
            <h3>Openings directory</h3>
            <span>{filteredOpenings.length}</span>
          </div>
          <div className="oc-openings-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search openings"
              placeholder="Search openings, ECO, or moves"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="oc-openings-families" role="group" aria-label="Opening family">
            {(['all', '1. e4', '1. d4', 'Flank'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={family === item ? 'active' : undefined}
                aria-pressed={family === item}
                onClick={() => setFamily(item)}
              >
                {item === 'all' ? 'All' : item}
              </button>
            ))}
          </div>
          {filteredOpenings.length ? (
            <div className="oc-openings-presets">
              {filteredOpenings.map((item) => {
                const isCurrent = state.opening?.name === item.name;
                return (
                  <button
                    key={item.eco + item.name}
                    type="button"
                    className={isCurrent ? 'active' : undefined}
                    onClick={() => state.loadLine(item.moves)}
                  >
                    <span className="oc-openings-preset-eco">{item.eco}</span>
                    <span className="oc-openings-preset-copy">
                      <strong>{item.name}</strong>
                      <small>{formatMovesLine(item.moves)}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="oc-openings-empty">
              No openings match “{query.trim()}”.
            </p>
          )}
        </div>
      </div>

      <div className="oc-openings-footer">
        <button
          type="button"
          className={variant === 'desktop' ? 'desktop-primary' : 'review-game'}
          onClick={() => onExploreLine(state.toPgn(), state.steps.length)}
        >
          <Compass size={17} aria-hidden="true" />
          Explore with Engine
        </button>
      </div>
    </div>
  );
}
