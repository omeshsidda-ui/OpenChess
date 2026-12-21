import type { ImportedGame } from '@/shared/data';
import { useState } from 'react';
import { ArrowLeft, Ellipsis, Settings } from 'lucide-react';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { MobileSettingsSheet } from '@/shared/components/AppSettings';
import { flipModes, timePresets } from './passAndPlay';
import {
  PassActions,
  PassBoard,
  PassConfirm,
  PassDialog,
  PassMoves,
  PassOutcome,
  PassPlayer,
  type PassConfirmation,
} from './passAndPlayUI';
import type { PassAndPlayControl } from './usePassAndPlay';
import '@/features/review/mobile-guided.css';
import './pass-and-play.css';

export default function MobilePassAndPlay({
  game,
  boardSounds,
  theme,
  onThemeChange,
  onBack,
  onFinishedHistory,
  onNew,
}: {
  game: PassAndPlayControl;
  boardSounds: BoardSoundsControl;
  theme?: 'dark' | 'light';
  onThemeChange?: () => void;
  onBack: () => void;
  onFinishedHistory: (entry: ImportedGame) => void;
  onNew: () => void;
}) {
  const [options, setOptions] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirm, setConfirm] = useState<PassConfirmation>();
  const showOptions = options && game.status === 'playing';
  const activeConfirm = game.status === 'playing' ? confirm : undefined;
  const top = game.flipped ? 'w' : 'b';
  const time = timePresets.find(({ id }) => game.settings.timeId === id);
  function confirmAction(action: PassConfirmation) {
    setOptions(false);
    setConfirm(action);
  }
  return (
    <main className={`guided mobile-pass-play-live ${theme ?? ''}`}>
      <header className="guided-header">
        <button type="button" aria-label="Back" onClick={onBack}>
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <strong>Pass &amp; Play</strong>
        <BoardSoundsButton sounds={boardSounds} />
        <button
          type="button"
          aria-label="Settings"
          onClick={() => setSettingsOpen(true)}
        >
          <Settings size={19} aria-hidden="true" />
        </button>
      </header>
      <div className="pass-meta">
        {time?.label} · {flipModes[game.settings.flipMode]}
      </div>
      <div className="pass-players guided-coach">
        <PassPlayer game={game} side={top} />
        <PassPlayer game={game} side={top === 'w' ? 'b' : 'w'} />
      </div>
      <PassBoard key={game.round} game={game} mobile />
      <PassMoves game={game} mobile />
      <div className="guided-controls pass-actions">
        <button
          type="button"
          aria-haspopup="dialog"
          disabled={game.status !== 'playing'}
          onClick={() => setOptions(true)}
        >
          <Ellipsis size={20} aria-hidden="true" /> Options
        </button>
        <PassActions game={game} onConfirm={confirmAction} mobile />
      </div>
      {showOptions && (
        <PassDialog
          title="Options"
          className="pass-options"
          onClose={() => setOptions(false)}
        >
          <div className="pass-dialog-actions">
            <button
              type="button"
              className="pass-secondary"
              onClick={() => {
                game.flipBoard();
                setOptions(false);
              }}
            >
              Flip Board
            </button>
            <BoardSoundsButton
              sounds={boardSounds}
              className="pass-secondary"
              showLabel
            />
            <button
              type="button"
              className="pass-secondary"
              onClick={() => confirmAction('draw')}
            >
              Offer Draw
            </button>
            <button
              type="button"
              className="pass-secondary"
              onClick={() => confirmAction('resign')}
            >
              Resign
            </button>
            <button
              type="button"
              className="pass-secondary"
              onClick={() => confirmAction('new')}
            >
              New Game
            </button>
            <button
              type="button"
              className="pass-secondary"
              onClick={() => setOptions(false)}
            >
              Done
            </button>
          </div>
        </PassDialog>
      )}
      {activeConfirm && (
        <PassConfirm
          game={game}
          action={activeConfirm}
          onClose={() => setConfirm(undefined)}
          onNew={onNew}
        />
      )}
      <MobileSettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        boardSounds={boardSounds}
        theme={theme}
        onThemeChange={onThemeChange}
      />
      <PassOutcome game={game} onFinishedHistory={onFinishedHistory} onNew={onNew} mobile />
    </main>
  );
}
