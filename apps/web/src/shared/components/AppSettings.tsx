import { useRef, useState, type ReactNode } from 'react';
import { useDialogMotion } from './useDialogMotion';
import { Gauge, Moon, Star, Sun, X } from 'lucide-react';
import type { BoardSoundsControl } from '@/shared/board/BoardSoundsButton';
import { Piece } from '@/shared/board/Piece';
import {
  useBoardPreferences,
  type BoardColorTheme,
} from '@/shared/board/boardPreferences';
import { usePremovePreference } from '@/shared/board/premove';
import {
  useHapticsPreference,
  type HapticRequestResult,
} from '@/shared/lib/nativeMotion';
import { useSkillEarningPreference } from '@/shared/lib/skillPreference';
import { CoachSettings } from '@/shared/coach/Coach';
import { LayerOptions, type Visuals } from '@/shared/coach/VisualCoaching';
import { ReviewStrengthSelect } from '@/shared/lib/ReviewStrengthSelect';
import './app-settings.css';

const HAPTIC_STATUS: Record<HapticRequestResult, string> = {
  disabled: '',
  'reduced-motion': 'Your device’s Reduce Motion setting pauses vibration.',
  unavailable: 'Vibration is unavailable in this browser.',
  rejected: 'The browser couldn’t complete the vibration request.',
  requested: '',
};

export function BoardColorPreview() {
  return (
    <div className="oc-board-sample" aria-hidden="true">
      {[...'rnbqkbnrpppppppp'].map((type, i) => (
        <span key={i}>
          <Piece color="b" type={type} />
        </span>
      ))}
    </div>
  );
}

export function GameplaySettingsSection({
  boardSounds,
  theme,
  onThemeChange,
}: {
  boardSounds?: BoardSoundsControl;
  theme?: 'dark' | 'light';
  onThemeChange?: () => void;
}) {
  const premove = usePremovePreference();
  const haptics = useHapticsPreference();
  const [hapticResult, setHapticResult] =
    useState<HapticRequestResult>('disabled');
  return (
    <section className="oc-settings-section" aria-label="Gameplay settings">
      <h3 className="oc-settings-heading">Gameplay</h3>
      <div className="oc-settings-group">
        <label className="oc-settings-row" data-premove-toggle>
          <span>Premoves</span>
          <input
            type="checkbox"
            role="switch"
            className="oc-switch"
            checked={premove.enabled}
            onChange={premove.toggle}
          />
        </label>
        {boardSounds && (
          <label className="oc-settings-row" data-board-sounds-toggle>
            <span>Board sounds</span>
            <input
              type="checkbox"
              role="switch"
              className="oc-switch"
              checked={boardSounds.enabled}
              onChange={boardSounds.toggle}
            />
          </label>
        )}
        <label className="oc-settings-row" data-haptics-toggle>
          <span>Haptic feedback</span>
          <input
            type="checkbox"
            role="switch"
            className="oc-switch"
            checked={haptics.enabled}
            onChange={() => setHapticResult(haptics.toggle())}
          />
        </label>
        <small className="oc-settings-status" role="status">
          {haptics.enabled ? HAPTIC_STATUS[hapticResult] : ''}
        </small>
        {theme && onThemeChange && (
          <label className="oc-settings-row">
            <span className="oc-settings-label-icon">
              {theme === 'dark' ? (
                <Moon size={16} aria-hidden="true" />
              ) : (
                <Sun size={16} aria-hidden="true" />
              )}
              <span>Dark mode</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              className="oc-switch"
              checked={theme === 'dark'}
              onChange={onThemeChange}
            />
          </label>
        )}
      </div>
    </section>
  );
}

const BOARD_FLAGS = [
  ['coordinates', 'Show coordinates'],
  ['motion', 'Move animation'],
  ['highlight', 'Highlight last move'],
  ['hints', 'Show legal moves'],
] as const;

export function BoardSettingsSection({
  showPreview = false,
}: {
  showPreview?: boolean;
}) {
  const { prefs, setBoardColor, setBoardFlag } = useBoardPreferences();
  return (
    <section className="oc-settings-section" aria-label="Board settings">
      <h3 className="oc-settings-heading">Board</h3>
      {showPreview && <BoardColorPreview />}
      <div className="oc-settings-group">
        <label className="oc-settings-row">
          <span>Board color</span>
          <select
            value={prefs.board}
            onChange={(e) => setBoardColor(e.target.value as BoardColorTheme)}
          >
            <option value="green">Green</option>
            <option value="blue">Blue</option>
            <option value="wood">Wood</option>
          </select>
        </label>
        {BOARD_FLAGS.map(([key, label]) => (
          <label className="oc-settings-row" key={key}>
            <span>{label}</span>
            <input
              type="checkbox"
              role="switch"
              className="oc-switch"
              checked={prefs[key]}
              onChange={(e) => setBoardFlag(key, e.target.checked)}
            />
          </label>
        ))}
      </div>
    </section>
  );
}

export function CoachReviewSettingsSection({
  visuals,
  collapsible = false,
}: {
  visuals?: Pick<Visuals, 'layers' | 'toggle'>;
  collapsible?: boolean;
}) {
  const skillEarning = useSkillEarningPreference();
  const content = (
    <div className="oc-settings-group oc-settings-coach-group">
      <ReviewStrengthSelect
        className="oc-settings-row"
        icon={<Gauge size={16} aria-hidden="true" />}
      />
      <label className="oc-settings-row">
        <span className="oc-settings-row-label">
          <Star size={16} aria-hidden="true" />
          Earn skill points
        </span>
        <input
          type="checkbox"
          role="switch"
          className="oc-switch"
          checked={skillEarning.enabled}
          onChange={skillEarning.toggle}
        />
      </label>
      <CoachSettings />
      <LayerOptions visuals={visuals} />
    </div>
  );

  if (collapsible) {
    return (
      <details className="oc-settings-collapsible">
        <summary>Coach &amp; Review</summary>
        {content}
      </details>
    );
  }

  return (
    <section
      className="oc-settings-section"
      aria-label="Coach and Review settings"
    >
      <h3 className="oc-settings-heading">Coach &amp; Review</h3>
      {content}
    </section>
  );
}

export function MobileSettingsSheet({
  open,
  onClose,
  boardSounds,
  theme,
  onThemeChange,
  visuals,
  title = 'Settings',
  extra,
}: {
  open: boolean;
  onClose: () => void;
  boardSounds?: BoardSoundsControl;
  theme?: 'dark' | 'light';
  onThemeChange?: () => void;
  visuals?: Pick<Visuals, 'layers' | 'toggle'>;
  title?: string;
  extra?: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { requestClose } = useDialogMotion(dialogRef, open, onClose);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className={`oc-settings-sheet ${theme ?? ''}`}
      aria-labelledby="oc-settings-sheet-title"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div className="oc-settings-sheet-handle" aria-hidden="true" />
      <div className="oc-settings-sheet-header">
        <h2 id="oc-settings-sheet-title">{title}</h2>
        <button
          type="button"
          className="oc-settings-sheet-close"
          aria-label="Close settings"
          onClick={() => requestClose()}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="oc-settings-sheet-body">
        <GameplaySettingsSection
          boardSounds={boardSounds}
          theme={theme}
          onThemeChange={onThemeChange}
        />
        <BoardSettingsSection showPreview />
        <CoachReviewSettingsSection visuals={visuals} collapsible />
        {extra}
      </div>
    </dialog>
  );
}
