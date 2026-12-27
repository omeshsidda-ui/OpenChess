import { lazy, Suspense, useEffect, type RefObject } from 'react';
import { ArrowLeft, Settings } from 'lucide-react';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { Piece } from '@/shared/board/Piece';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import {
  useOpeningsExplorer,
  type OpeningsExplorerState,
} from './OpeningsExplorer';
import '@/shared/styles/play-workspace.css';
import '@/shared/styles/library-shared.css';

const OpeningsPanel = lazy(() =>
  import('./OpeningsExplorer').then((m) => ({ default: m.OpeningsPanel })),
);

export function DesktopOpeningsView({
  openings: externalOpenings,
  boardSounds,
  reviewTitleRef,
  onRegisterFlip,
  onBack,
  onOpenSettings,
  onExploreLine,
}: {
  openings?: OpeningsExplorerState;
  boardSounds?: BoardSoundsControl & {
    playMove?: (san: string, fen: string, finished?: boolean) => void;
  };
  reviewTitleRef: RefObject<HTMLHeadingElement | null>;
  onRegisterFlip?: (flip: (() => void) | null) => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onExploreLine: (pgn: string, ply: number, flipped?: boolean) => void;
}) {
  const localOpenings = useOpeningsExplorer(boardSounds);
  const openings = externalOpenings ?? localOpenings;
  useEffect(() => {
    if (!onRegisterFlip) return;
    onRegisterFlip(() => openings.setFlipped(!openings.flipped));
    return () => onRegisterFlip(null);
  }, [onRegisterFlip, openings]);
  return (
    <main className="desktop-workspace play-workspace">
      <section className="board-column" aria-label="Chess board">
        <div className="player play-player">
          <span
            className={`desktop-player-icon side-${openings.flipped ? 'w' : 'b'}`}
            aria-hidden="true"
          >
            <Piece color={openings.flipped ? 'w' : 'b'} type="p" />
          </span>
          <strong>{openings.flipped ? 'White' : 'Black'}</strong>
        </div>
        <div className="board-wrap play-no-rail">
          <div className="board-area">
            <ReviewBoard
              flipped={openings.flipped}
              showRanks
              className="chessboard"
              chess={openings.chess}
              move={openings.steps.at(-1)?.uci ?? null}
              parentFen={
                openings.steps.length >= 2
                  ? openings.steps[openings.steps.length - 2].fen
                  : openings.steps.length === 1
                    ? 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
                    : undefined
              }
              badge={null}
              selected={openings.selected}
              destinations={openings.destinations}
              onSquare={openings.clickSquare}
              onDrop={openings.attemptMove}
            />
          </div>
        </div>
        <div className="player play-player white-player">
          <span
            className={`desktop-player-icon side-${openings.flipped ? 'b' : 'w'}`}
            aria-hidden="true"
          >
            <Piece color={openings.flipped ? 'b' : 'w'} type="p" />
          </span>
          <strong>{openings.flipped ? 'Black' : 'White'}</strong>
        </div>
      </section>
      <section
        className="desktop-review-card"
        aria-labelledby="desktop-openings-title"
      >
        <header className="desktop-review-header">
          <button aria-label="Back" onClick={onBack}>
            <ArrowLeft size={19} />
          </button>
          <h1 id="desktop-openings-title" tabIndex={-1} ref={reviewTitleRef}>
            Openings
          </h1>
          {boardSounds && <BoardSoundsButton sounds={boardSounds} />}
          <button aria-label="Settings" onClick={onOpenSettings}>
            <Settings size={18} />
          </button>
        </header>
        <div className="desktop-play-card-body desktop-openings-card-body">
          <Suspense fallback={null}>
            <OpeningsPanel
              state={openings}
              variant="desktop"
              onExploreLine={onExploreLine}
            />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
