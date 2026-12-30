import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  ExternalLink,
  Flag,
  Handshake,
  Plus,
  Settings,
  Share2,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import type { LichessGameControl } from './playOnlineShared';

export function OnlineOptionsPopover({
  open,
  game,
  boardSounds,
  triggerRef,
  onClose,
  onOpenSettings,
  onRequestAbort,
  onRequestResign,
  onNewGame,
  onShowResult,
}: {
  open: boolean;
  game: LichessGameControl;
  boardSounds: BoardSoundsControl;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onOpenSettings: () => void;
  onRequestAbort: () => void;
  onRequestResign: () => void;
  onNewGame: () => void;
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
      const next = items[(idx + delta + items.length) % items.length];
      next?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const shareTarget = game.gameUrl ?? game.savedGame?.pgn ?? null;
  const drawSent = game.drawOffer?.by === game.playerColor;
  const isPlaying = game.status === 'playing';

  const handleShare = async () => {
    if (!shareTarget) return;
    try {
      if (typeof navigator.share === 'function' && game.gameUrl) {
        await navigator.share({
          title: 'OpenChess Online Game',
          url: game.gameUrl,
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
        await navigator.clipboard.writeText(shareTarget);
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
      /* Clipboard unavailable or denied; leave menu open without throwing. */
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
        {isPlaying ? (
          <>
            {game.canAbort ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onClose();
                  onRequestAbort();
                }}
              >
                <X size={18} aria-hidden="true" />
                <span>Abort Game</span>
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                disabled={!game.canResign || drawSent}
                onClick={() => {
                  onClose();
                  void game.offerDraw();
                }}
              >
                <Handshake size={18} aria-hidden="true" />
                <span>{drawSent ? 'Draw Offered' : 'Offer Draw'}</span>
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              className="is-danger"
              disabled={!game.canResign}
              onClick={() => {
                onClose();
                onRequestResign();
              }}
            >
              <Flag size={18} aria-hidden="true" />
              <span>Resign</span>
            </button>
          </>
        ) : (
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
                onNewGame();
              }}
            >
              <Plus size={18} aria-hidden="true" />
              <span>New Game</span>
            </button>
          </>
        )}

        {shareTarget && (
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleShare()}
          >
            {copied ? (
              <Check size={18} aria-hidden="true" />
            ) : (
              <Share2 size={18} aria-hidden="true" />
            )}
            <span>{copied ? 'Link Copied' : 'Share Game'}</span>
          </button>
        )}

        {!isPlaying && game.gameUrl && (
          <a
            role="menuitem"
            href={game.gameUrl}
            target="_blank"
            rel="noreferrer"
            onClick={onClose}
          >
            <ExternalLink size={18} aria-hidden="true" />
            <span>View on Lichess</span>
          </a>
        )}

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
