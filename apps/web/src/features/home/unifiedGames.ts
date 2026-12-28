import {
  pgnHeader,
  type GameSource,
  type ImportedGame,
  type Provider,
} from '@/shared/data';
import { playerColor, type RecentGames } from './useRecentGames';

export type UnifiedOutcomeTone = 'win' | 'loss' | 'draw' | 'neutral';
export type SpeedIconBucket =
  | 'bot'
  | 'pass-and-play'
  | 'bullet'
  | 'blitz'
  | 'rapid'
  | 'classical'
  | 'daily';

export type UnifiedGameItem = {
  key: string;
  game: ImportedGame;
  isSaved: boolean;
  source: GameSource;
  sourceLabel: string;
  selfColor?: 'white' | 'black';
  opponent?: string;
  opponentRating?: string;
  whiteElo?: string;
  blackElo?: string;
  selfAccuracy?: number;
  compactAccuracy?: number;
  outcomeLabel: string;
  outcomeTone: UnifiedOutcomeTone;
  timeControlLabel: string;
  compactTimeControl: string;
  isFast: boolean;
  speedBucket: SpeedIconBucket;
  dateLabel: string;
  shortDateLabel: string;
  sortTimestamp: number;
};

const SOURCE_NAMES: Record<GameSource, string> = {
  lichess: 'Lichess',
  'chess.com': 'Chess.com',
  bot: 'vs Bots',
  'pass-and-play': 'Pass & Play',
  paste: 'PGN / FEN',
};

function cleanElo(raw: string): string | undefined {
  const trimmed = raw.trim();
  return trimmed && trimmed !== '?' && trimmed !== '-' ? trimmed : undefined;
}

export function formatVerboseTimeControl(raw?: string): string {
  if (!raw) return '';
  const match = /^(\d+)(?:\+(\d+))?$/.exec(raw.trim());
  if (!match) return raw;
  const seconds = Number(match[1]);
  const base = seconds % 60 ? `${seconds}s` : `${seconds / 60} min`;
  return Number(match[2]) ? `${base} + ${match[2]}s` : base;
}

export function formatShortTimeControl(raw?: string): string {
  if (!raw) return '';
  const match = /^(\d+)(?:\+(\d+))?$/.exec(raw.trim());
  if (!match) return raw;
  const seconds = Number(match[1]);
  const inc = Number(match[2] || 0);
  if (seconds % 60) return inc ? `${seconds}s+${inc}` : `${seconds}s`;
  const mins = seconds / 60;
  return inc ? `${mins}+${inc}` : `${mins} min`;
}

export function isFastControl(raw?: string): boolean {
  const match = raw ? /^(\d+)/.exec(raw.trim()) : null;
  return match ? Number(match[1]) < 600 : false;
}

export function classifySpeedBucket(
  source: GameSource,
  rawTimeControl?: string,
): SpeedIconBucket {
  if (source === 'bot') return 'bot';
  if (source === 'pass-and-play') return 'pass-and-play';
  const trimmed = rawTimeControl?.trim() ?? '';
  if (!trimmed) return 'rapid';
  if (trimmed.includes('/') || /day|correspondence|daily/i.test(trimmed)) {
    return 'daily';
  }
  const match = /^(\d+)(?:\+(\d+))?$/.exec(trimmed);
  if (!match) return 'rapid';
  const baseSeconds = Number(match[1]);
  const incSeconds = Number(match[2] || 0);
  const estimated = baseSeconds + incSeconds * 40;
  if (estimated < 180) return 'bullet';
  if (estimated < 480) return 'blitz';
  if (estimated >= 1500) return 'classical';
  return 'rapid';
}

function parsePlayedTimestamp(game: ImportedGame): number {
  if (game.playedAt) {
    if (/^\d{4}\.\d{2}\.\d{2}$/.test(game.playedAt)) {
      const datePart = game.playedAt.replace(/\./g, '-');
      const utcTime = pgnHeader(game.pgn, 'UTCTime');
      const ms = Date.parse(utcTime ? `${datePart}T${utcTime}Z` : datePart);
      if (Number.isFinite(ms)) return ms;
    } else {
      const ms = Date.parse(game.playedAt);
      if (Number.isFinite(ms)) return ms;
    }
  }
  const utcDate = pgnHeader(game.pgn, 'UTCDate') || pgnHeader(game.pgn, 'Date');
  if (utcDate && !utcDate.includes('?')) {
    const datePart = utcDate.replace(/\./g, '-');
    const utcTime = pgnHeader(game.pgn, 'UTCTime');
    const ms = Date.parse(utcTime ? `${datePart}T${utcTime}Z` : datePart);
    if (Number.isFinite(ms)) return ms;
  }
  return game.savedAt ?? 0;
}

