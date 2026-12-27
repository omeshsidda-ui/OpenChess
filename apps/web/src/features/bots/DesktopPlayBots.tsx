import type { ImportedGame } from '@/shared/data';
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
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
import { Piece } from '@/shared/board/Piece';
import { PromotionOverlay } from '@/shared/board/PromotionOverlay';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import { START_FEN } from '@/shared/board/playGameShared';
import {
  BotClock,
  pairBotMoves,
  usePlayBoardInteraction,
} from '@/shared/board/playBoardShared';
import type { BotGameControl, PlayBotsStep } from './useBotGame';
import { usePremovePreference } from '@/shared/board/premove';
import '@/shared/styles/play-workspace.css';
import './play-bots.css';

const PlayBotsSetup = lazy(() =>
  import('./PlayBotsSetup').then((m) => ({ default: m.PlayBotsSetup })),
);
const BotAvatar = lazy(() =>
  import('./avatars/BotAvatar').then((m) => ({ default: m.BotAvatar })),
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
  const playMovesRef = useRef<HTMLDivElement>(null);

  if (botGame.status !== 'setup' && playStep !== 'pick') {
    setPlayStep('pick');
  }

  const confirmResign =
    botGame.status === 'playing' &&
    confirmResignMatchId === (botGame.matchId ?? 'live');

  useEffect(() => {
    const el = playMovesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [botGame.moves.length]);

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
    },
  );
  const playFlipped =
    botGame.status === 'setup'
      ? botGame.sideChoice === 'black'
      : botGame.flipped;
  const playPairs = useMemo(() => pairBotMoves(botGame.moves), [botGame.moves]);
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
        ? START_FEN
        : undefined;

  const entry = botGame.savedGame;
  return (
    <main className="desktop-workspace play-workspace">
      <section className="board-column" aria-label="Chess board">
        <div className="player play-player">
          <span
            className={`desktop-player-icon side-${playTopColor}${playTopIsPlayer ? '' : ' is-bot'}`}
            aria-hidden="true"
          >
            {playTopIsPlayer ? (
              <Piece color={playTopColor} type="p" />
            ) : (
              <Suspense fallback={null}>
                <BotAvatar botId={displayedPlayBot.id} />
              </Suspense>
            )}
          </span>
          <strong>
            {playTopIsPlayer
              ? 'You'
              : `${displayedPlayBot.name} (${displayedPlayBot.elo})`}
          </strong>
          {!playTopIsPlayer && botGame.botThinking && <small>Thinking…</small>}
          {botGame.status !== 'setup' && botGame.clocks && (
            <BotClock
              ms={botGame.clocks[playTopColor]}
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
              chess={playBoard.chess}
              move={lastPlayMove?.uci ?? null}
              parentFen={lastPlayParentFen}
              badge={null}
              arrow={botGame.hint?.uci}
              locked={
                botGame.status !== 'playing' ||
                Boolean(playBoard.promotion) ||
                (!playBoard.premoveActive &&
                  botGame.turn !== botGame.playerColor)
              }
              displayFen={playBoard.displayFen}
              draggableColor={playBoard.draggableColor}
              premoveSquares={playBoard.premoveSquares}
              onCancelPremove={
                playBoard.premoveQueue.length > 0
                  ? playBoard.clearPremoves
                  : undefined
              }
              selected={playBoard.selected}
              destinations={playBoard.destinations}
              onSquare={playBoard.clickSquare}
              onDrop={playBoard.attemptMove}
            />
          </div>
        </div>
        <div className="player play-player white-player">
          <span
            className={`desktop-player-icon side-${playBottomColor}${!playTopIsPlayer ? '' : ' is-bot'}`}
            aria-hidden="true"
          >
            {!playTopIsPlayer ? (
              <Piece color={playBottomColor} type="p" />
            ) : (
              <Suspense fallback={null}>
                <BotAvatar botId={displayedPlayBot.id} />
              </Suspense>
            )}
          </span>
          <strong>
            {!playTopIsPlayer
              ? 'You'
              : `${displayedPlayBot.name} (${displayedPlayBot.elo})`}
          </strong>
          {playTopIsPlayer && botGame.botThinking && <small>Thinking…</small>}
          {botGame.status !== 'setup' && botGame.clocks && (
            <BotClock
              ms={botGame.clocks[playBottomColor]}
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
            {botGame.outcome ? (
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
            ) : (
              <div
                className={`play-status-banner${botGame.botThinking ? ' thinking' : ''}`}
                role="status"
              >
                <span>
                  {botGame.botThinking
                    ? `${botGame.activeBot.name} is thinking…`
                    : botGame.turn === botGame.playerColor
                      ? 'Your turn'
                      : `${botGame.activeBot.name} to move`}
                </span>
              </div>
            )}
            {botGame.hint && (
              <div className="play-hint-banner" role="status">
                Hint: {botGame.hint.san}
              </div>
            )}
            <div
              className="desktop-play-moves"
              ref={playMovesRef}
              aria-label="Game moves"
            >
              {playPairs.length ? (
                playPairs.map((pair) => {
                  const lastPly = botGame.moves.at(-1)?.ply;
                  return (
                    <div className="move-pair" key={pair.number}>
                      <span className="move-number">{pair.number}.</span>
                      {pair.white && (
                        <span
                          className={`move-row move-w${pair.white.ply === lastPly ? ' is-last' : ''}`}
                        >
                          <strong>{pair.white.san}</strong>
                        </span>
                      )}
                      {pair.black && (
                        <span
                          className={`move-row move-b${pair.black.ply === lastPly ? ' is-last' : ''}`}
                        >
                          <strong>{pair.black.san}</strong>
                        </span>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="empty">Make your move on the board.</p>
              )}
            </div>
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
