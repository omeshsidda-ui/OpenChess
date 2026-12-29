import { START_FEN } from '@/shared/board/playGameShared';
import {
  WATCH_TV_CHANNELS,
  type WatchBroadcastBoard,
  type WatchBroadcastDetail,
  type WatchBroadcastGroupTour,
  type WatchBroadcastInfo,
  type WatchBroadcastRoundDetail,
  type WatchBroadcastRoundSummary,
  type WatchBroadcastSummary,
  type WatchBroadcastTopSnapshot,
  type WatchPlayer,
  type WatchPlayingNowItem,
  type WatchScheduleBlock,
  type WatchStreamer,
  type WatchStreamerPlatform,
  type WatchTvChannelKey,
} from './watchTypes';

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function asBoolean(value: unknown): boolean {
  return value === true;
}

const ALLOWED_STREAM_HOSTS = new Set([
  'twitch.tv',
  'www.twitch.tv',
  'm.twitch.tv',
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
]);

const ALLOWED_INFO_PROTOCOLS = new Set(['https:', 'http:']);

export function sanitizeExternalUrl(raw: unknown): string | undefined {
  const str = asString(raw);
  if (!str) return undefined;
  try {
    const url = new URL(str);
    if (!ALLOWED_INFO_PROTOCOLS.has(url.protocol)) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

export function sanitizeExternalStreamUrl(
  raw: unknown,
): { url: string; platform: WatchStreamerPlatform; handle: string } | null {
  const str = asString(raw);
  if (!str) return null;
  let parsed: URL;
  try {
    parsed = new URL(str);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_STREAM_HOSTS.has(host)) return null;

  const segments = parsed.pathname
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);

  if (host.endsWith('twitch.tv')) {
    const first = segments[0]?.toLowerCase();
    if (!first || first === 'videos' || first === 'directory') return null;
    return {
      url: `https://www.twitch.tv/${encodeURIComponent(first)}`,
      platform: 'twitch',
      handle: first,
    };
  }

  // YouTube
  let handle = segments[0]?.toLowerCase() ?? '';
  if (
    (handle === 'channel' || handle === 'c' || handle === 'user') &&
    segments[1]
  ) {
    handle = `${handle}:${segments[1].toLowerCase()}`;
  } else if (handle === 'watch') {
    const vid = parsed.searchParams.get('v')?.toLowerCase();
    if (!vid) return null;
    handle = `video:${vid}`;
  }
  if (!handle) return null;

  return {
    url: parsed.toString(),
    platform: 'youtube',
    handle,
  };
}

function parseBroadcastInfo(raw: unknown): WatchBroadcastInfo {
  const rec = asRecord(raw);
  if (!rec) return {};
  return {
    format: asString(rec.format),
    tc: asString(rec.tc),
    fideTC: asString(rec.fideTC),
    location: asString(rec.location),
    timeZone: asString(rec.timeZone),
    website: sanitizeExternalUrl(rec.website),
    standings: sanitizeExternalUrl(rec.standings),
  };
}

function parseRoundSummary(raw: unknown): WatchBroadcastRoundSummary | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const id = asString(rec.id);
  const name = asString(rec.name);
  if (!id || !name) return null;
  return {
    id,
    name,
    slug: asString(rec.slug),
    ongoing: asBoolean(rec.ongoing),
    finished: asBoolean(rec.finished),
    startsAt: asNumber(rec.startsAt),
    finishedAt: asNumber(rec.finishedAt),
    url: sanitizeExternalUrl(rec.url),
  };
}

function parseBroadcastEntry(raw: unknown): WatchBroadcastSummary | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const tour = asRecord(rec.tour);
  const round = parseRoundSummary(rec.round);
  if (!tour || !round) return null;
  const tourId = asString(tour.id);
  const name = asString(tour.name);
  if (!tourId || !name) return null;
  const datesRaw = Array.isArray(tour.dates) ? tour.dates : undefined;
  const startDate = datesRaw ? asNumber(datesRaw[0]) : undefined;
  const endDate = datesRaw ? asNumber(datesRaw[1]) : undefined;

  return {
    tourId,
    name,
    groupName: asString(rec.group),
    image: sanitizeExternalUrl(tour.image),
    tier: asNumber(tour.tier) ?? 0,
    dates: startDate !== undefined ? [startDate, endDate] : undefined,
    url: sanitizeExternalUrl(tour.url),
    info: parseBroadcastInfo(tour.info),
    round,
  };
}

