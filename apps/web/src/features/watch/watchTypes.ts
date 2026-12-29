import type { ClockAnchor, MoveLogEntry } from '@/shared/board/playGameShared';
import type { WatchSection } from '@/shared/lib/navigationTypes';

export type { WatchSection };

export type WatchTvChannelKey =
  'best' | 'blitz' | 'bullet' | 'rapid' | 'classical' | 'ultraBullet' | 'bot';

export interface WatchTvChannelMeta {
  key: WatchTvChannelKey;
  label: string;
  speed: 'bullet' | 'blitz' | 'rapid' | 'classical' | 'bot';
}

export const WATCH_TV_CHANNELS: readonly WatchTvChannelMeta[] = [
  { key: 'best', label: 'Top Rated', speed: 'blitz' },
  { key: 'blitz', label: 'Blitz', speed: 'blitz' },
  { key: 'bullet', label: 'Bullet', speed: 'bullet' },
  { key: 'rapid', label: 'Rapid', speed: 'rapid' },
  { key: 'classical', label: 'Classical', speed: 'classical' },
  { key: 'ultraBullet', label: 'UltraBullet', speed: 'bullet' },
  { key: 'bot', label: 'Bots', speed: 'bot' },
];

export interface WatchBroadcastInfo {
  format?: string;
  tc?: string;
  fideTC?: string;
  location?: string;
  timeZone?: string;
  website?: string;
  standings?: string;
}

export interface WatchBroadcastRoundSummary {
  id: string;
  name: string;
  slug?: string;
  ongoing: boolean;
  finished: boolean;
  startsAt?: number;
  finishedAt?: number;
  url?: string;
}

export interface WatchBroadcastSummary {
  tourId: string;
  name: string;
  groupName?: string;
  image?: string;
  tier: number;
  dates?: [number, number?];
  url?: string;
  info: WatchBroadcastInfo;
  round: WatchBroadcastRoundSummary;
}

export interface WatchBroadcastGroupTour {
  id: string;
  name: string;
  active: boolean;
  live: boolean;
}

export interface WatchBroadcastDetail {
  tourId: string;
  name: string;
  image?: string;
  tier: number;
  url?: string;
  info: WatchBroadcastInfo;
  defaultRoundId?: string;
  rounds: WatchBroadcastRoundSummary[];
  groupName?: string;
  groupTours: WatchBroadcastGroupTour[];
}

export interface WatchPlayer {
  name: string;
  title?: string;
  rating?: number;
  fed?: string;
  fideId?: number;
  clockMs?: number;
}

export interface WatchBroadcastBoard {
  id: string;
  name: string;
  fen: string;
  lastMove?: string;
  thinkTimeSec?: number;
  status: string;
  white: WatchPlayer;
  black: WatchPlayer;
  pgn?: string;
  openingName?: string;
  eco?: string;
}

export interface WatchBroadcastRoundDetail {
  round: WatchBroadcastRoundSummary;
  tourId: string;
  tourName: string;
  groupName?: string;
  groupTours: WatchBroadcastGroupTour[];
  games: WatchBroadcastBoard[];
}

export interface WatchPlayingNowItem {
  gameId: string;
  channel: WatchTvChannelKey;
  channelLabel: string;
  speed: WatchTvChannelMeta['speed'];
  playerName: string;
  title?: string;
  rating?: number;
  opponentName?: string;
  opponentTitle?: string;
  opponentRating?: number;
  openingName?: string;
  color: 'white' | 'black';
}

export type WatchStreamerPlatform = 'twitch' | 'youtube';

export interface WatchStreamer {
  id: string;
  canonicalKey: string;
  displayName: string;
  handle: string;
  title?: string;
  avatarUrl?: string;
  platform: WatchStreamerPlatform;
  streamUrl: string;
  statusText?: string;
  lang?: string;
  sources: readonly ('lichess' | 'chess.com')[];
}

export interface WatchScheduleBlock {
  id: string;
  tourId: string;
  roundId: string;
  title: string;
  subtitle: string;
  startsAt: number;
  endsAt: number;
  tier: number;
  isLive: boolean;
  tone: 'major' | 'standard';
}

export interface WatchBroadcastTopSnapshot {
  live: WatchBroadcastSummary[];
  upcoming: WatchBroadcastSummary[];
  past: WatchBroadcastSummary[];
  schedule: WatchScheduleBlock[];
}

export interface WatchHubSnapshot {
  broadcasts: WatchBroadcastTopSnapshot;
  playingNow: WatchPlayingNowItem[];
  streamers: WatchStreamer[];
  errors: {
    broadcasts?: string;
    tv?: string;
    streamers?: string;
  };
  fetchedAt: number;
}

export type WatchLiveSource = 'broadcast' | 'tv' | 'game';

export type WatchStreamStatus =
  | 'idle'
  | 'connecting'
  | 'live'
  | 'reconnecting'
  | 'paused'
  | 'finished'
  | 'error';

export interface WatchLiveGameState {
  source: WatchLiveSource;
  streamKey: string;
  title: string;
  subtitle?: string;
  tourId?: string;
  roundId?: string;
  gameId?: string;
  channel?: WatchTvChannelKey;
  white: WatchPlayer;
  black: WatchPlayer;
  initialFen: string;
  fen: string;
  moves: MoveLogEntry[];
  lastMove?: string;
  clocksMs?: { w: number; b: number };
  clockAnchor: ClockAnchor | null;
  status: string;
  openingName?: string;
  eco?: string;
  pgn?: string;
}

export interface WatchTarget {
  source: WatchLiveSource;
  tourId?: string;
  roundId?: string;
  gameId?: string;
  channel?: WatchTvChannelKey;
}
