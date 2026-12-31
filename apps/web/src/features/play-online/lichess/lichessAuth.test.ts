import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearOriginRateLimit,
  getOriginBlockedUntil,
} from '@/shared/data/provider-fetch';
import {
  LICHESS_ORIGIN,
  beginLichessLogin,
  clearStoredLichessSession,
  computeRedirectUri,
  createPkcePair,
  fetchLichessAccount,
  fetchLichessFollowing,
  fetchLichessPlaying,
  getStoredLichessSession,
  handleOAuthCallback,
  hasLichessScope,
  persistLichessToken,
  signOutLichess,
} from './lichessAuth';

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

describe('lichessAuth', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    vi.stubGlobal('sessionStorage', createMemoryStorage());
    clearOriginRateLimit(LICHESS_ORIGIN);
    clearStoredLichessSession();
  });

  afterEach(() => {
    clearOriginRateLimit(LICHESS_ORIGIN);
    clearStoredLichessSession();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('generates RFC 7636 S256 PKCE verifier and matching challenge', async () => {
    const { codeVerifier, codeChallenge } = await createPkcePair();
    expect(codeVerifier.length).toBeGreaterThanOrEqual(43);
    expect(codeVerifier.length).toBeLessThanOrEqual(128);
    expect(codeVerifier).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(codeChallenge).toMatch(/^[A-Za-z0-9_-]+$/);

    const digest = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(codeVerifier),
    );
    const expected = btoa(String.fromCharCode(...new Uint8Array(digest)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    expect(codeChallenge).toBe(expected);
  });

  it('computes dynamic redirect_uri across localhost, Vercel previews, and /OpenChess/', () => {
    expect(
      computeRedirectUri({
        href: 'http://localhost:3000/?code=abc&state=xyz#review',
      }),
    ).toBe('http://localhost:3000/');

    expect(
      computeRedirectUri({
        href: 'https://openchess-git-feat-lichess.vercel.app/?foo=1',
      }),
    ).toBe('https://openchess-git-feat-lichess.vercel.app/');

    expect(
      computeRedirectUri({
        href: 'https://example.github.io/OpenChess/?code=123&state=456#top',
      }),
    ).toBe('https://example.github.io/OpenChess/');
  });

  it('runs full PKCE login, callback token exchange, account fetch, and clean sign-out', async () => {
    const navigate = vi.fn();
    const replaceState = vi.fn();
    const location = {
      href: 'https://example.github.io/OpenChess/',
      origin: 'https://example.github.io',
      pathname: '/OpenChess/',
      search: '',
      hash: '',
    };

    const { url, state, redirectUri } = await beginLichessLogin({
      location,
      navigate,
    });
    expect(redirectUri).toBe('https://example.github.io/OpenChess/');
    expect(navigate).toHaveBeenCalledWith(url);

    const parsed = new URL(url);
    expect(parsed.origin).toBe('https://lichess.org');
    expect(parsed.pathname).toBe('/oauth');
    expect(parsed.searchParams.get('response_type')).toBe('code');
    expect(parsed.searchParams.get('scope')).toBe('board:play follow:read');
    expect(parsed.searchParams.get('code_challenge_method')).toBe('S256');
    expect(parsed.searchParams.get('redirect_uri')).toBe(
      'https://example.github.io/OpenChess/',
    );
    expect(parsed.searchParams.has('client_secret')).toBe(false);

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const target = String(input);
        if (
          target === 'https://lichess.org/api/token' &&
          init?.method === 'POST'
        ) {
          const body = new URLSearchParams(String(init.body));
          expect(body.get('grant_type')).toBe('authorization_code');
          expect(body.get('code')).toBe('auth-code-42');
          expect(body.get('redirect_uri')).toBe(
            'https://example.github.io/OpenChess/',
          );
          expect(body.get('code_verifier')).toBeTruthy();
          return Response.json({
            access_token: 'lip_secret_token',
            token_type: 'Bearer',
            expires_in: 3600,
          });
        }
        if (target === 'https://lichess.org/api/account') {
          expect(new Headers(init?.headers).get('Authorization')).toBe(
            'Bearer lip_secret_token',
          );
          return Response.json({
            id: 'alice',
            username: 'Alice',
            title: 'FM',
            perfs: {
              rapid: { rating: 1850, games: 120, prog: 14 },
              blitz: { rating: 1790, games: 240, prog: -5 },
              classical: { rating: 1910, games: 30, prog: 8, prov: true },
              bullet: { rating: 1720, games: 80, prog: 2 },
              puzzle: { rating: 2050, games: 400, prog: 18 },
            },
            count: { all: 470, win: 250, loss: 190, draw: 30, playing: 1 },
          });
        }
        if (
          target === 'https://lichess.org/api/token' &&
          init?.method === 'DELETE'
        ) {
          expect(new Headers(init?.headers).get('Authorization')).toBe(
            'Bearer lip_secret_token',
          );
          return new Response(null, { status: 204 });
        }
        throw new Error(`Unexpected fetch: ${target}`);
      },
    );

    const callbackLocation = {
      ...location,
      href: `https://example.github.io/OpenChess/?code=auth-code-42&state=${state}&tab=play`,
      search: `?code=auth-code-42&state=${state}&tab=play`,
    };
    const session = await handleOAuthCallback({
      location: callbackLocation,
      history: { replaceState },
      fetchFn: fetchMock as unknown as typeof fetch,
    });

    expect(replaceState).toHaveBeenCalledWith(
      null,
      '',
      'https://example.github.io/OpenChess/?tab=play',
    );
    expect(session?.token.accessToken).toBe('lip_secret_token');
    expect(session?.profile?.username).toBe('Alice');
    expect(session?.profile?.title).toBe('FM');
    expect(session?.profile?.perfs.rapid?.rating).toBe(1850);
    expect(session?.profile?.perfs.classical?.prov).toBe(true);
    expect(session?.profile?.count.playing).toBe(1);

    const restored = getStoredLichessSession();
    expect(restored?.token.accessToken).toBe('lip_secret_token');
    expect(restored?.profile?.username).toBe('Alice');

    await signOutLichess({ fetchFn: fetchMock as unknown as typeof fetch });
    expect(getStoredLichessSession()).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://lichess.org/api/token',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('rejects mismatched OAuth state (CSRF protection) and handles denied access', async () => {
    await beginLichessLogin({
      location: { href: 'http://localhost:3000/' },
      redirect: false,
    });

    await expect(
      handleOAuthCallback({
        search: '?code=abc&state=wrong-state',
      }),
    ).rejects.toThrow(/state/i);

    await expect(
      handleOAuthCallback({
        search: '?error=access_denied&error_description=User%20cancelled',
      }),
    ).rejects.toThrow(/User cancelled/);
  });

  it('fetches account and active games and shares 429 cooldown', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          nowPlaying: [
            {
              fullId: 'game1234abcd',
              gameId: 'game1234',
              fen: 'startpos',
              color: 'white',
              status: { id: 20, name: 'started' },
              variant: { key: 'standard', name: 'Standard' },
              speed: 'rapid',
              perf: 'rapid',
              rated: true,
              hasMoved: false,
              opponent: { id: 'bob', username: 'Bob', rating: 1800 },
              isMyTurn: true,
              secondsLeft: 590,
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        new Response(null, { status: 429, headers: { 'Retry-After': '60' } }),
      );

    const playing = await fetchLichessPlaying('lip_tok', {
      fetchFn: fetchMock as unknown as typeof fetch,
    });
    expect(playing).toHaveLength(1);
    expect(playing[0].gameId).toBe('game1234');

    await expect(
      fetchLichessAccount('lip_tok', {
        fetchFn: fetchMock as unknown as typeof fetch,
      }),
    ).rejects.toThrow(/rate limit/i);

    expect(getOriginBlockedUntil(LICHESS_ORIGIN)).toBeGreaterThan(Date.now());
  });

  it('does not persist bearer token if /api/account fails after token exchange', async () => {
    const location = { href: 'http://localhost:3000/' };
    const { state } = await beginLichessLogin({ location, redirect: false });
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const target = String(input);
      if (target === 'https://lichess.org/api/token') {
        return Response.json({
          access_token: 'lip_temp_token',
          token_type: 'Bearer',
          expires_in: 3600,
        });
      }
      if (target === 'https://lichess.org/api/account') {
        return new Response('Server error', { status: 500 });
      }
      throw new Error(`Unexpected fetch: ${target}`);
    });

    await expect(
      handleOAuthCallback({
        location: {
          href: `http://localhost:3000/?code=c1&state=${state}`,
          search: `?code=c1&state=${state}`,
        },
        fetchFn: fetchMock as unknown as typeof fetch,
      }),
    ).rejects.toThrow(/500/);

    expect(getStoredLichessSession()).toBeNull();
  });

  it('preserves existing history.state on callback cleanup and validates error state / corrupted PKCE', async () => {
    const existingState = { openChessScreen: { screen: 'play-online' } };
    vi.stubGlobal('window', {
      history: { state: existingState },
      location: { href: 'http://localhost:3000/' },
    });
    const replaceState = vi.fn();

    const { state } = await beginLichessLogin({
      location: { href: 'http://localhost:3000/' },
      redirect: false,
    });

    // An ?error=... without matching state must not wipe another tab's pending PKCE
    await expect(
      handleOAuthCallback({
        location: {
          href: 'http://localhost:3000/?error=access_denied&state=wrong',
          search: '?error=access_denied&state=wrong',
        },
        history: { replaceState },
      }),
    ).rejects.toThrow(/access_denied/i);
    expect(replaceState).toHaveBeenCalledWith(
      existingState,
      '',
      'http://localhost:3000/',
    );

    // Original pending PKCE must still allow legitimate callback if not corrupted
    // Corrupt createdAt and ensure TTL cannot be bypassed via NaN
    const raw = JSON.parse(localStorage.getItem('openchess-lichess-pkce')!);
    localStorage.setItem(
      'openchess-lichess-pkce',
      JSON.stringify({ ...raw, createdAt: 'not-a-number' }),
    );
    sessionStorage.setItem(
      'openchess-lichess-pkce',
      JSON.stringify({ ...raw, createdAt: 'not-a-number' }),
    );

    await expect(
      handleOAuthCallback({
        search: `?code=abc&state=${state}`,
      }),
    ).rejects.toThrow(/state/i);
  });

  it('evicts expired stored tokens, rejects expired PKCE flows, and clears storage cleanly when offline during sign-out', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 1, 12, 0, 0));

    persistLichessToken({
      accessToken: 'lip_expired',
      tokenType: 'Bearer',
      scope: 'board:play',
      expiresAt: Date.now() - 1_000,
      createdAt: Date.now() - 10_000,
    });
    expect(getStoredLichessSession()).toBeNull();
    expect(localStorage.getItem('openchess-lichess-auth')).toBeNull();

    // Expired PKCE flow (> 15 min)
    const { state } = await beginLichessLogin({
      location: { href: 'http://localhost:3000/' },
      redirect: false,
    });
    vi.advanceTimersByTime(16 * 60 * 1000);
    await expect(
      handleOAuthCallback({ search: `?code=c1&state=${state}` }),
    ).rejects.toThrow(/expired|state/i);

    // Offline signOutLichess still clears local session even if DELETE /api/token rejects
    persistLichessToken({
      accessToken: 'lip_live',
      tokenType: 'Bearer',
      scope: 'board:play',
      expiresAt: Date.now() + 60_000,
      createdAt: Date.now(),
    });
    await expect(
      signOutLichess({
        fetchFn: vi
          .fn()
          .mockRejectedValue(new Error('offline')) as unknown as typeof fetch,
      }),
    ).resolves.toBeUndefined();
    expect(getStoredLichessSession()).toBeNull();
    vi.useRealTimers();
  });

  it('validates stored profile JSON and rejects corrupt/non-finite expiresAt without crashing', () => {
    persistLichessToken({
      accessToken: 'lip_valid',
      tokenType: 'Bearer',
      scope: 'board:play',
      expiresAt: Date.now() + 60_000,
      createdAt: Date.now(),
    });

    // Corrupt / schema-drifted profiles fall back cleanly to profile: null
    for (const bad of ['{}', '123', JSON.stringify({ username: { bad: 1 } })]) {
      localStorage.setItem('openchess-lichess-profile', bad);
      const session = getStoredLichessSession();
      expect(session?.token.accessToken).toBe('lip_valid');
      expect(session?.profile).toBeNull();
    }

    // Non-finite expiresAt clears the stored session
    localStorage.setItem(
      'openchess-lichess-auth',
      JSON.stringify({
        accessToken: 'lip_bad_exp',
        tokenType: 'Bearer',
        scope: 'board:play',
        expiresAt: 'soon',
        createdAt: Date.now(),
      }),
    );
    expect(getStoredLichessSession()).toBeNull();
  });

  it('parses correspondence perf, checks OAuth scopes, and reads NDJSON following non-fatally', async () => {
    expect(hasLichessScope('board:play follow:read', 'follow:read')).toBe(true);
    expect(hasLichessScope('board:play', 'follow:read')).toBe(false);

    const account = await fetchLichessAccount('lip_live', {
      fetchFn: vi.fn().mockResolvedValue(
        Response.json({
          id: 'alice',
          username: 'Alice',
          perfs: {
            rapid: { rating: 1755, games: 55, prog: 22 },
            correspondence: { rating: 1820, games: 12, prog: 5 },
          },
          count: { all: 67, win: 40, loss: 20, draw: 7 },
        }),
      ) as unknown as typeof fetch,
    });
    expect(account.perfs.correspondence?.rating).toBe(1820);

    const following = await fetchLichessFollowing('lip_live', {
      fetchFn: vi.fn().mockResolvedValue(
        new Response(
          [
            JSON.stringify({ id: 'bob', username: 'Bob', online: true }),
            JSON.stringify({
              id: 'cara',
              username: 'Cara',
              title: 'FM',
              seenAt: 1700000000000,
            }),
          ].join('\n'),
        ),
      ) as unknown as typeof fetch,
    });
    expect(following).toEqual([
      { id: 'bob', username: 'Bob', online: true },
      { id: 'cara', username: 'Cara', title: 'FM', seenAt: 1700000000000 },
    ]);

    let forbiddenCalled = false;
    const denied = await fetchLichessFollowing('lip_legacy', {
      onForbidden: () => {
        forbiddenCalled = true;
      },
      fetchFn: vi
        .fn()
        .mockResolvedValue(
          new Response('', { status: 403 }),
        ) as unknown as typeof fetch,
    });
    expect(denied).toEqual([]);
    expect(forbiddenCalled).toBe(true);
  });

  it('normalizes optional profile metadata from API and legacy cached sessions safely', async () => {
    const createdAt = Date.UTC(2022, 1, 10);
    const enriched = await fetchLichessAccount('lip_live', {
      fetchFn: vi.fn().mockResolvedValue(
        Response.json({
          id: 'bob',
          username: 'Bob',
          createdAt,
          profile: {
            flag: 'us',
            firstName: '  Bob ',
            lastName: ' Chess  ',
          },
          perfs: {},
          count: { all: 0, win: 0, loss: 0, draw: 0 },
        }),
      ) as unknown as typeof fetch,
    });
    expect(enriched.createdAt).toBe(createdAt);
    expect(enriched.country).toBe('US');
    expect(enriched.firstName).toBe('Bob');
    expect(enriched.lastName).toBe('Chess');

    persistLichessToken({
      accessToken: 'lip_live',
      tokenType: 'Bearer',
      scope: 'board:play',
      expiresAt: Date.now() + 60_000,
      createdAt: Date.now(),
    });
    const roundTripped = getStoredLichessSession();
    expect(roundTripped?.profile?.createdAt).toBe(createdAt);
    expect(roundTripped?.profile?.country).toBe('US');
    expect(roundTripped?.profile?.firstName).toBe('Bob');
    expect(roundTripped?.profile?.lastName).toBe('Chess');

    // Fallback to profile.country and ignore non-ISO special flag tokens
    const fallbackCountry = await fetchLichessAccount('lip_live', {
      fetchFn: vi.fn().mockResolvedValue(
        Response.json({
          id: 'cara',
          username: 'Cara',
          profile: { flag: '_earth', country: 'DE' },
          perfs: {},
          count: { all: 0, win: 0, loss: 0, draw: 0 },
        }),
      ) as unknown as typeof fetch,
    });
    expect(fallbackCountry.country).toBe('DE');

    const invalidFlag = await fetchLichessAccount('lip_live', {
      fetchFn: vi.fn().mockResolvedValue(
        Response.json({
          id: 'dan',
          username: 'Dan',
          createdAt: -10,
          profile: { flag: '_lichess', firstName: '   ' },
          perfs: {},
          count: { all: 0, win: 0, loss: 0, draw: 0 },
        }),
      ) as unknown as typeof fetch,
    });
    expect(invalidFlag.createdAt).toBeUndefined();
    expect(invalidFlag.country).toBeUndefined();
    expect(invalidFlag.firstName).toBeUndefined();

    // Legacy cached profile without optional metadata still restores cleanly
    localStorage.setItem(
      'openchess-lichess-profile',
      JSON.stringify({
        id: 'legacy',
        username: 'LegacyUser',
        perfs: {},
        count: { all: 5, win: 3, loss: 2, draw: 0 },
        fetchedAt: Date.now(),
      }),
    );
    const legacy = getStoredLichessSession();
    expect(legacy?.profile?.username).toBe('LegacyUser');
    expect(legacy?.profile?.createdAt).toBeUndefined();
    expect(legacy?.profile?.country).toBeUndefined();
  });
});