function estimateRoundDurationMs(info: WatchBroadcastInfo): number {
  const tc = (info.fideTC ?? info.tc ?? '').toLowerCase();
  if (tc.includes('classical') || tc.includes('standard')) {
    return 4 * 60 * 60 * 1000;
  }
  if (tc.includes('blitz') || tc.includes('3 min')) {
    return 2.5 * 60 * 60 * 1000;
  }
  return 2 * 60 * 60 * 1000;
}

export function buildBroadcastSchedule(
  entries: readonly WatchBroadcastSummary[],
  now = Date.now(),
): WatchScheduleBlock[] {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const windowStart = startOfToday.getTime();
  const windowEnd = windowStart + 3 * 24 * 60 * 60 * 1000;

  const seen = new Set<string>();
  const blocks: WatchScheduleBlock[] = [];

  for (const entry of entries) {
    const startsAt = entry.round.startsAt;
    if (startsAt === undefined) continue;
    const durationMs = estimateRoundDurationMs(entry.info);
    const endsAt = startsAt + durationMs;
    if (endsAt < windowStart || startsAt >= windowEnd) continue;
    const key = `${entry.tourId}:${entry.round.id}`;
    if (seen.has(key)) continue;
    seen.add(key);

    blocks.push({
      id: key,
      tourId: entry.tourId,
      roundId: entry.round.id,
      title: entry.groupName ?? entry.name,
      subtitle: entry.round.name,
      startsAt,
      endsAt,
      tier: entry.tier,
      isLive: entry.round.ongoing,
      tone: entry.tier >= 4 ? 'major' : 'standard',
    });
  }

  blocks.sort((a, b) => a.startsAt - b.startsAt || b.tier - a.tier);
  return blocks;
}

export function parseBroadcastTop(
  raw: unknown,
  now = Date.now(),
): WatchBroadcastTopSnapshot {
  const rec = asRecord(raw);
  if (!rec) {
    return { live: [], upcoming: [], past: [], schedule: [] };
  }

  const activeList = Array.isArray(rec.active)
    ? rec.active
        .map(parseBroadcastEntry)
        .filter((e): e is WatchBroadcastSummary => e !== null)
    : [];
  const upcomingList = Array.isArray(rec.upcoming)
    ? rec.upcoming
        .map(parseBroadcastEntry)
        .filter((e): e is WatchBroadcastSummary => e !== null)
    : [];

  const pastContainer = asRecord(rec.past);
  const pastArray = Array.isArray(pastContainer?.currentPageResults)
    ? pastContainer.currentPageResults
    : Array.isArray(rec.past)
      ? rec.past
      : [];
  const past = pastArray
    .map(parseBroadcastEntry)
    .filter((e): e is WatchBroadcastSummary => e !== null);

  const live = activeList
    .filter((entry) => entry.round.ongoing)
    .sort(
      (a, b) =>
        b.tier - a.tier || (a.round.startsAt ?? 0) - (b.round.startsAt ?? 0),
    );

  const scheduledFromActive = activeList.filter(
    (entry) => !entry.round.ongoing,
  );
  const seenUpcoming = new Set<string>();
  const upcoming: WatchBroadcastSummary[] = [];
  for (const item of [...scheduledFromActive, ...upcomingList]) {
    if (seenUpcoming.has(item.tourId)) continue;
    seenUpcoming.add(item.tourId);
    upcoming.push(item);
  }
  upcoming.sort(
    (a, b) =>
      b.tier - a.tier ||
      (a.round.startsAt ?? Number.MAX_SAFE_INTEGER) -
        (b.round.startsAt ?? Number.MAX_SAFE_INTEGER),
  );

  const schedule = buildBroadcastSchedule([...live, ...upcoming], now);

  return { live, upcoming, past, schedule };
}

