const assert = require('node:assert/strict');
const fs = require('node:fs');
const { expect } = require('@playwright/test');
const {
  attachPageErrorGuard,
  contextOptions,
  waitForSettledAnimations,
} = require('./page-errors.cjs');

const out = '/tmp/openchess-qa/screenshots/play-online';

async function playOnlineDesktop(browser, base) {
  fs.mkdirSync(out, { recursive: true });
  const context = await browser.newContext(
    contextOptions(browser, {
      viewport: { width: 1280, height: 720 },
      permissions: ['clipboard-read', 'clipboard-write'],
    }),
  );
  try {
    const page = await context.newPage();
    const guard = attachPageErrorGuard(page, { base });
    const button = (name) => page.getByRole('button', { name, exact: true });

    let gameStarted = false;
    let gameMoves = '';
    let gameStatus = 'started';
    let gameWinner;
    let seekDelayMs = 450;

    let tokenExchangeCount = 0;
    const gameFinished = () => gameStatus !== 'started';
    let abortedLiveGame = false;

    const headers = {
      'access-control-allow-origin': '*',
      'content-type': 'application/json',
    };

    await page.route('https://lichess.org/api/**', async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.endsWith('/api/token') && method === 'POST') {
        const body = route.request().postData() ?? '';
        const params = new URLSearchParams(body);
        assert.equal(params.get('grant_type'), 'authorization_code');
        assert.equal(params.get('code'), 'oauth_code_1');
        assert.equal(
          params.get('code_verifier'),
          'test_verifier_1234567890123456789012345678901234',
        );
        tokenExchangeCount += 1;
        return route.fulfill({
          status: 200,
          headers,
          json: {
            access_token: 'lip_test_token',
            token_type: 'Bearer',
            expires_in: 3600,
          },
        });
      }

      if (url.endsWith('/api/account')) {
        return route.fulfill({
          status: 200,
          headers,
          json: {
            id: 'alice',
            username: 'Alice',
            title: 'WIM',
            perfs: {
              rapid: {
                rating: gameFinished() ? 1748 : 1755,
                games: gameFinished() ? 56 : 55,
                prog: 22,
              },
              blitz: { rating: 1680, games: 80, prog: -4 },
              classical: { rating: 1810, games: 20, prog: 11 },
              puzzle: { rating: 1945, games: 120, prog: 15 },
            },
            count: {
              all: 155,
              win: 80,
              loss: 60,
              draw: 15,
              playing: gameFinished() ? 0 : 1,
            },
          },
        });
      }

      if (url.endsWith('/api/account/playing')) {
        return route.fulfill({
          status: 200,
          headers,
          json: {
            nowPlaying: gameFinished()
              ? []
              : [
                  {
                    fullId: 'live999full',
                    gameId: 'live999',
                    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
                    color: 'white',
                    status: { id: 20, name: 'started' },
                    variant: { key: 'standard', name: 'Standard' },
                    speed: 'rapid',
                    perf: 'rapid',
                    rated: true,
                    hasMoved: false,
                    opponent: { id: 'bob', username: 'Bob', rating: 1740 },
                    isMyTurn: true,
                  },
                ],
          },
        });
      }

      if (url.includes('/api/games/user/')) {
        return route.fulfill({
          status: 200,
          headers: {
            'access-control-allow-origin': '*',
            'content-type': 'application/x-ndjson',
          },
          body: [
            ...(gameFinished()
              ? [
                  JSON.stringify({
                    id: 'finished-online',
                    lastMoveAt: Date.UTC(2026, 11, 15),
                    status: 'resign',
                    pgn: '[Site "https://lichess.org/finished-online"]\n[White "Alice"]\n[Black "Recent Opponent"]\n[TimeControl "600+0"]\n[Result "0-1"]\n\n1. e4 e5 0-1',
                  }),
                ]
              : []),
            JSON.stringify({
              id: 'synced1',
              lastMoveAt: Date.UTC(2026, 11, 14, 18, 0),
              status: 'mate',
              pgn: '[Site "https://lichess.org/synced1"]\n[White "Alice"]\n[Black "Carlos"]\n[TimeControl "600+0"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0',
            }),
          ].join('\n'),
        });
      }

      if (url.endsWith('/api/stream/event')) {
        const events = gameStarted
          ? JSON.stringify({
              type: 'gameStart',
              game: {
                gameId: 'live999',
                color: 'white',
                speed: 'rapid',
                rated: true,
                opponent: { id: 'bob', username: 'Bob', rating: 1740 },
                isMyTurn: true,
              },
            }) + '\n'
          : '';
        return route.fulfill({
          status: 200,
          headers: {
            'access-control-allow-origin': '*',
            'content-type': 'application/x-ndjson',
          },
          body: events,
        });
      }

      if (url.endsWith('/api/board/seek') && method === 'POST') {
        if (seekDelayMs) {
          await new Promise((r) => setTimeout(r, seekDelayMs));
        }
        gameStarted = true;
        return route.fulfill({
          status: 200,
          headers: {
            'access-control-allow-origin': '*',
            'content-type': 'text/plain',
          },
          body: '',
        });
      }

      if (url.endsWith('/api/challenge/open') && method === 'POST') {
        return route.fulfill({
          status: 200,
          headers,
          json: {
            challenge: {
              id: 'chal123',
              url: 'https://lichess.org/chal123',
              status: 'created',
              variant: { key: 'standard', name: 'Standard' },
              rated: false,
              speed: 'blitz',
              color: 'random',
            },
            urlWhite: 'https://lichess.org/chal123?color=white',
            urlBlack: 'https://lichess.org/chal123?color=black',
          },
        });
      }

      if (url.includes('/api/challenge/chal123/cancel') && method === 'POST') {
        return route.fulfill({ status: 200, headers, json: { ok: true } });
      }

      if (url.endsWith('/api/board/game/stream/live999')) {
        const full = {
          type: 'gameFull',
          id: 'live999',
          variant: { key: 'standard', name: 'Standard' },
          speed: 'rapid',
          rated: true,
          createdAt: Date.UTC(2026, 11, 15, 8, 0),
          white: { id: 'alice', name: 'Alice', title: 'WIM', rating: 1755 },
          black: { id: 'bob', name: 'Bob', rating: 1740 },
          initialFen: 'startpos',
          clock: { initial: 600000, increment: 0 },
          state: {
            type: 'gameState',
            moves: gameMoves,
            wtime: 598000,
            btime: 597000,
            winc: 0,
            binc: 0,
            status: gameStatus,
            winner: gameWinner,
          },
        };
        return route.fulfill({
          status: 200,
          headers: {
            'access-control-allow-origin': '*',
            'content-type': 'application/x-ndjson',
          },
          body: JSON.stringify(full) + '\n',
        });
      }

      if (url.includes('/api/board/game/live999/move/') && method === 'POST') {
        gameMoves = 'e2e4 e7e5';
        return route.fulfill({ status: 200, headers, json: { ok: true } });
      }

      if (url.endsWith('/api/board/game/live999/resign') && method === 'POST') {
        gameStatus = 'resign';
        gameWinner = 'black';
        return route.fulfill({ status: 200, headers, json: { ok: true } });
      }

      if (url.endsWith('/api/board/game/live999/abort') && method === 'POST') {
        gameStatus = 'aborted';
        gameWinner = undefined;
        abortedLiveGame = true;
        return route.fulfill({ status: 200, headers, json: { ok: true } });
      }

      if (url.endsWith('/api/rel/following')) {
        return route.fulfill({
          status: 200,
          headers: {
            'access-control-allow-origin': '*',
            'content-type': 'application/x-ndjson',
          },
          body: '',
        });
      }

      if (url.endsWith('/api/token') && method === 'DELETE') {
        return route.fulfill({ status: 204, headers });
      }

      return route.fulfill({ status: 404, headers });
    });

    // 1. Signed-out Home stays clean and account-free
    await page.goto(base);
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('.lichess-home-strip').count(), 0);
    assert.equal(await page.locator('.lichess-resume-banner').count(), 0);

    // Settings signed-out shows Connect Lichess
    await button('Settings').click();
    await page
      .getByRole('dialog', { name: 'Settings' })
      .getByRole('button', { name: 'Connect Lichess', exact: true })
      .waitFor();
    await button('Done').click();

    // 2. Complete real OAuth PKCE callback (?code=...&state=...), strip URL params cleanly, and preserve history.state
    await page.evaluate(() => {
      const pending = {
        codeVerifier: 'test_verifier_1234567890123456789012345678901234',
        state: 'oauth_state_1',
        redirectUri: `${location.origin}${location.pathname}`,
        clientId: 'openchess',
        scope: 'board:play',
        createdAt: Date.now(),
      };
      sessionStorage.setItem('openchess-lichess-pkce', JSON.stringify(pending));
      localStorage.setItem('openchess-lichess-pkce', JSON.stringify(pending));
      history.replaceState(
        { oauthOriginState: 'keep-me' },
        '',
        `${location.pathname}?code=oauth_code_1&state=oauth_state_1`,
      );
    });
    await page.reload();
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor();
    await page
      .locator('.lichess-home-strip')
      .getByText('@Alice', { exact: true })
      .waitFor();
    assert.equal(tokenExchangeCount, 1, 'OAuth /api/token code exchange ran');
    assert.equal(
      await page.evaluate(() => new URL(location.href).search),
      '',
      'OAuth callback stripped query parameters',
    );
    assert.equal(
      await page.evaluate(() => history.state?.oauthOriginState),
      'keep-me',
      'OAuth callback cleanup preserved existing history.state',
    );

    // Home shows Resume Active Game banner, rating strip (Rapid, Blitz, Classical, Puzzles), and auto-synced Recent Games
    await button('Resume Active Game').waitFor();
    const homeSignedIn = page.locator('.desktop-home.lichess-home-strip');
    await homeSignedIn.getByText('@Alice', { exact: true }).waitFor();
    await homeSignedIn.getByText('1755', { exact: true }).waitFor();
    await homeSignedIn.getByText('1680', { exact: true }).waitFor();
    await homeSignedIn.getByText('1810', { exact: true }).waitFor();
    await homeSignedIn.getByText('1945', { exact: true }).waitFor();
    await homeSignedIn.getByText('+22', { exact: true }).waitFor();
    await homeSignedIn.getByText('-4', { exact: true }).waitFor();
    await homeSignedIn.getByText('80', { exact: true }).waitFor();
    await page
      .locator('.oc-unified-desktop-row > button:first-child')
      .first()
      .waitFor();

    await page.screenshot({ path: `${out}/desktop-home-signed-in-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-home-signed-in-light.png` });
    await page.locator('.theme-btn').click();

    // Settings shows @Alice, rating badges, Auto-sync toggle, Disconnect
    await button('Settings').click();
    await page.locator('.lichess-settings-panel').getByText('@Alice').waitFor();
    await page.getByLabel('Auto-sync recent games').waitFor();
    await button('Disconnect').waitFor();
    await page.screenshot({ path: `${out}/desktop-settings-lichess-dark.png` });
    await button('Done').click();
    await page.locator('.theme-btn').click();
    await button('Settings').click();
    await page.locator('.lichess-settings-panel').getByText('@Alice').waitFor();
    await page.screenshot({
      path: `${out}/desktop-settings-lichess-light.png`,
    });
    await button('Done').click();
    await page.locator('.theme-btn').click();

    // 3. Navigate to Play Online -> Setup (10+0, 15+10, 30+0 + Play a Friend)
    await button('Play').hover();
    await page
      .getByRole('menu', { name: 'Play menu' })
      .getByRole('menuitem', { name: 'Play Online' })
      .click();
    await page
      .getByRole('heading', { name: 'Play Online', exact: true })
      .waitFor();
    await button('10+0').waitFor();
    await button('15+10').waitFor();
    await button('30+0').waitFor();
    await page.screenshot({
      path: `${out}/desktop-play-online-setup-dark.png`,
    });
    await page.locator('.theme-btn').click();
    await page.screenshot({
      path: `${out}/desktop-play-online-setup-light.png`,
    });
    await page.locator('.theme-btn').click();

    // Time Control Picker expanded (dark & light)
    await page.locator('.play-online-tc-trigger').click();
    await button('10+5').waitFor();
    await button('30+20').waitFor();
    await page.screenshot({ path: `${out}/desktop-play-online-time-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({
      path: `${out}/desktop-play-online-time-light.png`,
    });
    await page.locator('.theme-btn').click();
    await page.locator('.play-online-tc-trigger').click();

    // Play a Friend setup + challenge link supporting Blitz/Rapid (dark & light)
    await button('Play a Friend').click();
    await button('3+2').click();
    await page.screenshot({
      path: `${out}/desktop-play-online-friend-setup-dark.png`,
    });
    await page.locator('.theme-btn').click();
    await page.screenshot({
      path: `${out}/desktop-play-online-friend-setup-light.png`,
    });
    await page.locator('.theme-btn').click();
    await button('Create Challenge Link').click();
    await page.getByText('Challenge Link Ready').waitFor();
    await page.getByText('https://lichess.org/chal123').waitFor();
    await page.screenshot({
      path: `${out}/desktop-play-online-friend-dark.png`,
    });
    await page.locator('.theme-btn').click();
    await page.screenshot({
      path: `${out}/desktop-play-online-friend-light.png`,
    });
    await page.locator('.theme-btn').click();
    await button('Cancel Challenge').click();
    await button('Back').click();

    // 4. Start Seek -> Searching -> Live Game -> 3-column stage + clocks + anti-cheat lock + Draw/Resign/Abort
    await button('Start Game').click();
    await page.getByText('Searching for opponent…').waitFor();
    await page.screenshot({
      path: `${out}/desktop-play-online-searching-dark.png`,
    });
    await page.locator('.bot-clock').first().waitFor({ timeout: 10000 });
    assert.equal(
      await page.locator('.eval-rail').count(),
      0,
      'eval bar locked out in online game',
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollHeight === innerHeight,
      ),
      'live online stage fits 1280x720 without page scroll',
    );
    await button('Draw').waitFor();
    await button('Abort').waitFor();
    await button('Resign').waitFor();

    // Play e2 -> e4 and verify server reply e7e5 arrives on stream reconnect/update
    await page.getByRole('button', { name: /^e2 white pawn/ }).click();
    await page.getByRole('button', { name: 'e4', exact: true }).click();
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.desktop-play-moves .move-row').length >= 2,
      undefined,
      { timeout: 10000 },
    );

    await page.screenshot({ path: `${out}/desktop-play-online-live-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({
      path: `${out}/desktop-play-online-live-light.png`,
    });
    await page.locator('.theme-btn').click();

    // Resign -> confirm -> Game Over modal -> 1-tap Review Game
    await button('Resign').click();
    await button('Confirm Resign').click();
    await page
      .locator('.play-online-outcome-modal')
      .waitFor({ timeout: 10000 });
    await page.screenshot({
      path: `${out}/desktop-play-online-gameover-dark.png`,
    });
    // Native <dialog>.showModal() makes background controls (like .theme-btn) properly inert.
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'light';
    });
    await page.screenshot({
      path: `${out}/desktop-play-online-gameover-light.png`,
    });
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'dark';
    });

    await button('Review Game').click();
    await page
      .getByRole('heading', { name: 'Game Review', exact: true })
      .waitFor();
    await page.locator('.player').getByText('Bob').waitFor();
    await button('OpenChess home').click();
    await page
      .locator('.lichess-home-strip')
      .getByText('1748', { exact: true })
      .waitFor();
    await page
      .locator('.oc-unified-desktop-list')
      .getByText('Recent Opponent', { exact: true })
      .waitFor();
    assert.equal(
      await page.locator('.lichess-resume-banner').count(),
      0,
      'finished game clears resume banner',
    );

    // 4b. Verify Abort before ply 2 cleanly finishes an unplayed game
    gameStarted = false;
    gameMoves = '';
    gameStatus = 'started';
    gameWinner = undefined;
    seekDelayMs = 0;
    await button('Play').hover();
    await page
      .getByRole('menu', { name: 'Play menu' })
      .getByRole('menuitem', { name: 'Play Online' })
      .click();
    await button('Start Game').click();
    await page.locator('.bot-clock').first().waitFor({ timeout: 10000 });
    await button('Abort').click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Abort Game' })
      .click();
    await page
      .locator('.play-online-outcome-modal')
      .waitFor({ timeout: 10000 });
    assert.equal(
      abortedLiveGame,
      true,
      'Abort before ply 2 hits /abort endpoint',
    );
    await page.keyboard.press('Escape');
    await page
      .locator('.play-online-outcome-modal')
      .waitFor({ state: 'hidden' });

    // 5. Disconnect returns Home to clean signed-out state
    await button('OpenChess home').click();
    await button('Settings').click();
    await button('Disconnect').click();
    await page
      .getByRole('dialog', { name: 'Disconnect Lichess?' })
      .getByRole('button', { name: 'Disconnect' })
      .click();
    await page
      .getByRole('dialog', { name: 'Settings' })
      .getByRole('button', { name: 'Connect Lichess', exact: true })
      .waitFor();
    await button('Done').click();
    assert.equal(await page.locator('.lichess-home-strip').count(), 0);

    guard.assertClean('desktop play-online page, console, and network errors');
  } finally {
    await context.close();
  }
}

