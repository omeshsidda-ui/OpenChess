import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  History,
  RotateCcw,
  Settings,
  Share2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ImportedGame } from '@/shared/data';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import type { BotGameControl } from './useBotGame';

export function BotOptionsPopover({
  open,
  botGame,
  boardSounds,
  triggerRef,
  onClose,
  onOpenSettings,
  onRequestRestart,
  onChangeBot,
  onFinishedHistory,
  onShowResult,
}: {
  open: boolean;
  botGame: BotGameControl;
  boardSounds: BoardSoundsControl;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onOpenSettings: () => void;
  onRequestRestart: () => void;
  onChangeBot: () => void;
  onFinishedHistory: (entry: ImportedGame) => void;
  onShowResult?: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  if (!open && copied) {
    setCopied(false);
  }
  const copiedTimerRef = useRef<number | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const first = menuRef.current?.querySelector<HTMLElement>(
        '[role="menuitem"]:not(:disabled)',
      );
      first?.focus();
    } else {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = null;
      }
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        triggerRef.current?.focus();
      }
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

  const isGameOver = botGame.status === 'gameover';
  const saved = botGame.savedGame;

  const handleSharePgn = async () => {
    if (!saved?.pgn) return;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: `OpenChess vs ${botGame.activeBot.name}`,
          text: saved.pgn,
        });
        onClose();
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(saved.pgn);
        setCopied(true);
        if (copiedTimerRef.current !== null) {
          window.clearTimeout(copiedTimerRef.current);
        }
        copiedTimerRef.current = window.setTimeout(() => {
          setCopied(false);
          onClose();
        }, 700);
      }
    } catch {
      /* Clipboard unavailable or denied; keep menu open without throwing. */
    }
  };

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
                botGame.rematch();
              }}
            >
              <RotateCcw size={18} aria-hidden="true" />
              <span>Rematch</span>
            </button>
            {saved && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onClose();
                  onFinishedHistory(saved);
                }}
              >
                <History size={18} aria-hidden="true" />
                <span>View in Games</span>
              </button>
            )}
            {saved?.pgn && (
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleSharePgn()}
              >
                {copied ? (
                  <Check size={18} aria-hidden="true" />
                ) : (
                  <Share2 size={18} aria-hidden="true" />
                )}
                <span>{copied ? 'PGN Copied' : 'Share PGN'}</span>
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                onRequestRestart();
              }}
            >
              <RotateCcw size={18} aria-hidden="true" />
              <span>Restart Game</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                onChangeBot();
              }}
            >
              <Users size={18} aria-hidden="true" />
              <span>Change Bot</span>
            </button>
          </>
        )}

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            botGame.flipBoard();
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
