import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ImportedGame } from './data';
import {
  clearStoredLichessSession,
  persistLichessProfile,
  persistLichessToken,
} from './lichess';
import { createLichessAccountController } from './useLichessAccount';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => {
      map.delete(key);
    },
    setItem: (key, value) => {
      map.set(key, String(value));
    },
  };
}

describe('createLichessAccountController', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    vi.stubGlobal('sessionStorage', createMemoryStorage());
    clearStoredLichessSession();
  });

  afterEach(() => {
    clearStoredLichessSession();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('restores stored session, refreshes ratings/stats/playing games, and auto-syncs into recent games', async () => {
    persistLichessToken({
      accessToken: 'lip_saved',
      tokenType: 'Bearer',
      scope: 'board:play',
      expiresAt: Date.now() + 600_000,
      createdAt: Date.now(),
    });
    persistLichessProfile({
      id: 'alice',
      username: 'Alice',
      perfs: { rapid: { rating: 1700, games: 50, prog: 5 } },
      count: { all: 50, win: 25, loss: 20, draw: 5 },
      fetchedAt: Date.now() - 10_000,
    });

    const syncedGames: ImportedGame[] = [
      {
        id: 'lichess:https://lichess.org/g1',
        source: 'lichess',
        pgn: '[Site "https://lichess.org/g1"]\n[White "Alice"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 1-0',
        white: 'Alice',
        black: 'Bob',
        result: '1-0',
      },
    ];
    const importGames = vi.fn(async () => syncedGames);
    const remember = vi.fn(async () => {});

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/account')) {
        return Response.json({
          id: 'alice',
          username: 'Alice',
          title: 'WIM',
          perfs: {
            rapid: { rating: 1755, games: 55, prog: 22 },
            blitz: { rating: 1680, games: 80, prog: -4 },
          },
          count: { all: 135, win: 70, loss: 55, draw: 10, playing: 2 },
        });
      }
      if (url.endsWith('/api/account/playing')) {
        return Response.json({
          nowPlaying: [
            {
              fullId: 'g100full',
              gameId: 'g100',
              fen: 'startpos',
              color: 'white',
              status: { id: 20, name: 'started' },
              variant: { key: 'standard', name: 'Standard' },
              speed: 'rapid',
              perf: 'rapid',
              rated: true,
              hasMoved: true,
              opponent: { id: 'carol', username: 'Carol', rating: 1740 },
              isMyTurn: false,
            },
            {
              fullId: 'g200full',
              gameId: 'g200',
              fen: 'startpos',
              color: 'black',
              status: { id: 20, name: 'started' },
              variant: { key: 'standard', name: 'Standard' },
              speed: 'classical',
              perf: 'classical',
              rated: true,
              hasMoved: true,
              opponent: { id: 'dave', username: 'Dave', rating: 1810 },
              isMyTurn: true,
            },
          ],
        });
      }
      if (url.endsWith('/api/token')) {
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected fetch ${url}`);
    });

    const controller = createLichessAccountController({
      fetchFn: fetchMock as unknown as typeof fetch,
      importGames,
      recent: { remember },
      defaultAutoSync: true,
    });

    await controller.initialize();
    await vi.waitFor(() => expect(remember).toHaveBeenCalledTimes(1));

    const state = controller.getState();
    expect(state.status).toBe('signed_in');
    expect(state.profile?.title).toBe('WIM');
    expect(state.ratings?.rapid?.rating).toBe(1755);
    expect(state.stats?.playing).toBe(2);
    // Prioritizes the game where it is the user's turn
    expect(state.activeGame?.gameId).toBe('g200');
    expect(importGames).toHaveBeenCalledWith(
      'Alice',
      expect.objectContaining({ limit: 5 }),
    );
    expect(remember).toHaveBeenCalledWith('lichess', 'Alice', syncedGames);

    // Toggle autoSync persists preference
    controller.toggleAutoSync();
    expect(controller.getState().autoSync).toBe(false);
    expect(localStorage.getItem('openchess-lichess-autosync')).toBe('off');

    await controller.logout();
    expect(controller.getState().status).toBe('signed_out');
    expect(controller.getState().profile).toBeNull();
    expect(controller.getState().activeGame).toBeNull();
    controller.dispose();
  });

  it('clears expired/revoked session on 401 refresh', async () => {
    persistLichessToken({
      accessToken: 'lip_revoked',
      tokenType: 'Bearer',
      scope: 'board:play',
      expiresAt: null,
      createdAt: Date.now(),
    });

    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ error: 'Invalid token' }), { status: 401 }),
    );

    const controller = createLichessAccountController({
      fetchFn: fetchMock as unknown as typeof fetch,
    });
    await controller.initialize();

    expect(controller.getState().status).toBe('signed_out');
    expect(controller.getState().token).toBeNull();
    expect(controller.getState().error).toMatch(/expired/i);
    controller.dispose();
  });
});
