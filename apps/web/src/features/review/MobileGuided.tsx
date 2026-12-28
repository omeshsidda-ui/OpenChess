import { CoachAvatar, CoachVoiceButton, useLesson } from '@/shared/coach/Coach';
import { CoachText } from '@/shared/coach/VisualCoaching';
import { LineText, LineControls } from './LineControls';
import React, { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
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
import { useResolvedReviewWorkspace } from './ReviewWorkspaceContext';
import { getMoveLabelMeta, renderMoveLabelIcon } from './moveLabels';
import { useReviewPreferences } from './reviewPreferences';
import '@/shared/styles/mobile-guided.css';

type Props = Partial<ReviewWorkspaceProps> & {
  flipped?: boolean;
  onSkills: () => void;
  onBack: () => void;
  onMoves: () => void;
  onNextKey: () => void;
  onMore: () => void;
  hasNextKey: boolean;
};

export function MobileGuided(props: Props) {
  const ws = useResolvedReviewWorkspace(props);
  return (
    <MobileGuidedContent
      {...props}
      {...ws}
      flipped={Boolean(props.flipped ?? ws.flipped)}
    />
  );
}

function MobileGuidedContent(
  p: Props & ReviewWorkspaceProps & { flipped: boolean },
) {
  const { prefs: reviewPrefs } = useReviewPreferences();
  const hideEvalBar = reviewPrefs.evalBarLocation === 'off';
  const bubble = React.useRef<HTMLDivElement>(null);
  const moveStrip = React.useRef<HTMLDivElement>(null);
  const isExploringReplay = p.coachingReplay?.explore !== undefined;
  const boardKey = `${p.currentId}:${isExploringReplay ? '1' : '0'}`;
  const [selectionState, setSelectionState] = useState<{
    key: string;
    square: string | null;
  }>({ key: boardKey, square: null });
  const [promotionState, setPromotionState] = useState<{
    key: string;
    value: { from: string; to: string };
  } | null>(null);
  const selected =
    selectionState.key === boardKey ? selectionState.square : null;
  const promotion =
    promotionState?.key === boardKey ? promotionState.value : null;
  const setSelected = (square: string | null) =>
    setSelectionState({ key: boardKey, square });
  const setPromotion = (next: { from: string; to: string } | null) =>
    setPromotionState(next ? { key: boardKey, value: next } : null);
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
  const toolsKey = `${p.currentId}:${p.notice}:${temporary ? '1' : '0'}`;
  const [toolsState, setToolsState] = useState<{ key: string; open: boolean }>({
    key: toolsKey,
    open: false,
  });
  const tools = toolsState.key === toolsKey && toolsState.open;
  const setTools = (open: boolean) => setToolsState({ key: toolsKey, open });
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
    bubble.current?.scrollTo(0, 0);
  }, [p.currentId, p.notice, temporary]);
  const parentFenForAlt = node.parentId
    ? p.nodes[node.parentId]?.fen
    : undefined;
  const alternativeSan = useMemo(() => {
    if (
      !review?.bestMove ||
      review.label === 'book' ||
      (review.loss ?? 0) < 5 ||
      !parentFenForAlt
    ) {
      return null;
    }
    try {
      const probe = new Chess(parentFenForAlt);
      const alt = probe.move({
        from: review.bestMove.slice(0, 2),
        to: review.bestMove.slice(2, 4),
        promotion: review.bestMove[4] || undefined,
      });
      if (!alt || alt.san === node.san) return null;
      return alt.san;
    } catch {
      return null;
    }
  }, [review, parentFenForAlt, node.san]);

  const centerStrip = React.useCallback(() => {
    const strip = moveStrip.current;
    const button = strip?.querySelector<HTMLElement>('.active');
    if (!strip || !button) return;
    const reduceMotion =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.motion === 'off';
    strip.scrollTo({
      left: button.offsetLeft - (strip.clientWidth - button.clientWidth) / 2,
      behavior: reduceMotion ? 'instant' : 'smooth',
    });
  }, []);

  useEffect(() => {
    const strip = moveStrip.current;
    if (!strip || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(centerStrip);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [centerStrip, temporary]);

  React.useLayoutEffect(() => {
    centerStrip();
  }, [centerStrip, p.currentId, p.isRetrying, p.coachingReplay]);
  const previous = node.parentId;
  const next = node.children[0];
  const { isRetrying, coachingReplay, mainline, onNavigate } = p;
  useEffect(() => {
    function step(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        event.defaultPrevented ||
        isRetrying ||
        coachingReplay ||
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
        Home: mainline[0],
        End: mainline.at(-1),
      };
      const id = targets[event.key];
      if (id) {
        event.preventDefault();
        onNavigate(id);
      }
    }
    window.addEventListener('keydown', step);
    return () => window.removeEventListener('keydown', step);
  }, [
    isRetrying,
    coachingReplay,
    mainline,
    onNavigate,
    previous,
    next,
    promotion,
  ]);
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
    <main
      className={`guided ${p.theme}`}
      data-verdict={verdict?.key ?? review?.label}
      data-flipped={p.flipped}
    >
      <header className="guided-header">
        <button type="button" aria-label="Back" onClick={p.onBack}>
          <ChevronLeft size={26} strokeWidth={2.3} aria-hidden="true" />
        </button>
        <h1>Game Review</h1>
        <button
          type="button"
          aria-label="Move list"
          onClick={p.onMoves}
          disabled={temporary}
        >
          <List aria-hidden="true" />
        </button>
        <button type="button" aria-label="More options" onClick={p.onMore}>
          <Settings aria-hidden="true" />
        </button>
      </header>
      <div
        className="guided-eval"
        aria-label={hideEvalBar ? undefined : 'Position evaluation'}
        aria-hidden={hideEvalBar || undefined}
        style={hideEvalBar ? { visibility: 'hidden' } : undefined}
      >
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
                {!temporary && (
                  <CoachVoiceButton text={lesson} headline={spokenHeadline} />
                )}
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
                        {alternativeSan && (
                          <>
                            {' '}
                            Try <strong>{alternativeSan}</strong> instead.
                          </>
                        )}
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
    </main>
  );
}
