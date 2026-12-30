import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  BotMonitorIcon,
  EventsTrophyIcon,
  LiveSignalIcon,
  PlayingNowIcon,
  RatingCategoryIcon,
  StreamersBroadcastIcon,
  WatchBinocularsIcon,
} from '@/shared/icons';
import { useBroadcastSearch, type WatchHubControl } from './useWatchHub';
import { WatchScheduleCard } from './WatchScheduleCard';
import type { WatchStreamerPlatform, WatchTvChannelKey } from './watchTypes';
import sharedStyles from './WatchShared.module.css';
import styles from './DesktopWatch.module.css';

const STREAMER_TONES = [
  styles.streamerTone0,
  styles.streamerTone1,
  styles.streamerTone2,
  styles.streamerTone3,
] as const;

function EventBannerMedia({
  src,
  iconSize = 36,
}: {
  src?: string;
  iconSize?: number;
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmed = src?.trim();
  const shouldRenderImg = Boolean(trimmed) && failedSrc !== trimmed;
  const isLoaded = Boolean(trimmed) && loadedSrc === trimmed;

  return (
    <div className={styles.eventBannerFallback} aria-hidden="true">
      <EventsTrophyIcon size={iconSize} />
      {shouldRenderImg && trimmed && (
        <img
          src={trimmed}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className={`${styles.mediaOverlayImg} ${
            isLoaded ? styles.mediaOverlayImgLoaded : ''
          }`}
          onLoad={() => setLoadedSrc(trimmed)}
          onError={() => setFailedSrc(trimmed)}
        />
      )}
    </div>
  );
}

function StreamerAvatar({
  src,
  displayName,
}: {
  src?: string;
  displayName: string;
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmed = src?.trim();
  const shouldRenderImg = Boolean(trimmed) && failedSrc !== trimmed;
  const isLoaded = Boolean(trimmed) && loadedSrc === trimmed;

  const cleanName = displayName.trim();
  const monogram = (cleanName.slice(0, 2) || 'ST').toUpperCase();
  const charCode = cleanName.length > 0 ? cleanName.charCodeAt(0) : 0;
  const toneClass = STREAMER_TONES[charCode % STREAMER_TONES.length];

  return (
    <span
      className={`${sharedStyles.thumb} ${styles.streamerFallback} ${toneClass}`}
      aria-hidden="true"
    >
      {monogram}
      {shouldRenderImg && trimmed && (
        <img
          src={trimmed}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className={`${styles.mediaOverlayImg} ${
            isLoaded ? styles.mediaOverlayImgLoaded : ''
          }`}
          onLoad={() => setLoadedSrc(trimmed)}
          onError={() => setFailedSrc(trimmed)}
        />
      )}
    </span>
  );
}

function ProviderInlineNotice({
  message,
  refreshing,
  compact = false,
  onRetry,
}: {
  message: string;
  refreshing: boolean;
  compact?: boolean;
  onRetry: () => void;
}) {
  return (
    <div
      className={`${styles.inlineNotice} ${
        compact ? styles.inlineNoticeCompact : ''
      }`}
      role="status"
    >
      <span className={styles.inlineNoticeText}>{message}</span>
      <button
        type="button"
        className={styles.inlineRetryBtn}
        disabled={refreshing}
        onClick={onRetry}
      >
        Retry
      </button>
    </div>
  );
}

export function DesktopWatchHub({
  hub,
  section,
  onSelectSection,
  onOpenEvent,
  onOpenTv,
  onWatchGame,
}: {
  hub: WatchHubControl;
  section: 'hub' | 'events' | 'streamers' | 'schedule';
  onSelectSection: (next: 'hub' | 'events' | 'tv' | 'streamers') => void;
  onOpenEvent: (tourId: string, roundId?: string) => void;
  onOpenTv: (channel?: WatchTvChannelKey) => void;
  onWatchGame: (gameId: string, channel?: WatchTvChannelKey) => void;
}) {
  const [eventTab, setEventTab] = useState<'live' | 'upcoming' | 'past'>(
    'live',
  );
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<'all' | WatchStreamerPlatform>(
    'all',
  );
  const search = useBroadcastSearch(query, section === 'events');

  const { data, loading, refreshing, refresh } = hub;
  const allProvidersFailed = Boolean(
    data.errors.broadcasts && data.errors.tv && data.errors.streamers,
  );
  const topError = allProvidersFailed
    ? (data.errors.broadcasts ?? data.errors.tv ?? data.errors.streamers)
    : null;

  const eventsList =
    query.trim().length >= 2
      ? search.results
      : eventTab === 'live'
        ? data.broadcasts.live
        : eventTab === 'upcoming'
          ? data.broadcasts.upcoming
          : data.broadcasts.past;

  const filteredStreamers = data.streamers.filter(
    (s) => platform === 'all' || s.platform === platform,
  );

  return (
    <main className={styles.desktopHub} aria-label="Watch">
      <header className={styles.hubTop}>
        <div className={styles.hubTitleGroup}>
          <WatchBinocularsIcon size={32} />
          <h1>Watch</h1>
        </div>

        <div
          className={styles.hubTabs}
          role="tablist"
          aria-label="Watch sections"
        >
          {(
            [
              ['hub', 'Overview'],
              ['events', 'Events'],
              ['tv', 'Live TV'],
              ['streamers', 'Streamers'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={section === key}
              className={`${sharedStyles.pill} ${
                section === key ? sharedStyles.pillActive : ''
              }`}
              onClick={() =>
                key === 'tv' ? onOpenTv('best') : onSelectSection(key)
              }
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className={styles.toolBtn}
            disabled={refreshing}
            onClick={refresh}
          >
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </header>

      {topError && (
        <div className={sharedStyles.bannerWarn} role="status">
          <span>Live Watch providers are unavailable right now.</span>
          <button
            type="button"
            className={sharedStyles.retryBtn}
            onClick={refresh}
          >
            Retry
          </button>
        </div>
      )}

      {section === 'events' && (
        <section className={sharedStyles.card}>
          <div className={sharedStyles.cardHeaderStatic}>
            <span className={sharedStyles.cardHeaderLeft}>
              <EventsTrophyIcon size={22} />
              <span>FIDE &amp; Live Broadcasts</span>
            </span>
            <div className={styles.hubTabs}>
              {(
                [
                  ['live', `Live (${data.broadcasts.live.length})`],
                  ['upcoming', `Upcoming (${data.broadcasts.upcoming.length})`],
                  ['past', 'Past'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  className={`${sharedStyles.pill} ${
                    eventTab === k ? sharedStyles.pillActive : ''
                  }`}
                  onClick={() => setEventTab(k)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ padding: '10px 12px 0' }}>
            <input
              type="search"
              className={sharedStyles.searchInput}
              placeholder="Search FIDE, Tata Steel, Olympiad, blitz…"
              aria-label="Search tournaments"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {!allProvidersFailed && data.errors.broadcasts && (
            <ProviderInlineNotice
              message={data.errors.broadcasts}
              refreshing={refreshing}
              onRetry={refresh}
            />
          )}

          <div className={styles.eventsGrid}>
            {eventsList.map((ev) => (
              <button
                key={`${ev.tourId}-${ev.round.id}`}
                type="button"
                className={styles.eventBannerCard}
                onClick={() => onOpenEvent(ev.tourId, ev.round.id)}
              >
                <div className={styles.eventBannerMedia}>
                  <EventBannerMedia src={ev.image} iconSize={36} />
                  {ev.round.ongoing && (
                    <span
                      className={`${sharedStyles.liveBadge} ${styles.eventBannerBadge}`}
                    >
                      <span className={sharedStyles.liveDot} />
                      LIVE
                    </span>
                  )}
                </div>
                <div className={styles.eventBannerBody}>
                  <strong>{ev.name}</strong>
                  <small>
                    {ev.round.name}
                    {ev.info.location ? ` · ${ev.info.location}` : ''}
                  </small>
                </div>
              </button>
            ))}
          </div>
          {eventsList.length === 0 && (
            <div className={sharedStyles.emptyBox}>
              {search.searching ? 'Searching…' : 'No matching tournaments.'}
            </div>
          )}
        </section>
      )}

      {section === 'streamers' && (
        <section className={sharedStyles.card}>
          <div className={sharedStyles.cardHeaderStatic}>
            <span className={sharedStyles.cardHeaderLeft}>
              <StreamersBroadcastIcon size={22} />
              <span>Live Streamers ({filteredStreamers.length})</span>
            </span>
            <div className={styles.hubTabs}>
              {(['all', 'twitch', 'youtube'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`${sharedStyles.pill} ${
                    platform === p ? sharedStyles.pillActive : ''
                  }`}
                  onClick={() => setPlatform(p)}
                >
                  {p === 'all' ? 'All' : p === 'twitch' ? 'Twitch' : 'YouTube'}
                </button>
              ))}
            </div>
          </div>
          {!allProvidersFailed && data.errors.streamers && (
            <ProviderInlineNotice
              message={data.errors.streamers}
              refreshing={refreshing}
              compact={filteredStreamers.length > 0}
              onRetry={refresh}
            />
          )}
          {filteredStreamers.length > 0 ? (
            filteredStreamers.map((streamer) => (
              <a
                key={streamer.id}
                href={streamer.streamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={sharedStyles.listRow}
              >
                <StreamerAvatar
                  src={streamer.avatarUrl}
                  displayName={streamer.displayName}
                />
                <span className={sharedStyles.rowBody}>
                  <span className={sharedStyles.rowTitleLine}>
                    {streamer.title && (
                      <span className={sharedStyles.titleBadge}>
                        {streamer.title}
                      </span>
                    )}
                    <span className={sharedStyles.rowTitleText}>
                      {streamer.displayName}
                    </span>
                  </span>
                  <span className={sharedStyles.rowSub}>
                    {streamer.statusText ??
                      `${streamer.platform === 'youtube' ? 'YouTube' : 'Twitch'} · ${streamer.sources.join(' + ')}`}
                  </span>
                </span>
                <LiveSignalIcon size={24} />
              </a>
            ))
          ) : (
            <div className={sharedStyles.emptyBox}>
              No live streamers right now.
            </div>
          )}
        </section>
      )}

      {(section === 'hub' || section === 'schedule') && (
        <div className={styles.hubGrid}>
          <div className={styles.hubCol}>
            <section className={sharedStyles.card} aria-label="Events Today">
              <div className={sharedStyles.cardHeaderStatic}>
                <span className={sharedStyles.cardHeaderLeft}>
                  <EventsTrophyIcon size={22} />
                  <span>Events Today</span>
                </span>
                <button
                  type="button"
                  className={styles.toolBtn}
                  onClick={() => onSelectSection('events')}
                >
                  All Events
                </button>
              </div>
              {!allProvidersFailed && data.errors.broadcasts && (
                <ProviderInlineNotice
                  message={data.errors.broadcasts}
                  refreshing={refreshing}
                  onRetry={refresh}
                />
              )}
              {loading && data.broadcasts.live.length === 0 ? (
                <>
                  <div className={sharedStyles.skeletonRow} />
                  <div className={sharedStyles.skeletonRow} />
                </>
              ) : (
                <div className={styles.eventsGrid}>
                  {[...data.broadcasts.live, ...data.broadcasts.upcoming]
                    .slice(0, 4)
                    .map((ev) => (
                      <button
                        key={ev.tourId}
                        type="button"
                        className={styles.eventBannerCard}
                        onClick={() => onOpenEvent(ev.tourId, ev.round.id)}
                      >
                        <div className={styles.eventBannerMedia}>
                          <EventBannerMedia src={ev.image} iconSize={36} />
                          {ev.round.ongoing && (
                            <span
                              className={`${sharedStyles.liveBadge} ${styles.eventBannerBadge}`}
                            >
                              <span className={sharedStyles.liveDot} />
                              LIVE
                            </span>
                          )}
                        </div>
                        <div className={styles.eventBannerBody}>
                          <strong>{ev.name}</strong>
                          <small>
                            {ev.round.name}
                            {ev.info.location ? ` · ${ev.info.location}` : ''}
                          </small>
                        </div>
                      </button>
                    ))}
                </div>
              )}
            </section>

            <WatchScheduleCard
              blocks={data.broadcasts.schedule}
              onSelectEvent={(tourId, roundId) => onOpenEvent(tourId, roundId)}
            />
          </div>

          <div className={styles.hubCol}>
            <section className={sharedStyles.card} aria-label="Playing Now">
              <div className={sharedStyles.cardHeaderStatic}>
                <span className={sharedStyles.cardHeaderLeft}>
                  <PlayingNowIcon size={22} />
                  <span>Playing Now</span>
                </span>
                <button
                  type="button"
                  className={styles.toolBtn}
                  onClick={() => onOpenTv('best')}
                >
                  Live TV
                </button>
              </div>
              {!allProvidersFailed && data.errors.tv && (
                <ProviderInlineNotice
                  message={data.errors.tv}
                  refreshing={refreshing}
                  onRetry={refresh}
                />
              )}
              {data.playingNow.length > 0 ? (
                data.playingNow.slice(0, 7).map((item) => (
                  <button
                    key={item.gameId}
                    type="button"
                    className={sharedStyles.listRow}
                    onClick={() => onWatchGame(item.gameId, item.channel)}
                  >
                    <span
                      className={`${sharedStyles.thumb} ${styles.playingIconTile}`}
                      aria-hidden="true"
                    >
                      {item.speed === 'bot' ? (
                        <BotMonitorIcon size={22} />
                      ) : (
                        <RatingCategoryIcon kind={item.speed} size={22} />
                      )}
                    </span>
                    <span className={sharedStyles.rowBody}>
                      <span className={sharedStyles.rowTitleLine}>
                        {item.title && (
                          <span
                            className={`${sharedStyles.titleBadge} ${
                              item.title === 'BOT'
                                ? sharedStyles.titleBadgeBot
                                : ''
                            }`}
                          >
                            {item.title}
                          </span>
                        )}
                        <span className={sharedStyles.rowTitleText}>
                          {item.playerName}
                        </span>
                        {item.rating !== undefined && (
                          <span className={sharedStyles.ratingText}>
                            ({item.rating})
                          </span>
                        )}
                      </span>
                      <span className={sharedStyles.rowSub}>
                        {item.channelLabel}
                      </span>
                    </span>
                  </button>
                ))
              ) : (
                <div className={sharedStyles.emptyBox}>
                  {loading
                    ? 'Loading live games…'
                    : 'No live TV games available.'}
                </div>
              )}
            </section>

            <section className={sharedStyles.card} aria-label="Streamers">
              <div className={sharedStyles.cardHeaderStatic}>
                <span className={sharedStyles.cardHeaderLeft}>
                  <StreamersBroadcastIcon size={22} />
                  <span>Live Streamers</span>
                </span>
                <button
                  type="button"
                  className={styles.toolBtn}
                  onClick={() => onSelectSection('streamers')}
                >
                  All ({data.streamers.length})
                </button>
              </div>
              {!allProvidersFailed && data.errors.streamers && (
                <ProviderInlineNotice
                  message={data.errors.streamers}
                  refreshing={refreshing}
                  compact={data.streamers.length > 0}
                  onRetry={refresh}
                />
              )}
              {data.streamers.slice(0, 5).map((streamer) => (
                <a
                  key={streamer.id}
                  href={streamer.streamUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={sharedStyles.listRow}
                >
                  <StreamerAvatar
                    src={streamer.avatarUrl}
                    displayName={streamer.displayName}
                  />
                  <span className={sharedStyles.rowBody}>
                    <span className={sharedStyles.rowTitleLine}>
                      {streamer.title && (
                        <span className={sharedStyles.titleBadge}>
                          {streamer.title}
                        </span>
                      )}
                      <span className={sharedStyles.rowTitleText}>
                        {streamer.displayName}
                      </span>
                    </span>
                    <span className={sharedStyles.rowSub}>
                      {streamer.statusText ?? streamer.platform}
                    </span>
                  </span>
                  <LiveSignalIcon size={22} />
                </a>
              ))}
              {!loading && data.streamers.length === 0 && (
                <div className={sharedStyles.emptyBox}>
                  No live streamers right now.
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </main>
  );
}
