import { describe, expect, it, vi } from 'vitest';
import type { Feed, ImportedGame } from '@/shared/data';
import { createRecentGamesManager } from './useRecentGames';

function sampleGame(id: string): ImportedGame {
  return {
    id,
    pgn: '[White "Alice"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 1-0',
    source: 'lichess',
    white: 'Alice',
    black: 'Bob',
    result: '1-0',
    savedAt: 1_000,
  };
}

describe('createRecentGamesManager', () => {
  it('enforces the 5-minute auto-refresh throttle and 15-second manual cooldown', async () => {
    let clock = 1_000_000;
    const loadGames = vi.fn().mockResolvedValue([sampleGame('g1')]);
    const commitFeedIfUnchanged = vi.fn().mockResolvedValue(undefined);
    const manager = createRecentGamesManager({
      loadGames,
      commitFeedIfUnchanged,
      putFeed: vi.fn().mockResolvedValue(undefined),
      deleteFeed: vi.fn().mockResolvedValue(undefined),
      now: () => clock,
    });

    const recentFeed: Feed = {
      source: 'lichess',
      username: 'Alice',
      games: [sampleGame('g0')],
      checkedAt: clock - 60_000, // 1 min ago (< 5 min)
    };

    // Auto refresh within 5 minutes is skipped quietly
    await manager.update(recentFeed, false);
    expect(loadGames).not.toHaveBeenCalled();
    expect(manager.getMessages().lichess).toBeUndefined();

    // First manual refresh proceeds immediately
    await manager.update(recentFeed, true);
    expect(loadGames).toHaveBeenCalledTimes(1);
    expect(commitFeedIfUnchanged).toHaveBeenCalledTimes(1);
    expect(manager.getMessages().lichess).toBe('');

    // Manual refresh within 15 seconds hits cooldown without hitting network
    clock += 5_000;
    await manager.update(recentFeed, true);
    expect(loadGames).toHaveBeenCalledTimes(1);
    expect(manager.getMessages().lichess).toMatch(/wait a few seconds/i);

    // After 5 minutes from checkedAt/last, auto refresh runs again
    clock += 300_000;
    await manager.update(recentFeed, false);
    expect(loadGames).toHaveBeenCalledTimes(2);
    expect(manager.getMessages().lichess).toBe('');
  });

  it('aborts in-flight refresh cleanly on remember/remove or abortAll without clobbering state', async () => {
    let clock = 500_000;
    let capturedSignal: AbortSignal | undefined;
    let resolveLoad!: (games: ImportedGame[]) => void;

    const loadGames = vi.fn(
      (
        _source: Feed['source'],
        _username: string,
        opts: { signal: AbortSignal },
      ) => {
        capturedSignal = opts.signal;
        return new Promise<ImportedGame[]>((resolve) => {
          resolveLoad = resolve;
        });
      },
    );
    const putFeed = vi.fn().mockResolvedValue(undefined);
    const deleteFeed = vi.fn().mockResolvedValue(undefined);
    const commitFeedIfUnchanged = vi.fn().mockResolvedValue(undefined);

    const manager = createRecentGamesManager({
      loadGames,
      commitFeedIfUnchanged,
      putFeed,
      deleteFeed,
      now: () => clock,
    });

    const staleFeed: Feed = {
      source: 'lichess',
      username: 'Alice',
      games: [],
      checkedAt: 100_000,
    };

    const inFlight = manager.update(staleFeed, true);
    expect(manager.getMessages().lichess).toBe('Refreshing…');
    expect(capturedSignal?.aborted).toBe(false);

    // Remembering a newer feed cancels the in-flight request before resolving
    await manager.remember('lichess', 'Alice', [sampleGame('fresh')]);
    expect(capturedSignal?.aborted).toBe(true);
    expect(putFeed).toHaveBeenCalledWith(
      {
        source: 'lichess',
        username: 'Alice',
        games: [sampleGame('fresh')],
        checkedAt: clock,
      },
      undefined,
    );
    expect(manager.getMessages().lichess).toBeUndefined();

    // Even when the aborted network promise finally resolves, no commit runs
    resolveLoad([sampleGame('stale')]);
    await inFlight;
    expect(commitFeedIfUnchanged).not.toHaveBeenCalled();

    // abortAll cancels any active refresh (e.g., on unmount)
    clock += 20_000;
    const secondLoad = vi.fn(
      (
        _source: Feed['source'],
        _username: string,
        opts: { signal: AbortSignal },
      ) => {
        capturedSignal = opts.signal;
        return new Promise<ImportedGame[]>(() => {});
      },
    );
    const manager2 = createRecentGamesManager({
      loadGames: secondLoad,
      commitFeedIfUnchanged,
      putFeed,
      deleteFeed,
      now: () => clock,
    });
    void manager2.update(staleFeed, true);
    expect(capturedSignal?.aborted).toBe(false);
    manager2.abortAll();
    expect(capturedSignal?.aborted).toBe(true);

    // Empty response surfaces helpful status error message
    const emptyManager = createRecentGamesManager({
      loadGames: vi.fn().mockResolvedValue([]),
      commitFeedIfUnchanged,
      now: () => clock,
    });
    await emptyManager.update(staleFeed, true);
    expect(emptyManager.getMessages().lichess).toMatch(
      /No recent games found/i,
    );
  });
});