async function setupLichessRoutes(page, state) {
  const headers = {
    'access-control-allow-origin': '*',
    'content-type': 'application/json',
  };

  await page.route('https://lichess.org/api/**', async (route) => {
    const url = route.request().url();
    const method = route.request().method();

    if (url.endsWith('/api/account')) {
      state.onAccountRequest?.();
      return route.fulfill({
        status: 200,
        headers,
        json: {
          id: 'alice',
          username: state.username ?? 'Alice',
          title: 'WIM',
          perfs: state.perfs ?? {
            rapid: { rating: 1755, games: 55, prog: 22 },
            blitz: { rating: 1680, games: 80, prog: -4 },
            classical: { rating: 1810, games: 20, prog: 11 },
            puzzle: { rating: 1945, games: 120, prog: 15 },
          },
          count: { all: 155, win: 80, loss: 60, draw: 15, playing: 1 },
        },
      });
    }

    if (url.endsWith('/api/account/playing')) {
      return route.fulfill({
        status: 200,
        headers,
        json: {
          nowPlaying: [
            {
              fullId: 'live999full',
              gameId: 'live999',
              fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
              color: 'white',
              status: { id: 20, name: 'started' },
              variant: { key: 'standard', name: 'Standard' },
              speed: 'rapid',
              perf: 'rapid',
              rated: true,
              hasMoved: false,
              opponent: { id: 'bob', username: 'Bob', rating: 1740 },
              isMyTurn: true,
            },
          ],
        },
      });
    }

    if (url.includes('/api/games/user/')) {
      state.onGamesRequest?.();
      if (state.gamesOutcome === 'error') {
        return route.fulfill({ status: 503, headers });
      }
      await state.holdGames;
      return route.fulfill({
        status: 200,
        headers: {
          'access-control-allow-origin': '*',
          'content-type': 'application/x-ndjson',
        },
        body:
          state.gamesOutcome === 'empty'
            ? ''
            : [
                JSON.stringify({
                  id: 'synced1',
                  lastMoveAt: Date.UTC(2026, 11, 14, 18, 0),
                  status: 'mate',
                  pgn: '[Site "https://lichess.org/synced1"]\n[White "Alice"]\n[Black "Carlos"]\n[TimeControl "600+0"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0',
                }),
              ].join('\n'),
      });
    }

    if (url.endsWith('/api/stream/event')) {
      const events = state.gameStarted
        ? JSON.stringify({
            type: 'gameStart',
            game: {
              gameId: 'live999',
              color: 'white',
              speed: 'rapid',
              rated: true,
              opponent: { id: 'bob', username: 'Bob', rating: 1740 },
              isMyTurn: true,
            },
          }) + '\n'
        : '';
      return route.fulfill({
        status: 200,
        headers: {
          'access-control-allow-origin': '*',
          'content-type': 'application/x-ndjson',
        },
        body: events,
      });
    }

    if (url.endsWith('/api/board/seek') && method === 'POST') {
      if (state.seekDelayMs) {
        await new Promise((r) => setTimeout(r, state.seekDelayMs));
      }
      state.gameStarted = true;
      return route.fulfill({
        status: 200,
        headers: {
          'access-control-allow-origin': '*',
          'content-type': 'text/plain',
        },
        body: '',
      });
    }

    if (url.endsWith('/api/challenge/open') && method === 'POST') {
      return route.fulfill({
        status: 200,
        headers,
        json: {
          challenge: {
            id: 'chal123',
            url: 'https://lichess.org/chal123',
            status: 'created',
            variant: { key: 'standard', name: 'Standard' },
            rated: false,
            speed: 'blitz',
            color: 'random',
          },
          urlWhite: 'https://lichess.org/chal123?color=white',
          urlBlack: 'https://lichess.org/chal123?color=black',
        },
      });
    }

    if (url.includes('/api/challenge/chal123/cancel') && method === 'POST') {
      return route.fulfill({ status: 200, headers, json: { ok: true } });
    }

    if (url.endsWith('/api/board/game/stream/live999')) {
      const full = {
        type: 'gameFull',
        id: 'live999',
        variant: { key: 'standard', name: 'Standard' },
        speed: 'rapid',
        rated: true,
        createdAt: Date.UTC(2026, 11, 15, 8, 0),
        white: { id: 'alice', name: 'Alice', title: 'WIM', rating: 1755 },
        black: { id: 'bob', name: 'Bob', rating: 1740 },
        initialFen: 'startpos',
        clock: { initial: 600000, increment: 0 },
        state: {
          type: 'gameState',
          moves: state.gameMoves,
          wtime: 598000,
          btime: 597000,
          winc: 0,
          binc: 0,
          status: state.gameStatus,
          winner: state.gameWinner,
          bdraw: state.blackDrawOffer || undefined,
        },
      };
      return route.fulfill({
        status: 200,
        headers: {
          'access-control-allow-origin': '*',
          'content-type': 'application/x-ndjson',
        },
        body: JSON.stringify(full) + '\n',
      });
    }

    if (url.includes('/api/board/game/live999/move/') && method === 'POST') {
      state.gameMoves = 'e2e4 d7d5 e4d5 c7c6 d5c6 b8c6';
      state.blackDrawOffer = true;
      return route.fulfill({ status: 200, headers, json: { ok: true } });
    }

    if (url.endsWith('/api/board/game/live999/draw/no') && method === 'POST') {
      state.blackDrawOffer = false;
      return route.fulfill({ status: 200, headers, json: { ok: true } });
    }

    if (url.endsWith('/api/board/game/live999/resign') && method === 'POST') {
      state.gameStatus = 'resign';
      state.gameWinner = 'black';
      state.blackDrawOffer = false;
      return route.fulfill({ status: 200, headers, json: { ok: true } });
    }

    if (url.endsWith('/api/rel/following')) {
      return route.fulfill({
        status: 200,
        headers: {
          'access-control-allow-origin': '*',
          'content-type': 'application/x-ndjson',
        },
        body: '',
      });
    }

    if (url.endsWith('/api/token') && method === 'DELETE') {
      return route.fulfill({ status: 204, headers });
    }

    return route.fulfill({ status: 404, headers });
  });
}

