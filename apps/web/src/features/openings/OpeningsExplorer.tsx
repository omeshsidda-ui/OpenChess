import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Chess } from 'chess.js';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import {
  ArrowUpDown,
  ChevronRight,
  RotateCcw,
  Search,
  Undo2,
} from 'lucide-react';
import {
  loadOpeningIndex,
  type OpeningIndex,
} from '@/shared/openings/openings';
import { usePlayBoardInteraction } from '@/shared/board/playBoardShared';
import { renderSanWithFigurine } from '@/shared/board/renderSanFigurine';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import '@/shared/styles/mobile-guided.css';

function subscribeDocumentTheme(onChange: () => void) {
  if (
    typeof document === 'undefined' ||
    typeof MutationObserver === 'undefined'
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

function getDocumentThemeSnapshot(): 'dark' | 'light' {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function useDocumentTheme(): 'dark' | 'light' {
  return useSyncExternalStore(
    subscribeDocumentTheme,
    getDocumentThemeSnapshot,
    () => 'dark',
  );
}

const START_MOVE_PRIORITY: readonly string[] = [
  'e4',
  'd4',
  'Nf3',
  'c4',
  'g3',
  'b3',
  'f4',
  'Nc3',
  'e3',
  'd3',
  'c3',
  'b4',
];

const PLY1_REPLY_PRIORITY: Record<string, readonly string[]> = {
  e4: ['e5', 'c5', 'e6', 'c6', 'd5', 'd6', 'Nf6', 'g6', 'Nc6', 'b6'],
  d4: ['d5', 'Nf6', 'e6', 'f5', 'g6', 'c5', 'c6', 'd6', 'e5', 'b6'],
  c4: ['e5', 'Nf6', 'c5', 'e6', 'g6', 'c6', 'f5', 'b6'],
  Nf3: ['d5', 'Nf6', 'c5', 'e6', 'g6', 'f5', 'b6', 'c6'],
};

type OpeningDirectoryEntry = {
  name: string;
  eco: string;
  family: '1. e4' | '1. d4' | 'Flank';
  moves: readonly string[];
};

const POPULAR_OPENINGS: readonly OpeningDirectoryEntry[] = [
  {
    name: 'Italian Game',
    eco: 'C50',
    family: '1. e4',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
  },
  {
    name: 'Ruy Lopez',
    eco: 'C60',
    family: '1. e4',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
  },
  {
    name: 'Sicilian Defense',
    eco: 'B20',
    family: '1. e4',
    moves: ['e4', 'c5'],
  },
  {
    name: 'French Defense',
    eco: 'C00',
    family: '1. e4',
    moves: ['e4', 'e6', 'd4', 'd5'],
  },
  {
    name: 'Caro-Kann Defense',
    eco: 'B10',
    family: '1. e4',
    moves: ['e4', 'c6', 'd4', 'd5'],
  },
  {
    name: 'Scotch Game',
    eco: 'C44',
    family: '1. e4',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4'],
  },
  {
    name: 'Queen’s Gambit',
    eco: 'D06',
    family: '1. d4',
    moves: ['d4', 'd5', 'c4'],
  },
  {
    name: 'London System',
    eco: 'D02',
    family: '1. d4',
    moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4'],
  },
  {
    name: 'Slav Defense',
    eco: 'D10',
    family: '1. d4',
    moves: ['d4', 'd5', 'c4', 'c6'],
  },
  {
    name: 'King’s Indian',
    eco: 'E60',
    family: '1. d4',
    moves: ['d4', 'Nf6', 'c4', 'g6'],
  },
  {
    name: 'Nimzo-Indian',
    eco: 'E20',
    family: '1. d4',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'],
  },
  { name: 'English Opening', eco: 'A10', family: 'Flank', moves: ['c4'] },
  {
    name: 'Réti Opening',
    eco: 'A04',
    family: 'Flank',
    moves: ['Nf3', 'd5', 'c4'],
  },
];

function formatMovesLine(moves: readonly string[]) {
  return moves
    .map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${san}` : san))
    .join(' ');
}

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

type OpeningStep = {
  san: string;
  uci: string;
  fen: string;
};

export function useOpeningsExplorer(
  boardSounds?: BoardSoundsControl & {
    playMove?: (san: string, fen: string, finished?: boolean) => void;
  },
) {
  const [book, setBook] = useState<OpeningIndex | null>(null);
  const [steps, setSteps] = useState<OpeningStep[]>([]);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    let active = true;
    void loadOpeningIndex().then((loaded) => {
      if (active) setBook(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  const currentFen =
    steps.at(-1)?.fen ??
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  function playUci(uci: string): boolean {
    try {
      const probe = new Chess(currentFen);
      const move = probe.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || 'q',
      });
      const nextFen = probe.fen();
      boardSounds?.playMove?.(move.san, nextFen, probe.isGameOver());
      setSteps((prev) => [
        ...prev,
        {
          san: move.san,
          uci: move.from + move.to + (move.promotion ?? ''),
          fen: nextFen,
        },
      ]);
      return true;
    } catch {
      return false;
    }
  }

  const board = usePlayBoardInteraction(currentFen, false, playUci, {
    autoPromoteQueen: true,
  });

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
    const fen = board.chess.fen();
    const ucis = book.openingBookMoves(fen);
    const out: {
      uci: string;
      san: string;
      label?: string;
      branchCount: number;
    }[] = [];
    for (const uci of ucis) {
      try {
        const probe = new Chess(fen);
        const move = probe.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci[4],
        });
        const nextFen = probe.fen();
        const nextMatch = book.lookupOpeningPosition(nextFen);
        out.push({
          uci,
          san: move.san,
          label: nextMatch ? `${nextMatch.eco} · ${nextMatch.name}` : undefined,
          branchCount: book.openingBookMoves(nextFen).length,
        });
      } catch {
        // Skip invalid entries
      }
    }

    const priorityList =
      steps.length === 0
        ? START_MOVE_PRIORITY
        : steps.length === 1
          ? PLY1_REPLY_PRIORITY[steps[0].san]
          : undefined;

    out.sort((a, b) => {
      if (priorityList) {
        const ia = priorityList.indexOf(a.san);
        const ib = priorityList.indexOf(b.san);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
      }
      const aNamed = a.label ? 1 : 0;
      const bNamed = b.label ? 1 : 0;
      if (aNamed !== bNamed) return bNamed - aNamed;
      if (a.branchCount !== b.branchCount) return b.branchCount - a.branchCount;
      return a.san.localeCompare(b.san);
    });

    return out.slice(0, 12).map(({ uci, san, label }) => ({ uci, san, label }));
  }, [book, board.chess, steps]);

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
    const last = next.at(-1);
    if (last) boardSounds?.playMove?.(last.san, last.fen, false);
  }

  function stepBack() {
    setSteps((prev) => prev.slice(0, -1));
  }

  function reset() {
    setSteps([]);
  }

  function toPgn() {
    const probe = new Chess();
    for (const step of steps) {
      probe.move(step.san);
    }
    const title = opening ? `${opening.eco} ${opening.name}` : 'Opening Study';
    probe.setHeader('Event', title);
    probe.setHeader('White', 'White');
    probe.setHeader('Black', 'Black');
    probe.setHeader('Result', '*');
    return probe.pgn();
  }

  return {
    chess: board.chess,
    steps,
    flipped,
    setFlipped,
    selected: board.selected,
    destinations: board.destinations,
    opening,
    continuations,
    playUci,
    attemptMove: board.attemptMove,
    clickSquare: board.clickSquare,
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
  onExploreLine: (pgn: string, ply: number, flipped?: boolean) => void;
}) {
  const theme = useDocumentTheme();
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState<'all' | OpeningDirectoryEntry['family']>(
    'all',
  );

  const lineText = state.steps.length
    ? formatMovesLine(state.steps.map((s) => s.san))
    : 'Choose a book move or move a piece.';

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
        {state.opening && (
          <span className="oc-openings-code">{state.opening.eco}</span>
        )}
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
          <ArrowUpDown size={15} aria-hidden="true" />
          Flip
        </button>
        <button
          type="button"
          disabled={!state.steps.length}
          aria-label="Undo move"
          onClick={state.stepBack}
        >
          <Undo2 size={15} aria-hidden="true" />
          Undo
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
                : state.steps.length === 1
                  ? START_FEN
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
                  <strong className="oc-openings-san">
                    {renderSanWithFigurine(move.san, theme)}
                  </strong>
                  <span className="oc-openings-move-name">
                    {move.label
                      ? move.label.split(' · ')[1]
                      : 'Book continuation'}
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
              No further CC0 book moves from this position. Explore with
              Stockfish to continue.
            </p>
          )}
        </div>

        <div className="oc-openings-section">
          <div className="oc-openings-section-head">
            <h3>Openings directory</h3>
            <span>{filteredOpenings.length}</span>
          </div>
          <label className="oc-openings-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search openings"
              placeholder="Search openings, ECO, or moves"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div
            className="oc-openings-families"
            role="group"
            aria-label="Opening family"
          >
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
          onClick={() =>
            onExploreLine(state.toPgn(), state.steps.length, state.flipped)
          }
        >
          Explore with Engine
        </button>
      </div>
    </div>
  );
}

export function MobileOpeningsView({
  onExploreLine,
  boardSounds,
}: {
  onExploreLine: (pgn: string, ply: number, flipped?: boolean) => void;
  boardSounds?: BoardSoundsControl & {
    playMove?: (san: string, fen: string, finished?: boolean) => void;
  };
}) {
  const state = useOpeningsExplorer(boardSounds);
  return (
    <OpeningsPanel
      state={state}
      variant="mobile"
      onExploreLine={onExploreLine}
    />
  );
}
