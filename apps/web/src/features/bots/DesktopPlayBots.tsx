import type { ImportedGame } from '@/shared/data';
import {
  lazy,
  Suspense,
  useMemo,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeft,
  ArrowUpDown,
  Flag,
  Lightbulb,
  Settings,
  Undo2,
} from 'lucide-react';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { PlayerAvatar } from '@/shared/icons';
import { computeCapturedPieces } from '@/shared/board/capturedPieces';
import { CapturedPiecesRow } from '@/shared/board/CapturedPiecesRow';
import { EndGameKingBadges } from '@/shared/board/EndGameKingBadges';
import {
  resolveDisplayedPosition,
  useLiveMoveBrowser,
} from '@/shared/board/useLiveMoveBrowser';
import { PromotionOverlay } from '@/shared/board/PromotionOverlay';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import { START_FEN } from '@/shared/board/playGameShared';
import {
  BotClock,
  DesktopLiveMovePanel,
  usePlayBoardInteraction,
} from '@/shared/board/playBoardShared';
import type { BotGameControl, PlayBotsStep } from './useBotGame';
import { usePremovePreference } from '@/shared/board/premove';
import { triggerHaptic } from '@/shared/lib/nativeMotion';
import '@/shared/styles/play-workspace.css';
import './play-bots.css';

const PlayBotsSetup = lazy(() =>
  import('./PlayBotsSetup').then((m) => ({ default: m.PlayBotsSetup })),
);
const BotAvatar = lazy(() =>
  import('@/shared/icons/bots/BotAvatar').then((m) => ({
    default: m.BotAvatar,
  })),
);

export type DesktopPlayBotsProps = {
  botGame: BotGameControl;
  boardSounds?: BoardSoundsControl;
  reviewTitleRef: RefObject<HTMLHeadingElement | null>;
  playModeSwitcher?: ReactNode;
  onBack: () => void;
  onFinishedHistory: (entry: ImportedGame) => void;
  onOpenSettings: () => void;
};

