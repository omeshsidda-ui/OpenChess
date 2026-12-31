import type { ImportedGame } from '@/shared/data';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  Lightbulb,
  Menu,
  Plus,
  Search,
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
import { MobileSettingsSheet } from '@/shared/components/AppSettings';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import {
  MobileGameOverModal,
  type GameOverParticipant,
} from '@/shared/components/MobileGameOverModal';
import {
  buildCoachGameOverTeaser,
  useGameOverModalState,
} from '@/shared/components/gameOverSummary';
import { getOddsPreset } from '@/shared/board/oddsPresets';
import { BotAvatar } from '@/shared/icons/bots/BotAvatar';
import { PlayerAvatar } from '@/shared/icons';
import { BotOptionsPopover } from './BotOptionsPopover';
import {
  BotClock,
  usePlayBoardInteraction,
} from '@/shared/board/playBoardShared';
import type { BotGameControl } from './useBotGame';
import { usePremovePreference } from '@/shared/board/premove';
import { triggerHaptic } from '@/shared/lib/nativeMotion';
import { PromotionOverlay } from '@/shared/board/PromotionOverlay';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import '@/shared/styles/mobile-guided.css';
import '@/shared/styles/play-workspace.css';
import './play-bots.css';

export function MobilePlayLive({
  botGame,
  boardSounds,
  theme,
  onThemeChange,
  onBack,
  onNew,
  onFinishedHistory,
}: {
  botGame: BotGameControl;
  boardSounds: BoardSoundsControl;
  theme: 'dark' | 'light';
  onThemeChange?: () => void;
  onBack: () => void;
  onNew: () => void;
  onFinishedHistory: (entry: ImportedGame) => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const optionsTriggerRef = useRef<HTMLButtonElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    matchId: string | null;
    kind: 'resign' | 'restart' | 'change-bot';
  } | null>(null);

  const browser = useLiveMoveBrowser({
    movesLength: botGame.moves.length,
    resetKey: botGame.matchId,
  });

  const activeConfirm =
    botGame.status === 'playing' && confirmAction?.matchId === botGame.matchId
      ? confirmAction.kind
      : null;
  const confirmResign = activeConfirm === 'resign';
  const confirmRestart = activeConfirm === 'restart';
  const confirmChangeBot = activeConfirm === 'change-bot';

  const premove = usePremovePreference();
  const board = usePlayBoardInteraction(
    botGame.fen,
    botGame.status !== 'playing' || botGame.turn !== botGame.playerColor,
    botGame.playPlayerMove,
    {
      premove: {
        enabled: premove.enabled,
        active:
          botGame.status === 'playing' && botGame.turn !== botGame.playerColor,
        playerColor: botGame.playerColor,
        canExecute:
          botGame.status === 'playing' && botGame.turn === botGame.playerColor,
        resetKey: `${botGame.matchId ?? 'none'}:${botGame.status}`,
      },
      onPremoveQueued: () => {
        boardSounds.play?.('premove');
        triggerHaptic('light');
      },
      onIllegalDrop: () => {
        boardSounds.play?.('illegal');
        triggerHaptic('error');
      },
    },
  );

  useEffect(() => {
    const strip = stripRef.current;
    const active = strip?.querySelector<HTMLElement>('.active');
    if (!strip || !active) return;
    strip.scrollTo({
      left: active.offsetLeft - (strip.clientWidth - active.clientWidth) / 2,
      behavior: getScrollBehavior(),
    });
  }, [botGame.moves.length, browser.displayedPly]);

  const isGameOver = botGame.status === 'gameover';
  const outcomeKey =
    isGameOver && botGame.outcome
      ? `${botGame.matchId}:${botGame.outcome.reason}`
      : null;
  const {
    open: modalOpen,
    dismiss: dismissModal,
    reopen: reopenModal,
  } = useGameOverModalState(outcomeKey);

  useEffect(() => {
    if (
      optionsOpen ||
      settingsOpen ||
      confirmResign ||
      confirmRestart ||
      confirmChangeBot ||
      modalOpen
    ) {
      return;
    }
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
  }, [
    browser,
    confirmChangeBot,
    confirmRestart,
    confirmResign,
    modalOpen,
    optionsOpen,
    settingsOpen,
  ]);

  const botColor: 'w' | 'b' = botGame.playerColor === 'w' ? 'b' : 'w';
  const topColor: 'w' | 'b' = botGame.flipped ? 'w' : 'b';
  const bottomColor: 'w' | 'b' = topColor === 'w' ? 'b' : 'w';
  const topIsBot = topColor === botColor;
  const showEndBadges =
    isGameOver && browser.isLive && Boolean(botGame.outcome);
  const moveFens = useMemo(
    () => botGame.moves.map((m) => m.fen),
    [botGame.moves],
  );

  const historicalPos = useMemo(
    () =>
      resolveDisplayedPosition(
        botGame.moves,
        botGame.startFen,
        browser.displayedPly,
      ),
    [botGame.moves, botGame.startFen, browser.displayedPly],
  );

  const displayedFen = browser.isLive ? botGame.fen : historicalPos.fen;

  const historicalChess = useMemo(() => {
    try {
      return new Chess(historicalPos.fen);
    } catch {
      return new Chess();
    }
  }, [historicalPos.fen]);

  const lastMove = botGame.moves.at(-1);
  const lastParentFen =
    botGame.moves.length >= 2
      ? botGame.moves[botGame.moves.length - 2].fen
      : botGame.moves.length === 1
        ? botGame.startFen
        : undefined;

  const capturedSummary = useMemo(
    () => computeCapturedPieces(botGame.startFen, displayedFen),
    [botGame.startFen, displayedFen],
  );

  const capturesFor = (color: 'w' | 'b') =>
    color === 'w'
      ? {
          groups: capturedSummary.byWhite,
          advantage: capturedSummary.whiteAdvantage,
          pieceColor: 'b' as const,
        }
      : {
          groups: capturedSummary.byBlack,
          advantage: capturedSummary.blackAdvantage,
          pieceColor: 'w' as const,
        };

  const topCaptures = capturesFor(topColor);
  const bottomCaptures = capturesFor(bottomColor);

  const bubbleMessage =
    isGameOver && botGame.outcome
      ? botGame.outcome.message
      : botGame.botThinking
        ? `${botGame.activeBot.name} is thinking…`
        : botGame.hint
          ? `Hint: ${botGame.hint.san}`
          : botGame.moves.length === 0
            ? botGame.activeBot.greeting
            : botGame.turn === botGame.playerColor
              ? 'Your move'
              : `${botGame.activeBot.name} to move`;

  const handleRestartRequest = () => {
    if (botGame.moves.length >= 2) {
      setConfirmAction({ matchId: botGame.matchId, kind: 'restart' });
    } else {
      board.clearPremoves();
      botGame.rematch();
    }
  };

  const handleChangeBotRequest = () => {
    if (botGame.status === 'playing' && botGame.moves.length >= 2) {
      setConfirmAction({ matchId: botGame.matchId, kind: 'change-bot' });
    } else {
      onNew();
    }
  };

  return (
    <main
      className={`guided mobile-play-live mobile-bot-screen ${theme}`}
      data-flipped={botGame.flipped}
    >
      <header className="guided-header">
        <button type="button" aria-label="Go back" onClick={onBack}>
          <ChevronLeft size={26} strokeWidth={2.3} aria-hidden="true" />
        </button>
        <div className="bot-live-brand">
          <img
            className="bot-live-wordmark"
            src={wordmark}
            width={126}
            height={38}
            alt="OpenChess"
          />
          <h1 className="sr-only">Play Bots</h1>
        </div>
        <div className="bot-live-header-tools">
          {isGameOver && !modalOpen && (
            <button
              type="button"
              aria-label="Show game result"
              onClick={reopenModal}
            >
              <Trophy size={20} aria-hidden="true" />
            </button>
          )}
          {isGameOver && botGame.savedGame && (
            <button
              type="button"
              aria-label="Review Game"
              onClick={botGame.reviewFinishedGame}
            >
              <Search size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      <section
        className="bot-live-stage"
        aria-label={topIsBot ? 'Opponent' : 'Your status'}
      >
        <div className="bot-live-avatar" aria-hidden="true">
          {topIsBot ? (
            <BotAvatar botId={botGame.activeBot.id} />
          ) : (
            <PlayerAvatar
              size={52}
              radius={8}
              className="bot-live-human-avatar"
            />
          )}
        </div>
        <div className="bot-live-right">
          <div className="bot-live-bubble">
            <div className="bot-live-bubble-head">
              <span className="bot-live-bubble-name">
                <strong>{topIsBot ? botGame.activeBot.name : 'You'}</strong>
                {topIsBot && <small>({botGame.activeBot.elo})</small>}
              </span>
              {botGame.clocks && (
                <BotClock
                  ms={botGame.clocks[topColor]}
                  active={
                    botGame.status === 'playing' && botGame.turn === topColor
                  }
                />
              )}
            </div>
            <p role="status" aria-live="polite">
              {bubbleMessage}
            </p>
            {isGameOver && botGame.saveError && (
              <small className="bot-live-save-error">
                Could not save this game to history.
              </small>
            )}
          </div>
          <CapturedPiecesRow
            className="bot-live-captures"
            groups={topCaptures.groups}
            advantage={topCaptures.advantage}
            pieceColor={topCaptures.pieceColor}
          />
        </div>
      </section>

      <ReviewBoard
        flipped={botGame.flipped}
        showRanks
        className="guided-board"
        chess={browser.isLive ? board.chess : historicalChess}
        move={
          browser.isLive
            ? (lastMove?.uci ?? null)
            : (historicalPos.move?.uci ?? null)
        }
        parentFen={browser.isLive ? lastParentFen : historicalPos.parentFen}
        badge={null}
        arrow={browser.isLive ? botGame.hint?.uci : undefined}
        locked={
          !browser.isLive ||
          botGame.status !== 'playing' ||
          Boolean(board.promotion) ||
          (!board.premoveActive && botGame.turn !== botGame.playerColor)
        }
        displayFen={browser.isLive ? board.displayFen : undefined}
        draggableColor={board.draggableColor}
        premoveSquares={browser.isLive ? board.premoveSquares : undefined}
        onCancelPremove={
          browser.isLive && board.premoveQueue.length > 0
            ? board.clearPremoves
            : undefined
        }
        selected={browser.isLive ? board.selected : null}
        destinations={browser.isLive ? board.destinations : []}
        onSquare={browser.isLive ? board.clickSquare : () => {}}
        onDrop={browser.isLive ? board.attemptMove : () => false}
      />

      {showEndBadges && botGame.outcome && (
        <EndGameKingBadges
          className="bot-live-end-badges"
          fen={displayedFen}
          flipped={botGame.flipped}
          winner={botGame.outcome.winner}
          reason={botGame.outcome.reason}
        />
      )}

      <section
        className="bot-live-lower"
        aria-label={
          topIsBot ? 'Your status and moves' : 'Opponent status and moves'
        }
      >
        <div className="bot-live-player-strip">
          <strong className="bot-live-you">
            {topIsBot
              ? 'You'
              : `${botGame.activeBot.name} (${botGame.activeBot.elo})`}
          </strong>
          <CapturedPiecesRow
            groups={bottomCaptures.groups}
            advantage={bottomCaptures.advantage}
            pieceColor={bottomCaptures.pieceColor}
          />
          {botGame.clocks ? (
            <BotClock
              ms={botGame.clocks[bottomColor]}
              active={
                botGame.status === 'playing' && botGame.turn === bottomColor
              }
            />
          ) : botGame.activeOddsPresetId !== 'standard' ? (
            <span className="bot-live-mode-tag">
              {getOddsPreset(botGame.activeOddsPresetId).label}
            </span>
          ) : botGame.moves.length > 0 ? (
            <span className="bot-live-mode-tag">
              {botGame.activeMode === 'friendly' ? 'Friendly' : 'Challenge'}
            </span>
          ) : null}
        </div>

        <div className="bot-live-strip-slot">
          {botGame.moves.length > 0 ? (
            <div className="guided-scrubber bot-live-scrubber">
              <div className="guided-strip" ref={stripRef} aria-label="Moves">
                {botGame.moves.map((m) => {
                  const active = m.ply === browser.displayedPly;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={active ? 'active' : undefined}
                      aria-current={active ? 'step' : undefined}
                      onClick={() => browser.jumpTo(m.ply)}
                    >
                      {m.ply % 2 === 1 && (
                        <small>{Math.ceil(m.ply / 2)}.</small>
                      )}
                      {renderSanWithFigurine(m.san, theme)}
                    </button>
                  );
                })}
              </div>
              {!browser.isLive && botGame.status === 'playing' && (
                <button
                  type="button"
                  className="live-return-pill"
                  onClick={browser.jumpToLive}
                >
                  Live
                </button>
              )}
            </div>
          ) : (
            <span className="bot-live-empty-strip">
              {botGame.activeMode === 'friendly' ? 'Friendly' : 'Challenge'} ·{' '}
              {botGame.activeTimeControl.label}
            </span>
          )}
        </div>
      </section>

      <div
        className="guided-controls bot-live-bar"
        data-mode={isGameOver ? 'gameover' : 'live'}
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
              aria-label={botGame.savedGame ? 'Review Game' : 'Rematch'}
              onClick={
                botGame.savedGame ? botGame.reviewFinishedGame : botGame.rematch
              }
            >
              <span className="live-review-star" aria-hidden="true">
                <Star size={16} fill="currentColor" strokeWidth={2} />
              </span>
              <span className="sr-only">
                {botGame.savedGame ? 'Review Game' : 'Rematch'}
              </span>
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
            <button
              type="button"
              className="guided-tool"
              disabled={botGame.status !== 'playing'}
              onClick={() =>
                setConfirmAction({ matchId: botGame.matchId, kind: 'resign' })
              }
            >
              <Flag size={20} aria-hidden="true" />
              <span>Resign</span>
            </button>
            <button
              type="button"
              className="guided-tool"
              disabled={!botGame.canHint || botGame.hintLoading}
              onClick={botGame.requestHint}
            >
              <Lightbulb size={20} aria-hidden="true" />
              <span>{botGame.hintLoading ? 'Hint…' : 'Hint'}</span>
            </button>
            <button
              type="button"
              className="guided-tool"
              disabled={!botGame.canTakeback}
              onClick={() => {
                board.clearPremoves();
                botGame.takeback();
              }}
            >
              <Undo2 size={20} aria-hidden="true" />
              <span>Undo</span>
            </button>
          </>
        )}
      </div>

      <BotOptionsPopover
        open={optionsOpen}
        botGame={botGame}
        boardSounds={boardSounds}
        triggerRef={optionsTriggerRef}
        onClose={() => setOptionsOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
        onRequestRestart={handleRestartRequest}
        onChangeBot={handleChangeBotRequest}
        onFinishedHistory={onFinishedHistory}
        onShowResult={isGameOver ? reopenModal : undefined}
      />

      <PromotionOverlay
        promotion={board.promotion}
        turnColor={board.promotionColor}
        onChoose={board.choosePromotion}
        onCancel={board.cancelPromotion}
      />

      <MobileSettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        boardSounds={boardSounds}
        theme={theme}
        onThemeChange={onThemeChange}
      />

      <ConfirmActionDialog
        open={confirmResign && botGame.status === 'playing'}
        title="Resign game?"
        message={`Resign your match against ${botGame.activeBot.name}?`}
        confirmLabel="Confirm Resign"
        danger
        onConfirm={() => {
          setConfirmAction(null);
          botGame.resign();
        }}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmActionDialog
        open={confirmRestart && botGame.status === 'playing'}
        title="Restart game?"
        message={`Start a fresh match against ${botGame.activeBot.name}?`}
        confirmLabel="Restart"
        danger
        onConfirm={() => {
          setConfirmAction(null);
          board.clearPremoves();
          botGame.rematch();
        }}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmActionDialog
        open={confirmChangeBot && botGame.status === 'playing'}
        title="Change bot?"
        message={`End your current match against ${botGame.activeBot.name} and choose another bot?`}
        confirmLabel="Change Bot"
        danger
        onConfirm={() => {
          setConfirmAction(null);
          onNew();
        }}
        onCancel={() => setConfirmAction(null)}
      />

      {botGame.outcome &&
        (() => {
          const outcome = botGame.outcome;
          const tone = !outcome.winner
            ? 'draw'
            : outcome.winner === botGame.playerColor
              ? 'win'
              : 'loss';
          const title =
            tone === 'draw'
              ? 'Draw'
              : tone === 'win'
                ? 'You Won!'
                : `${botGame.activeBot.name} Won`;
          const subtitle =
            outcome.reason === 'timeout'
              ? 'on Time'
              : `by ${outcome.termination}`;
          const humanParticipant: GameOverParticipant = {
            name: 'You',
            avatar: { kind: 'player' },
          };
          const botParticipant: GameOverParticipant = {
            name: botGame.activeBot.name,
            rating: botGame.activeBot.elo,
            avatar: { kind: 'bot', botId: botGame.activeBot.id },
          };
          const white =
            botGame.playerColor === 'w' ? humanParticipant : botParticipant;
          const black =
            botGame.playerColor === 'b' ? humanParticipant : botParticipant;
          return (
            <MobileGameOverModal
              open={modalOpen}
              onDismiss={dismissModal}
              title={title}
              subtitle={subtitle}
              tone={tone}
              white={white}
              black={black}
              winner={outcome.winner}
              score={outcome.result}
              initialFen={botGame.startFen}
              currentFen={botGame.fen}
              moveFens={moveFens}
              movesCount={botGame.moves.length}
              timeControlLabel={botGame.activeTimeControl.label}
              coachMessage={buildCoachGameOverTeaser({
                tone,
                reason: outcome.reason,
                movesCount: botGame.moves.length,
                hasReview: Boolean(botGame.savedGame),
              })}
              saveError={botGame.saveError}
              primaryAction={
                botGame.savedGame
                  ? {
                      label: 'Game Review',
                      icon: 'review',
                      onClick: () => {
                        dismissModal();
                        botGame.reviewFinishedGame();
                      },
                    }
                  : {
                      label: 'Rematch',
                      icon: 'rematch',
                      onClick: () => {
                        board.clearPremoves();
                        botGame.rematch();
                      },
                    }
              }
              secondaryActions={[
                {
                  label: 'Rematch',
                  icon: 'rematch',
                  onClick: () => {
                    board.clearPremoves();
                    botGame.rematch();
                  },
                },
                {
                  label: 'Change Bot',
                  icon: 'new',
                  onClick: onNew,
                },
              ]}
              historyAction={
                botGame.savedGame
                  ? {
                      label: 'View in Games',
                      onClick: () => {
                        dismissModal();
                        onFinishedHistory(botGame.savedGame!);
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
