import { useEffect, useRef } from 'react';
import {
  ArrowUpDown,
  Flag,
  Handshake,
  History,
  Plus,
  RotateCcw,
  Settings,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ImportedGame } from '@/shared/data';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import type { PassAndPlayControl } from './usePassAndPlay';
import type { PassConfirmation } from './passAndPlayUI';

export function PassOptionsPopover({
  open,
  game,
  boardSounds,
  triggerRef,
  onClose,
  onConfirm,
  onOpenSettings,
  onNew,
  onFinishedHistory,
  onShowResult,
}: {
  open: boolean;
  game: PassAndPlayControl;
  boardSounds: BoardSoundsControl;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onConfirm: (action: PassConfirmation) => void;
  onOpenSettings: () => void;
  onNew: () => void;
  onFinishedHistory: (entry: ImportedGame) => void;
  onShowResult?: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const first = menuRef.current?.querySelector<HTMLElement>(
        '[role="menuitem"]:not(:disabled)',
      );
      first?.focus();
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [open, triggerRef]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'Tab') {
        onClose();
        return;
      }
      if (
        event.key !== 'ArrowDown' &&
        event.key !== 'ArrowUp' &&
        event.key !== 'Home' &&
        event.key !== 'End'
      ) {
        return;
      }
      const items = Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>(
          '[role="menuitem"]:not(:disabled)',
        ) ?? [],
      );
      if (!items.length) return;
      event.preventDefault();
      if (event.key === 'Home') {
        items[0]?.focus();
        return;
      }
      if (event.key === 'End') {
        items[items.length - 1]?.focus();
        return;
      }
      const idx = items.indexOf(document.activeElement as HTMLElement);
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      items[(idx + delta + items.length) % items.length]?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isGameOver = game.status === 'gameover';

  return (
    <div
      className="live-options-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={menuRef}
        className="live-options-popover"
        role="menu"
        aria-label="Game options"
      >
        {isGameOver ? (
          <>
            {onShowResult && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onClose();
                  onShowResult();
                }}
              >
                <Trophy size={18} aria-hidden="true" />
                <span>Show Result</span>
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                game.rematch();
              }}
            >
              <RotateCcw size={18} aria-hidden="true" />
              <span>Rematch</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                game.rematch(true);
              }}
            >
              <ArrowUpDown size={18} aria-hidden="true" />
              <span>Swap &amp; Rematch</span>
            </button>
            {game.entry && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onClose();
                  onFinishedHistory(game.entry!);
                }}
              >
                <History size={18} aria-hidden="true" />
                <span>View in Games</span>
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                onNew();
              }}
            >
              <Plus size={18} aria-hidden="true" />
              <span>New Setup</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              role="menuitem"
              disabled={!game.moves.length}
              onClick={() => {
                onClose();
                game.takeback();
              }}
            >
              <Undo2 size={18} aria-hidden="true" />
              <span>Undo Move</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                onConfirm('draw');
              }}
            >
              <Handshake size={18} aria-hidden="true" />
              <span>Offer Draw</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="is-danger"
              onClick={() => {
                onClose();
                onConfirm('resign');
              }}
            >
              <Flag size={18} aria-hidden="true" />
              <span>Resign</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                onConfirm('new');
              }}
            >
              <Plus size={18} aria-hidden="true" />
              <span>New Game</span>
            </button>
          </>
        )}

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            game.flipBoard();
          }}
        >
          <ArrowUpDown size={18} aria-hidden="true" />
          <span>Flip Board</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onOpenSettings();
          }}
        >
          <Settings size={18} aria-hidden="true" />
          <span>Settings</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            boardSounds.toggle();
            onClose();
          }}
        >
          {boardSounds.enabled ? (
            <VolumeX size={18} aria-hidden="true" />
          ) : (
            <Volume2 size={18} aria-hidden="true" />
          )}
          <span>
            {boardSounds.enabled ? 'Disable Sounds' : 'Enable Sounds'}
          </span>
        </button>
      </div>
    </div>
  );
}
