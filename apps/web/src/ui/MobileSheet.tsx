import { BoardSoundsButton } from './BoardSoundsButton';
import { CoachSettings } from './Coach';
import { LayerOptions } from './VisualCoaching';
import { useEffect, useRef } from 'react';
import {
  Compass,
  ArrowUpDown,
  Moon,
  Play,
  Share2,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';
import { ReviewStrengthSelect } from './ReviewStrengthSelect';
import { getMoveLabelMeta, renderMoveLabelIcon } from './moveLabels';
import './mobile-sheet.css';

export type MobileSheetProps = ReviewWorkspaceProps & {
  kind: 'moves' | 'more' | 'skills';
  onFlip?: () => void;
  onClose: () => void;
};

export function MobileSheet(p: MobileSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => {
      if (element.open) element.close();
    };
  }, []);

  const grade = p.review.moves[p.currentId];
  const gradeMeta = getMoveLabelMeta(grade?.label);
  const rootId = p.mainline[0];
  const running = ['sweeping', 'refining'].includes(p.analysisStatus || '');
  const act = (action: () => void) => {
    p.onClose();
    action();
  };
  const moves = (
    parentId: string,
    depth: number,
    ancestors: Set<string>,
  ): React.ReactNode => {
    const parent = p.nodes[parentId];
    if (!parent || ancestors.has(parentId)) return null;
    const nextAncestors = new Set(ancestors).add(parentId);
    return parent.children.map((id, index) => {
      const node = p.nodes[id];
      if (!node) return null;
      const [turn, fullmove] = [
        parent.fen.split(' ')[1],
        parent.fen.split(' ')[5],
      ];
      const moveGrade = getMoveLabelMeta(p.review.moves[id]?.label);
      return (
        <li key={id} className={index > 0 ? 'mobile-sheet-branch' : undefined}>
          <button
            type="button"
            className={`mobile-sheet-move${id === p.currentId ? ' is-current' : ''}`}
            aria-current={id === p.currentId ? 'true' : undefined}
            onClick={() => act(() => p.onNavigate(id))}
          >
            <span className="mobile-sheet-number">
              {fullmove}
              {turn === 'b' ? '…' : '.'}
            </span>
            <span>{node.san}</span>
            {moveGrade && (
              <i
                className="mobile-sheet-grade"
                data-verdict={moveGrade.key}
                aria-hidden="true"
                title={moveGrade.label}
              >
                {renderMoveLabelIcon(moveGrade.key, 11)}
              </i>
            )}
            {index > 0 && (
              <span className="mobile-sheet-variation">Variation</span>
            )}
          </button>
          {node.children.length > 0 && (
            <ol
              className="mobile-sheet-move-list"
              aria-label={
                depth === 0 && index > 0 ? 'Variation moves' : undefined
              }
            >
              {moves(id, depth + 1, nextAncestors)}
            </ol>
          )}
        </li>
      );
    });
  };

  return (
    <dialog
      ref={dialog}
      className={`mobile-sheet ${p.theme}`}
      aria-labelledby="mobile-sheet-title"
      onCancel={(event) => {
        event.preventDefault();
        p.onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) p.onClose();
      }}
    >
      <div className="mobile-sheet-handle" aria-hidden="true" />
      <div className="mobile-sheet-header">
        <h2 id="mobile-sheet-title">
          {p.kind === 'moves'
            ? 'Moves'
            : p.kind === 'skills'
              ? 'Skills'
              : 'More'}
        </h2>
        <button
          type="button"
          className="mobile-sheet-close"
          aria-label="Close"
          onClick={p.onClose}
        >
          <X size={20} />
        </button>
      </div>
      {p.kind === 'moves' ? (
        <div className="mobile-sheet-scroll">
          {rootId && (
            <button
              type="button"
              className={`mobile-sheet-start${p.currentId === rootId ? ' is-current' : ''}`}
              aria-current={p.currentId === rootId ? 'true' : undefined}
              onClick={() => act(() => p.onNavigate(rootId))}
            >
              Starting position
            </button>
          )}
          {rootId && (
            <ol className="mobile-sheet-move-list mobile-sheet-root-list">
              {moves(rootId, 0, new Set())}
            </ol>
          )}
        </div>
      ) : p.kind === 'skills' ? (
        <div className="mobile-sheet-scroll">
          <strong>
            {p.white} vs {p.black}
          </strong>
          {p.opening && <p>{p.opening}</p>}
          {grade && (
            <>
              <h3
                className="mobile-sheet-verdict"
                data-verdict={gradeMeta?.key}
              >
                {gradeMeta && (
                  <i className="mobile-sheet-grade" aria-hidden="true">
                    {renderMoveLabelIcon(gradeMeta.key, 13)}
                  </i>
                )}
                <span>
                  {p.nodes[p.currentId].san} · {gradeMeta?.label ?? grade.label}
                </span>
              </h3>
              <p>{grade.coach}</p>
              {grade.loss != null &&
                grade.loss > 0 &&
                grade.label !== 'book' && (
                  <p>
                    Winning chances dropped by {grade.loss.toFixed(1)}{' '}
                    percentage points.
                  </p>
                )}
            </>
          )}
        </div>
      ) : (
        <div className="mobile-sheet-actions">
          {p.onFlip && p.onExplore && (
            <button type="button" onClick={p.onExplore}>
              <Compass size={19} /> Explore position
            </button>
          )}
          {p.onFlip && (
            <button type="button" onClick={() => act(p.onFlip!)}>
              <ArrowUpDown size={19} /> Flip board
            </button>
          )}
          <button type="button" onClick={() => act(p.onShare)}>
            <Share2 size={19} /> Share
          </button>
          <button type="button" onClick={() => act(p.onThemeChange)}>
            {p.theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}{' '}
            {p.theme === 'dark'
              ? 'Switch to light theme'
              : 'Switch to dark theme'}
          </button>
          <button type="button" onClick={p.onImport}>
            <Upload size={19} /> Import game
          </button>
          {p.boardSounds && <BoardSoundsButton sounds={p.boardSounds} showLabel />}
          <CoachSettings />
          {p.visuals && <LayerOptions visuals={p.visuals} />}
          {!running && p.onAnalyze && (
            <ReviewStrengthSelect className="review-strength" />
          )}
          {running && p.onCancel ? (
            <button type="button" onClick={() => act(p.onCancel!)}>
              <X size={19} /> Cancel analysis
            </button>
          ) : (
            p.onAnalyze && (
              <button type="button" onClick={() => act(p.onAnalyze!)}>
                <Play size={19} /> Analyze game
              </button>
            )
          )}
        </div>
      )}
    </dialog>
  );
}
