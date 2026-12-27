import { useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Clock, Crown, X } from 'lucide-react';
import type { LichessColorPreference, LichessSeekPoolPreset } from './lichess';
import type { LichessAccountControl } from './LichessAccountUI';
import { Piece } from '@/shared/board/Piece';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import {
  CLASSICAL_POOLS,
  FEATURED_POOLS,
  OnlineFriendSetup,
  OnlineIncomingBanners,
  OnlinePoolNote,
  OnlineSignedOutCard,
  RAPID_POOLS,
  type LichessGameControl,
} from './playOnlineShared';
import '@/shared/styles/mobile-guided.css';
import '@/shared/styles/play-workspace.css';
import './lichess-online.css';

export interface OnlineSeekConfig {
  pool: LichessSeekPoolPreset;
  rated: boolean;
  colorPref: LichessColorPreference;
  subView: 'seek' | 'friend';
}

export function MobilePlayOnlineSetup({
  account,
  game,
  config,
  onConfigChange,
  theme,
  onEnterLive,
  onPlayBots,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  config: OnlineSeekConfig;
  onConfigChange: (next: OnlineSeekConfig) => void;
  theme: 'dark' | 'light';
  onEnterLive: () => void;
  onPlayBots: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const subView = config.subView;
  const setSubView = (next: 'seek' | 'friend') =>
    onConfigChange({ ...config, subView: next });
  const pickerRef = useRef<HTMLDialogElement>(null);
  const { requestClose: closePicker } = useDialogMotion(
    pickerRef,
    pickerOpen,
    () => setPickerOpen(false),
  );

  if (account.status !== 'signed_in' || !account.profile) {
    return (
      <div className="mobile-play-online-setup">
        <OnlineSignedOutCard
          account={account}
          cardClass="mobile-online-card"
          ctaClass="review-game mobile-online-cta"
          onPlayBots={onPlayBots}
        />
      </div>
    );
  }

  const effectiveSide = config.rated ? 'random' : config.colorPref;
  const sideText =
    effectiveSide === 'random'
      ? 'Random'
      : effectiveSide === 'white'
        ? 'White'
        : 'Black';

  return (
    <div className="mobile-play-online-setup">
      {game.error && (
        <p className="lichess-inline-error" role="alert">
          {game.error}
        </p>
      )}

      <OnlineIncomingBanners
        account={account}
        game={game}
        onEnterLive={onEnterLive}
      />

      {subView === 'seek' ? (
        <div className="play-online-setup mobile-online-seek">
          <div className="mobile-online-hero" aria-hidden="true">
            <Piece color="w" type="n" />
          </div>

          <button
            type="button"
            className="play-online-tc-trigger mobile-online-tc-btn"
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen(true)}
          >
            <span className="play-online-tc-trigger-left">
              <Clock size={18} aria-hidden="true" />
              <span className="mobile-online-tc-copy">
                <strong>{config.pool.label}</strong>
                <small>
                  {config.rated ? 'Rated' : 'Casual'} · {sideText}
                </small>
              </span>
            </span>
            <ChevronDown size={18} aria-hidden="true" />
          </button>

          <div
            className="play-online-quick-row"
            role="group"
            aria-label="Quick time controls"
          >
            {FEATURED_POOLS.map((pool) => (
              <button
                key={pool.id}
                type="button"
                className={`play-pill${config.pool.id === pool.id ? ' selected' : ''}`}
                aria-pressed={config.pool.id === pool.id}
                onClick={() => onConfigChange({ ...config, pool })}
              >
                {pool.id}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="review-game mobile-online-cta"
            onClick={() => {
              void game.startSeek({
                time: config.pool.timeMinutes,
                increment: config.pool.incrementSeconds,
                rated: config.rated,
                color: config.rated ? 'random' : config.colorPref,
              });
              onEnterLive();
            }}
          >
            <span>Start Game</span>
          </button>

          <button
            type="button"
            className="mobile-mode-card mobile-online-friend-btn"
            onClick={() => setSubView('friend')}
          >
            <span className="mobile-mode-copy">
              <strong>Play a Friend</strong>
              <small>Create a Blitz or Rapid challenge link</small>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="mobile-mode-card mobile-online-friend-btn mobile-online-bots-shortcut"
            onClick={onPlayBots}
          >
            <span className="mobile-mode-copy">
              <strong>Play Bots</strong>
              <small>Practice offline at your own pace</small>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>

          <OnlinePoolNote />
        </div>
      ) : (
        <div className="mobile-online-friend-enter">
          <OnlineFriendSetup
            variant="mobile"
            game={game}
            onBackToSeek={() => setSubView('seek')}
            onEnterLive={onEnterLive}
          />
        </div>
      )}

      <dialog
        ref={pickerRef}
        className={`mobile-sheet play-options-sheet mobile-online-time-sheet ${theme}`}
        aria-labelledby="mobile-choose-time-title"
        onCancel={(event) => {
          event.preventDefault();
          closePicker();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closePicker();
        }}
      >
        <div className="mobile-sheet-handle" aria-hidden="true" />
        <div className="mobile-sheet-header">
          <h2 id="mobile-choose-time-title">Choose Time</h2>
          <button
            type="button"
            className="mobile-sheet-close"
            aria-label="Close time picker"
            onClick={() => closePicker()}
          >
            <X size={20} />
          </button>
        </div>

        <div className="mobile-online-sheet-body">
          <div className="play-online-pool-group">
            <span className="play-online-pool-label">
              <Clock
                size={13}
                className="play-online-cat-icon is-rapid"
                aria-hidden="true"
              />
              <span>Rapid</span>
            </span>
            <div className="play-online-pool-grid">
              {RAPID_POOLS.map((pool) => (
                <button
                  key={pool.id}
                  type="button"
                  className={`play-pill${config.pool.id === pool.id ? ' selected' : ''}`}
                  aria-pressed={config.pool.id === pool.id}
                  onClick={() => onConfigChange({ ...config, pool })}
                >
                  {pool.id}
                </button>
              ))}
            </div>
          </div>

          <div className="play-online-pool-group">
            <span className="play-online-pool-label">
              <Crown
                size={13}
                className="play-online-cat-icon is-classical"
                aria-hidden="true"
              />
              <span>Classical</span>
            </span>
            <div className="play-online-pool-grid">
              {CLASSICAL_POOLS.map((pool) => (
                <button
                  key={pool.id}
                  type="button"
                  className={`play-pill${config.pool.id === pool.id ? ' selected' : ''}`}
                  aria-pressed={config.pool.id === pool.id}
                  onClick={() => onConfigChange({ ...config, pool })}
                >
                  {pool.id}
                </button>
              ))}
            </div>
          </div>

          <div className="play-online-pool-group">
            <span className="play-online-pool-label">Match type</span>
            <div className="play-pill-grid play-mode-grid">
              <button
                type="button"
                className={`play-pill${config.rated ? ' selected' : ''}`}
                aria-pressed={config.rated}
                onClick={() => onConfigChange({ ...config, rated: true })}
              >
                Rated
              </button>
              <button
                type="button"
                className={`play-pill${!config.rated ? ' selected' : ''}`}
                aria-pressed={!config.rated}
                onClick={() => onConfigChange({ ...config, rated: false })}
              >
                Casual
              </button>
            </div>
          </div>

          <div className="play-online-pool-group">
            <span className="play-online-pool-label">
              {config.rated ? 'Side (random for rated)' : 'Side'}
            </span>
            <div className="play-pill-grid play-side-grid">
              {(
                [
                  ['random', 'Random'],
                  ['white', 'White'],
                  ['black', 'Black'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  disabled={config.rated && value !== 'random'}
                  className={`play-pill play-side-pill${effectiveSide === value ? ' selected' : ''}`}
                  aria-pressed={effectiveSide === value}
                  onClick={() =>
                    onConfigChange({ ...config, colorPref: value })
                  }
                >
                  {value === 'random' ? (
                    <span className="play-random-swatch" aria-hidden="true" />
                  ) : (
                    <span className="play-side-piece" aria-hidden="true">
                      <Piece color={value === 'white' ? 'w' : 'b'} type="k" />
                    </span>
                  )}
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="review-game play-start-btn"
            onClick={() => closePicker()}
          >
            Done
          </button>
        </div>
      </dialog>
    </div>
  );
}
