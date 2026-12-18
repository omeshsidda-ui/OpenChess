import type { ImportedGame } from '@/shared/data';
import { useState, type RefObject } from 'react';
import { ArrowLeft, Settings } from 'lucide-react';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { PassAndPlaySetup } from './PassAndPlaySetup';
import {
  PassActions,
  PassBoard,
  PassConfirm,
  PassMoves,
  PassOutcome,
  PassPlayer,
  type PassConfirmation,
} from './passAndPlayUI';
import type { PassAndPlayControl } from './usePassAndPlay';
import '@/features/bots/play-bots.css';
import '@/features/play-online/lichess-online.css';

export default function DesktopPassAndPlay({
  game,
  boardSounds,
  reviewTitleRef,
  onBack,
  onFinishedHistory,
  onOpenSettings,
}: {
  game: PassAndPlayControl;
  boardSounds?: BoardSoundsControl;
  reviewTitleRef: RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onFinishedHistory: (entry: ImportedGame) => void;
  onOpenSettings: () => void;
}) {
  const [confirm, setConfirm] = useState<PassConfirmation>();
  if (confirm && game.status !== 'playing') setConfirm(undefined);
  const top = game.flipped ? 'w' : 'b';
  return (
    <main className="desktop-workspace play-workspace pass-desktop">
      <section className="board-column" aria-label="Chess board">
        <PassPlayer game={game} side={top} />
        <div className="board-wrap play-no-rail">
          <PassBoard key={game.round} game={game} />
        </div>
        <PassPlayer game={game} side={top === 'w' ? 'b' : 'w'} />
      </section>
      <section
        className="desktop-review-card"
        aria-labelledby="desktop-pass-title"
      >
        <header className="desktop-review-header">
          <button aria-label="Back" onClick={onBack}>
            <ArrowLeft size={19} />
          </button>
          <h1 id="desktop-pass-title" tabIndex={-1} ref={reviewTitleRef}>
            Pass &amp; Play
          </h1>
          {boardSounds && <BoardSoundsButton sounds={boardSounds} />}
          <button aria-label="Play settings" onClick={onOpenSettings}>
            <Settings size={18} />
          </button>
        </header>
        {game.status === 'setup' ? (
          <PassAndPlaySetup game={game} variant="desktop" />
        ) : (
          <div className="desktop-play-live">
            <PassMoves game={game} />
            {confirm && game.status === 'playing' && (
              <PassConfirm
                game={game}
                action={confirm}
                inline
                onClose={() => setConfirm(undefined)}
                onNew={game.leavePlay}
              />
            )}
            {game.status === 'playing' && (
              <div className="desktop-play-actions pass-actions">
                <PassActions game={game} onConfirm={setConfirm} />
              </div>
            )}
          </div>
        )}
      </section>
      <PassOutcome game={game} onFinishedHistory={onFinishedHistory} onNew={game.leavePlay} />
    </main>
  );
}