function parseGroupTours(rawGroup: unknown): {
  groupName?: string;
  groupTours: WatchBroadcastGroupTour[];
} {
  const group = asRecord(rawGroup);
  if (!group) return { groupTours: [] };
  const groupName = asString(group.name);
  const rawTours = Array.isArray(group.tours) ? group.tours : [];
  const groupTours: WatchBroadcastGroupTour[] = [];
  for (const item of rawTours) {
    const t = asRecord(item);
    const id = asString(t?.id);
    const name = asString(t?.name);
    if (!id || !name) continue;
    groupTours.push({
      id,
      name,
      active: asBoolean(t?.active),
      live: asBoolean(t?.live),
    });
  }
  return { groupName, groupTours };
}

export function parseBroadcastDetail(
  raw: unknown,
): WatchBroadcastDetail | null {
  const rec = asRecord(raw);
  const tour = asRecord(rec?.tour);
  if (!rec || !tour) return null;
  const tourId = asString(tour.id);
  const name = asString(tour.name);
  if (!tourId || !name) return null;

  const rounds = Array.isArray(rec.rounds)
    ? rec.rounds
        .map(parseRoundSummary)
        .filter((r): r is WatchBroadcastRoundSummary => r !== null)
    : [];
  const { groupName, groupTours } = parseGroupTours(rec.group);

  return {
    tourId,
    name,
    image: sanitizeExternalUrl(tour.image),
    tier: asNumber(tour.tier) ?? 0,
    url: sanitizeExternalUrl(tour.url),
    info: parseBroadcastInfo(tour.info),
    defaultRoundId: asString(rec.defaultRoundId) ?? rounds[0]?.id,
    rounds,
    groupName,
    groupTours,
  };
}

function parseBroadcastPlayer(raw: unknown, fallbackName: string): WatchPlayer {
  const rec = asRecord(raw);
  if (!rec) return { name: fallbackName };
  const clockCs = asNumber(rec.clock);
  return {
    name: asString(rec.name) ?? fallbackName,
    title: asString(rec.title),
    rating: asNumber(rec.rating),
    fed: asString(rec.fed),
    fideId: asNumber(rec.fideId),
    // Lichess broadcast round JSON reports clock in centiseconds.
    clockMs: clockCs !== undefined ? Math.max(0, clockCs * 10) : undefined,
  };
}

export function parseBroadcastRound(
  raw: unknown,
): WatchBroadcastRoundDetail | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const round = parseRoundSummary(rec.round);
  const tour = asRecord(rec.tour);
  if (!round || !tour) return null;
  const tourId = asString(tour.id) ?? '';
  const tourName = asString(tour.name) ?? round.name;
  const { groupName, groupTours } = parseGroupTours(rec.group);

  const rawGames = Array.isArray(rec.games) ? rec.games : [];
  const games: WatchBroadcastBoard[] = [];
  for (const item of rawGames) {
    const g = asRecord(item);
    const id = asString(g?.id);
    if (!g || !id) continue;
    const players = Array.isArray(g.players) ? g.players : [];
    const white = parseBroadcastPlayer(players[0], 'White');
    const black = parseBroadcastPlayer(players[1], 'Black');
    games.push({
      id,
      name: asString(g.name) ?? `${white.name} - ${black.name}`,
      fen: asString(g.fen) ?? START_FEN,
      lastMove: asString(g.lastMove),
      thinkTimeSec: asNumber(g.thinkTime),
      status: asString(g.status) ?? '*',
      white,
      black,
    });
  }

  return {
    round,
    tourId,
    tourName,
    groupName,
    groupTours,
    games,
  };
}

export function parseTvChannels(raw: unknown): WatchPlayingNowItem[] {
  const rec = asRecord(raw);
  if (!rec) return [];
  const items: WatchPlayingNowItem[] = [];
  const seenGames = new Set<string>();

  for (const channel of WATCH_TV_CHANNELS) {
    const entry = asRecord(rec[channel.key]);
    const user = asRecord(entry?.user);
    const gameId = asString(entry?.gameId);
    const playerName = asString(user?.name);
    if (!entry || !user || !gameId || !playerName) continue;
    if (seenGames.has(gameId)) continue;
    seenGames.add(gameId);

    items.push({
      gameId,
      channel: channel.key,
      channelLabel: channel.label,
      speed: channel.speed,
      playerName,
      title: asString(user.title),
      rating: asNumber(entry.rating),
      color: entry.color === 'black' ? 'black' : 'white',
    });
  }

  items.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  return items;
}

