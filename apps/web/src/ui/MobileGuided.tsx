import React, { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  List,
  MoreHorizontal,
  RotateCcw,
} from 'lucide-react';
import { Piece } from './Piece';
import { ReviewBoard } from './ReviewBoard';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';
import './mobile-guided.css';

type Props = ReviewWorkspaceProps & {
  onBack: () => void;
  onMoves: () => void;
  onNextKey: () => void;
  onMore: () => void;
  hasNextKey: boolean;
};

export function MobileGuided(p: Props) {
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
  const canRetry = Boolean(
    review?.bestMove &&
    review.loss != null &&
    review.loss >= 7 &&
    review.label !== 'book',
  );
  const pvMove = p.evaluation?.pv?.[0];
  const arrowMove =
    !p.isRetrying &&
    pvMove &&
    chess
      .moves({ verbose: true })
      .some((move) => move.from + move.to + (move.promotion || '') === pvMove)
      ? pvMove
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
    setSelected(null);
    setPromotion(null);
  }, [p.currentId]);
  useEffect(() => {
    const strip = document.querySelector<HTMLElement>('.guided-strip');
    const button = strip?.querySelector<HTMLElement>('.active');
    if (strip && button)
      strip.scrollLeft =
        button.offsetLeft - (strip.clientWidth - button.clientWidth) / 2;
  }, [p.currentId, p.isRetrying, p.coachingReplay]);
  const previous = node.parentId;
  const next = node.children[0];
  useEffect(() => {
    function step(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        p.isRetrying ||
        p.coachingReplay ||
        promotion ||
        document.querySelector('dialog[open]')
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
    <div className={`guided ${p.theme}`} data-verdict={review?.label}>
      <header className="guided-header">
        <button aria-label="Back" onClick={p.onBack}>
          <ArrowLeft size={20} />
        </button>
        <div>
          <strong>Game Review</strong>
          {p.opening && <small>{p.opening}</small>}
        </div>
        <button
          aria-label="More options"
          onClick={p.onMore}
          disabled={Boolean(p.coachingReplay)}
        >
          <MoreHorizontal size={22} />
        </button>
      </header>
      <div className="guided-body">
        <section className="guided-coach">
          <div className="coach-bubble">
            <div className="guided-coach-title">
              <div>
                <strong>
                  {p.coachingReplay
                    ? p.coachingReplay.title
                    : p.isRetrying
                      ? p.isReplaying
                        ? 'Replay punishment'
                        : 'Find a better move'
                      : review
                        ? review.label[0].toUpperCase() + review.label.slice(1)
                        : 'Starting position'}
                  {!p.isRetrying && !p.coachingReplay && node?.san
                    ? ` · ${node.san}`
                    : ''}
                </strong>
              </div>
              {review?.loss != null &&
                review.loss > 0 &&
                review.label !== 'book' &&
                !p.isRetrying &&
                !p.coachingReplay && (
                  <b>−{Math.abs(review.loss).toFixed(1)} pp</b>
                )}
            </div>
            <p role="status" aria-live="polite">
              {p.coachingReplay
                ? `${p.coachingReplay.source === 'engine' ? 'Engine line' : 'Verified line'} · ${node.san}`
                : p.notice ||
                  (p.isRetrying
                    ? 'Select a piece, then choose a square.'
                    : review?.coach ||
                      'Step through your game to discover the moments that mattered.')}
            </p>
          </div>
          {!p.isRetrying &&
            !p.coachingReplay &&
            p.coachingActions.length > 0 && (
              <div className="coaching-actions">
                {p.coachingActions.map(({ label, onClick }) => (
                  <button key={label} onClick={onClick}>
                    {label}
                  </button>
                ))}
              </div>
            )}
        </section>
        <div className="guided-eval">
          <span>BLACK</span>
          <div className="guided-eval-track">
            <div
              style={{
                width: `${Math.max(3, Math.min(97, 50 + (value / 6) * 100))}%`,
              }}
            />
          </div>
          <strong>{valueLabel}</strong>
          <span>WHITE</span>
        </div>
        <div className="guided-player">
          <span className="guided-avatar black-avatar" />
          <strong>{p.black || 'Black'}</strong>
          <small>BLACK</small>
        </div>
        <ReviewBoard
          className="guided-board"
          chess={chess}
          move={node.uci}
          parentFen={node.parentId ? p.nodes[node.parentId]?.fen : undefined}
          badge={
            review?.label === 'blunder'
              ? '??'
              : review?.label === 'mistake'
                ? '?'
                : '•'
          }
          arrow={arrowMove}
          locked={Boolean(p.isReplaying || promotion)}
          selected={selected}
          destinations={legal}
          onSquare={squareClick}
          onDrop={attemptMove}
          showRanks
        />
        <div className="guided-player white">
          <span className="guided-avatar white-avatar" />
          <strong>{p.white || 'White'}</strong>
          <small>WHITE</small>
        </div>
        {!p.isRetrying && !p.coachingReplay && (
          <div className="guided-scrubber">
            <button
              aria-label="Previous move"
              disabled={!previous}
              onClick={() => previous && p.onNavigate(previous)}
            >
              <ChevronLeft size={19} />
            </button>
            <div className="guided-strip">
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
                      <small>
                        {parent.fen.split(' ')[5]}
                        {parent.fen.split(' ')[1] === 'w' ? '.' : '...'}
                      </small>{' '}
                      {item?.san}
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
      </div>
      <nav className="guided-controls" aria-label="Review controls">
        {p.coachingReplay ? (
          <>
            <button
              className="guided-secondary"
              onClick={p.coachingReplay.onClose}
            >
              Close line
            </button>
            {p.coachingReplay.hasNext && (
              <button
                className="guided-primary"
                onClick={p.coachingReplay.onNext}
              >
                Next line move
              </button>
            )}
          </>
        ) : p.isRetrying ? (
          <>
            <button className="guided-secondary" onClick={p.onExitRetry}>
              Exit retry
            </button>
            {p.onRevealRetry && (
              <button className="guided-secondary" onClick={p.onRevealRetry}>
                Reveal move
              </button>
            )}
            <button className="guided-primary" onClick={p.retryAction.onClick}>
              {p.retryAction.label}
            </button>
          </>
        ) : (
          <>
            {canRetry && (
              <button className="guided-primary" onClick={p.onRetry}>
                <RotateCcw size={16} /> Retry mistake
              </button>
            )}
            <button
              className={canRetry ? 'guided-secondary' : 'guided-primary'}
              onClick={p.onNextKey}
            >
              {p.hasNextKey ? 'Next key move' : 'Finish review'}{' '}
              <ChevronRight size={17} />
            </button>
            <button aria-label="Move list" onClick={p.onMoves}>
              <List size={19} />
            </button>
          </>
        )}
      </nav>
      {promotion && (
        <div
          className="promotion-overlay"
          role="dialog"
          aria-label="Choose promotion piece"
        >
          <div className="promotion-box">
            <strong>Promote pawn</strong>
            <div>
              {['q', 'r', 'b', 'n'].map((piece) => (
                <button
                  key={piece}
                  aria-label={`Promote to ${{ q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[piece]}`}
                  onClick={() => {
                    p.onMove(promotion.from + promotion.to + piece);
                    setPromotion(null);
                  }}
                >
                  <Piece type={piece} color={chess.turn()} />
                </button>
              ))}
            </div>
            <button onClick={() => setPromotion(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
