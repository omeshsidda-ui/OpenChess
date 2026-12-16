import { useMemo, type RefObject } from 'react';
import { Chess } from 'chess.js';
import { ArrowLeft, History, Settings } from 'lucide-react';
import {
  BoardSoundsButton,
  type BoardSoundsControl,
} from '@/shared/board/BoardSoundsButton';
import { Piece } from '@/shared/board/Piece';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import { ComingSoonCard } from './ComingSoonCard';
import { PLAY_HUB_MODES, PlayModeLabel, type ComingSoonFeatureId } from './navConfig';
import '@/shared/styles/library-shared.css';
import '@/features/bots/play-bots.css';
import '@/features/play-online/lichess-online.css';

export function DesktopComingSoonView({
  featureId,
  onBack,
  onPlayBots,
  onGameReview,
}: {
  featureId: ComingSoonFeatureId;
  onBack: () => void;
  onPlayBots: () => void;
  onGameReview: () => void;
}) {
  return (
    <main className="desktop-library desktop-coming-soon-page">
      <div className="desktop-coming-soon-header">
        <button type="button" className="desktop-secondary" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back
        </button>
      </div>
      <ComingSoonCard
        featureId={featureId}
        variant="desktop"
        onPlayBots={onPlayBots}
        onGameReview={onGameReview}
      />
    </main>
  );
}

export function DesktopPlayHubView({
  boardSounds,
  reviewTitleRef,
  onBack,
  onOpenSettings,
  onPlayBots,
  onPlayOnline,
  onComingSoon,
  onHistory,
}: {
  boardSounds?: BoardSoundsControl;
  reviewTitleRef: RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onOpenSettings: () => void;
  onPlayBots: () => void;
  onPlayOnline: () => void;
  onComingSoon: (id: ComingSoonFeatureId) => void;
  onHistory: () => void;
}) {
  const hubChess = useMemo(() => new Chess(), []);
  return (
    <main className="desktop-workspace play-workspace play-hub-workspace">
      <section className="board-column" aria-label="Chess board">
        <div className="player play-player">
          <span className="desktop-player-icon side-b" aria-hidden="true">
            <Piece color="b" type="p" />
          </span>
          <strong>Opponent</strong>
        </div>
        <div className="board-wrap play-no-rail">
          <div className="board-area">
            <ReviewBoard
              flipped={false}
              showRanks
              className="chessboard"
              chess={hubChess}
              move={null}
              badge={null}
              locked
              selected={null}
              destinations={[]}
              onSquare={() => {}}
              onDrop={() => false}
            />
          </div>
        </div>
        <div className="player play-player white-player">
          <span className="desktop-player-icon side-w" aria-hidden="true">
            <Piece color="w" type="p" />
          </span>
          <strong>You</strong>
        </div>
      </section>
      <section
        className="desktop-review-card"
        aria-labelledby="desktop-play-hub-title"
      >
        <header className="desktop-review-header">
          <button aria-label="Back" onClick={onBack}>
            <ArrowLeft size={19} />
          </button>
          <h1 id="desktop-play-hub-title" tabIndex={-1} ref={reviewTitleRef}>
            Play Chess
          </h1>
          {boardSounds && <BoardSoundsButton sounds={boardSounds} />}
          <button aria-label="Play settings" onClick={onOpenSettings}>
            <Settings size={18} />
          </button>
        </header>
        <div className="desktop-play-hub">
          <div className="desktop-play-hub-list">
            {PLAY_HUB_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                className={mode.id === 'play-online' ? 'play-mode is-primary' : 'play-mode'}
                onClick={() => {
                  if (mode.id === 'play-bots') onPlayBots();
                  else if (mode.id === 'play-online') onPlayOnline();
                  else onComingSoon(mode.id);
                }}
              >
                <PlayModeLabel mode={mode} />
              </button>
            ))}
          </div>
          <div className="desktop-play-hub-footer">
            <button type="button" onClick={onHistory}>
              <History size={16} aria-hidden="true" />
              <span>Game History</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
