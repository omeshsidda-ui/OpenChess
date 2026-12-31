import { useState } from 'react';
import { Chess } from 'chess.js';
import { ChevronDown, LayoutGrid, RefreshCw, X } from 'lucide-react';
import { Piece } from '@/shared/board/Piece';
import { RatingCategoryIcon, type RatingIconKind } from '@/shared/icons';
import { START_FEN } from '@/shared/board/playGameShared';
import {
  NON_STANDARD_ODDS_PRESETS,
  buildOddsFen,
  getOddsPreset,
  identifyOddsPreset,
  type OddsGiverColor,
  type OddsPresetId,
} from '@/shared/board/oddsPresets';
import {
  flipModes,
  timeGroups,
  timePresets,
  type FlipMode,
} from './passAndPlay';
import type { PassAndPlayControl } from './usePassAndPlay';
import { PassDialog } from './passAndPlayUI';
import './pass-and-play.css';

function timeGroupIconKind(name: string): RatingIconKind {
  if (name === 'Bullet') return 'bullet';
  if (name === 'Blitz') return 'blitz';
  if (name === 'Classical') return 'classical';
  return 'rapid';
}

export function PassAndPlaySetup({
  game,
  variant,
  onEnter,
}: {
  game: PassAndPlayControl;
  variant: 'desktop' | 'mobile';
  onEnter?: () => void;
}) {
  const [settings, setSettings] = useState(() => ({
    ...game.settings,
    white: game.settings.white === 'White' ? '' : game.settings.white,
    black: game.settings.black === 'Black' ? '' : game.settings.black,
  }));
  const initialOdds = identifyOddsPreset(game.settings.fen);
  const [positionMode, setPositionMode] = useState<
    'standard' | 'odds' | 'custom'
  >(() => {
    if (game.settings.fen === START_FEN) return 'standard';
    if (initialOdds && initialOdds.presetId !== 'standard') return 'odds';
    return 'custom';
  });
  const [oddsPresetId, setOddsPresetId] = useState<
    Exclude<OddsPresetId, 'standard'>
  >(() =>
    initialOdds && initialOdds.presetId !== 'standard'
      ? initialOdds.presetId
      : 'queen',
  );
  const [oddsGiver, setOddsGiver] = useState<OddsGiverColor>(
    () => initialOdds?.giverColor ?? 'w',
  );
  const [picker, setPicker] = useState(false);
  const time = timePresets.find(({ id }) => id === settings.timeId);
  const selectedGroup = timeGroups.find((g) =>
    g.presets.some((p) => p.id === settings.timeId),
  );
  const fen =
    positionMode === 'standard'
      ? START_FEN
      : positionMode === 'odds'
        ? buildOddsFen(oddsPresetId, oddsGiver)
        : settings.fen.trim();
  let invalid = false;
  try {
    new Chess(fen);
  } catch {
    invalid = true;
  }

  return (
    <form
      className={`pass-setup pass-setup-${variant}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (game.startGame({ ...settings, fen })) onEnter?.();
      }}
    >
      <div className="pass-fields">
        <button
          type="button"
          className="pass-select"
          aria-haspopup="dialog"
          onClick={() => setPicker(true)}
        >
          <RatingCategoryIcon
            kind={timeGroupIconKind(selectedGroup?.name ?? 'Rapid')}
            size={20}
          />
          <span>Time Control</span>
          <strong>{time?.label}</strong>
          <ChevronDown size={17} aria-hidden="true" />
        </button>

        <label className="pass-row-select">
          <LayoutGrid size={19} aria-hidden="true" />
          <span className="pass-row-label">Starting Position</span>
          <select
            aria-label="Starting Position"
            value={positionMode}
            onChange={(event) => {
              const nextMode = event.target.value as
                'standard' | 'odds' | 'custom';
              setPositionMode(nextMode);
              if (nextMode === 'odds') {
                setSettings((prev) => ({
                  ...prev,
                  fen: buildOddsFen(oddsPresetId, oddsGiver),
                }));
              }
            }}
          >
            <option value="standard">Standard</option>
            <option value="odds">Odds / Handicap</option>
            <option value="custom">Custom FEN</option>
          </select>
          <ChevronDown size={17} aria-hidden="true" />
        </label>

        {positionMode === 'odds' && (
          <div
            className="pass-odds-panel"
            role="group"
            aria-label="Odds preset"
          >
            <div className="pass-odds-grid">
              {NON_STANDARD_ODDS_PRESETS.map((preset) => {
                const id = preset.id as Exclude<OddsPresetId, 'standard'>;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`pass-odds-pill${oddsPresetId === id ? ' selected' : ''}`}
                    aria-pressed={oddsPresetId === id}
                    onClick={() => {
                      setOddsPresetId(id);
                      setSettings((prev) => ({
                        ...prev,
                        fen: buildOddsFen(id, oddsGiver),
                      }));
                    }}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>
            <div
              className="pass-odds-side-grid"
              role="group"
              aria-label="Who gives odds"
            >
              {(
                [
                  ['w', 'White gives odds'],
                  ['b', 'Black gives odds'],
                ] as const
              ).map(([side, label]) => (
                <button
                  key={side}
                  type="button"
                  className={`pass-odds-pill${oddsGiver === side ? ' selected' : ''}`}
                  aria-pressed={oddsGiver === side}
                  onClick={() => {
                    setOddsGiver(side);
                    setSettings((prev) => ({
                      ...prev,
                      fen: buildOddsFen(oddsPresetId, side),
                    }));
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="pass-odds-note">
              {oddsGiver === 'w' ? 'White' : 'Black'} starts without a{' '}
              {getOddsPreset(oddsPresetId).pieceName}.
            </p>
          </div>
        )}

        {positionMode === 'custom' && (
          <label className="pass-fen-field">
            FEN
            <input
              value={settings.fen}
              onChange={(event) =>
                setSettings({ ...settings, fen: event.target.value })
              }
              aria-invalid={invalid}
              aria-describedby={invalid ? 'pass-fen-error' : undefined}
              spellCheck={false}
            />
            {invalid && (
              <small id="pass-fen-error" role="status">
                Enter a valid starting FEN.
              </small>
            )}
          </label>
        )}

        <label className="pass-row-select">
          <RefreshCw size={19} aria-hidden="true" />
          <span className="pass-row-label">Flip Mode</span>
          <select
            aria-label="Flip Mode"
            value={settings.flipMode}
            onChange={(event) =>
              setSettings({
                ...settings,
                flipMode: event.target.value as FlipMode,
              })
            }
          >
            {Object.entries(flipModes).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <ChevronDown size={17} aria-hidden="true" />
        </label>

        <div className="pass-player-cards">
          {(['white', 'black'] as const).map((side) => {
            const label = side === 'white' ? 'White' : 'Black';
            const color = side === 'white' ? 'w' : 'b';
            return (
              <label className="pass-player-card" key={side}>
                <span
                  className={`pass-card-avatar side-${color}`}
                  aria-hidden="true"
                >
                  <Piece color={color} type="k" />
                </span>
                <span className="pass-card-label">{label}</span>
                <input
                  aria-label={label}
                  maxLength={24}
                  value={settings[side]}
                  placeholder={label}
                  onChange={(event) =>
                    setSettings({ ...settings, [side]: event.target.value })
                  }
                />
              </label>
            );
          })}
        </div>

        <label className="pass-switch">
          Allow hints
          <input
            type="checkbox"
            role="switch"
            checked={settings.hints}
            onChange={(event) =>
              setSettings({ ...settings, hints: event.target.checked })
            }
          />
        </label>
      </div>
      <div className="pass-start">
        {game.canContinue && (
          <button
            type="button"
            className="pass-secondary"
            onClick={() => {
              if (game.resumePlay()) onEnter?.();
            }}
          >
            Continue Game
          </button>
        )}
        <button type="submit" className="pass-primary" disabled={invalid}>
          Start Game
        </button>
      </div>
      {picker && (
        <PassDialog
          title="Time Control"
          onClose={() => setPicker(false)}
          className="pass-time"
        >
          <button
            type="button"
            className="pass-close"
            aria-label="Close Time Control"
            onClick={() => setPicker(false)}
          >
            <X size={20} />
          </button>
          {timeGroups.map(({ name, presets }) => (
            <section key={name} aria-label={name}>
              {name !== 'No Timer' && (
                <h3>
                  <RatingCategoryIcon
                    kind={timeGroupIconKind(name)}
                    size={18}
                  />
                  <span>{name}</span>
                </h3>
              )}
              <div className="pass-time-grid">
                {presets.map((preset) => (
                  <button
                    type="button"
                    key={preset.id}
                    className="pass-secondary"
                    aria-pressed={preset.id === settings.timeId}
                    onClick={() => {
                      setSettings({ ...settings, timeId: preset.id });
                      setPicker(false);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </PassDialog>
      )}
    </form>
  );
}
