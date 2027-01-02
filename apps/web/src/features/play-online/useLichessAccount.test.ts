import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ImportedGame } from '@/shared/data';
import {
  beginLichessLogin,
  clearStoredLichessSession,
  getStoredLichessSession,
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
    expect(remember).toHaveBeenCalledWith(
      'lichess',
      'Alice',
      syncedGames,
      expect.any(AbortSignal),
    );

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

  function storeSession(username: string) {
    persistLichessToken({
      accessToken: `lip_${username}`,
      tokenType: 'Bearer',
      scope: 'board:play',
      expiresAt: null,
      createdAt: Date.now(),
    });
    persistLichessProfile(profile(username));
  }

  function profile(username: string, rating = 1700) {
    return {
      id: username.toLowerCase(),
      username,
      perfs: { rapid: { rating, games: 10, prog: 0 } },
      count: { all: 10, win: 5, loss: 4, draw: 1 },
      fetchedAt: Date.now(),
    };
  }

  function deferred<T>() {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((done) => {
      resolve = done;
    });
    return { promise, resolve };
  }

  const game: ImportedGame = {
    id: 'lichess:synthetic',
    source: 'lichess',
    pgn: '[Result "1-0"]\n\n1. e4 e5 1-0',
    white: 'Alice',
    black: 'Bob',
    result: '1-0',
  };

  it('reports empty and successful syncs, keeps errors separate, and coalesces duplicate requests', async () => {
    storeSession('Alice');
    const pending = deferred<ImportedGame[]>();
    const importGames = vi
      .fn(async () => [game])
      .mockImplementationOnce(() => pending.promise)
      .mockRejectedValueOnce(new Error('Games are temporarily unavailable.'));
    const remember = vi.fn(async () => {});
    const controller = createLichessAccountController({
      fetchFn: async (url) =>
        String(url).endsWith('/playing')
          ? Response.json({ nowPlaying: [] })
          : Response.json(profile('Alice')),
      importGames,
      recent: { remember },
    });
    await controller.initialize();
    const first = controller.syncRecentGames();
    const duplicate = controller.syncRecentGames();
    pending.resolve([]);
    await Promise.all([first, duplicate]);
    expect(importGames).toHaveBeenCalledTimes(1);
    expect(remember).not.toHaveBeenCalled();
    expect(controller.getState().syncResult).toEqual({
      checkedAt: expect.any(Number),
      count: 0,
    });

    await controller.syncRecentGames();
    expect(controller.getState().error).toBeNull();
    expect(controller.getState().syncError).toBe(
      'Games are temporarily unavailable.',
    );
    expect(controller.getState().syncResult?.count).toBe(0);
    await controller.refreshRatings();
    expect(controller.getState().syncError).toBe(
      'Games are temporarily unavailable.',
    );

    await controller.syncRecentGames();
    expect(controller.getState().syncError).toBeNull();
    expect(controller.getState().syncResult?.count).toBe(1);
    await controller.logout();
    expect(controller.getState().syncResult).toBeNull();
    expect(controller.getState().syncError).toBeNull();
    controller.dispose();
  });

  it('coalesces ratings refreshes without syncing games even with automatic sync enabled', async () => {
    storeSession('Alice');
    const ratings = deferred<Response>();
    const importGames = vi.fn(async () => []);
    const accountFetch = vi
      .fn(async () => Response.json(profile('Alice')))
      .mockImplementationOnce(async () => Response.json(profile('Alice')))
      .mockImplementationOnce(() => ratings.promise);
    const controller = createLichessAccountController({
      defaultAutoSync: true,
      importGames,
      fetchFn: async (url) =>
        String(url).endsWith('/playing')
          ? Response.json({ nowPlaying: [] })
          : accountFetch(),
    });
    await controller.initialize();
    await vi.waitFor(() => expect(controller.getState().syncing).toBe(false));
    const first = controller.refreshRatings();
    const duplicate = controller.refreshRatings();
    expect(controller.getState().refreshing).toBe(true);
    ratings.resolve(Response.json(profile('Alice', 1800)));
    await Promise.all([first, duplicate]);
    expect(accountFetch).toHaveBeenCalledTimes(2);
    expect(importGames).toHaveBeenCalledTimes(1);
    expect(controller.getState().ratings?.rapid?.rating).toBe(1800);
    expect(controller.getState().refreshing).toBe(false);
    controller.dispose();
  });

  it.each([
    { sessionEnd: 'logout', playingStatus: 200 },
    { sessionEnd: 'unauthorized', playingStatus: 401 },
    { sessionEnd: 'failed refresh then logout', playingStatus: 502 },
  ])(
    'blocks pending games and ratings from a previous session after $sessionEnd',
    async ({ playingStatus }) => {
      storeSession('Alice');
      const games = deferred<ImportedGame[]>();
      const ratings = deferred<Response>();
      const importGames = vi.fn(() => games.promise);
      const remember = vi.fn(async () => {});
      const accountFetch = vi
        .fn(async () => Response.json(profile('Bob', 1950)))
        .mockResolvedValueOnce(Response.json(profile('Alice')))
        .mockImplementationOnce(() => ratings.promise);
      let status = 200;
      const controller = createLichessAccountController({
        importGames,
        recent: { remember },
        fetchFn: async (url) => {
          if (String(url).endsWith('/playing')) {
            return status === 200
              ? Response.json({ nowPlaying: [] })
              : new Response(null, { status });
          }
          if (String(url).endsWith('/token'))
            return new Response(null, { status: 204 });
          return accountFetch();
        },
      });
      await controller.initialize();
      status = playingStatus;
      const oldGames = controller.syncRecentGames();
      const oldRatings = controller.refresh();
      await vi.waitFor(() => expect(accountFetch).toHaveBeenCalledTimes(2));
      if (playingStatus !== 200) await oldRatings;
      if (playingStatus !== 401) await controller.logout();
      expect(controller.getState().status).toBe('signed_out');
      status = 200;
      storeSession('Bob');
      await controller.initialize();

      games.resolve([game]);
      ratings.resolve(Response.json(profile('Alice', 2250)));
      await Promise.all([oldGames, oldRatings]);
      // A failed playing request can settle the refresh before the profile body.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      expect(remember).not.toHaveBeenCalled();
      expect(controller.getState().profile?.username).toBe('Bob');
      expect(controller.getState().ratings?.rapid?.rating).toBe(1950);
      expect(controller.getState().syncResult).toBeNull();
      expect(controller.getState().syncError).toBeNull();
      expect(controller.getState().refreshError).toBeNull();
      expect(getStoredLichessSession()?.profile?.username).toBe('Bob');
      controller.dispose();
    },
  );

  it('clears expired/revoked session on 401 refresh', async () => {
    persistLichessToken({
      accessToken: 'lip_revoked',
      tokenType: 'Bearer',
      scope: 'board:play',
      expiresAt: null,
      createdAt: Date.now(),
    });

    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: 'Invalid token' }), {
          status: 401,
        }),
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

  it('aborts in-flight OAuth initialization on logout so stale responses never re-sign-in', async () => {
    const location = {
      href: 'http://localhost:3000/',
      origin: 'http://localhost:3000',
      pathname: '/',
      search: '',
      hash: '',
    };
    let resolveToken!: (res: Response) => void;
    const tokenPromise = new Promise<Response>((res) => {
      resolveToken = res;
    });

    const controller = createLichessAccountController({
      location,
      fetchFn: vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/api/token')) return tokenPromise;
        if (url.endsWith('/api/token') || url.includes('/api/token')) {
          return new Response(null, { status: 204 });
        }
        return Response.json({
          id: 'alice',
          username: 'Alice',
          perfs: {},
          count: { all: 0, win: 0, loss: 0, draw: 0 },
        });
      }) as unknown as typeof fetch,
    });

    const { state } = await controller.login({ location, redirect: false });
    location.search = `?code=c1&state=${state}`;
    location.href = `http://localhost:3000/?code=c1&state=${state}`;

    const initPromise = controller.initialize();
    expect(controller.getState().status).toBe('authenticating');

    await controller.logout();
    expect(controller.getState().status).toBe('signed_out');

    // Late resolution of /api/token must not flip signed_out back to signed_in
    resolveToken(
      Response.json({
        access_token: 'lip_late',
        token_type: 'Bearer',
        expires_in: 3600,
      }),
    );
    await initPromise;
    expect(controller.getState().status).toBe('signed_out');
    expect(controller.getState().token).toBeNull();
    controller.dispose();
  });

  it('handles ?error OAuth callback, keeps signed_in on nowPlaying soft failure, and preserves token on non-401 refresh failure', async () => {
    const replaceState = vi.fn();
    const location = {
      href: 'http://localhost:3000/?error=access_denied',
      search: '?error=access_denied',
    };
    const errCtrl = createLichessAccountController({
      location,
      history: { replaceState },
    });
    await errCtrl.initialize();
    expect(errCtrl.getState().status).toBe('error');
    expect(errCtrl.getState().token).toBeNull();
    expect(errCtrl.getState().error).toMatch(/access_denied/i);
    errCtrl.dispose();

    // Valid stored session with cached profile keeps signed_in + profile on nowPlaying 500 or refresh 502
    persistLichessToken({
      accessToken: 'lip_ok',
      tokenType: 'Bearer',
      scope: 'board:play',
      expiresAt: Date.now() + 60_000,
      createdAt: Date.now(),
    });
    persistLichessProfile({
      id: 'alice',
      username: 'Alice',
      perfs: {},
      count: { all: 1, win: 1, loss: 0, draw: 0 },
      fetchedAt: Date.now(),
    });
    const fetchMock = vi.fn(async (url: string | URL) => {
      const s = String(url);
      if (s.endsWith('/api/account/playing')) {
        return new Response('Server error', { status: 500 });
      }
      if (s.endsWith('/api/account')) {
        return Response.json({
          id: 'alice',
          username: 'Alice',
          perfs: {},
          count: { all: 1, win: 1, loss: 0, draw: 0 },
        });
      }
      return new Response('Not found', { status: 404 });
    });

    const controller = createLichessAccountController({
      fetchFn: fetchMock as unknown as typeof fetch,
      location: { href: 'http://localhost:3000/', search: '' },
    });
    await controller.initialize();
    expect(controller.getState().status).toBe('signed_in');
    expect(controller.getState().profile?.username).toBe('Alice');

    // Non-401 error on subsequent refresh() keeps session intact instead of signing out
    fetchMock.mockImplementationOnce(
      async () => new Response('Bad gateway', { status: 502 }),
    );
    await controller.refresh();
    expect(controller.getState().status).toBe('signed_in');
    expect(controller.getState().token).toBe('lip_ok');
    expect(controller.getState().refreshError).toBeTruthy();

    controller.dispose();
  });

  it('keeps an in-flight OAuth callback alive across cleanup() remounts and supports expireSession()', async () => {
    const { state } = await beginLichessLogin({
      location: { href: 'http://localhost:3000/' },
      redirect: false,
    });

    let resolveToken!: (res: Response) => void;
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.endsWith('/api/token')) {
        return new Promise<Response>((resolve) => {
          resolveToken = resolve;
        });
      }
      if (url.endsWith('/api/account')) {
        return Response.json({
          id: 'alice',
          username: 'Alice',
          perfs: { rapid: { rating: 1750, games: 20 } },
          count: { all: 20, win: 10, loss: 8, draw: 2 },
        });
      }
      if (url.includes('/api/account/playing')) {
        return Response.json({ nowPlaying: [] });
      }
      return new Response('Not found', { status: 404 });
    });

    const loc = {
      href: `http://localhost:3000/?code=code_strict&state=${state}`,
      search: `?code=code_strict&state=${state}`,
    };
    const controller = createLichessAccountController({
      fetchFn: fetchMock as unknown as typeof fetch,
      location: loc,
      history: {
        replaceState: () => {
          loc.search = '';
        },
      },
    });

    const p1 = controller.initialize();
    expect(controller.getState().status).toBe('authenticating');

    // Simulate React StrictMode cleanup + re-run mid-exchange
    controller.cleanup();
    const p2 = controller.initialize();

    resolveToken(
      Response.json({
        access_token: 'lip_strict',
        token_type: 'Bearer',
        expires_in: 3600,
      }),
    );
    await Promise.all([p1, p2]);

    expect(controller.getState().status).toBe('signed_in');
    expect(controller.getState().token).toBe('lip_strict');

    // expireSession clears storage and moves back to signed_out
    controller.expireSession('Token revoked');
    expect(controller.getState().status).toBe('signed_out');
    expect(controller.getState().token).toBeNull();
    expect(controller.getState().error).toBe('Token revoked');

    controller.dispose();
  });
});
