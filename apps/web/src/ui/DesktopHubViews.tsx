import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  type RefObject,
} from 'react';
import { Chess } from 'chess.js';
import { ArrowLeft, Clock, History, Settings } from 'lucide-react';
import type { PuzzlesControl } from '../usePuzzles';
import { puzzleBackView } from '../usePuzzles';
import { BoardSoundsButton, type BoardSoundsControl } from './BoardSoundsButton';
import { ComingSoonCard } from './ComingSoonCard';
import {
  useOpeningsExplorer,
  type OpeningsExplorerState,
} from './OpeningsExplorer';
import { Piece } from './Piece';
import { ReviewBoard } from './ReviewBoard';
import { PLAY_HUB_MODES, type ComingSoonFeatureId } from './navConfig';
import './library-shared.css';
import './play-bots.css';
import './lichess-online.css';

const OpeningsPanel = lazy(() =>
  import('./OpeningsExplorer').then((m) => ({ default: m.OpeningsPanel })),
);
const PuzzleBrowseView = lazy(() =>
  import('./PuzzleBrowse').then((m) => ({ default: m.PuzzleBrowseView })),
);
const PuzzleHistoryView = lazy(() =>
  import('./PuzzleBrowse').then((m) => ({ default: m.PuzzleHistoryView })),
);
const PuzzleThemesView = lazy(() =>
  import('./PuzzleBrowse').then((m) => ({ default: m.PuzzleThemesView })),
);
const PuzzlePathView = lazy(() =>
  import('./PuzzlePath').then((m) => ({ default: m.PuzzlePathView })),
);
const DesktopPuzzlesWorkspace = lazy(() =>
  import('./PuzzlesPanel').then((m) => ({
    default: m.DesktopPuzzlesWorkspace,
  })),
);

export function DesktopComingSoonView({
  featureId,
  onBack,
  onPlayBots,
  onGameReview,
}: {
  featureId: ComingSoonFeatureId;
  onBack: () => void;
  onPlayBots: () => void;
  onGameReview: () => void;
}) {
  return (
    <main className="desktop-library desktop-coming-soon-page">
      <div className="desktop-coming-soon-header">
        <button type="button" className="desktop-secondary" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back
        </button>
      </div>
      <ComingSoonCard
        featureId={featureId}
        variant="desktop"
        onPlayBots={onPlayBots}
        onGameReview={onGameReview}
      />
    </main>
  );
}