export function parseTvChannelGamesNdjson(
  ndjson: string,
  channel: WatchTvChannelKey,
): WatchPlayingNowItem[] {
  const meta =
    WATCH_TV_CHANNELS.find((c) => c.key === channel) ?? WATCH_TV_CHANNELS[0];
  const items: WatchPlayingNowItem[] = [];
  for (const line of ndjson.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      continue;
    }
    const rec = asRecord(parsed);
    const gameId = asString(rec?.id);
    const players = asRecord(rec?.players);
    const white = asRecord(players?.white);
    const black = asRecord(players?.black);
    const whiteUser = asRecord(white?.user);
    const blackUser = asRecord(black?.user);
    if (!gameId || !whiteUser || !blackUser) continue;

    const wRating = asNumber(white?.rating) ?? 0;
    const bRating = asNumber(black?.rating) ?? 0;
    const whiteTop = wRating >= bRating;
    const leadUser = whiteTop ? whiteUser : blackUser;
    const oppUser = whiteTop ? blackUser : whiteUser;
    const leadName = asString(leadUser.name);
    if (!leadName) continue;
    const opening = asRecord(rec?.opening);

    items.push({
      gameId,
      channel: meta.key,
      channelLabel: meta.label,
      speed: meta.speed,
      playerName: leadName,
      title: asString(leadUser.title),
      rating: whiteTop ? asNumber(white?.rating) : asNumber(black?.rating),
      opponentName: asString(oppUser.name),
      opponentTitle: asString(oppUser.title),
      opponentRating: whiteTop
        ? asNumber(black?.rating)
        : asNumber(white?.rating),
      openingName: asString(opening?.name),
      color: whiteTop ? 'white' : 'black',
    });
  }
  return items;
}

