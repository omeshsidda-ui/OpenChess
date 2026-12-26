import { Chess } from 'chess.js';
import { db, type ImportedGame } from '@/shared/data';
import { randomId } from '@/shared/lib/randomId';
import {
  readStorageItem,
  removeStorageItem,
  writeStorageItem,
} from '@/shared/lib/safeStorage';
import type { ClockAnchor, MoveLogEntry } from './playGameShared';

type Mode = 'bot' | 'pass-and-play';

function readJson(key: string): unknown {
  try {
    return JSON.parse(readStorageItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export function createMatchRecovery<T>(
  mode: Mode,
  enabled: boolean | undefined,
) {
  const key = `openchess-${mode}-match-v1`;
  const owner = enabled ? randomId() : '';
  let lastWrite = enabled ? readStorageItem(key) : null;

  return {
    read: () =>
      enabled
        ? ((readJson(key) as { match?: Partial<T> } | null)?.match ?? null)
        : null,
    save(snapshot: T, newMatch = false) {
      if (!enabled) return;
      const previous = readStorageItem(key);
      if (!newMatch && previous !== lastWrite) return;
      const next = JSON.stringify({ owner, match: snapshot });
      writeStorageItem(key, next);
      lastWrite = readStorageItem(key) === next ? next : previous;
    },
    clear() {
      if (!enabled || readStorageItem(key) !== lastWrite) return;
      removeStorageItem(key);
      if (readStorageItem(key) === null) lastWrite = null;
    },
  };
}

export function validMatchClocks(
  value: unknown,
  timed: boolean,
): value is ClockAnchor['snapshot'] | null {
  if (!timed) return value === null;
  if (!value || typeof value !== 'object' || !('w' in value) || !('b' in value))
    return false;
  return [value.w, value.b].every(
    (ms) => typeof ms === 'number' && Number.isFinite(ms) && ms >= 0,
  );
}

export function replayLocalMatch(
  startFen: string,
  moves: unknown,
  timed: boolean,
) {
  if (!Array.isArray(moves)) return null;
  try {
    const board = new Chess(startFen);
    const history: MoveLogEntry[] = [];
    for (const [index, move] of moves.entries()) {
      if (
        typeof move?.uci !== 'string' ||
        !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move.uci) ||
        typeof move.id !== 'string' ||
        !validMatchClocks(move.clocksAfter ?? null, timed) ||
        board.isGameOver()
      )
        return null;
      const played = board.move({
        from: move.uci.slice(0, 2),
        to: move.uci.slice(2, 4),
        promotion: move.uci[4],
      });
      history.push({
        id: move.id,
        ply: index + 1,
        san: played.san,
        uci: played.lan,
        fen: board.fen(),
        clocksAfter: move.clocksAfter,
      });
    }
    return { board, history };
  } catch {
    return null;
  }
}

export function watchMatchClock(
  enabled: boolean | undefined,
  save: () => void,
) {
  if (!enabled) return () => {};
  function onVisibilityChange() {
    if (document.visibilityState === 'hidden') save();
  }
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', save);
  return () => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pagehide', save);
  };
}

const resultsKey = 'openchess-pending-local-results-v1';

function pendingResults(): ImportedGame[] {
  const entries = readJson(resultsKey);
  return Array.isArray(entries)
    ? entries.filter(
        (entry) =>
          typeof entry?.id === 'string' &&
          typeof entry.pgn === 'string' &&
          (entry.source === 'bot' || entry.source === 'pass-and-play'),
      )
    : [];
}

function forgetResult(id: string) {
  const remaining = pendingResults().filter((entry) => entry.id !== id);
  if (remaining.length) writeStorageItem(resultsKey, JSON.stringify(remaining));
  else removeStorageItem(resultsKey);
}

export function saveLocalResult(
  entry: ImportedGame,
  save: (entry: ImportedGame) => Promise<unknown>,
  recover: boolean | undefined,
) {
  if (recover)
    writeStorageItem(resultsKey, JSON.stringify([...pendingResults(), entry]));
  return save(entry).then(() => {
    if (recover) forgetResult(entry.id);
  });
}

export async function recoverLocalResults() {
  for (const entry of pendingResults()) {
    try {
      await db.transaction('rw', db.games, async () => {
        if (!(await db.games.get(entry.id))) await db.games.add(entry);
      });
      forgetResult(entry.id);
    } catch {
      // Keep the result for the next attempt if the game library is unavailable.
    }
  }
}