export function DesktopPuzzlesRouter({
  puzzles,
  boardSounds,
  theme,
  reviewTitleRef,
  onBack,
  onOpenSettings,
  onExplorePosition,
}: {
  puzzles: PuzzlesControl;
  boardSounds?: BoardSoundsControl;
  theme: 'dark' | 'light';
  reviewTitleRef: RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onOpenSettings: () => void;
  onExplorePosition: () => void;
}) {
  if (puzzles.view === 'solve') {
    return (
      <Suspense fallback={null}>
        <DesktopPuzzlesWorkspace
          puzzles={puzzles}
          boardSounds={boardSounds}
          theme={theme}
          reviewTitleRef={reviewTitleRef}
          onBack={() => {
            puzzles.stopStormClock();
            puzzles.setView(puzzleBackView(puzzles.mode));
          }}
          onOpenSettings={onOpenSettings}
          onExplorePosition={onExplorePosition}
        />
      </Suspense>
    );
  }
  if (puzzles.view === 'browse') {
    return (
      <Suspense fallback={null}>
        <PuzzleBrowseView puzzles={puzzles} theme={theme} variant="desktop" />
      </Suspense>
    );
  }
  if (puzzles.view === 'themes') {
    return (
      <Suspense fallback={null}>
        <PuzzleThemesView puzzles={puzzles} theme={theme} variant="desktop" />
      </Suspense>
    );
  }
  if (puzzles.view === 'history') {
    return (
      <Suspense fallback={null}>
        <PuzzleHistoryView puzzles={puzzles} theme={theme} variant="desktop" />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={null}>
      <PuzzlePathView
        puzzles={puzzles}
        theme={theme}
        variant="desktop"
        onBack={onBack}
      />
    </Suspense>
  );
}

export function DesktopPlayHubView({
  boardSounds,
  reviewTitleRef,
  onBack,
  onOpenSettings,
  onPlayBots,
  onPlayOnline,
  onComingSoon,
  onHistory,
}: {
  boardSounds?: BoardSoundsControl;
  reviewTitleRef: RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onOpenSettings: () => void;
  onPlayBots: () => void;
  onPlayOnline: () => void;
  onComingSoon: (id: ComingSoonFeatureId) => void;
  onHistory: () => void;
}) {
  const hubChess = useMemo(() => new Chess(), []);
  return (
    <main className="desktop-workspace play-hub-workspace">
      <section className="board-column" aria-label="Chess board">
        <div className="player play-player">
          <span className="desktop-player-icon side-b" aria-hidden="true">
            <Piece color="b" type="p" />
          </span>
          <strong>Opponent</strong>
        </div>
        <div className="board-wrap play-no-rail">
          <div className="board-area">
            <ReviewBoard
              flipped={false}
              showRanks
              className="chessboard"
              chess={hubChess}
              move={null}
              badge={null}
              locked
              selected={null}
              destinations={[]}
              onSquare={() => {}}
              onDrop={() => false}
            />
          </div>
        </div>
        <div className="player play-player white-player">
          <span className="desktop-player-icon side-w" aria-hidden="true">
            <Piece color="w" type="p" />
          </span>
          <strong>You</strong>
        </div>
      </section>
      <section className="desktop-review-card" aria-labelledby="desktop-play-hub-title">
        <header className="desktop-review-header">
          <button aria-label="Back" onClick={onBack}>
            <ArrowLeft size={19} />
          </button>
          <h1 id="desktop-play-hub-title" tabIndex={-1} ref={reviewTitleRef}>
            Play Chess
          </h1>
          {boardSounds && <BoardSoundsButton sounds={boardSounds} />}
          <button aria-label="Play settings" onClick={onOpenSettings}>
            <Settings size={18} />
          </button>
        </header>
        <div className="desktop-play-hub">
          <div className="desktop-play-hub-list">
            {PLAY_HUB_MODES.map((mode) => {
              const Icon = mode.Icon;
              const isLive =
                mode.id === 'play-bots' || mode.id === 'play-online';
              return (
                <button
                  key={mode.id}
                  type="button"
                  className={`desktop-play-mode-card${isLive ? ' is-live' : ''}`}
                  onClick={() => {
                    if (mode.id === 'play-bots') onPlayBots();
                    else if (mode.id === 'play-online') onPlayOnline();
                    else onComingSoon(mode.id);
                  }}
                >
                  <span className={`desktop-play-mode-icon mode-${mode.id}`} aria-hidden="true">
                    <Icon size={22} />
                  </span>
                  <span className="desktop-play-mode-copy">
                    <span className="desktop-play-mode-row">
                      <strong>{mode.title}</strong>
                      {!isLive && mode.badge && (
                        <span className="oc-soon-pill">
                          <Clock size={11} aria-hidden="true" />
                          {mode.badge}
                        </span>
                      )}
                    </span>
                    <small>{mode.subtitle}</small>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="desktop-play-hub-footer">
            <button type="button" onClick={onHistory}>
              <History size={16} aria-hidden="true" />
              <span>Game History</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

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
  boardSounds?: BoardSoundsControl;
  reviewTitleRef: RefObject<HTMLHeadingElement | null>;
  onRegisterFlip?: (flip: (() => void) | null) => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onExploreLine: (pgn: string, ply: number) => void;
}) {
  const localOpenings = useOpeningsExplorer();
  const openings = externalOpenings ?? localOpenings;
  useEffect(() => {
    if (!onRegisterFlip) return;
    onRegisterFlip(() => openings.setFlipped(!openings.flipped));
    return () => onRegisterFlip(null);
  }, [onRegisterFlip, openings]);
  return (
    <main className="desktop-workspace">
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
      <section className="desktop-review-card" aria-labelledby="desktop-openings-title">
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