async function seedLichessSession(page) {
  await page.evaluate(() => {
    localStorage.setItem(
      'openchess-lichess-auth',
      JSON.stringify({
        accessToken: 'lip_test_token',
        tokenType: 'Bearer',
        scope: 'board:play',
        expiresAt: Date.now() + 3600_000,
        createdAt: Date.now(),
      }),
    );
    localStorage.setItem(
      'openchess-lichess-profile',
      JSON.stringify({
        id: 'alice',
        username: 'Alice',
        title: 'WIM',
        perfs: {
          rapid: { rating: 1755, games: 55, prog: 22 },
          blitz: { rating: 1680, games: 80, prog: -4 },
        },
        count: { all: 155, win: 80, loss: 60, draw: 15, playing: 1 },
        fetchedAt: Date.now(),
      }),
    );
  });
}

async function playOnlineMobile(browser, base) {
  fs.mkdirSync(out, { recursive: true });

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 375, height: 667 },
  ]) {
    const context = await browser.newContext(
      contextOptions(browser, {
        viewport,
        hasTouch: true,
        permissions: ['clipboard-read', 'clipboard-write'],
      }),
    );
    try {
      const page = await context.newPage();
      const guard = attachPageErrorGuard(page, { base });
      const button = (name) => page.getByRole('button', { name, exact: true });
      const state = {
        gameStarted: false,
        gameMoves: '',
        gameStatus: 'started',
        gameWinner: undefined,
        blackDrawOffer: false,
        seekDelayMs: 600,
      };
      await setupLichessRoutes(page, state);

      // 1. Signed-out Home stays clean and account-free
      await page.goto(base);
      await page
        .getByRole('heading', { name: 'OpenChess', exact: true })
        .waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('.mobile-lichess-home').count(), 0);
      assert.equal(await page.locator('.lichess-resume-banner').count(), 0);

      // More -> Accounts & Sync shows grouped Lichess Connect row when signed out
      await button('More').tap();
      await page.getByRole('button', { name: /Accounts & Sync/ }).tap();
      await button('Connect Lichess').waitFor();
      await button('Go back').tap();

      // 2. Seed signed-in Lichess session & reload
      await seedLichessSession(page);
      await page.reload();
      await page
        .getByRole('heading', { name: 'OpenChess', exact: true })
        .waitFor();

      // Home shows Resume Online Game banner, header profile avatar, rating strip, and auto-synced Game History
      await button('Resume Online Game').waitFor();
      await button('@Alice').waitFor();
      await page
        .locator('.mobile-lichess-home')
        .getByText('1755', { exact: true })
        .waitFor();
      await page
        .locator('.mobile-lichess-home')
        .getByText('1680', { exact: true })
        .waitFor();
      await page
        .locator('.mobile-lichess-home')
        .getByText('1810', { exact: true })
        .waitFor();
      await page
        .locator('.mobile-lichess-home')
        .getByText('1945', { exact: true })
        .waitFor();
      await page
        .locator('.mobile-lichess-home')
        .getByText('+22', { exact: true })
        .waitFor();
      await page
        .locator('.mobile-lichess-home')
        .getByText('-4', { exact: true })
        .waitFor();
      await page
        .locator('.oc-unified-mobile-row > button:first-child')
        .first()
        .waitFor();

      if (viewport.width === 390) {
        await page.screenshot({
          path: `${out}/mobile-home-signed-in-dark.png`,
        });
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await button('Home').tap();
        await page.screenshot({
          path: `${out}/mobile-home-signed-in-light.png`,
        });
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await page.getByRole('button', { name: /Accounts & Sync/ }).tap();
        await page
          .locator('.mobile-lichess-settings')
          .getByText('@Alice')
          .waitFor();
        await page
          .getByRole('switch', { name: 'Auto-sync recent games' })
          .waitFor();
        await button('Disconnect').waitFor();
        await page.screenshot({
          path: `${out}/mobile-settings-lichess-dark.png`,
        });
        await button('Go back').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await page.getByRole('button', { name: /Accounts & Sync/ }).tap();
        await page
          .locator('.mobile-lichess-settings')
          .getByText('@Alice')
          .waitFor();
        await page.screenshot({
          path: `${out}/mobile-settings-lichess-light.png`,
        });
        await button('Go back').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await button('Home').tap();
      }

      // 3. Floating Play CTA -> full-screen Play page (tab bar hidden) + Choose Time sheet + Play a Friend
      await page.locator('.mobile-home-play-cta').tap();
      await page.getByRole('heading', { name: 'Play', exact: true }).waitFor();
      await page
        .locator('.oc-mobile-tabbar[hidden]')
        .waitFor({ state: 'attached' });
      await button('Go back').waitFor();

      if (viewport.width === 390) {
        await page.screenshot({
          path: `${out}/mobile-play-online-setup-dark.png`,
        });
        await page.locator('.mobile-play-tc-trigger').tap();
        const sheet = page.locator('.mobile-play-time-sheet[open]');
        await sheet.waitFor();
        await page.waitForFunction((vh) => {
          const el = document.querySelector('.mobile-play-time-sheet[open]');
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return Math.abs(r.y + r.height - vh) < 1;
        }, viewport.height);
        const box = await sheet.boundingBox();
        assert.equal(box.width, viewport.width, 'time picker spans the phone');
        assert.ok(
          Math.abs(box.y + box.height - viewport.height) < 1,
          'time picker anchors to bottom',
        );
        await page.screenshot({
          path: `${out}/mobile-play-online-time-dark.png`,
        });
        await button('Done').tap();
        await page
          .locator('.mobile-play-time-sheet[open]')
          .waitFor({ state: 'detached' });
      }

      await page.getByRole('button', { name: /Play a Friend/ }).tap();
      await page
        .getByRole('heading', { name: 'Play a Friend', level: 1, exact: true })
        .waitFor();
      await button('Go back').tap();
      await page.waitForFunction(
        () =>
          !document.querySelector(
            '.oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-pop',
          ),
      );
      await page.getByRole('heading', { name: 'Play', exact: true }).waitFor();
      await button('Start Game').waitFor();

      // Play a Friend: check >= 16px input & challenge link flow
      await page.getByRole('button', { name: /Play a Friend/ }).tap();
      await page.waitForFunction(
        () =>
          !document.querySelector(
            '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-leaving-push',
          ),
      );
      const inputFontSize = await page
        .getByLabel('Lichess username')
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      assert.ok(
        inputFontSize >= 16,
        `${viewport.width}x${viewport.height}: input font-size ${inputFontSize} < 16`,
      );
      await button('3+2').tap();
      await button('Create Challenge Link').tap();
      await page.getByText('Challenge Link Ready').waitFor();
      await page.getByText('https://lichess.org/chal123').waitFor();
      if (viewport.width === 390) {
        await page.screenshot({
          path: `${out}/mobile-play-online-friend-dark.png`,
        });
      }
      await button('Cancel Challenge').tap();
      await page.waitForFunction(
        () =>
          !document.querySelector(
            '.oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-pop',
          ),
      );
      await page
        .getByRole('heading', { name: 'Play a Friend', level: 1, exact: true })
        .waitFor();
      assert.equal(
        await page.getByRole('button', { name: 'Public Seeks' }).count(),
        0,
        'mobile Play a Friend omits duplicate Public Seeks back link',
      );
      await button('Go back').tap();
      await page.waitForFunction(
        () =>
          !document.querySelector(
            '.oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-pop',
          ),
      );
      await page.getByRole('heading', { name: 'Play', exact: true }).waitFor();

      // 4. Start Game -> Searching overlay -> Live Game -> Fixed Board Contract
      await button('Start Game').tap();
      await page.getByText('Searching…').waitFor();
      const board = page.locator('.guided-board');
      await board.waitFor();
      await page.waitForFunction(
        () =>
          !document.querySelector(
            '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop',
          ),
      );
      const fixedBox = await board.boundingBox();
      assert.ok(fixedBox, 'missing .guided-board in searching state');
      assert.equal(fixedBox.x, 0);
      assert.equal(fixedBox.width, viewport.width);
      assert.equal(fixedBox.height, viewport.width);
      if (viewport.width === 390) {
        await page.screenshot({
          path: `${out}/mobile-play-online-searching-dark.png`,
        });
      }

      const checkFixed = async (label) => {
        const box = await board.boundingBox();
        assert.deepEqual(
          box,
          fixedBox,
          `${viewport.width}x${viewport.height} ${label}: .guided-board moved from ${JSON.stringify(fixedBox)} to ${JSON.stringify(box)}`,
        );
      };

      // Match starts -> Live board with clocks, anti-cheat lock, Options/Back/Forward
      await page.locator('.bot-clock').first().waitFor({ timeout: 10000 });
      await checkFixed('match started');
      assert.equal(
        await page.locator('.eval-rail').count(),
        0,
        'eval bar locked out in online game',
      );
      await button('Options').waitFor();
      await button('Back one move').waitFor();
      await button('Forward one move').waitFor();
      assert.equal(
        await page
          .locator('.mobile-online-bar button', { hasText: 'Resign' })
          .count(),
        0,
      );
      assert.equal(
        await page
          .locator('.mobile-online-bar button', { hasText: 'Abort' })
          .count(),
        0,
      );

      // Play e2 -> e4 and verify captured pieces + material badge (+1) + incoming draw offer with 0 px shift
      await page.getByRole('button', { name: /^e2 white pawn/ }).click();
      await page.getByRole('button', { name: 'e4', exact: true }).click();
      await page.waitForFunction(
        () =>
          document.querySelectorAll('.mobile-play-live .guided-strip button')
            .length >= 6,
        undefined,
        { timeout: 10000 },
      );
      await checkFixed('after moves');
      await page.locator('.captured-adv', { hasText: '+1' }).waitFor();
      await page.getByText('Opponent offered a draw').waitFor();
      await checkFixed('incoming draw offer');

      if (viewport.width === 390) {
        await page.screenshot({
          path: `${out}/mobile-play-online-live-dark.png`,
        });
      }

      // Decline draw offer, verify clean live board with both players' captured pieces
      await button('Decline').tap();
      if (viewport.width === 390) {
        await page.waitForFunction(
          () => !document.querySelector('.mobile-online-float-alert'),
          undefined,
          { timeout: 5000 },
        );
        await page.screenshot({
          path: `${out}/mobile-play-online-live-clean-dark.png`,
        });
      }

      // Step Back -> captured piece updates (+2 at ply 5), board locked, 0 px shift
      await button('Back one move').tap();
      await page.locator('.mobile-online-live-pill').waitFor();
      await page.locator('.captured-adv', { hasText: '+2' }).waitFor();
      await checkFixed('stepped back');
      if (viewport.width === 390) {
        await waitForSettledAnimations(page, '.mobile-online-live-pill');
        await page.screenshot({
          path: `${out}/mobile-play-online-history-dark.png`,
        });
      }
      // Verify board input is locked while viewing past move
      const lockedSq = page
        .locator('.guided-board .square[aria-disabled="true"]')
        .first();
      await lockedSq.waitFor();
      await button('Forward one move').tap();
      await page.locator('.captured-adv', { hasText: '+1' }).waitFor();
      assert.equal(await page.locator('.mobile-online-live-pill').count(), 0);
      await checkFixed('stepped forward to live');

      // Tap move strip chip (ply 2 = d5) -> material resets to 0 -> Return to live pill
      await page.locator('.mobile-play-live .guided-strip button').nth(1).tap();
      await page.locator('.mobile-online-live-pill').waitFor();
      assert.equal(await page.locator('.captured-adv').count(), 0);
      await checkFixed('jumped to ply 2');
      await page.locator('.mobile-online-live-pill').tap();
      await page.locator('.captured-adv', { hasText: '+1' }).waitFor();
      await checkFixed('returned to live');

      // Open Options popover -> verify all items & >= 44px touch targets -> Flip Board -> unflip
      await button('Options').tap();
      const optionsMenu = page.getByRole('menu', { name: 'Game options' });
      await optionsMenu.waitFor();
      await waitForSettledAnimations(page, '.live-options-popover');
      const menuBox = await optionsMenu.boundingBox();
      const optBtnBox = await button('Options').boundingBox();
      assert.ok(
        menuBox && optBtnBox,
        'options popover and trigger bounds present',
      );
      assert.ok(
        menuBox.y + menuBox.height <= optBtnBox.y,
        'options popover opens above bottom bar',
      );
      assert.ok(menuBox.x <= 20, 'options popover anchors bottom-left');
      for (const label of [
        'Offer Draw',
        'Resign',
        'Share Game',
        'Settings',
        'Flip Board',
        'Enable Sounds',
      ]) {
        const item = optionsMenu.getByRole('menuitem', {
          name: label,
          exact: true,
        });
        await item.waitFor();
        const itemBox = await item.boundingBox();
        assert.ok(
          itemBox && itemBox.height >= 44,
          `${label} menu item >= 44px tall`,
        );
      }
      await checkFixed('options popover open');
      if (viewport.width === 390) {
        await page.screenshot({
          path: `${out}/mobile-play-online-options-dark.png`,
        });
      }
      await optionsMenu
        .getByRole('menuitem', { name: 'Flip Board', exact: true })
        .tap();
      await page.locator('.guided[data-flipped="true"]').waitFor();
      await checkFixed('after flip');
      await button('Options').tap();
      await page
        .getByRole('menuitem', { name: 'Flip Board', exact: true })
        .tap();
      await page.locator('.guided[data-flipped="false"]').waitFor();
      await checkFixed('after unflip');

      // Options -> Resign -> confirm -> Game Over modal -> dismiss -> Review button in bottom bar
      await button('Options').tap();
      await page.getByRole('menuitem', { name: 'Resign', exact: true }).tap();
      await button('Confirm Resign').tap();
      await page
        .locator('.mobile-online-modal[open]')
        .waitFor({ timeout: 10000 });
      await page.waitForFunction(() => {
        const d = document.querySelector('.mobile-online-modal[open]');
        return (
          d !== null &&
          d.getAnimations().every((a) => a.playState !== 'running')
        );
      });
      await checkFixed('game over modal');
      if (viewport.width === 390) {
        await page.screenshot({
          path: `${out}/mobile-play-online-gameover-dark.png`,
        });
      }
      await page
        .getByRole('button', { name: 'Close game result', exact: true })
        .tap();
      await page.waitForFunction(
        () => !document.querySelector('.mobile-online-modal[open]'),
      );
      await checkFixed('game over modal dismissed');
      // Verify Trophy button re-opens the unified Game Over modal cleanly
      await page
        .getByRole('button', { name: 'Show game result', exact: true })
        .tap();
      await page.locator('.mobile-online-modal[open]').waitFor();
      await page
        .getByRole('button', { name: 'Close game result', exact: true })
        .tap();
      await page.waitForFunction(
        () => !document.querySelector('.mobile-online-modal[open]'),
      );
      await page.locator('.mobile-online-review-pill').waitFor();
      if (viewport.width === 390) {
        await page.screenshot({
          path: `${out}/mobile-play-online-gameover-bar-dark.png`,
        });
      }

      await page.locator('.mobile-online-review-pill').tap();
      await page
        .getByRole('heading', { name: 'Game Review', exact: true })
        .waitFor();
      await page.locator('.ms-players').getByText('Bob').waitFor();

      // Back from Review -> lands cleanly on Play without re-entering finished live game or legacy Play Online
      await button('Go back').tap();
      await page.waitForFunction(
        () =>
          !document.querySelector(
            '.oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-pop',
          ),
      );
      await page.getByRole('heading', { name: 'Play', exact: true }).waitFor();
      await button('Go back').tap();
      await page.waitForFunction(
        () =>
          !document.querySelector(
            '.oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-pop',
          ),
      );
      await page
        .getByRole('heading', { name: 'OpenChess', exact: true })
        .waitFor();

      // Light mode capture of Play Setup & Live Game at 390x844
      if (viewport.width === 390) {
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await button('Home').tap();
        await page.locator('.mobile-home-play-cta').tap();
        await page
          .getByRole('heading', { name: 'Play', exact: true })
          .waitFor();
        await page.waitForFunction(
          () =>
            !document.querySelector(
              '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-leaving-push',
            ),
        );
        await page.screenshot({
          path: `${out}/mobile-play-online-setup-light.png`,
        });

        state.gameMoves = 'e2e4 d7d5 e4d5 c7c6 d5c6 b8c6';
        state.gameStatus = 'started';
        state.gameWinner = undefined;
        state.seekDelayMs = 0;
        await button('Start Game').tap();
        await page.waitForFunction(
          () =>
            document.querySelectorAll('.mobile-play-live .guided-strip button')
              .length >= 6,
          undefined,
          { timeout: 10000 },
        );
        await page.waitForFunction(
          () =>
            !document.querySelector(
              '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-leaving-push',
            ),
        );
        await page.screenshot({
          path: `${out}/mobile-play-online-live-light.png`,
        });
        await button('Options').tap();
        await page.getByRole('menu', { name: 'Game options' }).waitFor();
        await page.screenshot({
          path: `${out}/mobile-play-online-options-light.png`,
        });
        await page.getByRole('menuitem', { name: 'Resign', exact: true }).tap();
        await button('Confirm Resign').tap();
        await page
          .locator('.mobile-online-modal[open]')
          .waitFor({ timeout: 10000 });
        await page.waitForFunction(() => {
          const d = document.querySelector('.mobile-online-modal[open]');
          return (
            d !== null &&
            d.getAnimations().every((a) => a.playState !== 'running')
          );
        });
        await page.screenshot({
          path: `${out}/mobile-play-online-gameover-light.png`,
        });
        // Verify View in Games -> Go back returns cleanly to Play (never idle "Preparing match…")
        state.gameStarted = false;
        await button('View in Games').tap();
        await page.waitForFunction(
          () =>
            document.querySelector('.oc-nav-pane[data-active="true"] h1')
              ?.textContent === 'Games',
        );
        await page.waitForFunction(
          () =>
            !document.querySelector(
              '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-leaving-push',
            ),
        );
        await page
          .locator('.oc-nav-pane[data-active="true"]')
          .getByRole('button', { name: 'Go back', exact: true })
          .tap();
        await page.waitForFunction(
          () =>
            !document.querySelector(
              '.oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-pop',
            ),
        );
        await page
          .getByRole('heading', { name: 'Play', exact: true })
          .waitFor();
        await button('Go back').tap();
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
      } else {
        // Verify 375x667 light-mode Setup + More navigation without errors
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await button('Home').tap();
        await page.locator('.mobile-home-play-cta').tap();
        await page
          .getByRole('heading', { name: 'Play', exact: true })
          .waitFor();
        await page.waitForFunction(
          () =>
            !document.querySelector(
              '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-leaving-push',
            ),
        );
        await button('Go back').tap();
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
      }

      // Disconnect -> Home returns to clean signed-out state
      await page.getByRole('button', { name: /Accounts & Sync/ }).tap();
      await button('Disconnect').tap();
      await page
        .getByRole('dialog', { name: 'Disconnect Lichess?' })
        .getByRole('button', { name: 'Disconnect' })
        .tap();
      await button('Connect Lichess').waitFor();
      await button('Go back').tap();
      await button('Home').tap();
      assert.equal(await page.locator('.mobile-lichess-home').count(), 0);

      guard.assertClean(
        `mobile play-online (${viewport.width}x${viewport.height}) page, console, and network errors`,
      );
    } finally {
      await context.close();
    }
  }
}

