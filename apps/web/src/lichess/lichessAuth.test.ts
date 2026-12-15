import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearOriginRateLimit,
  getOriginBlockedUntil,
} from '../data/provider-fetch';
import {
  LICHESS_ORIGIN,
  beginLichessLogin,
  clearStoredLichessSession,
  computeRedirectUri,
  createPkcePair,
  fetchLichessAccount,
  fetchLichessPlaying,
  getStoredLichessSession,
  handleOAuthCallback,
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
    expect(parsed.searchParams.get('scope')).toBe('board:play');
    expect(parsed.searchParams.get('code_challenge_method')).toBe('S256');
    expect(parsed.searchParams.get('redirect_uri')).toBe(
      'https://example.github.io/OpenChess/',
    );
    expect(parsed.searchParams.has('client_secret')).toBe(false);

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const target = String(input);
      if (target === 'https://lichess.org/api/token' && init?.method === 'POST') {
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
      if (target === 'https://lichess.org/api/token' && init?.method === 'DELETE') {
        expect(new Headers(init?.headers).get('Authorization')).toBe(
          'Bearer lip_secret_token',
        );
        return new Response(null, { status: 204 });
      }
      throw new Error(`Unexpected fetch: ${target}`);
    });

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
});