function canonicalSiteUrl(game: ImportedGame): string | undefined {
  const raw = (game.url || pgnHeader(game.pgn, 'Site')).trim();
  if (!/^https?:\/\//i.test(raw)) return undefined;
  return raw.replace(/\/+$/, '').toLowerCase();
}

function normalizedMovesSignature(pgn: string): string {
  const body = pgn
    .replace(/^\[[^\]]*\]\s*/gm, ' ')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return body.slice(0, 140).toLowerCase();
}

function dedupeKeys(game: ImportedGame): string[] {
  const keys = [`id:${game.id}`];
  const site = canonicalSiteUrl(game);
  if (site) keys.push(`site:${site}`);
  const moves = normalizedMovesSignature(game.pgn);
  if (moves) {
    keys.push(
      `sig:${game.white.toLowerCase()}|${game.black.toLowerCase()}|${game.result}|${moves}`,
    );
  }
  return keys;
}

function detectSelfColor(
  game: ImportedGame,
  feedUsernames: Partial<Record<Provider, string>>,
  lichessUsername?: string,
): 'white' | 'black' | undefined {
  if (game.source === 'bot') {
    if (game.white === 'You') return 'white';
    if (game.black === 'You') return 'black';
  }
  if (game.source === 'lichess') {
    const user = feedUsernames.lichess ?? lichessUsername;
    const match = playerColor(game, user);
    if (match) return match;
  }
  if (game.source === 'chess.com') {
    const match = playerColor(game, feedUsernames['chess.com']);
    if (match) return match;
  }
  for (const user of [
    lichessUsername,
    feedUsernames.lichess,
    feedUsernames['chess.com'],
  ]) {
    const match = playerColor(game, user);
    if (match) return match;
  }
  return undefined;
}

function formatOutcome(
  result: string,
  selfColor?: 'white' | 'black',
): { label: string; tone: UnifiedOutcomeTone } {
  if (result === '1/2-1/2') {
    return { label: selfColor ? 'Draw' : '1/2-1/2', tone: 'draw' };
  }
  if (result === '1-0' || result === '0-1') {
    if (selfColor) {
      const won = (result === '1-0') === (selfColor === 'white');
      return { label: won ? 'Win' : 'Loss', tone: won ? 'win' : 'loss' };
    }
    return { label: result, tone: 'neutral' };
  }
  return { label: result === '*' || !result ? '—' : result, tone: 'neutral' };
}

function buildItem(
  game: ImportedGame,
  isSaved: boolean,
  feedUsernames: Partial<Record<Provider, string>>,
  lichessUsername?: string,
): UnifiedGameItem {
  const selfColor = detectSelfColor(game, feedUsernames, lichessUsername);
  const whiteElo = cleanElo(pgnHeader(game.pgn, 'WhiteElo'));
  const blackElo = cleanElo(pgnHeader(game.pgn, 'BlackElo'));
  const opponent =
    selfColor === 'white'
      ? game.black
      : selfColor === 'black'
        ? game.white
        : undefined;
  const opponentRating =
    selfColor === 'white'
      ? blackElo
      : selfColor === 'black'
        ? whiteElo
        : undefined;
  const selfAccuracy =
    selfColor && game.accuracy?.[selfColor] != null
      ? (game.accuracy[selfColor] ?? undefined)
      : undefined;
  let compactAccuracy = selfAccuracy;
  if (compactAccuracy === undefined && game.accuracy) {
    const scores = [game.accuracy.white, game.accuracy.black].filter(
      (value): value is number =>
        typeof value === 'number' && Number.isFinite(value),
    );
    if (scores.length > 0) {
      compactAccuracy =
        scores.reduce((sum, score) => sum + score, 0) / scores.length;
    }
  }
  const { label: outcomeLabel, tone: outcomeTone } = formatOutcome(
    game.result,
    selfColor,
  );
  const rawTc = game.timeControl || pgnHeader(game.pgn, 'TimeControl');
  const timeControlLabel = formatVerboseTimeControl(rawTc);
  const compactTimeControl = formatShortTimeControl(rawTc);
  const sortTimestamp = parsePlayedTimestamp(game);

  let dateLabel = '';
  let shortDateLabel = '';
  if (game.playedAt) {
    const parsed = new Date(
      /^\d{4}\.\d{2}\.\d{2}$/.test(game.playedAt)
        ? game.playedAt.replace(/\./g, '-')
        : game.playedAt,
    );
    if (!Number.isNaN(parsed.getTime())) {
      shortDateLabel = parsed.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      dateLabel = /^\d{4}\.\d{2}\.\d{2}$/.test(game.playedAt)
        ? shortDateLabel
        : parsed.toLocaleString(undefined, {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          });
    }
  } else if (game.savedAt) {
    const parsed = new Date(game.savedAt);
    if (!Number.isNaN(parsed.getTime())) {
      shortDateLabel = parsed.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      dateLabel = shortDateLabel;
    }
  }

  return {
    key: game.id,
    game,
    isSaved,
    source: game.source,
    sourceLabel: SOURCE_NAMES[game.source] ?? game.source,
    selfColor,
    opponent,
    opponentRating,
    whiteElo,
    blackElo,
    selfAccuracy,
    compactAccuracy,
    outcomeLabel,
    outcomeTone,
    timeControlLabel,
    compactTimeControl,
    isFast: isFastControl(rawTc),
    speedBucket: classifySpeedBucket(game.source, rawTc),
    dateLabel,
    shortDateLabel,
    sortTimestamp,
  };
}

