import { useRef, useState } from 'react';
import {
  ChevronRight,
  Copy,
  Ellipsis,
  Play,
  Share2,
  Star,
  Trash2,
} from 'lucide-react';
import { BotAvatar } from '@/shared/icons/bots/BotAvatar';
import { BOT_PRESETS } from '@/features/bots/bots';
import { encodeShare, type ImportedGame, type Provider } from '@/shared/data';
import { ConfirmActionDialog } from '@/shared/components/ConfirmActionDialog';
import { useDialogMotion } from '@/shared/components/useDialogMotion';
import {
  BlitzBoltIcon,
  BotMonitorIcon,
  BulletIcon,
  ClassicalCrownIcon,
  DailySunIcon,
  PassAndPlayPhoneIcon,
  PlayerAvatar,
  RapidStopwatchIcon,
} from '@/shared/icons';
import type { RecentGames } from './useRecentGames';
import { SavedGameAccuracy } from './gameLibraryShared';
import type { UnifiedGameItem } from './unifiedGames';
import homeHistoryStyles from './MobileHomeHistory.module.css';

const BOT_ID_BY_NAME = new Map(
  BOT_PRESETS.map((b) => [b.name.toLowerCase(), b.id]),
);

const PROVIDER_NAMES: Record<Provider, string> = {
  'chess.com': 'Chess.com',
  lichess: 'Lichess',
};

export function FeedFilterBar({
  recent,
  activeFilter,
  onFilterChange,
}: {
  recent?: RecentGames;
  activeFilter: string;
  onFilterChange?: (next: string) => void;
}) {
  if (!recent || !recent.feeds.length) return null;
  const { feeds, messages } = recent;
  const providers: readonly Provider[] = ['lichess', 'chess.com'];
  return (
    <div className="unified-feed-meta">
      {feeds.length >= 2 && onFilterChange && (
        <div
          className="recent-tabs"
          role="group"
          aria-label="Filter by account"
        >
          {(['all', 'chess.com', 'lichess'] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={activeFilter === key}
              onClick={() => onFilterChange(key)}
            >
              {key === 'all' ? 'All' : PROVIDER_NAMES[key]}
            </button>
          ))}
        </div>
      )}
      {providers.map((source) => {
        const hasFeed = feeds.some((f) => f.source === source);
        const msg = messages[source];
        if (!hasFeed || !msg) return null;
        return (
          <p
            key={source}
            role="status"
            className={
              msg === 'Refreshing…'
                ? 'unified-feed-status is-refreshing'
                : 'unified-feed-status'
            }
          >
            {PROVIDER_NAMES[source]} · {msg}
          </p>
        );
      })}
      {feeds.some((f) => f.source === 'chess.com') && (
        <small className="unified-feed-note">
          Chess.com games may appear late. Paste a PGN to review immediately.
        </small>
      )}
    </div>
  );
}

