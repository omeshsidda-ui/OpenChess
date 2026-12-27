import { BoardSoundsButton } from '@/shared/board/BoardSoundsButton';
import { useCoachPreferences } from '@/shared/coach/Coach';
import {
  setVisualLayers,
  useVisualLayers,
} from '@/shared/coach/VisualCoaching';
import { useSyncExternalStore, useRef } from 'react';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import {
  ArrowUpDown,
  ChevronsUpDown,
  Compass,
  Play,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import type { ReviewWorkspaceProps } from './ReviewWorkspace';
import { useResolvedReviewWorkspace } from './ReviewWorkspaceContext';
import {
  REVIEW_STRENGTH_OPTIONS,
  normalizeReviewStrength,
  readReviewStrength,
  subscribeReviewStrength,
  writeReviewStrength,
} from '@/shared/lib/reviewStrength';
import {
  arrowsModeToLayers,
  layersToArrowsMode,
  useReviewPreferences,
  type ArrowsMode,
  type EvalBarLocation,
  type ReviewSide,
} from './reviewPreferences';
import { getMoveLabelMeta, renderMoveLabelIcon } from './moveLabels';
import { SkillsPanel, SkillMarker } from './Skills';
import '@/shared/styles/mobile-sheet.css';

export type MobileSheetProps = Partial<ReviewWorkspaceProps> & {
  kind: 'moves' | 'more' | 'skills';
  desktop?: boolean;
  onFlip?: () => void;
  onClose: () => void;
};

const ARROWS_OPTIONS: readonly { value: ArrowsMode; label: string }[] = [
  { value: 'both', label: "Coach's Arrows + Best Move" },
  { value: 'best', label: 'Best Move Only' },
  { value: 'coach', label: "Coach's Arrows Only" },
  { value: 'off', label: 'Off' },
];

const REVIEW_SIDE_OPTIONS: readonly { value: ReviewSide; label: string }[] = [
  { value: 'both', label: 'Both' },
  { value: 'w', label: 'White' },
  { value: 'b', label: 'Black' },
];

const EVAL_BAR_OPTIONS: readonly { value: EvalBarLocation; label: string }[] = [
  { value: 'top', label: 'Top' },
  { value: 'off', label: 'Off' },
];

export function MobileSheet(props: MobileSheetProps) {
  const ws = useResolvedReviewWorkspace(props);
  const p = { ...props, ...ws };
  const dialog = useRef<HTMLDialogElement>(null);
  const { requestClose } = useDialogMotion(dialog, true, p.onClose);
  const {
    prefs: coachPrefs,
    change: changeCoach,
    voice,
  } = useCoachPreferences();
  const fallbackLayers = useVisualLayers();
  const activeLayers = p.visuals?.layers ?? fallbackLayers.layers;
  const arrowsMode = layersToArrowsMode(activeLayers);
  const {
    prefs: reviewPrefs,
    setReviewSide,
    setEvalBarLocation,
  } = useReviewPreferences();
  const strength = useSyncExternalStore(
    subscribeReviewStrength,
    readReviewStrength,
    () => 'quick' as const,
  );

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
            <SkillMarker progress={p.skills} id={id} />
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

  const isSettings = p.kind === 'more';

  return (
    <dialog
      ref={dialog}
      className={`mobile-sheet ${p.theme}${p.desktop ? ' desktop-skills' : ''}${isSettings ? ' mobile-sheet-review-settings' : ''}`}
      aria-labelledby="mobile-sheet-title"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div className="mobile-sheet-handle" aria-hidden="true" />
      <div className="mobile-sheet-header">
        <h2 id="mobile-sheet-title">
          {p.kind === 'moves'
            ? 'Moves'
            : p.kind === 'skills'
              ? 'Skills'
              : 'Settings'}
        </h2>
        <button
          type="button"
          className="mobile-sheet-close"
          aria-label="Close"
          onClick={() => requestClose()}
        >
          <X size={22} strokeWidth={2.75} />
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
          <SkillsPanel progress={p.skills} />
        </div>
      ) : (
        <div className="review-settings-body">
          <div className="review-settings-list">
            <label className="review-settings-row">
              <span className="review-settings-label">Voice</span>
              <input
                type="checkbox"
                role="switch"
                className="oc-switch review-settings-switch"
                checked={coachPrefs.voice}
                onChange={(event) =>
                  changeCoach({ voice: event.target.checked })
                }
              />
            </label>
            {coachPrefs.voice && (
              <small className="review-settings-hint" role="status">
                {voice
                  ? `On-device voice · ${voice.name}`
                  : 'No local English voice available. Text only.'}
              </small>
            )}
            <label className="review-settings-row">
              <span className="review-settings-label">Skills</span>
              <input
                type="checkbox"
                role="switch"
                className="oc-switch review-settings-switch"
                checked={p.skills.enabled}
                onChange={p.skills.toggle}
              />
            </label>
            <label className="review-settings-row">
              <span className="review-settings-label">Show Coach Avatar</span>
              <input
                type="checkbox"
                role="switch"
                className="oc-switch review-settings-switch"
                checked={coachPrefs.avatar}
                onChange={(event) =>
                  changeCoach({ avatar: event.target.checked })
                }
              />
            </label>
            <label className="review-settings-row">
              <span className="review-settings-label">Arrows</span>
              <span className="review-settings-select-wrap">
                <select
                  aria-label="Arrows"
                  value={arrowsMode}
                  onChange={(event) =>
                    setVisualLayers(
                      arrowsModeToLayers(event.target.value as ArrowsMode),
                    )
                  }
                >
                  {ARROWS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronsUpDown size={15} aria-hidden="true" />
              </span>
            </label>
            <label className="review-settings-row">
              <span className="review-settings-label">Reviewing as</span>
              <span className="review-settings-select-wrap">
                <select
                  aria-label="Reviewing as"
                  value={reviewPrefs.reviewSide}
                  onChange={(event) =>
                    setReviewSide(event.target.value as ReviewSide)
                  }
                >
                  {REVIEW_SIDE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronsUpDown size={15} aria-hidden="true" />
              </span>
            </label>
            <label className="review-settings-row">
              <span className="review-settings-label">Eval Bar Location</span>
              <span className="review-settings-select-wrap">
                <select
                  aria-label="Eval Bar Location"
                  value={reviewPrefs.evalBarLocation}
                  onChange={(event) =>
                    setEvalBarLocation(event.target.value as EvalBarLocation)
                  }
                >
                  {EVAL_BAR_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronsUpDown size={15} aria-hidden="true" />
              </span>
            </label>
            <div className="review-settings-row">
              <span className="review-settings-label">Chess Engine</span>
              <span className="review-settings-select-wrap">
                <select
                  aria-label="Chess Engine"
                  value="stockfish-19-lite"
                  disabled
                >
                  <option value="stockfish-19-lite">Stockfish</option>
                </select>
              </span>
            </div>
            <label className="review-settings-row">
              <span className="review-settings-label">Strength</span>
              <span className="review-settings-select-wrap">
                <select
                  aria-label="Review strength"
                  value={strength}
                  disabled={running}
                  onChange={(event) =>
                    writeReviewStrength(
                      normalizeReviewStrength(event.target.value),
                    )
                  }
                >
                  {REVIEW_STRENGTH_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronsUpDown size={15} aria-hidden="true" />
              </span>
            </label>
          </div>

          <div className="review-settings-actions mobile-sheet-actions">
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
            <button type="button" onClick={p.onImport}>
              <Upload size={19} /> Import game
            </button>
            {p.boardSounds && (
              <BoardSoundsButton sounds={p.boardSounds} showLabel />
            )}
            <label className="review-settings-row review-settings-subrow">
              <span className="review-settings-label">Coach</span>
              <span className="review-settings-select-wrap">
                <select
                  aria-label="Coach"
                  value={coachPrefs.name}
                  onChange={(event) =>
                    changeCoach({
                      name: event.target.value === 'Pip' ? 'Pip' : 'Leo',
                    })
                  }
                >
                  <option value="Leo">Leo</option>
                  <option value="Pip">Pip</option>
                </select>
                <ChevronsUpDown size={15} aria-hidden="true" />
              </span>
            </label>
            <label className="review-settings-row review-settings-subrow">
              <span className="review-settings-label">Tone</span>
              <span className="review-settings-select-wrap">
                <select
                  aria-label="Tone"
                  value={coachPrefs.tone}
                  onChange={(event) =>
                    changeCoach({
                      tone:
                        event.target.value === 'Encouraging'
                          ? 'Encouraging'
                          : 'Direct',
                    })
                  }
                >
                  <option value="Direct">Direct</option>
                  <option value="Encouraging">Encouraging</option>
                </select>
                <ChevronsUpDown size={15} aria-hidden="true" />
              </span>
            </label>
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
        </div>
      )}
    </dialog>
  );
}