export function mergeUnifiedGames({
  saved,
  recent,
  lichessUsername,
}: {
  saved: readonly ImportedGame[];
  recent?: Pick<RecentGames, 'feeds'>;
  lichessUsername?: string;
}): UnifiedGameItem[] {
  const feedUsernames: Partial<Record<Provider, string>> = {};
  for (const feed of recent?.feeds ?? []) {
    feedUsernames[feed.source] = feed.username;
  }

  const keyToIndex = new Map<string, number>();
  const merged: { game: ImportedGame; isSaved: boolean }[] = [];

  for (const entry of saved) {
    const index = merged.length;
    merged.push({ game: entry, isSaved: true });
    for (const k of dedupeKeys(entry)) {
      if (!keyToIndex.has(k)) keyToIndex.set(k, index);
    }
  }

  for (const feed of recent?.feeds ?? []) {
    for (const feedGame of feed.games) {
      const keys = dedupeKeys(feedGame);
      const existingIndex = keys
        .map((k) => keyToIndex.get(k))
        .find((idx): idx is number => idx !== undefined);

      if (existingIndex !== undefined) {
        const current = merged[existingIndex];
        const mergedWhiteAcc =
          current.game.accuracy?.white ?? feedGame.accuracy?.white ?? null;
        const mergedBlackAcc =
          current.game.accuracy?.black ?? feedGame.accuracy?.black ?? null;
        const mergedAccuracy =
          mergedWhiteAcc !== null || mergedBlackAcc !== null
            ? { white: mergedWhiteAcc, black: mergedBlackAcc }
            : undefined;
        merged[existingIndex] = {
          isSaved: current.isSaved,
          game: {
            ...feedGame,
            ...current.game,
            ...(mergedAccuracy ? { accuracy: mergedAccuracy } : {}),
            playedAt: current.game.playedAt ?? feedGame.playedAt,
            timeControl: current.game.timeControl ?? feedGame.timeControl,
            url: current.game.url ?? feedGame.url,
          },
        };
      } else {
        const index = merged.length;
        merged.push({ game: feedGame, isSaved: false });
        for (const k of keys) {
          if (!keyToIndex.has(k)) keyToIndex.set(k, index);
        }
      }
    }
  }

  return merged
    .map(({ game, isSaved }) =>
      buildItem(game, isSaved, feedUsernames, lichessUsername),
    )
    .sort((a, b) => {
      if (b.sortTimestamp !== a.sortTimestamp) {
        return b.sortTimestamp - a.sortTimestamp;
      }
      return 0;
    });
}

export function filterUnifiedGames(
  items: readonly UnifiedGameItem[],
  query: string,
  sourceFilter: string,
): UnifiedGameItem[] {
  const trimmed = query.trim().toLowerCase();
  return items.filter(
    (item) =>
      (sourceFilter === 'all' || item.source === sourceFilter) &&
      (!trimmed ||
        `${item.game.white} ${item.game.black}`
          .toLowerCase()
          .includes(trimmed)),
  );
}
