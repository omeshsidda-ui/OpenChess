import { useState } from 'react';
import { Chess } from 'chess.js';
import { ChevronDown, Clock, LayoutGrid, RefreshCw, X } from 'lucide-react';
import { Piece } from '@/shared/board/Piece';
import { START_FEN } from '@/shared/board/playGameShared';
import {
  flipModes,
  timeGroups,
  timePresets,
  type FlipMode,
} from './passAndPlay';
import type { PassAndPlayControl } from './usePassAndPlay';
import { PassDialog } from './passAndPlayUI';
import './pass-and-play.css';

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
  const [custom, setCustom] = useState(settings.fen !== START_FEN);
  const [picker, setPicker] = useState(false);
  const time = timePresets.find(({ id }) => id === settings.timeId);
  const fen = custom ? settings.fen.trim() : START_FEN;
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
          <Clock size={19} aria-hidden="true" />
          <span>Time Control</span>
          <strong>{time?.label}</strong>
          <ChevronDown size={17} aria-hidden="true" />
        </button>

        <label className={variant === 'mobile' ? 'pass-row-select' : undefined}>
          {variant === 'mobile' ? (
            <>
              <LayoutGrid size={19} aria-hidden="true" />
              <span className="pass-row-label">Starting Position</span>
            </>
          ) : (
            'Starting Position'
          )}
          <select
            aria-label="Starting Position"
            value={custom ? 'custom' : 'standard'}
            onChange={(event) => setCustom(event.target.value === 'custom')}
          >
            <option value="standard">Standard</option>
            <option value="custom">Custom FEN</option>
          </select>
          {variant === 'mobile' && <ChevronDown size={17} aria-hidden="true" />}
        </label>

        {custom && (
          <label
            className={variant === 'mobile' ? 'pass-fen-field' : undefined}
          >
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

        <label className={variant === 'mobile' ? 'pass-row-select' : undefined}>
          {variant === 'mobile' ? (
            <>
              <RefreshCw size={19} aria-hidden="true" />
              <span className="pass-row-label">Flip Mode</span>
            </>
          ) : (
            'Flip Mode'
          )}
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
          {variant === 'mobile' && <ChevronDown size={17} aria-hidden="true" />}
        </label>

        {variant === 'mobile' ? (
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
        ) : (
          <div className="pass-names">
            {(['white', 'black'] as const).map((side) => {
              const label = side === 'white' ? 'White' : 'Black';
              return (
                <label key={side}>
                  {label}
                  <input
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
        )}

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
              {name !== 'No Timer' && <h3>{name}</h3>}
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
