import type { ImportedGame } from '@/shared/data';
import { useMemo, useState, type ReactNode, type RefObject } from 'react';
import { ArrowLeft, Plus, Settings } from 'lucide-react';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { computeCapturedPieces } from '@/shared/board/capturedPieces';
import { CapturedPiecesRow } from '@/shared/board/CapturedPiecesRow';
import { EndGameKingBadges } from '@/shared/board/EndGameKingBadges';
import { DesktopLiveMovePanel } from '@/shared/board/playBoardShared';
import {
  resolveDisplayedPosition,
  useLiveMoveBrowser,
} from '@/shared/board/useLiveMoveBrowser';
import { flipModes, timePresets } from './passAndPlay';
import { PassAndPlaySetup } from './PassAndPlaySetup';
import {
  PassActions,
  PassBoard,
  PassConfirm,
  PassOutcome,
  PassPlayer,
  playerName,
  type PassConfirmation,
} from './passAndPlayUI';
import type { PassAndPlayControl } from './usePassAndPlay';
import '@/shared/styles/base-board.css';
import '@/shared/styles/play-workspace.css';

export default function DesktopPassAndPlay({
  game,
  boardSounds,
  reviewTitleRef,
  playModeSwitcher,
  onBack,
  onFinishedHistory,
  onOpenSettings,
}: {
  game: PassAndPlayControl;
  boardSounds?: BoardSoundsControl;
  reviewTitleRef: RefObject<HTMLHeadingElement | null>;
  playModeSwitcher?: ReactNode;
  onBack: () => void;
  onFinishedHistory: (entry: ImportedGame) => void;
  onOpenSettings: () => void;
}) {
  const [confirm, setConfirm] = useState<PassConfirmation>();
  const [dismissedRound, setDismissedRound] = useState<number | null>(null);
  const browser = useLiveMoveBrowser({
    movesLength: game.moves.length,
    resetKey: `${game.matchId ?? 'none'}:${game.round}`,
  });

  const activeConfirm = game.status === 'playing' ? confirm : undefined;
  const top: 'w' | 'b' = game.flipped ? 'w' : 'b';
  const bottom: 'w' | 'b' = top === 'w' ? 'b' : 'w';
  const time = timePresets.find(({ id }) => game.settings.timeId === id);
  const isGameOver = game.status === 'gameover';
  const modalDismissed = isGameOver && dismissedRound === game.round;
  const showEndBadges = isGameOver && browser.isLive && Boolean(game.outcome);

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

  return (
    <main className="desktop-workspace play-workspace pass-desktop">
      <section className="board-column" aria-label="Chess board">
        <PassPlayer
          game={game}
          side={top}
          desktop
          captures={capturesFor(top)}
        />
        <div className="board-wrap play-no-rail">
          <PassBoard
            key={game.round}
            game={game}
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
        </div>
        <PassPlayer
          game={game}
          side={bottom}
          desktop
          captures={capturesFor(bottom)}
        />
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
          <button
            type="button"
            aria-label="Play settings"
            onClick={onOpenSettings}
          >
            <Settings size={18} aria-hidden="true" />
          </button>
        </header>
        {game.status === 'setup' && playModeSwitcher}
        {game.status === 'setup' ? (
          <PassAndPlaySetup game={game} variant="desktop" />
        ) : (
          <div className="desktop-play-live">
            <div className="pass-meta">
              {time?.label} · {flipModes[game.settings.flipMode]}
            </div>
            {isGameOver && game.outcome && modalDismissed && (
              <div className="play-outcome-card" role="status">
                <div className="play-outcome-top">
                  <strong>{game.outcome.termination}</strong>
                  <span className="play-outcome-result">
                    {game.outcome.result}
                  </span>
                </div>
                <h2>{game.outcome.message}</h2>
                <div className="play-outcome-actions">
                  <button
                    type="button"
                    className="desktop-primary"
                    disabled={!game.entry}
                    onClick={game.reviewFinishedGame}
                  >
                    Review Game
                  </button>
                  {game.entry && (
                    <button
                      type="button"
                      className="desktop-secondary"
                      onClick={() => onFinishedHistory(game.entry!)}
                    >
                      View in Games
                    </button>
                  )}
                  <div className="play-outcome-row">
                    <button
                      type="button"
                      className="desktop-secondary"
                      onClick={() => game.rematch()}
                    >
                      Rematch
                    </button>
                    <button
                      type="button"
                      className="desktop-secondary"
                      onClick={game.leavePlay}
                    >
                      New Setup
                    </button>
                  </div>
                </div>
              </div>
            )}
            <DesktopLiveMovePanel
              moves={game.moves}
              browser={browser}
              emptyText={`${playerName(game, game.turn)} to move`}
            />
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
      <PassOutcome
        game={game}
        dismissed={modalDismissed}
        onDismiss={() => setDismissedRound(game.round)}
        onFinishedHistory={onFinishedHistory}
        onNew={game.leavePlay}
      />
    </main>
  );
}
