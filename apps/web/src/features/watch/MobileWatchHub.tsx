import { ChevronRight, RefreshCw } from 'lucide-react';
import {
  BotMonitorIcon,
  EventsTrophyIcon,
  LiveSignalIcon,
  PlayingNowIcon,
  RatingCategoryIcon,
  StreamersBroadcastIcon,
  WatchBinocularsIcon,
} from '@/shared/icons';
import type { WatchHubControl } from './useWatchHub';
import { WatchScheduleCard } from './WatchScheduleCard';
import type { WatchBroadcastSummary, WatchTvChannelKey } from './watchTypes';
import styles from './WatchShared.module.css';

function formatEventDates(item: WatchBroadcastSummary): string {
  if (item.round.ongoing) {
    return `${item.round.name}${item.info.location ? ` · ${item.info.location}` : ''}`;
  }
  if (item.round.startsAt) {
    return `${item.round.name} · ${new Date(
      item.round.startsAt,
    ).toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
    })}`;
  }
  return item.info.location ?? item.round.name;
}

export function MobileWatchHub({
  hub,
  onOpenEvents,
  onOpenEvent,
  onOpenTv,
  onOpenStreamers,
  onOpenSchedule,
  onWatchGame,
}: {
  hub: WatchHubControl;
  onOpenEvents: () => void;
  onOpenEvent: (tourId: string, roundId?: string) => void;
  onOpenTv: (channel?: WatchTvChannelKey) => void;
  onOpenStreamers: () => void;
  onOpenSchedule: () => void;
  onWatchGame: (gameId: string, channel?: WatchTvChannelKey) => void;
}) {
  const { data, loading, refreshing, refresh } = hub;
  const topEvents = [
    ...data.broadcasts.live,
    ...data.broadcasts.upcoming,
  ].slice(0, 4);
  const topStreamers = data.streamers.slice(0, 4);
  const topPlayingNow = data.playingNow.slice(0, 8);
  const firstError =
    data.errors.broadcasts ?? data.errors.tv ?? data.errors.streamers;

  return (
    <main className={styles.watchPage} aria-label="Watch">
      <header className={styles.hubHeader}>
        <span aria-hidden="true" />
        <h1 className={styles.hubHeaderTitle}>
          <WatchBinocularsIcon size={24} />
          <span>Watch</span>
        </h1>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="Refresh watch feed"
          disabled={refreshing}
          onClick={refresh}
        >
          <RefreshCw size={18} aria-hidden="true" />
        </button>
      </header>

      <div
        className={styles.pillBar}
        role="navigation"
        aria-label="Watch sections"
      >
        <button type="button" className={styles.pill} onClick={onOpenEvents}>
          Events
        </button>
        <button
          type="button"
          className={styles.pill}
          onClick={() => onOpenTv('best')}
        >
          Live TV
        </button>
        <button type="button" className={styles.pill} onClick={onOpenStreamers}>
          Streamers
        </button>
        <button type="button" className={styles.pill} onClick={onOpenSchedule}>
          Schedule
        </button>
      </div>

      {firstError && (
        <div className={styles.bannerWarn} role="status">
          <span>{firstError}</span>
          <button type="button" className={styles.retryBtn} onClick={refresh}>
            Retry
          </button>
        </div>
      )}

      {/* 1. Events Today */}
      <section className={styles.card} aria-label="Events Today">
        <button
          type="button"
          className={styles.cardHeaderBtn}
          onClick={onOpenEvents}
        >
          <span className={styles.cardHeaderLeft}>
            <EventsTrophyIcon size={22} />
            <span>Events Today</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>

        {loading && topEvents.length === 0 ? (
          <>
            <div className={styles.skeletonRow} />
            <div className={styles.skeletonRow} />
          </>
        ) : topEvents.length > 0 ? (
          topEvents.map((ev) => (
            <button
              key={ev.tourId}
              type="button"
              className={styles.listRow}
              onClick={() => onOpenEvent(ev.tourId, ev.round.id)}
            >
              <span className={styles.thumb} aria-hidden="true">
                {ev.image ? (
                  <img src={ev.image} alt="" loading="lazy" />
                ) : (
                  <EventsTrophyIcon size={24} />
                )}
              </span>
              <span className={styles.rowBody}>
                <span className={styles.rowTitleLine}>
                  <span className={styles.rowTitleText}>{ev.name}</span>
                </span>
                <span className={styles.rowSub}>{formatEventDates(ev)}</span>
              </span>
              {ev.round.ongoing && (
                <span className={styles.liveBadge}>
                  <span className={styles.liveDot} aria-hidden="true" />
                  LIVE
                </span>
              )}
            </button>
          ))
        ) : (
          <div className={styles.emptyBox}>No live broadcasts right now.</div>
        )}
      </section>

      {/* 2. Streamers */}
      <section className={styles.card} aria-label="Streamers">
        <button
          type="button"
          className={styles.cardHeaderBtn}
          onClick={onOpenStreamers}
        >
          <span className={styles.cardHeaderLeft}>
            <StreamersBroadcastIcon size={22} />
            <span>Streamers</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>

        {loading && topStreamers.length === 0 ? (
          <>
            <div className={styles.skeletonRow} />
            <div className={styles.skeletonRow} />
          </>
        ) : topStreamers.length > 0 ? (
          topStreamers.map((streamer) => (
            <a
              key={streamer.id}
              href={streamer.streamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.listRow}
            >
              <span className={styles.thumb} aria-hidden="true">
                {streamer.avatarUrl ? (
                  <img src={streamer.avatarUrl} alt="" loading="lazy" />
                ) : (
                  streamer.displayName.slice(0, 2).toUpperCase()
                )}
              </span>
              <span className={styles.rowBody}>
                <span className={styles.rowTitleLine}>
                  {streamer.title && (
                    <span className={styles.titleBadge}>{streamer.title}</span>
                  )}
                  <span className={styles.rowTitleText}>
                    {streamer.displayName}
                  </span>
                </span>
                <span className={styles.rowSub}>
                  {streamer.statusText ??
                    (streamer.platform === 'youtube'
                      ? 'YouTube Live'
                      : 'Twitch Live')}
                </span>
              </span>
              <LiveSignalIcon size={24} />
            </a>
          ))
        ) : (
          <div className={styles.emptyBox}>No live streamers right now.</div>
        )}
      </section>

      {/* 3. Playing Now */}
      <section className={styles.card} aria-label="Playing Now">
        <button
          type="button"
          className={styles.cardHeaderBtn}
          onClick={() => onOpenTv('best')}
        >
          <span className={styles.cardHeaderLeft}>
            <PlayingNowIcon size={22} />
            <span>Playing Now</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>

        {loading && topPlayingNow.length === 0 ? (
          <>
            <div className={styles.skeletonRow} />
            <div className={styles.skeletonRow} />
          </>
        ) : topPlayingNow.length > 0 ? (
          topPlayingNow.map((item) => (
            <button
              key={item.gameId}
              type="button"
              className={styles.listRow}
              onClick={() => onWatchGame(item.gameId, item.channel)}
            >
              <span className={styles.thumb} aria-hidden="true">
                {item.speed === 'bot' ? (
                  <BotMonitorIcon size={24} />
                ) : (
                  <RatingCategoryIcon kind={item.speed} size={24} />
                )}
              </span>
              <span className={styles.rowBody}>
                <span className={styles.rowTitleLine}>
                  {item.title && (
                    <span
                      className={`${styles.titleBadge} ${item.title === 'BOT' ? styles.titleBadgeBot : ''}`}
                    >
                      {item.title}
                    </span>
                  )}
                  <span className={styles.rowTitleText}>{item.playerName}</span>
                  {item.rating !== undefined && (
                    <span className={styles.ratingText}>({item.rating})</span>
                  )}
                </span>
                <span className={styles.rowSub}>{item.channelLabel}</span>
              </span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          ))
        ) : (
          <div className={styles.emptyBox}>No live TV games available.</div>
        )}
      </section>

      {/* 4. Broadcast Schedule */}
      <WatchScheduleCard
        blocks={data.broadcasts.schedule}
        compact
        onSelectEvent={(tourId, roundId) => onOpenEvent(tourId, roundId)}
        onOpenFullSchedule={onOpenSchedule}
      />
    </main>
  );
}
