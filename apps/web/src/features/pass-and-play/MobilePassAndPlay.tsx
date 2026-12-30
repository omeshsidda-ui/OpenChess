import type { ImportedGame } from '@/shared/data';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Menu,
  Plus,
  Search,
  Settings,
  Star,
  Trophy,
  Undo2,
} from 'lucide-react';
import wordmark from '@/shared/assets/openchess-wordmark.webp';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { getScrollBehavior } from '@/shared/board/boardPreferences';
import { computeCapturedPieces } from '@/shared/board/capturedPieces';
import { CapturedPiecesRow } from '@/shared/board/CapturedPiecesRow';
import { EndGameKingBadges } from '@/shared/board/EndGameKingBadges';
import { renderSanWithFigurine } from '@/shared/board/renderSanFigurine';
import {
  resolveDisplayedPosition,
  useLiveMoveBrowser,
} from '@/shared/board/useLiveMoveBrowser';
import { useOnlineGameActive } from '@/shared/lib/onlineGameLock';
import { MobileSettingsSheet } from '@/shared/components/AppSettings';
import { MobileGameOverModal } from '@/shared/components/MobileGameOverModal';
import {
  buildCoachGameOverTeaser,
  useGameOverModalState,
} from '@/shared/components/gameOverSummary';
import { timePresets } from './passAndPlay';
import { PassOptionsPopover } from './PassOptionsPopover';
import {
  PassBoard,
  PassConfirm,
  PassPlayer,
  type PassConfirmation,
} from './passAndPlayUI';
import type { PassAndPlayControl } from './usePassAndPlay';
import '@/shared/styles/mobile-guided.css';
import './pass-and-play.css';

