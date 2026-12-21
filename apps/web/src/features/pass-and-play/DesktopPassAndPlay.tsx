import type { ImportedGame } from '@/shared/data';
import { useState, type RefObject } from 'react';
import { ArrowLeft, Plus, Settings } from 'lucide-react';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { flipModes, timePresets } from './passAndPlay';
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
  const activeConfirm = game.status === 'playing' ? confirm : undefined;
  const top = game.flipped ? 'w' : 'b';
  const time = timePresets.find(({ id }) => game.settings.timeId === id);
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
          <button type="button" aria-label="Back" onClick={onBack}>
            <ArrowLeft size={19} aria-hidden="true" />
          </button>
          <h1 id="desktop-pass-title" tabIndex={-1} ref={reviewTitleRef}>
            Pass &amp; Play
          </h1>
          {boardSounds && <BoardSoundsButton sounds={boardSounds} />}
          <button type="button" aria-label="Play settings" onClick={onOpenSettings}>
            <Settings size={18} aria-hidden="true" />
          </button>
        </header>
        {game.status === 'setup' ? (
          <PassAndPlaySetup game={game} variant="desktop" />
        ) : (
          <div className="desktop-play-live">
            <div className="pass-meta">
              {time?.label} · {flipModes[game.settings.flipMode]}
            </div>
            <PassMoves game={game} />
            {activeConfirm && (
              <PassConfirm
                game={game}
                action={activeConfirm}
                inline
                onClose={() => setConfirm(undefined)}
                onNew={game.leavePlay}
              />
            )}
            {game.status === 'playing' && (
              <div className="desktop-play-actions pass-actions">
                <PassActions game={game} onConfirm={setConfirm} />
                <button type="button" onClick={() => setConfirm('new')}>
                  <Plus size={17} aria-hidden="true" /> New
                </button>
              </div>
            )}
          </div>
        )}
      </section>
      <PassOutcome game={game} onFinishedHistory={onFinishedHistory} onNew={game.leavePlay} />
    </main>
  );
}
