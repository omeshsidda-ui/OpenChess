import { CoachText, type Visuals } from '@/shared/coach/VisualCoaching';
import { useLayoutEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import './line-controls.css';

export type ReplayControls = {
  title: string;
  explore?: {
    fromPuzzle?: boolean;
    practicing: boolean;
    togglePractice: () => void;
    message: string;
    play?: () => void;
    share: () => void;
  };
  source: 'engine' | 'checkmate' | 'tablebase';
  cursor: number;
  playing: boolean;
  notation: string[];
  best?: { idea: string; score?: string };
  onSeek: (cursor: number) => void;
  onToggle: () => void;
  onClose: () => void;
};

export function LineText({
  line,
  scoreInRail = false,
  visuals,
}: {
  line: ReplayControls;
  scoreInRail?: boolean;
  visuals?: Visuals;
}) {
  if (line.explore) return <p role="status">{line.explore.message}</p>;
  return (
    <>
      <p role="status" aria-live="polite">
        {line.source === 'engine' ? 'Engine line' : 'Verified line'} ·{' '}
        {line.notation[line.cursor]}
      </p>
      {line.best && (
        <p className="line-idea">
          <CoachText text={line.best.idea} visuals={visuals} />
          {!scoreInRail && line.best.score && (
            <strong> {line.best.score}</strong>
          )}
        </p>
      )}
    </>
  );
}

export function LineControls({
  line,
  mobile = false,
}: {
  line: ReplayControls;
  mobile?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const { cursor, notation, playing } = line;
  const last = cursor === notation.length - 1;
  useLayoutEffect(() => {
    const strip = track.current;
    const active = strip?.querySelector<HTMLElement>('[aria-current=step]');
    if (strip && active)
      strip.scrollLeft =
        active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
  }, [cursor]);
  const Icon = playing ? Pause : last ? RotateCcw : Play;
  return (
    <>
      <div
        className={mobile ? 'guided-scrubber line-steps' : 'line-steps'}
        role="group"
        aria-label="Line moves"
      >
        <button
          type="button"
          aria-label="Previous line move"
          disabled={!cursor}
          onClick={() => line.onSeek(cursor - 1)}
        >
          <ChevronLeft size={19} />
        </button>
        <div className="line-track" ref={track}>
          {notation.map((san, i) => (
            <button
              type="button"
              key={i}
              aria-current={cursor === i ? 'step' : undefined}
              onClick={() => line.onSeek(i)}
            >
              {san}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Next line move"
          disabled={last}
          onClick={() => line.onSeek(cursor + 1)}
        >
          <ChevronRight size={19} />
        </button>
      </div>
      <div
        className={
          mobile
            ? 'guided-controls line-actions'
            : 'desktop-retry-actions line-actions'
        }
      >
        <button
          type="button"
          className={mobile ? 'guided-secondary' : 'retry-secondary'}
          aria-label={
            line.explore?.fromPuzzle
              ? 'Return to puzzle'
              : line.explore
                ? 'Return to review'
                : 'Hide line'
          }
          onClick={line.onClose}
        >
          {line.explore ? 'Return' : 'Hide'}
        </button>
        {line.explore ? (
          <>
            {mobile && (
              <button
                type="button"
                className="guided-secondary"
                onClick={line.explore.share}
              >
                Share
              </button>
            )}
            <button
              type="button"
              className={mobile ? 'guided-secondary' : 'retry-secondary'}
              disabled={!line.explore.practicing && !line.explore.play}
              onClick={line.explore.togglePractice}
            >
              {line.explore.practicing ? 'Stop practice' : 'Practice'}
            </button>
            {!line.explore.practicing && (
              <button
                type="button"
                className={mobile ? 'guided-primary' : 'retry'}
                disabled={!line.explore.play}
                onClick={line.explore.play}
              >
                Play best
              </button>
            )}
          </>
        ) : (
          notation.length > 2 && (
            <button
              type="button"
              className={mobile ? 'guided-primary' : 'retry'}
              onClick={line.onToggle}
            >
              <Icon size={16} aria-hidden="true" />
              {playing ? 'Pause' : last ? 'Replay' : 'Show'}
            </button>
          )
        )}
      </div>
    </>
  );
}