export function DesktopPlayBots({
  botGame,
  boardSounds,
  reviewTitleRef,
  playModeSwitcher,
  onBack,
  onFinishedHistory,
  onOpenSettings,
}: DesktopPlayBotsProps) {
  const [playStep, setPlayStep] = useState<PlayBotsStep>('pick');
  const [confirmResignMatchId, setConfirmResignMatchId] = useState<
    string | null
  >(null);

  if (botGame.status !== 'setup' && playStep !== 'pick') {
    setPlayStep('pick');
  }

  const confirmResign =
    botGame.status === 'playing' &&
    confirmResignMatchId === (botGame.matchId ?? 'live');

  const browser = useLiveMoveBrowser({
    movesLength: botGame.moves.length,
    resetKey: botGame.matchId,
  });

  const premove = usePremovePreference();
  const previewFen =
    botGame.status === 'setup' && botGame.botId !== botGame.activeBot.id
      ? START_FEN
      : botGame.fen;
  const playBoard = usePlayBoardInteraction(
    previewFen,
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
        boardSounds?.play?.('premove');
        triggerHaptic('light');
      },
      onIllegalDrop: () => {
        boardSounds?.play?.('illegal');
        triggerHaptic('error');
      },
    },
  );
  const playFlipped =
    botGame.status === 'setup'
      ? botGame.sideChoice === 'black'
      : botGame.flipped;
  const playTopColor: 'w' | 'b' = playFlipped ? 'w' : 'b';
  const playBottomColor: 'w' | 'b' = playFlipped ? 'b' : 'w';
  const playTopIsPlayer =
    botGame.status === 'setup'
      ? botGame.sideChoice === 'black' && playTopColor === 'b'
      : playTopColor === botGame.playerColor;
  const displayedPlayBot =
    botGame.status === 'setup' ? botGame.selectedBot : botGame.activeBot;
  const lastPlayMove = botGame.moves.at(-1);
  const lastPlayParentFen =
    botGame.moves.length >= 2
      ? botGame.moves[botGame.moves.length - 2].fen
      : botGame.moves.length === 1
        ? botGame.startFen
        : undefined;

  const displayed = useMemo(
    () =>
      resolveDisplayedPosition(
        botGame.moves,
        botGame.startFen,
        browser.displayedPly,
      ),
    [botGame.moves, botGame.startFen, browser.displayedPly],
  );

  const displayedFen =
    botGame.status === 'setup'
      ? previewFen
      : browser.isLive
        ? botGame.fen
        : displayed.fen;

  const historicalChess = useMemo(() => {
    try {
      return new Chess(displayed.fen);
    } catch {
      return new Chess();
    }
  }, [displayed.fen]);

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

  const topCaptures = capturesFor(playTopColor);
  const bottomCaptures = capturesFor(playBottomColor);
  const showEndBadges =
    botGame.status === 'gameover' && Boolean(botGame.outcome) && browser.isLive;

  const bubbleMessage =
    botGame.status === 'gameover' && botGame.outcome
      ? botGame.outcome.message
      : botGame.botThinking
        ? `${botGame.activeBot.name} is thinking…`
        : botGame.hint
          ? `Hint: ${botGame.hint.san}`
          : botGame.moves.length === 0
            ? botGame.activeBot.greeting
            : botGame.turn === botGame.playerColor
              ? 'Your turn'
              : `${botGame.activeBot.name} to move`;

  const entry = botGame.savedGame;
  return (
    <main className="desktop-workspace play-workspace play-bots-workspace">
      <section className="board-column" aria-label="Chess board">
        <div className="player play-player">
          <span
            className={`desktop-player-icon side-${playTopColor}${playTopIsPlayer ? '' : ' is-bot'}`}
            aria-hidden="true"
          >
            {playTopIsPlayer ? (
              <PlayerAvatar size={40} radius={3} />
            ) : (
              <Suspense fallback={null}>
                <BotAvatar botId={displayedPlayBot.id} />
              </Suspense>
            )}
          </span>
          <div className="desktop-player-copy">
            <div className="desktop-player-title-line">
              <strong>
                {playTopIsPlayer
                  ? 'You'
                  : `${displayedPlayBot.name} (${displayedPlayBot.elo})`}
              </strong>
              {!playTopIsPlayer && botGame.botThinking && (
                <small>Thinking…</small>
              )}
            </div>
            {botGame.status !== 'setup' && (
              <CapturedPiecesRow
                className="captured-pieces-row"
                groups={topCaptures.groups}
                advantage={topCaptures.advantage}
                pieceColor={topCaptures.pieceColor}
              />
            )}
          </div>
          {botGame.status !== 'setup' && botGame.clocks && (
            <BotClock
              ms={botGame.clocks[playTopColor]}
              side={playTopColor}
              active={
                botGame.status === 'playing' && botGame.turn === playTopColor
              }
            />
          )}
        </div>
        <div className="board-wrap play-no-rail">
          <div className="board-area">
            <ReviewBoard
              flipped={playFlipped}
              showRanks
              className="chessboard"
              chess={browser.isLive ? playBoard.chess : historicalChess}
              move={
                browser.isLive
                  ? (lastPlayMove?.uci ?? null)
                  : (displayed.move?.uci ?? null)
              }
              parentFen={
                browser.isLive ? lastPlayParentFen : displayed.parentFen
              }
              badge={null}
              arrow={browser.isLive ? botGame.hint?.uci : undefined}
              locked={
                !browser.isLive ||
                botGame.status !== 'playing' ||
                Boolean(playBoard.promotion) ||
                (!playBoard.premoveActive &&
                  botGame.turn !== botGame.playerColor)
              }
              displayFen={browser.isLive ? playBoard.displayFen : undefined}
              draggableColor={
                browser.isLive ? playBoard.draggableColor : undefined
              }
              premoveSquares={
                browser.isLive ? playBoard.premoveSquares : undefined
              }
              onCancelPremove={
                browser.isLive && playBoard.premoveQueue.length > 0
                  ? playBoard.clearPremoves
                  : undefined
              }
              selected={browser.isLive ? playBoard.selected : null}
              destinations={browser.isLive ? playBoard.destinations : []}
              onSquare={browser.isLive ? playBoard.clickSquare : () => {}}
              onDrop={browser.isLive ? playBoard.attemptMove : () => false}
            />
            {showEndBadges && botGame.outcome && (
              <EndGameKingBadges
                className="desktop-play-bots-end-badges"
                fen={displayedFen}
                flipped={playFlipped}
                winner={botGame.outcome.winner}
                reason={botGame.outcome.reason}
              />
            )}
          </div>
        </div>
        <div className="player play-player white-player">
          <span
            className={`desktop-player-icon side-${playBottomColor}${!playTopIsPlayer ? '' : ' is-bot'}`}
            aria-hidden="true"
          >
            {!playTopIsPlayer ? (
              <PlayerAvatar size={40} radius={3} />
            ) : (
              <Suspense fallback={null}>
                <BotAvatar botId={displayedPlayBot.id} />
              </Suspense>
            )}
          </span>
          <div className="desktop-player-copy">
            <div className="desktop-player-title-line">
              <strong>
                {!playTopIsPlayer
                  ? 'You'
                  : `${displayedPlayBot.name} (${displayedPlayBot.elo})`}
              </strong>
              {playTopIsPlayer && botGame.botThinking && (
                <small>Thinking…</small>
              )}
            </div>
            {botGame.status !== 'setup' && (
              <CapturedPiecesRow
                className="captured-pieces-row"
                groups={bottomCaptures.groups}
                advantage={bottomCaptures.advantage}
                pieceColor={bottomCaptures.pieceColor}
              />
            )}
          </div>
          {botGame.status !== 'setup' && botGame.clocks && (
            <BotClock
              ms={botGame.clocks[playBottomColor]}
              side={playBottomColor}
              active={
                botGame.status === 'playing' && botGame.turn === playBottomColor
              }
            />
          )}
        </div>
        <PromotionOverlay
          promotion={playBoard.promotion}
          turnColor={playBoard.promotionColor}
          onChoose={playBoard.choosePromotion}
          onCancel={playBoard.cancelPromotion}
        />
      </section>
      <section
        className="desktop-review-card"
        aria-labelledby="desktop-play-title"
      >
        <header className="desktop-review-header">
          <button
            aria-label="Back"
            onClick={() => {
              if (botGame.status === 'setup' && playStep === 'options') {
                setPlayStep('pick');
              } else {
                onBack();
              }
            }}
          >
            <ArrowLeft size={19} />
          </button>
          <h1 id="desktop-play-title" tabIndex={-1} ref={reviewTitleRef}>
            Play Bots
          </h1>
          {boardSounds && <BoardSoundsButton sounds={boardSounds} />}
          <button aria-label="Play settings" onClick={onOpenSettings}>
            <Settings size={18} />
          </button>
        </header>
        {botGame.status === 'setup' && playModeSwitcher}
        {botGame.status === 'setup' ? (
          <Suspense fallback={null}>
            <PlayBotsSetup
              botGame={botGame}
              step={playStep}
              onStepChange={setPlayStep}
              variant="desktop"
            />
          </Suspense>
        ) : (
          <div className="desktop-play-live">
            <div className="desktop-bot-stage">
              <div className="desktop-bot-avatar" aria-hidden="true">
                <Suspense fallback={null}>
                  <BotAvatar botId={botGame.activeBot.id} />
                </Suspense>
              </div>
              <div
                className={`desktop-bot-bubble${botGame.botThinking ? ' is-thinking' : ''}`}
                role="status"
                aria-live="polite"
              >
                <span className="desktop-bot-bubble-name">
                  <strong>{botGame.activeBot.name}</strong>
                  <small>({botGame.activeBot.elo})</small>
                </span>
                <p>{bubbleMessage}</p>
              </div>
            </div>
            {botGame.outcome && (
              <div className="play-outcome-card" role="status">
                <div className="play-outcome-top">
                  <strong>{botGame.outcome.termination}</strong>
                  <span className="play-outcome-result">
                    {botGame.outcome.result}
                  </span>
                </div>
                <h2>{botGame.outcome.message}</h2>
                <div className="play-outcome-actions">
                  <button
                    type="button"
                    className="desktop-primary"
                    onClick={botGame.reviewFinishedGame}
                  >
                    Review Game
                  </button>
                  {botGame.saveError && (
                    <p role="status">Could not save this game to history.</p>
                  )}
                  {entry && (
                    <button
                      type="button"
                      className="desktop-secondary"
                      onClick={() => onFinishedHistory(entry)}
                    >
                      View in Games
                    </button>
                  )}
                  <div className="play-outcome-row">
                    <button
                      type="button"
                      className="desktop-secondary"
                      onClick={botGame.rematch}
                    >
                      Rematch
                    </button>
                    <button
                      type="button"
                      className="desktop-secondary"
                      onClick={botGame.leavePlay}
                    >
                      Change Bot
                    </button>
                  </div>
                </div>
              </div>
            )}
            <DesktopLiveMovePanel moves={botGame.moves} browser={browser} />
            <div className="desktop-play-actions">
              <button type="button" onClick={botGame.flipBoard}>
                <ArrowUpDown size={17} aria-hidden="true" />
                <span>Flip</span>
              </button>
              <button
                type="button"
                disabled={!botGame.canHint || botGame.hintLoading}
                onClick={botGame.requestHint}
              >
                <Lightbulb size={17} aria-hidden="true" />
                <span>{botGame.hintLoading ? 'Hint…' : 'Hint'}</span>
              </button>
              <button
                type="button"
                disabled={!botGame.canTakeback}
                onClick={() => {
                  playBoard.clearPremoves();
                  botGame.takeback();
                }}
              >
                <Undo2 size={17} aria-hidden="true" />
                <span>Takeback</span>
              </button>
              <button
                type="button"
                className="danger"
                disabled={botGame.status !== 'playing'}
                onClick={() =>
                  setConfirmResignMatchId(botGame.matchId ?? 'live')
                }
              >
                <Flag size={17} aria-hidden="true" />
                <span>Resign</span>
              </button>
            </div>
          </div>
        )}
      </section>
      <ConfirmActionDialog
        open={confirmResign && botGame.status === 'playing'}
        title="Resign game?"
        message={`Resign your match against ${botGame.activeBot.name}?`}
        confirmLabel="Confirm Resign"
        danger
        onConfirm={() => {
          setConfirmResignMatchId(null);
          botGame.resign();
        }}
        onCancel={() => setConfirmResignMatchId(null)}
      />
    </main>
  );
}
