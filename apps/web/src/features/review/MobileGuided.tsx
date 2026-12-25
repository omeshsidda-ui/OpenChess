import {
  CoachAvatar,
  CoachVoiceButton,
  useLesson,
} from '@/shared/coach/Coach';
import { CoachText } from '@/shared/coach/VisualCoaching';
import { LineText, LineControls } from './LineControls';
import React, { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  List,
  Settings,
  Star,
  CircleStar,
  Route,
} from 'lucide-react';
import { Piece } from '@/shared/board/Piece';
import { PromotionOverlay } from '@/shared/board/PromotionOverlay';
import { ReviewBoard } from '@/shared/board/ReviewBoard';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';
import { getMoveLabelMeta, renderMoveLabelIcon } from './moveLabels';
import './mobile-guided.css';

type Props = ReviewWorkspaceProps & {
  flipped: boolean;
  onSkills: () => void;
  onBack: () => void;
  onMoves: () => void;
  onNextKey: () => void;
  onMore: () => void;
  hasNextKey: boolean;
};

export function MobileGuided(p: Props) {
  const bubble = React.useRef<HTMLDivElement>(null);
  const moveStrip = React.useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [promotion, setPromotion] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const node = p.nodes[p.currentId] || p.nodes[p.mainline[0]];
  const chess = useMemo(() => {
    try {
      return new Chess(node?.fen);
    } catch {
      return new Chess();
    }
  }, [node?.fen]);
  const index = p.mainline.indexOf(p.currentId);
  const review = p.review.moves[p.currentId];
  const verdict = review ? getMoveLabelMeta(review.label) : null;
  const temporary = Boolean(p.isRetrying || p.coachingReplay);
  const [tools, setTools] = useState(false);
  const startY = React.useRef<number | null>(null);
  const nextMoveId =
    index >= 0 && index + 1 < p.mainline.length
      ? p.mainline[index + 1]
      : undefined;
  const nextCoachText = nextMoveId
    ? p.review.moves[nextMoveId]?.coach
    : undefined;
  const spokenHeadline =
    verdict && node.san && !temporary
      ? `${node.san} is ${verdict.verdict}`
      : undefined;
  const lesson = useLesson(
    review?.coach,
    p.currentId,
    temporary || !!p.notice || !!promotion || tools,
    nextCoachText,
    spokenHeadline,
  );
  const show = p.coachingActions.find((action) => action.kind === 'played');
  const best = p.coachingActions.find(
    (action) => action.kind === 'alternative',
  );
  const canRetry = Boolean(
    review?.bestMove &&
    review.loss != null &&
    review.loss >= 7 &&
    review.label !== 'book',
  );
  const arrowMove =
    !p.isRetrying &&
    !selected &&
    (!p.coachingReplay || p.coachingReplay.explore)
      ? p.evaluation?.pv?.[0]
      : undefined;
  const legal = selected
    ? chess
        .moves({ square: selected as Square, verbose: true })
        .map((move) => move.to)
    : [];
  const value =
    p.evaluation?.mate != null
      ? p.evaluation.mate > 0 ||
        (p.evaluation.mate === 0 && chess.turn() === 'b')
        ? 3
        : -3
      : (p.evaluation?.cp || 0) / 100;
  const valueLabel =
    p.evaluation?.mate != null
      ? `#${p.evaluation.mate}`
      : p.evaluation?.cp != null
        ? `${value > 0 ? '+' : ''}${value.toFixed(1)}`
        : '—';
  useEffect(() => {
    setTools(false);
    bubble.current?.scrollTo(0, 0);
  }, [p.currentId, p.notice, temporary]);
  useEffect(() => {
    setSelected(null);
    setPromotion(null);
  }, [p.currentId, p.coachingReplay?.explore !== undefined]);
  React.useLayoutEffect(() => {
    const strip = moveStrip.current;
    const button = strip?.querySelector<HTMLElement>('.active');
    if (!strip || !button) return;
    const center = () => {
      const reduceMotion =
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.dataset.motion === 'off';
      strip.scrollTo({
        left: button.offsetLeft - (strip.clientWidth - button.clientWidth) / 2,
        behavior: reduceMotion ? 'instant' : 'smooth',
      });
    };
    center();
    const observer = new ResizeObserver(center);
    observer.observe(strip);
    observer.observe(button);
    return () => observer.disconnect();
  }, [p.currentId, p.isRetrying, p.coachingReplay]);
  const previous = node.parentId;
  const next = node.children[0];
  useEffect(() => {
    function step(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        event.defaultPrevented ||
        p.isRetrying ||
        p.coachingReplay ||
        promotion ||
        target?.closest(
          'input, textarea, select, [contenteditable=true], [role=dialog]',
        ) ||
        document.querySelector('dialog[open], [role=dialog]')
      )
        return;
      const targets: Record<string, string | undefined | null> = {
        ArrowLeft: previous,
        ArrowRight: next,
        Home: p.mainline[0],
        End: p.mainline.at(-1),
      };
      const id = targets[event.key];
      if (id) {
        event.preventDefault();
        p.onNavigate(id);
      }
    }
    window.addEventListener('keydown', step);
    return () => window.removeEventListener('keydown', step);
  }, [p, previous, next, promotion]);
  const attemptMove = (from: string, to: string) => {
    if (p.isReplaying || promotion) return false;
    const moves = chess.moves({ square: from as Square, verbose: true });
    const move = moves.find((candidate) => candidate.to === to);
    if (!move) return false;
    setSelected(null);
    if (move.promotion) {
      setPromotion({ from, to });
      return false;
    }
    return p.onMove(from + to);
  };
  const squareClick = (square: string) => {
    if (p.isReplaying || promotion) return;
    if (selected && legal.includes(square as Square)) {
      attemptMove(selected, square);
    } else {
      const piece = chess.get(square as Square);
      setSelected(piece?.color === chess.turn() ? square : null);
    }
  };
  return (
    <div
      className={`guided ${p.theme}`}
      data-verdict={verdict?.key ?? review?.label}
      data-flipped={p.flipped}
    >
      <header className="guided-header">
        <button aria-label="Back" onClick={p.onBack}>
          <ArrowLeft size={20} />
        </button>
        <strong>Game Review</strong>
        <button aria-label="Move list" onClick={p.onMoves} disabled={temporary}>
          <List />
        </button>
        <button
          type="button"
          aria-label="More options"
          onClick={p.onMore}
        >
          <Settings />
        </button>
      </header>
      <div className="guided-eval" aria-label="Position evaluation">
        {p.coachingReplay?.best?.score ? (
          <strong className="line-score">{p.coachingReplay.best.score}</strong>
        ) : (
          <>
            {' '}
            <div
              style={{
                width: `${Math.max(3, Math.min(97, 50 + (value / 6) * 100))}%`,
              }}
            />
            <strong data-black={value < 0}>{valueLabel}</strong>
          </>
        )}
      </div>
      <section className="guided-coach">
        <CoachAvatar interactive />
        <div
          className="coach-bubble"
          ref={bubble}
          tabIndex={0}
          onTouchStart={(e) => {
            startY.current =
              !temporary &&
              e.touches.length === 1 &&
              e.currentTarget.scrollTop <= 0
                ? e.touches[0].clientY
                : null;
          }}
          onTouchCancel={() => {
            startY.current = null;
          }}
          onTouchEnd={(e) => {
            if (startY.current === null || temporary) return;
            const distance = e.changedTouches[0].clientY - startY.current;
            startY.current = null;
            if (Math.abs(distance) >= 36) setTools(distance > 0);
          }}
        >
          {tools && !temporary ? (
            <div className="bubble-tools">
              <button onClick={p.onMore}>Settings</button>
              {p.analysisStatus === 'sweeping' ||
              p.analysisStatus === 'refining' ? (
                <button
                  onClick={() => {
                    setTools(false);
                    p.onCancel?.();
                  }}
                >
                  Cancel analysis
                </button>
              ) : (
                <button
                  onClick={() => {
                    setTools(false);
                    p.onAnalyze?.();
                  }}
                >
                  Analyze game
                </button>
              )}
              <button onClick={() => setTools(false)}>Restore coach</button>
            </div>
          ) : (
            <>
              <div className="guided-coach-title">
                {!temporary && verdict && (
                  <i aria-hidden="true">
                    {renderMoveLabelIcon(verdict.key, 15)}
                  </i>
                )}
                <strong>
                  {p.coachingReplay?.title ??
                    (p.isRetrying
                      ? p.isReplaying
                        ? 'Replay punishment'
                        : chess.turn() === 'w'
                          ? 'White to move'
                          : 'Black to move'
                      : verdict
                        ? `${node.san} is ${verdict.verdict}`
                        : (node.san ?? 'Starting position'))}
                </strong>
                {valueLabel !== '—' && !temporary && <b>{valueLabel}</b>}
                {!temporary && <CoachVoiceButton text={lesson} headline={spokenHeadline} />}
                {!temporary && (
                  <button
                    className="bubble-toggle"
                    aria-label="Show coach controls"
                    onClick={() => setTools(true)}
                  >
                    <ChevronDown size={16} />
                  </button>
                )}
              </div>
              {p.coachingReplay ? (
                <LineText
                  line={p.coachingReplay}
                  visuals={p.visuals}
                  scoreInRail
                />
              ) : (
                <p role="status" aria-live="polite">
                  {p.notice ||
                    (p.isRetrying ? (
                      'Select a piece, then choose a square.'
                    ) : lesson ? (
                      <>
                        <CoachText text={lesson} visuals={p.visuals} />
                        {(() => {
                          if (
                            !review?.bestMove ||
                            review.label === 'book' ||
                            (review.loss ?? 0) < 5 ||
                            !node.parentId
                          )
                            return null;
                          const parentFen = p.nodes[node.parentId]?.fen;
                          if (!parentFen) return null;
                          try {
                            const probe = new Chess(parentFen);
                            const alt = probe.move({
                              from: review.bestMove.slice(0, 2),
                              to: review.bestMove.slice(2, 4),
                              promotion: review.bestMove[4] || undefined,
                            });
                            if (!alt || alt.san === node.san) return null;
                            return (
                              <>
                                {' '}
                                Try <strong>{alt.san}</strong> instead.
                              </>
                            );
                          } catch {
                            return null;
                          }
                        })()}
                      </>
                    ) : (
                      'Step through your game to discover the moments that mattered.'
                    ))}
                </p>
              )}
            </>
          )}
        </div>
      </section>
      <ReviewBoard
        className="guided-board"
        chess={chess}
        move={node.uci}
        parentFen={node.parentId ? p.nodes[node.parentId]?.fen : undefined}
        badge={
          !temporary && verdict ? renderMoveLabelIcon(verdict.key, 15) : false
        }
        flipped={p.flipped}
        visuals={p.isRetrying ? undefined : p.visuals}
        arrow={arrowMove}
        locked={Boolean(p.isReplaying || promotion)}
        selected={selected}
        destinations={legal}
        onSquare={squareClick}
        onDrop={attemptMove}
        showRanks
      />
      {p.isRetrying && (
        <div className="guided-context">
          Retry ·{' '}
          {chess.turn() === 'w' ? p.white || 'White' : p.black || 'Black'}
        </div>
      )}
      {!temporary && (
        <div className="guided-scrubber">
          <button
            aria-label="Previous move"
            disabled={!previous}
            onClick={() => previous && p.onNavigate(previous)}
          >
            <ChevronLeft size={19} />
          </button>
          <div className="guided-strip" ref={moveStrip}>
            {p.mainline
              .slice(
                Math.max(1, index - 3),
                Math.min(p.mainline.length, Math.max(1, index) + 4),
              )
              .map((id) => {
                const item = p.nodes[id];
                const parent = p.nodes[item.parentId!];
                return (
                  <button
                    key={id}
                    className={id === p.currentId ? 'active' : ''}
                    onClick={() => p.onNavigate(id)}
                  >
                    <small
                      className={
                        parent.fen.split(' ')[1] === 'b'
                          ? 'guided-black-number'
                          : undefined
                      }
                    >
                      {parent.fen.split(' ')[5]}
                      {parent.fen.split(' ')[1] === 'w' ? '.' : '...'}
                    </small>{' '}
                    {item.san && /^[KQRBN]/.test(item.san) ? (
                      <span className="guided-san">
                        <span className="guided-figurine">
                          {item.san[0]}
                          <Piece
                            type={item.san[0]}
                            color={p.theme === 'dark' ? 'w' : 'b'}
                          />
                        </span>
                        {item.san.slice(1)}
                      </span>
                    ) : (
                      item.san
                    )}
                  </button>
                );
              })}
            {index < 0 && (
              <button className="active">Variation · {node?.san}</button>
            )}
          </div>
          <button
            aria-label="Next move"
            disabled={!next}
            onClick={() => next && p.onNavigate(next)}
          >
            <ChevronRight size={19} />
          </button>
        </div>
      )}
      {p.coachingReplay ? (
        <LineControls line={p.coachingReplay} mobile />
      ) : (
        <nav className="guided-controls" aria-label="Review controls">
          {p.isRetrying ? (
            <>
              <button className="guided-secondary" onClick={p.onExitRetry}>
                Exit retry
              </button>
              {p.onHint && (
                <button className="guided-secondary" onClick={p.onHint}>
                  Hint
                </button>
              )}
              {p.onRevealRetry && (
                <button className="guided-secondary" onClick={p.onRevealRetry}>
                  Reveal move
                </button>
              )}
              <button
                className="guided-primary"
                onClick={p.retryAction.onClick}
              >
                {p.retryAction.label}
              </button>
            </>
          ) : (
            <>
              <button className="guided-tool" onClick={p.onSkills}>
                <Star fill="currentColor" />
                Skills
              </button>
              <button
                className="guided-tool"
                aria-label="Show consequence"
                disabled={!show}
                onClick={show?.onClick}
              >
                <Route />
                Show
              </button>
              <button
                className="guided-tool"
                aria-label="Show better line"
                disabled={!best}
                onClick={best?.onClick}
              >
                <CircleStar />
                Best
              </button>
              {canRetry && (
                <button
                  className="guided-primary"
                  aria-label="Retry mistake"
                  onClick={p.onRetry}
                >
                  Retry
                </button>
              )}
              <button
                className={canRetry ? 'guided-skip' : 'guided-primary'}
                aria-label={p.hasNextKey ? 'Next key move' : 'Finish review'}
                onClick={p.onNextKey}
              >
                {canRetry ? <ChevronRight /> : p.hasNextKey ? 'Next' : 'Finish'}
              </button>
            </>
          )}
        </nav>
      )}
      <PromotionOverlay
        promotion={promotion}
        turnColor={chess.turn()}
        onChoose={(piece) => {
          if (!promotion) return;
          p.onMove(promotion.from + promotion.to + piece);
          setPromotion(null);
        }}
        onCancel={() => setPromotion(null)}
      />
    </div>
  );
}