async function accountsSyncMobile(browser, base) {
  const context = await browser.newContext(
    contextOptions(browser, {
      viewport: { width: 320, height: 667 },
      hasTouch: true,
      reducedMotion: 'reduce',
    }),
  );
  try {
    const page = await context.newPage();
    const guard = attachPageErrorGuard(page, {
      base,
      allowConsole: [/503|Failed to load resource/i],
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const openAccounts = async () => {
      await button('More').tap();
      await page.getByRole('button', { name: /Accounts & Sync/ }).tap();
    };
    let accounts = 0;
    let gameRequests = 0;
    const username = 'SyntheticPlayerWithAVeryLongNameForMobile';
    const state = {
      username,
      perfs: {
        rapid: { rating: 1755, games: 2, prov: true, prog: 24 },
        blitz: { rating: 1510, games: 32, prog: -13 },
      },
      onAccountRequest: () => accounts++,
      onGamesRequest: () => gameRequests++,
    };
    await setupLichessRoutes(page, state);
    await page.goto(base);
    await openAccounts();
    const connect = button('Connect Lichess');
    for (const theme of ['dark', 'light']) {
      await connect.waitFor();
      assert.equal(
        await page.locator('html').getAttribute('data-theme'),
        theme,
      );
      const { ratio, opaqueSolid } = await connect.evaluate((element) => {
        const style = getComputedStyle(element);
        const luminance = (color) => {
          const channels = color
            .match(/[\d.]+/g)
            .slice(0, 3)
            .map(Number);
          const linear = channels.map((channel) => {
            const srgb = channel / 255;
            return srgb <= 0.04045
              ? srgb / 12.92
              : ((srgb + 0.055) / 1.055) ** 2.4;
          });
          return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
        };
        const text = luminance(style.color);
        const background = luminance(style.backgroundColor);
        return {
          ratio:
            (Math.max(text, background) + 0.05) /
            (Math.min(text, background) + 0.05),
          opaqueSolid:
            style.backgroundImage === 'none' &&
            style.backgroundColor.startsWith('rgb(') &&
            style.color.startsWith('rgb(') &&
            style.opacity === '1',
        };
      });
      expect
        .soft(opaqueSolid, `${theme} CTA uses opaque solid colors`)
        .toBe(true);
      expect.soft(ratio, `${theme} CTA contrast`).toBeGreaterThanOrEqual(4.5);
      await button('Go back').tap();
      await page.getByRole('switch', { name: 'Dark mode' }).click();
      await page.getByRole('button', { name: /Accounts & Sync/ }).tap();
    }
    await page.getByText(/Game Review works without an account/).waitFor();
    await page.getByRole('region', { name: 'Public game lookup' }).waitFor();
    await button('Find games on Lichess').tap();
    await page.locator('#import-player-search').waitFor();
    await button('Close import').tap();

    await seedLichessSession(page);
    await page.reload();
    await openAccounts();
    const sync = page.getByRole('region', { name: 'Recent game sync' });
    const ratings = page.getByRole('region', { name: 'Lichess ratings' });
    await sync.getByText(/1 recent game checked/).waitFor();
    await page.getByText(/Lichess sync already uses this username/).waitFor();
    await page
      .locator('.mobile-lichess-settings')
      .getByText(`@${username}`, { exact: false })
      .waitFor();
    const rapid = ratings.getByRole('definition').filter({ hasText: '1755' });
    const blitz = ratings.getByRole('definition').filter({ hasText: '1510' });
    await expect
      .soft(rapid.getByText('+24', { exact: true }))
      .toBeVisible({ timeout: 1500 });
    await expect
      .soft(blitz.getByText('-13', { exact: true }))
      .toBeVisible({ timeout: 1500 });
    await expect
      .soft(rapid)
      .toMatchAriaSnapshot(
        `- definition: 1755, provisional, rating increased by 24 points`,
        { timeout: 1500 },
      );
    await expect
      .soft(blitz)
      .toMatchAriaSnapshot(
        `- definition: 1510, rating decreased by 13 points`,
        { timeout: 1500 },
      );
    assert.equal(
      await ratings.getByText('No rating yet', { exact: true }).count(),
      2,
    );
    const previousAccountRequests = accounts;
    const previousGameRequests = gameRequests;
    await ratings.getByRole('button', { name: 'Refresh ratings' }).tap();
    await ratings.getByText('Ratings refreshed.').waitFor();
    assert.equal(accounts, previousAccountRequests + 1);
    assert.equal(gameRequests, previousGameRequests);

    state.gamesOutcome = 'error';
    await sync.getByRole('button', { name: 'Sync now' }).tap();
    await sync.getByRole('alert').waitFor();
    await sync.getByText(/1 recent game checked/).waitFor();
    let releaseGames;
    state.holdGames = new Promise((resolve) => {
      releaseGames = resolve;
    });
    state.gamesOutcome = 'empty';
    await sync.getByRole('button', { name: 'Retry sync' }).tap();
    await sync.getByText('Checking Lichess for recent games…').waitFor();
    assert.equal(
      await sync.getByRole('button', { name: 'Syncing…' }).isDisabled(),
      true,
    );
    releaseGames();
    await sync.getByText(/No recent games found/).waitFor();
    assert.equal(await sync.getByRole('alert').count(), 0);
    assert.equal(
      await sync
        .getByRole('switch', { name: 'Auto-sync recent games' })
        .isChecked(),
      true,
    );
    await sync
      .getByRole('switch', { name: 'Auto-sync recent games' })
      .uncheck();
    assert.equal(
      await sync
        .getByRole('switch', { name: 'Auto-sync recent games' })
        .isChecked(),
      false,
    );

    await page.waitForFunction(
      () => document.documentElement.scrollWidth === innerWidth,
    );
    for (const control of [
      button('Disconnect'),
      button('Sync now'),
      button('Refresh ratings'),
      button('Find games on Lichess'),
      button('Remove Lichess'),
    ]) {
      const rect = await control.boundingBox();
      assert.ok(rect && rect.width >= 44 && rect.height >= 44);
    }
    await page.setViewportSize({ width: 680, height: 844 });
    await button('Go back').tap();
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await page.getByRole('button', { name: /Accounts & Sync/ }).tap();
    await sync.waitFor();
    await page.waitForFunction(
      () => document.documentElement.scrollWidth === innerWidth,
    );

    await button('Remove Lichess').tap();
    const remove = page.getByRole('dialog', {
      name: 'Remove public username?',
    });
    await remove
      .getByText(new RegExp(`Cached recent games for @${username}`))
      .waitFor();
    await remove.getByRole('button', { name: 'Cancel' }).tap();
    await remove.waitFor({ state: 'hidden' });
    await button('Remove Lichess').tap();
    await remove.getByRole('button', { name: 'Remove username' }).tap();
    await button('Remove Lichess').waitFor({ state: 'hidden' });
    await sync.waitFor();
    await button('Disconnect').tap();
    await page
      .getByRole('dialog', { name: 'Disconnect Lichess?' })
      .getByRole('button', { name: 'Disconnect' })
      .tap();
    await button('Connect Lichess').waitFor();
    assert.equal(await sync.count(), 0);
    guard.assertClean('mobile Accounts & Sync');
  } finally {
    await context.close();
  }
}

module.exports = { accountsSyncMobile, playOnlineDesktop, playOnlineMobile };