export function UnifiedGameList({
  items,
  variant,
  compactHome = false,
  focusedGameId,
  showOptions = false,
  onOpen,
  onMobileOptions,
  onDelete,
}: {
  items: readonly UnifiedGameItem[];
  variant: 'mobile' | 'desktop';
  compactHome?: boolean;
  focusedGameId?: string;
  showOptions?: boolean;
  onOpen: (game: ImportedGame) => void;
  onMobileOptions?: (game: ImportedGame, isSaved: boolean) => void;
  onDelete?: (id: string) => Promise<void>;
}) {
  const [menuItem, setMenuItem] = useState<UnifiedGameItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ImportedGame | null>(null);
  const [statusNote, setStatusNote] = useState('');
  const menuDialogRef = useRef<HTMLDialogElement>(null);
  const { requestClose: requestCloseMenu } = useDialogMotion(
    menuDialogRef,
    Boolean(menuItem),
    () => setMenuItem(null),
    160,
  );

  async function copyValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setStatusNote(`${label} copied.`);
    } catch {
      setStatusNote(`Could not copy ${label.toLowerCase()}.`);
    }
  }

  if (variant === 'mobile' && compactHome) {
    return (
      <div
        className={`oc-game-group oc-unified-mobile-list ${homeHistoryStyles.list}`}
        role="region"
        aria-label="Games"
      >
        {items.map((item) => {
          const isBot = item.source === 'bot';
          const botId =
            isBot && item.opponent
              ? BOT_ID_BY_NAME.get(item.opponent.toLowerCase())
              : undefined;
          const SpeedIcon =
            item.speedBucket === 'bot'
              ? BotMonitorIcon
              : item.speedBucket === 'pass-and-play'
                ? PassAndPlayPhoneIcon
                : item.speedBucket === 'bullet'
                  ? BulletIcon
                  : item.speedBucket === 'blitz'
                    ? BlitzBoltIcon
                    : item.speedBucket === 'classical'
                      ? ClassicalCrownIcon
                      : item.speedBucket === 'daily'
                        ? DailySunIcon
                        : RapidStopwatchIcon;
          const speedClass = isBot
            ? homeHistoryStyles.speedBot
            : item.isFast
              ? homeHistoryStyles.speedFast
              : homeHistoryStyles.speedRapid;
          const compactMeta = [item.compactTimeControl, item.shortDateLabel]
            .filter(Boolean)
            .join(' · ');
          const outcomeSymbol =
            item.outcomeTone === 'win'
              ? '+'
              : item.outcomeTone === 'loss'
                ? '−'
                : item.outcomeTone === 'draw'
                  ? '='
                  : '•';
          const outcomeClass =
            item.outcomeTone === 'win'
              ? homeHistoryStyles.outcomeWin
              : item.outcomeTone === 'loss'
                ? homeHistoryStyles.outcomeLoss
                : item.outcomeTone === 'draw'
                  ? homeHistoryStyles.outcomeDraw
                  : homeHistoryStyles.outcomeNeutral;

          return (
            <div
              className={`game-line oc-unified-mobile-row ${homeHistoryStyles.row}`}
              key={item.key}
            >
              <button
                type="button"
                className={homeHistoryStyles.rowBtn}
                autoFocus={item.game.id === focusedGameId}
                onClick={() => onOpen(item.game)}
              >
                <span
                  className={`${homeHistoryStyles.speedIcon} ${speedClass}`}
                  aria-hidden="true"
                >
                  <SpeedIcon size={21} />
                </span>
                <span className={homeHistoryStyles.avatar} aria-hidden="true">
                  {botId ? (
                    <BotAvatar
                      botId={botId}
                      className={homeHistoryStyles.avatarBot}
                    />
                  ) : (
                    <PlayerAvatar size={34} radius={6} />
                  )}
                </span>
                <span className={homeHistoryStyles.copy}>
                  {item.opponent ? (
                    <>
                      <span className={homeHistoryStyles.nameLine}>
                        <strong>
                          {item.opponent}
                          {item.opponentRating
                            ? ` (${item.opponentRating})`
                            : ''}
                        </strong>
                      </span>
                      {compactMeta && (
                        <small className={homeHistoryStyles.meta}>
                          {compactMeta}
                        </small>
                      )}
                    </>
                  ) : (
                    <>
                      <span className={homeHistoryStyles.nameLine}>
                        <strong>
                          {item.game.white} vs {item.game.black}
                        </strong>
                      </span>
                      {compactMeta && (
                        <small className={homeHistoryStyles.meta}>
                          {compactMeta}
                        </small>
                      )}
                    </>
                  )}
                </span>
                <span
                  className={`${homeHistoryStyles.outcomeBox} ${outcomeClass}`}
                  data-result={item.outcomeLabel}
                >
                  <span aria-hidden="true">{outcomeSymbol}</span>
                  <span className={homeHistoryStyles.srOnly}>
                    {item.outcomeLabel}
                  </span>
                </span>
                <span className={homeHistoryStyles.rightSlot}>
                  {item.compactAccuracy != null ? (
                    <span className={homeHistoryStyles.accuracyBadge}>
                      {item.compactAccuracy.toFixed(1)}%
                    </span>
                  ) : (
                    <span
                      className={homeHistoryStyles.reviewAction}
                      aria-hidden="true"
                    >
                      <Star size={17} fill="currentColor" strokeWidth={1.6} />
                    </span>
                  )}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  if (variant === 'mobile') {
    return (
      <div
        className="oc-game-group oc-unified-mobile-list"
        role="region"
        aria-label="Games"
      >
        {items.map((item) => {
          const SpeedIcon =
            item.speedBucket === 'bot'
              ? BotMonitorIcon
              : item.speedBucket === 'pass-and-play'
                ? PassAndPlayPhoneIcon
                : item.speedBucket === 'bullet'
                  ? BulletIcon
                  : item.speedBucket === 'blitz'
                    ? BlitzBoltIcon
                    : item.speedBucket === 'classical'
                      ? ClassicalCrownIcon
                      : item.speedBucket === 'daily'
                        ? DailySunIcon
                        : RapidStopwatchIcon;
          const subtitle = [
            item.sourceLabel,
            item.timeControlLabel,
            item.dateLabel,
          ]
            .filter(Boolean)
            .join(' · ');

          return (
            <div className="game-line oc-unified-mobile-row" key={item.key}>
              <button
                type="button"
                autoFocus={item.game.id === focusedGameId}
                onClick={() => onOpen(item.game)}
              >
                <SpeedIcon size={20} aria-hidden="true" />
                {item.opponent ? (
                  <span className="players oc-perspective-players">
                    <strong>
                      vs {item.opponent}
                      {item.opponentRating ? ` (${item.opponentRating})` : ''}
                    </strong>
                    {subtitle && <small>{subtitle}</small>}
                  </span>
                ) : (
                  <span className="players matchup">
                    <strong>
                      {item.game.white}
                      {item.whiteElo ? ` (${item.whiteElo})` : ''}
                    </strong>
                    <strong>
                      {item.game.black}
                      {item.blackElo ? ` (${item.blackElo})` : ''}
                    </strong>
                  </span>
                )}
                {item.selfAccuracy != null ? (
                  <span className="oc-self-accuracy">
                    {item.selfAccuracy.toFixed(1)}%
                  </span>
                ) : (
                  <SavedGameAccuracy accuracy={item.game.accuracy} />
                )}
                <span
                  className={`oc-outcome-pill tone-${item.outcomeTone}`}
                  data-result={item.outcomeLabel}
                >
                  {item.outcomeLabel}
                </span>
                {!showOptions && (
                  <span className="game-chevron" aria-hidden="true">
                    <ChevronRight size={18} aria-hidden="true" />
                  </span>
                )}
              </button>
              {showOptions && onMobileOptions && (
                <button
                  type="button"
                  aria-label={`Options for ${item.game.white} vs ${item.game.black}`}
                  onClick={() => onMobileOptions(item.game, item.isSaved)}
                >
                  <Ellipsis />
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className="oc-game-group desktop-history-group oc-unified-desktop-list"
      role="region"
      aria-label="Games"
    >
      {statusNote && (
        <p className="desktop-history-status" role="status">
          {statusNote}
        </p>
      )}
      <div
        className="desktop-table-head oc-unified-table-head"
        aria-hidden="true"
      >
        <span>Speed</span>
        <span>Players</span>
        <span>Result</span>
        <span>Accuracy</span>
        <span>Date</span>
        <span></span>
      </div>
      {items.map((item) => {
        const SpeedIcon =
          item.speedBucket === 'bot'
            ? BotMonitorIcon
            : item.speedBucket === 'pass-and-play'
              ? PassAndPlayPhoneIcon
              : item.speedBucket === 'bullet'
                ? BulletIcon
                : item.speedBucket === 'blitz'
                  ? BlitzBoltIcon
                  : item.speedBucket === 'classical'
                    ? ClassicalCrownIcon
                    : item.speedBucket === 'daily'
                      ? DailySunIcon
                      : RapidStopwatchIcon;
        return (
          <div className="game-line oc-unified-desktop-row" key={item.key}>
            <button
              type="button"
              autoFocus={item.game.id === focusedGameId}
              onClick={() => onOpen(item.game)}
            >
              <span className="oc-desktop-tc">
                <SpeedIcon size={18} aria-hidden="true" />
                <span>{item.compactTimeControl || item.sourceLabel}</span>
              </span>
              <span className="players matchup">
                <strong
                  className={
                    item.selfColor === 'white' ? 'is-self-player' : undefined
                  }
                >
                  {item.game.white}
                  {item.whiteElo ? ` (${item.whiteElo})` : ''}
                </strong>
                <strong
                  className={
                    item.selfColor === 'black' ? 'is-self-player' : undefined
                  }
                >
                  {item.game.black}
                  {item.blackElo ? ` (${item.blackElo})` : ''}
                </strong>
              </span>
              <span
                className={`oc-outcome-pill tone-${item.outcomeTone}`}
                data-result={item.outcomeLabel}
              >
                {item.outcomeLabel}
              </span>
              <span className="oc-desktop-acc-cell">
                {item.selfAccuracy != null ? (
                  <strong className="oc-self-accuracy">
                    {item.selfAccuracy.toFixed(1)}%
                  </strong>
                ) : item.game.accuracy &&
                  (item.game.accuracy.white != null ||
                    item.game.accuracy.black != null) ? (
                  <SavedGameAccuracy accuracy={item.game.accuracy} />
                ) : (
                  <span className="recent-acc-empty">—</span>
                )}
              </span>
              <span className="oc-desktop-date-cell">
                <small>{item.shortDateLabel || item.sourceLabel}</small>
              </span>
              <span className="desktop-review-pill">
                <Star
                  size={12}
                  fill="currentColor"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                Review
              </span>
            </button>
            {showOptions && (
              <button
                type="button"
                className="desktop-row-options"
                aria-label={`Game options for ${item.game.white} vs ${item.game.black}`}
                onClick={() => {
                  setStatusNote('');
                  setMenuItem(item);
                }}
              >
                <Ellipsis size={17} aria-hidden="true" />
              </button>
            )}
          </div>
        );
      })}
      <dialog
        ref={menuDialogRef}
        className="desktop-history-menu"
        aria-label="Game options"
        onCancel={(event) => {
          event.preventDefault();
          requestCloseMenu();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) requestCloseMenu();
        }}
      >
        {menuItem && (
          <div className="desktop-history-menu-inner">
            <header>
              <strong>
                {menuItem.game.white} vs {menuItem.game.black}
              </strong>
              <button type="button" onClick={() => requestCloseMenu()}>
                Done
              </button>
            </header>
            <button
              type="button"
              onClick={() => {
                const target = menuItem.game;
                setMenuItem(null);
                onOpen(target);
              }}
            >
              <Play size={16} aria-hidden="true" />
              Open review
            </button>
            <button
              type="button"
              onClick={async () => {
                const target = menuItem.game;
                setMenuItem(null);
                try {
                  const url = new URL(window.location.href);
                  url.hash = await encodeShare(target.pgn);
                  await copyValue(url.toString(), 'Game link');
                } catch {
                  setStatusNote('Game is too large for a share link.');
                }
              }}
            >
              <Share2 size={16} aria-hidden="true" />
              Copy game link
            </button>
            <button
              type="button"
              onClick={() => {
                const target = menuItem.game;
                setMenuItem(null);
                void copyValue(target.pgn, 'PGN');
              }}
            >
              <Copy size={16} aria-hidden="true" />
              Copy PGN
            </button>
            {menuItem.isSaved && onDelete && (
              <button
                type="button"
                className="is-danger"
                onClick={() => {
                  setConfirmDelete(menuItem.game);
                  setMenuItem(null);
                }}
              >
                <Trash2 size={16} aria-hidden="true" />
                Delete game
              </button>
            )}
          </div>
        )}
      </dialog>
      <ConfirmActionDialog
        open={Boolean(confirmDelete)}
        title="Delete game?"
        message={
          confirmDelete
            ? `Permanently delete ${confirmDelete.white} vs ${confirmDelete.black} from this device?`
            : ''
        }
        confirmLabel="Delete game"
        danger
        onConfirm={() => {
          const target = confirmDelete;
          setConfirmDelete(null);
          if (target && onDelete) {
            void onDelete(target.id).catch(() => {
              setStatusNote('Could not delete this game.');
            });
          }
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
