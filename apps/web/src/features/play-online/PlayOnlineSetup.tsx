import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-react';
import type { LichessColorPreference, LichessSeekPoolPreset } from './lichess';
import type { LichessAccountControl } from './LichessAccountUI';
import { onlineEntry } from './onlineEntry';
import { Piece } from '@/shared/board/Piece';
import { HandshakeFriendIcon, RatingCategoryIcon } from '@/shared/icons';
import {
  CLASSICAL_POOLS,
  FEATURED_POOLS,
  OnlineFriendSetup,
  OnlineIncomingBanners,
  OnlinePoolNote,
  OnlineSignedOutCard,
  RAPID_POOLS,
  useCopyLink,
  type LichessGameControl,
} from './playOnlineShared';

export function PlayOnlineSetup({
  account,
  game,
  subView,
  onSubViewChange,
  selectedPool,
  onSelectPool,
  rated,
  onRatedChange,
  colorPref,
  onColorPref,
  onPlayBots,
}: {
  account: LichessAccountControl;
  game: LichessGameControl;
  subView: 'seek' | 'friend';
  onSubViewChange: (view: 'seek' | 'friend') => void;
  selectedPool: LichessSeekPoolPreset;
  onSelectPool: (pool: LichessSeekPoolPreset) => void;
  rated: boolean;
  onRatedChange: (next: boolean) => void;
  colorPref: LichessColorPreference;
  onColorPref: (color: LichessColorPreference) => void;
  onPlayBots?: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const { copiedUrl, copyLink } = useCopyLink(game.status === 'challenging');
  const effectiveSide = rated ? 'random' : colorPref;

  if (onlineEntry(account.status, !!account.profile).gate) {
    return (
      <div className="desktop-play-card-body">
        <OnlineSignedOutCard
          account={account}
          ctaClass="desktop-primary is-xl play-online-connect-cta"
          onPlayBots={onPlayBots}
        />
      </div>
    );
  }

  if (game.status === 'seeking') {
    return (
      <div className="desktop-play-card-body">
        <div className="play-online-waiting-card" role="status">
          <h2>Searching for opponent…</h2>
          <p>
            {selectedPool.label} · {rated ? 'Rated' : 'Casual'} ·{' '}
            {effectiveSide === 'random'
              ? 'Random side'
              : effectiveSide === 'white'
                ? 'White'
                : 'Black'}
          </p>
          <button
            type="button"
            className="desktop-secondary play-online-cancel-btn"
            onClick={game.cancelSeek}
          >
            Cancel Search
          </button>
        </div>
      </div>
    );
  }

  if (game.status === 'challenging') {
    const challengeUrl = game.openChallenge?.url;
    return (
      <div className="desktop-play-card-body">
        <div className="play-online-waiting-card" role="status">
          <h2>
            {challengeUrl
              ? 'Challenge Link Ready'
              : `Challenging ${game.outgoingChallenge?.destUser?.name ?? 'friend'}…`}
          </h2>
          <p>
            {challengeUrl
              ? 'Share this Lichess link with a friend. The game starts automatically when they join.'
              : 'Waiting for your opponent to accept on Lichess.'}
          </p>
          {challengeUrl && (
            <div className="play-online-link-box">
              <code title={challengeUrl}>{challengeUrl}</code>
              <button type="button" onClick={() => void copyLink(challengeUrl)}>
                {copiedUrl === challengeUrl ? (
                  <>
                    <Check size={14} aria-hidden="true" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} aria-hidden="true" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          )}
          <button
            type="button"
            className="desktop-secondary play-online-cancel-btn"
            onClick={() => void game.cancelOutgoingChallenge()}
          >
            Cancel Challenge
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="desktop-play-card-body">
      {game.error && (
        <p className="lichess-inline-error" role="alert">
          {game.error}
        </p>
      )}

      <OnlineIncomingBanners account={account} game={game} />

      {subView === 'seek' ? (
        <div className="play-online-setup">
          <button
            type="button"
            className="play-online-tc-trigger"
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen((open) => !open)}
          >
            <span
              className="play-online-tc-trigger-spacer"
              aria-hidden="true"
            />
            <span className="play-online-tc-trigger-left">
              <RatingCategoryIcon
                kind={
                  selectedPool.speed === 'classical' ? 'classical' : 'rapid'
                }
                size={20}
              />
              <span>
                {selectedPool.label} · {rated ? 'Rated' : 'Casual'}
              </span>
            </span>
            <span className="play-online-tc-chevron" aria-hidden="true">
              {pickerOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </span>
          </button>

          {!pickerOpen && (
            <div
              className="play-online-quick-row"
              role="group"
              aria-label="Quick time controls"
            >
              {FEATURED_POOLS.map((pool) => (
                <button
                  key={pool.id}
                  type="button"
                  className={`play-pill${selectedPool.id === pool.id ? ' selected' : ''}`}
                  aria-pressed={selectedPool.id === pool.id}
                  onClick={() => onSelectPool(pool)}
                >
                  {pool.id}
                </button>
              ))}
            </div>
          )}

          {pickerOpen && (
            <div className="play-online-picker-drawer">
              <div className="play-online-pool-group">
                <span className="play-online-pool-label">
                  <RatingCategoryIcon kind="rapid" size={16} />
                  <span>Rapid</span>
                </span>
                <div className="play-online-pool-grid">
                  {RAPID_POOLS.map((pool) => (
                    <button
                      key={pool.id}
                      type="button"
                      className={`play-pill${selectedPool.id === pool.id ? ' selected' : ''}`}
                      aria-pressed={selectedPool.id === pool.id}
                      onClick={() => onSelectPool(pool)}
                    >
                      {pool.id}
                    </button>
                  ))}
                </div>
              </div>

              <div className="play-online-pool-group">
                <span className="play-online-pool-label">
                  <RatingCategoryIcon kind="classical" size={16} />
                  <span>Classical</span>
                </span>
                <div className="play-online-pool-grid">
                  {CLASSICAL_POOLS.map((pool) => (
                    <button
                      key={pool.id}
                      type="button"
                      className={`play-pill${selectedPool.id === pool.id ? ' selected' : ''}`}
                      aria-pressed={selectedPool.id === pool.id}
                      onClick={() => onSelectPool(pool)}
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
                    className={`play-pill${rated ? ' selected' : ''}`}
                    aria-pressed={rated}
                    onClick={() => onRatedChange(true)}
                  >
                    Rated
                  </button>
                  <button
                    type="button"
                    className={`play-pill${!rated ? ' selected' : ''}`}
                    aria-pressed={!rated}
                    onClick={() => onRatedChange(false)}
                  >
                    Casual
                  </button>
                </div>
              </div>

              <div className="play-online-pool-group">
                <span className="play-online-pool-label">
                  {rated ? 'Side (random for rated)' : 'Side'}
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
                      disabled={rated && value !== 'random'}
                      className={`play-pill play-side-pill${effectiveSide === value ? ' selected' : ''}`}
                      aria-pressed={effectiveSide === value}
                      onClick={() => onColorPref(value)}
                    >
                      {value === 'random' ? (
                        <span
                          className="play-random-swatch"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="play-side-piece" aria-hidden="true">
                          <Piece
                            color={value === 'white' ? 'w' : 'b'}
                            type="k"
                          />
                        </span>
                      )}
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            className="desktop-primary is-xl play-online-start-btn"
            onClick={() =>
              void game.startSeek({
                time: selectedPool.timeMinutes,
                increment: selectedPool.incrementSeconds,
                rated,
                color: rated ? 'random' : colorPref,
              })
            }
          >
            <span>Start Game</span>
          </button>

          <button
            type="button"
            className="play-online-secondary-btn"
            onClick={() => onSubViewChange('friend')}
          >
            <HandshakeFriendIcon size={20} />
            <span>Play a Friend</span>
          </button>

          <OnlinePoolNote />
        </div>
      ) : (
        <OnlineFriendSetup
          variant="desktop"
          game={game}
          onBackToSeek={() => onSubViewChange('seek')}
        />
      )}
    </div>
  );
}