export default function MobilePassAndPlay({
  game,
  boardSounds,
  theme = 'dark',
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
  const online = useOnlineGameActive();
  const optionsTriggerRef = useRef<HTMLButtonElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirm, setConfirm] = useState<PassConfirmation>();

  const browser = useLiveMoveBrowser({
    movesLength: game.moves.length,
    resetKey: `${game.matchId ?? 'none'}:${game.round}`,
  });

  const activeConfirm = game.status === 'playing' ? confirm : undefined;
  const top: 'w' | 'b' = game.flipped ? 'w' : 'b';
  const bottom: 'w' | 'b' = top === 'w' ? 'b' : 'w';
  const isGameOver = game.status === 'gameover';
  const outcomeKey =
    isGameOver && game.outcome
      ? `${game.matchId ?? 'local'}:${game.round}:${game.outcome.reason}`
      : null;
  const {
    open: modalOpen,
    dismiss: dismissModal,
    reopen: reopenModal,
  } = useGameOverModalState(outcomeKey);
  const showEndBadges = isGameOver && browser.isLive && Boolean(game.outcome);
  const moveFens = useMemo(() => game.moves.map((m) => m.fen), [game.moves]);
  const timeControlLabel = useMemo(
    () =>
      timePresets.find(({ id }) => id === game.settings.timeId)?.label ??
      'Untimed',
    [game.settings.timeId],
  );

  const historicalPos = useMemo(
    () =>
      resolveDisplayedPosition(
        game.moves,
        game.settings.fen,
        browser.displayedPly,
      ),
    [browser.displayedPly, game.moves, game.settings.fen],
  );
  const displayedFen = browser.isLive ? game.fen : historicalPos.fen;

  const capturedSummary = useMemo(
    () => computeCapturedPieces(game.settings.fen, displayedFen),
    [displayedFen, game.settings.fen],
  );

  const capturesFor = (side: 'w' | 'b') =>
    side === 'w' ? (
      <CapturedPiecesRow
        groups={capturedSummary.byWhite}
        advantage={capturedSummary.whiteAdvantage}
        pieceColor="b"
      />
    ) : (
      <CapturedPiecesRow
        groups={capturedSummary.byBlack}
        advantage={capturedSummary.blackAdvantage}
        pieceColor="w"
      />
    );

  useEffect(() => {
    const strip = stripRef.current;
    const active = strip?.querySelector<HTMLElement>('.active');
    if (!strip || !active) return;
    strip.scrollTo({
      left: active.offsetLeft - (strip.clientWidth - active.clientWidth) / 2,
      behavior: getScrollBehavior(),
    });
  }, [game.moves.length, browser.displayedPly]);

  useEffect(() => {
    if (optionsOpen || settingsOpen || activeConfirm || modalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
          target.closest('[role="menu"], dialog[open]'))
      ) {
        return;
      }
      if (event.key === 'ArrowLeft' && browser.canGoBack) {
        event.preventDefault();
        browser.goBack();
      } else if (event.key === 'ArrowRight' && browser.canGoForward) {
        event.preventDefault();
        browser.goForward();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeConfirm, browser, modalOpen, optionsOpen, settingsOpen]);

  const confirmAction = (action: PassConfirmation) => {
    setOptionsOpen(false);
    setConfirm(action);
  };

  const positionFields = game.settings.fen.split(/\s+/);
  const startNumber = Number(positionFields[5] || 1);
  const blackFirst = positionFields[1] === 'b';

  return (
    <main className={`guided mobile-play-live mobile-pass-play-live ${theme}`}>
      <header className="guided-header">
        <button type="button" aria-label="Go back" onClick={onBack}>
          <ChevronLeft size={26} strokeWidth={2.3} aria-hidden="true" />
        </button>
        <div className="pass-live-brand">
          <img
            className="pass-live-wordmark"
            src={wordmark}
            width={126}
            height={38}
            alt="OpenChess"
          />
          <h1 className="sr-only">Pass &amp; Play</h1>
        </div>
        <div className="pass-live-header-tools">
          {isGameOver && !modalOpen && (
            <button
              type="button"
              aria-label="Show game result"
              onClick={reopenModal}
            >
              <Trophy size={20} aria-hidden="true" />
            </button>
          )}
          {isGameOver && game.entry ? (
            <button
              type="button"
              aria-label="Review Game"
              onClick={game.reviewFinishedGame}
            >
              <Search size={20} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              aria-label="Settings"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      <div className="pass-slot-top">
        <PassPlayer game={game} side={top} captures={capturesFor(top)} />
      </div>

      <PassBoard
        key={game.round}
        game={game}
        boardSounds={boardSounds}
        mobile
        historicalFen={browser.isLive ? undefined : historicalPos.fen}
        historicalMoveUci={
          browser.isLive ? undefined : (historicalPos.move?.uci ?? null)
        }
        historicalParentFen={
          browser.isLive ? undefined : historicalPos.parentFen
        }
        readOnly={!browser.isLive}
        endBadges={
          showEndBadges && game.outcome ? (
            <EndGameKingBadges
              className="pass-board-end-badges"
              fen={displayedFen}
              flipped={game.flipped}
              winner={game.outcome.winner}
              reason={game.outcome.reason}
            />
          ) : undefined
        }
      />

      <div className="pass-slot-bottom">
        <PassPlayer game={game} side={bottom} captures={capturesFor(bottom)} />
        <div className="pass-strip-slot">
          {game.moves.length > 0 ? (
            <div className="guided-scrubber pass-live-scrubber">
              <div className="guided-strip" ref={stripRef} aria-label="Moves">
                {game.moves.map((m, idx) => {
                  const active = m.ply === browser.displayedPly;
                  const moveNumber =
                    startNumber + Math.floor((idx + (blackFirst ? 1 : 0)) / 2);
                  const showNum =
                    idx === 0 && blackFirst
                      ? `${moveNumber}…`
                      : (idx + (blackFirst ? 1 : 0)) % 2 === 0
                        ? `${moveNumber}.`
                        : null;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={active ? 'active' : undefined}
                      aria-current={active ? 'step' : undefined}
                      onClick={() => browser.jumpTo(m.ply)}
                    >
                      {showNum && <small>{showNum}</small>}
                      {renderSanWithFigurine(m.san, theme)}
                    </button>
                  );
                })}
              </div>
              {!browser.isLive && game.status === 'playing' && (
                <button
                  type="button"
                  className="live-return-pill"
                  onClick={browser.jumpToLive}
                >
                  Live
                </button>
              )}
              {isGameOver && game.outcome && (
                <span className="sr-only" role="status">
                  {game.outcome.message} by {game.outcome.termination} ·{' '}
                  {game.outcome.result}
                  {game.saveError ? ' Could not save to history.' : ''}
                </span>
              )}
            </div>
          ) : isGameOver && game.outcome ? (
            <div className="pass-outcome-strip" role="status">
              <strong>{game.outcome.message}</strong>
              <span>
                by {game.outcome.termination} · {game.outcome.result}
              </span>
              {game.saveError && <small>Could not save to history.</small>}
            </div>
          ) : null}
        </div>
      </div>

      <div
        className="guided-controls pass-live-bar"
        data-mode={
          isGameOver ? 'gameover' : game.settings.hints ? 'live-hints' : 'live'
        }
      >
        <button
          ref={optionsTriggerRef}
          type="button"
          className={`guided-tool${optionsOpen ? ' is-open' : ''}`}
          aria-haspopup="menu"
          aria-expanded={optionsOpen}
          onClick={() => setOptionsOpen((open) => !open)}
        >
          <Menu size={21} aria-hidden="true" />
          <span>Options</span>
        </button>

        {isGameOver ? (
          <>
            <button type="button" className="guided-tool" onClick={onNew}>
              <Plus size={22} aria-hidden="true" />
              <span>New</span>
            </button>
            <button
              type="button"
              className="live-review-pill"
              disabled={!game.entry}
              aria-label="Review Game"
              onClick={game.reviewFinishedGame}
            >
              <span className="live-review-star" aria-hidden="true">
                <Star size={16} fill="currentColor" strokeWidth={2} />
              </span>
              <span className="sr-only">Review Game</span>
            </button>
            <button
              type="button"
              className="guided-tool"
              aria-label="Back one move"
              disabled={!browser.canGoBack}
              onClick={browser.goBack}
            >
              <ChevronLeft size={22} aria-hidden="true" />
              <span>Back</span>
            </button>
            <button
              type="button"
              className={`guided-tool${browser.hasUnseenLiveMove ? ' has-unseen' : ''}`}
              disabled={!browser.canGoForward}
              aria-label={
                browser.hasUnseenLiveMove
                  ? 'Forward one move, new move available'
                  : 'Forward one move'
              }
              onClick={browser.goForward}
            >
              <ChevronRight size={22} aria-hidden="true" />
              <span>Forward</span>
            </button>
          </>
        ) : (
          <>
            {game.settings.hints && (
              <button
                type="button"
                className="guided-tool"
                disabled={online || game.hintLoading}
                onClick={() => void game.requestHint()}
              >
                <Lightbulb size={21} aria-hidden="true" />
                <span>{game.hintLoading ? 'Hint…' : 'Hint'}</span>
              </button>
            )}
            <button
              type="button"
              className="guided-tool"
              disabled={!game.moves.length}
              onClick={game.takeback}
            >
              <Undo2 size={21} aria-hidden="true" />
              <span>Undo</span>
            </button>
          </>
        )}
      </div>

      <PassOptionsPopover
        open={optionsOpen}
        game={game}
        boardSounds={boardSounds}
        triggerRef={optionsTriggerRef}
        onClose={() => setOptionsOpen(false)}
        onConfirm={confirmAction}
        onOpenSettings={() => setSettingsOpen(true)}
        onNew={onNew}
        onFinishedHistory={onFinishedHistory}
        onShowResult={isGameOver ? reopenModal : undefined}
      />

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

      {game.outcome &&
        (() => {
          const outcome = game.outcome;
          const tone = outcome.winner ? 'win' : 'draw';
          const subtitle =
            outcome.reason === 'timeout'
              ? 'on Time'
              : `by ${outcome.termination}`;
          const hasReview = Boolean(game.entry);
          return (
            <MobileGameOverModal
              open={modalOpen}
              onDismiss={dismissModal}
              title={outcome.message}
              subtitle={subtitle}
              tone={tone}
              white={{ name: game.settings.white, avatar: { kind: 'player' } }}
              black={{ name: game.settings.black, avatar: { kind: 'player' } }}
              winner={outcome.winner}
              score={outcome.result}
              initialFen={game.settings.fen}
              currentFen={game.fen}
              moveFens={moveFens}
              movesCount={game.moves.length}
              timeControlLabel={timeControlLabel}
              coachMessage={buildCoachGameOverTeaser({
                tone,
                reason: outcome.reason,
                movesCount: game.moves.length,
                perspective: 'pass-and-play',
                hasReview,
              })}
              saveError={game.saveError}
              primaryAction={
                hasReview
                  ? {
                      label: 'Game Review',
                      icon: 'review',
                      onClick: () => {
                        dismissModal();
                        game.reviewFinishedGame();
                      },
                    }
                  : {
                      label: 'Rematch',
                      icon: 'rematch',
                      onClick: () => game.rematch(),
                    }
              }
              secondaryActions={
                hasReview
                  ? [
                      {
                        label: 'Rematch',
                        icon: 'rematch',
                        onClick: () => game.rematch(),
                      },
                      {
                        label: 'New Setup',
                        icon: 'new',
                        onClick: onNew,
                      },
                    ]
                  : [
                      {
                        label: 'Swap & Rematch',
                        icon: 'rematch',
                        onClick: () => game.rematch(true),
                      },
                      {
                        label: 'New Setup',
                        icon: 'new',
                        onClick: onNew,
                      },
                    ]
              }
              historyAction={
                game.entry
                  ? {
                      label: 'View in Games',
                      onClick: () => {
                        dismissModal();
                        onFinishedHistory(game.entry!);
                      },
                    }
                  : undefined
              }
            />
          );
        })()}
    </main>
  );
}