export function mergeAndDedupeStreamers(
  lichessRaw: unknown,
  chessComRaw: unknown,
): WatchStreamer[] {
  const byKey = new Map<string, WatchStreamer>();

  // 1. Lichess live streamers (richer FIDE titles + live status headlines)
  if (Array.isArray(lichessRaw)) {
    for (const item of lichessRaw) {
      const rec = asRecord(item);
      const stream = asRecord(rec?.stream);
      const streamer = asRecord(rec?.streamer);
      if (!rec || !streamer) continue;

      const preferredService = asString(stream?.service)?.toLowerCase();
      const candidateUrls =
        preferredService === 'youtube'
          ? [streamer.youtube, streamer.twitch]
          : [streamer.twitch, streamer.youtube];

      let normalized: {
        url: string;
        platform: WatchStreamerPlatform;
        handle: string;
      } | null = null;
      for (const candidate of candidateUrls) {
        normalized = sanitizeExternalStreamUrl(candidate);
        if (normalized) break;
      }
      if (!normalized) continue;

      const canonicalKey = `${normalized.platform}:${normalized.handle}`;
      const displayName =
        asString(streamer.name) ?? asString(rec.name) ?? normalized.handle;

      byKey.set(canonicalKey, {
        id: canonicalKey,
        canonicalKey,
        displayName,
        handle: normalized.handle,
        title: asString(rec.title),
        avatarUrl: sanitizeExternalUrl(streamer.image),
        platform: normalized.platform,
        streamUrl: normalized.url,
        statusText: asString(stream?.status) ?? asString(streamer.headline),
        lang: asString(stream?.lang),
        sources: ['lichess'],
      });
    }
  }

  // 2. Chess.com live streamers (filter is_live === true and merge duplicates)
  const chessComRec = asRecord(chessComRaw);
  const chessComList = Array.isArray(chessComRec?.streamers)
    ? chessComRec.streamers
    : [];

  for (const item of chessComList) {
    const rec = asRecord(item);
    if (!rec || rec.is_live !== true) continue;

    const platforms = Array.isArray(rec.platforms) ? rec.platforms : [];
    const livePlatforms = platforms
      .map(asRecord)
      .filter((p): p is UnknownRecord => Boolean(p && p.is_live === true));

    const orderedCandidates: unknown[] = [
      ...livePlatforms
        .filter((p) => p.is_main_live_platform === true)
        .map((p) => p.stream_url ?? p.channel_url),
      ...livePlatforms.map((p) => p.stream_url ?? p.channel_url),
      rec.twitch_url,
    ];

    let normalized: {
      url: string;
      platform: WatchStreamerPlatform;
      handle: string;
    } | null = null;
    for (const candidate of orderedCandidates) {
      normalized = sanitizeExternalStreamUrl(candidate);
      if (normalized) break;
    }
    if (!normalized) continue;

    const canonicalKey = `${normalized.platform}:${normalized.handle}`;
    const existing = byKey.get(canonicalKey);
    const avatarUrl = sanitizeExternalUrl(rec.avatar);
    const username = asString(rec.username) ?? normalized.handle;

    if (existing) {
      const hasChessCom = existing.sources.some((src) => src === 'chess.com');
      byKey.set(canonicalKey, {
        ...existing,
        avatarUrl: existing.avatarUrl ?? avatarUrl,
        sources: hasChessCom
          ? existing.sources
          : [...existing.sources, 'chess.com'],
      });
    } else {
      byKey.set(canonicalKey, {
        id: canonicalKey,
        canonicalKey,
        displayName: username,
        handle: normalized.handle,
        avatarUrl,
        platform: normalized.platform,
        streamUrl: normalized.url,
        sources: ['chess.com'],
      });
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const titleScore = (s: WatchStreamer) =>
      (s.title ? 2 : 0) + s.sources.length;
    return (
      titleScore(b) - titleScore(a) ||
      a.displayName.localeCompare(b.displayName)
    );
  });
}

/** Parse a PGN `[%clk H:MM:SS]` or `[%clk H:MM:SS.d]` annotation to milliseconds. */
export function parseClkToMs(clkText: string): number | undefined {
  const match = clkText.match(
    /\[%clk\s+(\d+):(\d{1,2}):(\d{1,2})(?:\.(\d+))?\]/,
  );
  if (!match) return undefined;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const frac = match[4] ? Number(`0.${match[4]}`) : 0;
  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    !Number.isFinite(seconds)
  ) {
    return undefined;
  }
  return Math.round((hours * 3600 + minutes * 60 + seconds + frac) * 1000);
}

/**
 * Split a multi-game PGN stream chunk buffer into complete PGN documents plus
 * the trailing incomplete remainder.
 */
export function splitStreamedPgns(buffer: string): {
  complete: string[];
  remainder: string;
} {
  const normalized = buffer.replace(/\r\n/g, '\n');
  const starts: number[] = [];
  const headerPattern = /(?:^|\n\n)(?=\[Event\s+")/g;
  for (const match of normalized.matchAll(headerPattern)) {
    const idx = match.index === 0 ? 0 : match.index + 2;
    starts.push(idx);
  }
  if (starts.length === 0) {
    return { complete: [], remainder: normalized };
  }

  const complete: string[] = [];
  for (let i = 0; i < starts.length - 1; i++) {
    const chunk = normalized.slice(starts[i], starts[i + 1]).trim();
    if (chunk) complete.push(chunk);
  }

  const lastChunk = normalized.slice(starts[starts.length - 1]);
  // A complete PGN emitted by Lichess broadcast stream ends with "\n\n\n" or "\n\n"
  // after the movetext (containing both headers and a body separated by a blank line).
  const doubleBreak = lastChunk.indexOf('\n\n');
  if (doubleBreak !== -1 && /\n\n\s*$/.test(lastChunk.slice(doubleBreak + 2))) {
    const trimmed = lastChunk.trim();
    if (trimmed) complete.push(trimmed);
    return { complete, remainder: '' };
  }

  return { complete, remainder: lastChunk };
}
