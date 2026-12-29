import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { formatClockMs } from '@/shared/board/playGameShared';
import { TopHeader } from '@/shared/components/LibraryPrimitives';
import {
  BotMonitorIcon,
  EventsTrophyIcon,
  LiveSignalIcon,
  RatingCategoryIcon,
} from '@/shared/icons';
import {
  useBroadcastSearch,
  useTvChannelGames,
  useWatchEventDetail,
  type WatchHubControl,
} from './useWatchHub';
import { WatchScheduleCard } from './WatchScheduleCard';
import {
  WATCH_TV_CHANNELS,
  type WatchBroadcastSummary,
  type WatchStreamerPlatform,
  type WatchTvChannelKey,
} from './watchTypes';
import styles from './WatchShared.module.css';

export function MobileWatchEventsView({
  hub,
  isActive,
  onBack,
  onOpenEvent,
}: {
  hub: WatchHubControl;
  isActive: boolean;
  onBack: () => void;
  onOpenEvent: (tourId: string, roundId?: string) => void;
}) {
  const [tab, setTab] = useState<'live' | 'upcoming' | 'past'>('live');
  const [query, setQuery] = useState('');
  const search = useBroadcastSearch(query, isActive);

  const list: WatchBroadcastSummary[] =
    query.trim().length >= 2
      ? search.results
      : tab === 'live'
        ? hub.data.broadcasts.live
        : tab === 'upcoming'
          ? hub.data.broadcasts.upcoming
          : hub.data.broadcasts.past;

  return (
    <main className={styles.watchDrilldown}>
      <TopHeader onBack={onBack} title="Events" />

      <input
        type="search"
        className={styles.searchInput}
        placeholder="Search FIDE & OTB tournaments…"
        aria-label="Search tournaments"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {query.trim().length < 2 && (
        <div
          className={styles.pillBar}
          role="tablist"
          aria-label="Event status"
        >
          {(
            [
              ['live', `Live (${hub.data.broadcasts.live.length})`],
              ['upcoming', `Upcoming (${hub.data.broadcasts.upcoming.length})`],
              ['past', 'Past'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`${styles.pill} ${tab === key ? styles.pillActive : ''}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <section className={styles.card}>
        {search.searching ? (
          <div className={styles.emptyBox}>Searching tournaments…</div>
        ) : list.length > 0 ? (
          list.map((ev) => (
            <button
              key={`${ev.tourId}-${ev.round.id}`}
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
                <span className={styles.rowSub}>
                  {ev.round.name}
                  {ev.info.location ? ` · ${ev.info.location}` : ''}
                  {ev.info.tc ? ` · ${ev.info.tc}` : ''}
                </span>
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
          <div className={styles.emptyBox}>No matching tournaments found.</div>
        )}
      </section>
    </main>
  );
}

export function MobileWatchEventDetailView({
  tourId,
  roundId,
  isActive,
  onBack,
  onSwitchTour,
  onWatchBoard,
}: {
  tourId: string;
  roundId?: string;
  isActive: boolean;
  onBack: () => void;
  onSwitchTour: (tourId: string) => void;
  onWatchBoard: (tourId: string, roundId: string, boardId: string) => void;
}) {
  const { detail, roundDetail, selectedRoundId, selectRound, loading, error } =
    useWatchEventDetail(tourId, roundId, isActive);

  const boards = roundDetail?.games ?? [];

  return (
    <main className={styles.watchDrilldown}>
      <TopHeader
        onBack={onBack}
        title={detail?.name ?? roundDetail?.tourName ?? 'Tournament'}
      />

      {detail && (
        <div className={styles.eventMetaBar}>
          {detail.info.location && <span>{detail.info.location}</span>}
          {detail.info.format && <span>· {detail.info.format}</span>}
          {detail.info.tc && <span>· {detail.info.tc}</span>}
          {detail.info.standings && (
            <a
              href={detail.info.standings}
              target="_blank"
              rel="noopener noreferrer"
            >
              Standings <ExternalLink size={12} aria-hidden="true" />
            </a>
          )}
        </div>
      )}

      {detail && detail.groupTours.length > 1 && (
        <div className={styles.pillBar} aria-label="Tournament sections">
          {detail.groupTours.map((gt) => (
            <button
              key={gt.id}
              type="button"
              className={`${styles.pill} ${gt.id === detail.tourId ? styles.pillActive : ''}`}
              onClick={() => onSwitchTour(gt.id)}
            >
              {gt.name}
            </button>
          ))}
        </div>
      )}

      {detail && detail.rounds.length > 0 && (
        <div className={styles.pillBar} aria-label="Rounds">
          {detail.rounds.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`${styles.pill} ${r.id === selectedRoundId ? styles.pillActive : ''}`}
              onClick={() => selectRound(r.id)}
            >
              {r.name}
              {r.ongoing ? ' ●' : ''}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className={styles.bannerWarn} role="status">
          <span>{error}</span>
        </div>
      )}

      {loading && boards.length === 0 ? (
        <section className={styles.card}>
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
        </section>
      ) : boards.length > 0 && selectedRoundId ? (
        <div className={styles.boardGrid}>
          {boards.map((board) => (
            <button
              key={board.id}
              type="button"
              className={styles.boardCard}
              onClick={() => onWatchBoard(tourId, selectedRoundId, board.id)}
            >
              <div className={styles.boardCardRow}>
                <span className={styles.boardCardPlayer}>
                  {board.white.title && (
                    <span className={styles.titleBadge}>
                      {board.white.title}
                    </span>
                  )}
                  <span className={styles.rowTitleText}>
                    {board.white.name}
                  </span>
                  {board.white.rating !== undefined && (
                    <span className={styles.ratingText}>
                      {board.white.rating}
                    </span>
                  )}
                </span>
                {board.white.clockMs !== undefined && (
                  <span className={styles.clockChip}>
                    {formatClockMs(board.white.clockMs)}
                  </span>
                )}
              </div>
              <div className={styles.boardCardRow}>
                <span className={styles.boardCardPlayer}>
                  {board.black.title && (
                    <span className={styles.titleBadge}>
                      {board.black.title}
                    </span>
                  )}
                  <span className={styles.rowTitleText}>
                    {board.black.name}
                  </span>
                  {board.black.rating !== undefined && (
                    <span className={styles.ratingText}>
                      {board.black.rating}
                    </span>
                  )}
                </span>
                <span className={styles.rowMetaRight}>
                  {board.status !== '*' && <span>{board.status}</span>}
                  {board.black.clockMs !== undefined && (
                    <span className={styles.clockChip}>
                      {formatClockMs(board.black.clockMs)}
                    </span>
                  )}
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className={styles.emptyBox}>
          No boards have started for this round yet.
        </div>
      )}
    </main>
  );
}

export function MobileWatchTvView({
  initialChannel,
  isActive,
  onBack,
  onWatchTvChannel,
  onWatchGame,
}: {
  initialChannel: WatchTvChannelKey;
  isActive: boolean;
  onBack: () => void;
  onWatchTvChannel: (channel: WatchTvChannelKey) => void;
  onWatchGame: (gameId: string, channel: WatchTvChannelKey) => void;
}) {
  const [channel, setChannel] = useState<WatchTvChannelKey>(initialChannel);
  const tvGames = useTvChannelGames(channel, isActive);

  return (
    <main className={styles.watchDrilldown}>
      <TopHeader onBack={onBack} title="Live TV" />

      <div className={styles.pillBar} role="tablist" aria-label="TV channels">
        {WATCH_TV_CHANNELS.map((c) => (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={channel === c.key}
            className={`${styles.pill} ${channel === c.key ? styles.pillActive : ''}`}
            onClick={() => setChannel(c.key)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        className={styles.primaryActionBtn}
        onClick={() => onWatchTvChannel(channel)}
      >
        Watch Live {WATCH_TV_CHANNELS.find((c) => c.key === channel)?.label} TV
      </button>

      {tvGames.error && (
        <div className={styles.bannerWarn} role="status">
          <span>{tvGames.error}</span>
        </div>
      )}

      <section className={styles.card} aria-label="Top live games">
        <div className={styles.cardHeaderStatic}>Top Live Games</div>
        {tvGames.loading && tvGames.games.length === 0 ? (
          <>
            <div className={styles.skeletonRow} />
            <div className={styles.skeletonRow} />
          </>
        ) : tvGames.games.length > 0 ? (
          tvGames.games.map((g) => (
            <button
              key={g.gameId}
              type="button"
              className={styles.listRow}
              onClick={() => onWatchGame(g.gameId, channel)}
            >
              <span className={styles.thumb} aria-hidden="true">
                {g.speed === 'bot' ? (
                  <BotMonitorIcon size={24} />
                ) : (
                  <RatingCategoryIcon kind={g.speed} size={24} />
                )}
              </span>
              <span className={styles.rowBody}>
                <span className={styles.rowTitleLine}>
                  {g.title && (
                    <span
                      className={`${styles.titleBadge} ${g.title === 'BOT' ? styles.titleBadgeBot : ''}`}
                    >
                      {g.title}
                    </span>
                  )}
                  <span className={styles.rowTitleText}>{g.playerName}</span>
                  {g.rating !== undefined && (
                    <span className={styles.ratingText}>({g.rating})</span>
                  )}
                </span>
                <span className={styles.rowSub}>
                  {g.opponentName ? `vs ${g.opponentName}` : g.channelLabel}
                  {g.openingName ? ` · ${g.openingName}` : ''}
                </span>
              </span>
            </button>
          ))
        ) : (
          <div className={styles.emptyBox}>
            No games available in this channel.
          </div>
        )}
      </section>
    </main>
  );
}

export function MobileWatchStreamersView({
  hub,
  onBack,
}: {
  hub: WatchHubControl;
  onBack: () => void;
}) {
  const [platform, setPlatform] = useState<'all' | WatchStreamerPlatform>(
    'all',
  );
  const filtered = hub.data.streamers.filter(
    (s) => platform === 'all' || s.platform === platform,
  );

  return (
    <main className={styles.watchDrilldown}>
      <TopHeader onBack={onBack} title="Live Streamers" />

      <div
        className={styles.pillBar}
        role="tablist"
        aria-label="Platform filter"
      >
        {(
          [
            ['all', `All (${hub.data.streamers.length})`],
            [
              'twitch',
              `Twitch (${hub.data.streamers.filter((s) => s.platform === 'twitch').length})`,
            ],
            [
              'youtube',
              `YouTube (${hub.data.streamers.filter((s) => s.platform === 'youtube').length})`,
            ],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={platform === key}
            className={`${styles.pill} ${platform === key ? styles.pillActive : ''}`}
            onClick={() => setPlatform(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <section className={styles.card}>
        {filtered.length > 0 ? (
          filtered.map((streamer) => (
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
                    `${streamer.platform === 'youtube' ? 'YouTube' : 'Twitch'} · ${streamer.sources.join(' + ')}`}
                </span>
              </span>
              <LiveSignalIcon size={24} />
            </a>
          ))
        ) : (
          <div className={styles.emptyBox}>
            No live streamers on this platform.
          </div>
        )}
      </section>
    </main>
  );
}

export function MobileWatchScheduleView({
  hub,
  onBack,
  onOpenEvent,
}: {
  hub: WatchHubControl;
  onBack: () => void;
  onOpenEvent: (tourId: string, roundId: string) => void;
}) {
  return (
    <main className={styles.watchDrilldown}>
      <TopHeader onBack={onBack} title="Schedule" />
      <WatchScheduleCard
        blocks={hub.data.broadcasts.schedule}
        onSelectEvent={onOpenEvent}
      />
    </main>
  );
}
