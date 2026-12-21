const assert = require('node:assert/strict');
const fs = require('node:fs');

const out = '/tmp/openchess-qa/screenshots/play-online';

async function playOnlineDesktop(browser, base) {
  fs.mkdirSync(out, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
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
              rapid: { rating: gameFinished() ? 1748 : 1755, games: gameFinished() ? 56 : 55, prog: 22 },
              blitz: { rating: 1680, games: 80, prog: -4 },
              classical: { rating: 1810, games: 20, prog: 11 },
              puzzle: { rating: 1945, games: 120, prog: 15 },
            },
            count: { all: 155, win: 80, loss: 60, draw: 15, playing: gameFinished() ? 0 : 1 },
          },
        });
      }

      if (url.endsWith('/api/account/playing')) {
        return route.fulfill({
          status: 200,
          headers,
          json: {
            nowPlaying: gameFinished() ? [] : [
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
            ...(gameFinished() ? [JSON.stringify({
              id: 'finished-online',
              lastMoveAt: Date.UTC(2026, 11, 15),
              status: 'resign',
              pgn: '[Site "https://lichess.org/finished-online"]\n[White "Alice"]\n[Black "Recent Opponent"]\n[TimeControl "600+0"]\n[Result "0-1"]\n\n1. e4 e5 0-1',
            })] : []),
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
    await button('Connect Lichess').waitFor();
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
    await page.locator('.lichess-home-strip').getByText('@Alice', { exact: true }).waitFor();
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
    await page.locator('.lichess-home-strip').getByText('@Alice', { exact: true }).waitFor();
    await page.locator('.lichess-home-strip').getByText('1755', { exact: true }).waitFor();
    await page.locator('.lichess-home-strip').getByText('1680', { exact: true }).waitFor();
    await page.locator('.lichess-home-strip').getByText('1810', { exact: true }).waitFor();
    await page.locator('.lichess-home-strip').getByText('1945', { exact: true }).waitFor();
    await page.locator('.lichess-home-strip').getByText('+22', { exact: true }).waitFor();
    await page.locator('.lichess-home-strip').getByText('-4', { exact: true }).waitFor();
    await page.locator('.lichess-home-strip').getByText('80', { exact: true }).waitFor();
    await page.locator('.recent-rows button').first().waitFor();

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
    await page.screenshot({ path: `${out}/desktop-settings-lichess-light.png` });
    await button('Done').click();
    await page.locator('.theme-btn').click();

    // 3. Navigate to Play Online -> Setup (10+0, 15+10, 30+0 + Play a Friend)
    await button('Play').hover();
    await page
      .getByRole('menu', { name: 'Play menu' })
      .getByRole('menuitem', { name: 'Play Online' })
      .click();
    await page.getByRole('heading', { name: 'Play Online', exact: true }).waitFor();
    await button('10+0').waitFor();
    await button('15+10').waitFor();
    await button('30+0').waitFor();
    await page.screenshot({ path: `${out}/desktop-play-online-setup-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-play-online-setup-light.png` });
    await page.locator('.theme-btn').click();

    // Time Control Picker expanded (dark & light)
    await page.locator('.play-online-tc-trigger').click();
    await button('10+5').waitFor();
    await button('30+20').waitFor();
    await page.screenshot({ path: `${out}/desktop-play-online-time-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-play-online-time-light.png` });
    await page.locator('.theme-btn').click();
    await page.locator('.play-online-tc-trigger').click();

    // Play a Friend setup + challenge link supporting Blitz/Rapid (dark & light)
    await button('Play a Friend').click();
    await button('3+2').click();
    await page.screenshot({ path: `${out}/desktop-play-online-friend-setup-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-play-online-friend-setup-light.png` });
    await page.locator('.theme-btn').click();
    await button('Create Challenge Link').click();
    await page.getByText('Challenge Link Ready').waitFor();
    await page.getByText('https://lichess.org/chal123').waitFor();
    await page.screenshot({ path: `${out}/desktop-play-online-friend-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-play-online-friend-light.png` });
    await page.locator('.theme-btn').click();
    await button('Cancel Challenge').click();
    await button('Back').click();

    // 4. Start Seek -> Searching -> Live Game -> 3-column stage + clocks + anti-cheat lock + Draw/Resign/Abort
    await button('Start Game').click();
    await page.getByText('Searching for opponent…').waitFor();
    await page.screenshot({ path: `${out}/desktop-play-online-searching-dark.png` });
    await page.locator('.bot-clock').first().waitFor({ timeout: 10000 });
    assert.equal(await page.locator('.eval-rail').count(), 0, 'eval bar locked out in online game');
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollHeight === innerHeight),
      'live online stage fits 1280x720 without page scroll',
    );
    await button('Draw').waitFor();
    await button('Abort').waitFor();
    await button('Resign').waitFor();

    // Play e2 -> e4 and verify server reply e7e5 arrives on stream reconnect/update
    await page.getByRole('button', { name: /^e2 white p/ }).click();
    await page.getByRole('button', { name: 'e4', exact: true }).click();
    await page.waitForFunction(
      () => document.querySelectorAll('.desktop-play-moves .move-row').length >= 2,
      undefined,
      { timeout: 10000 },
    );

    await page.screenshot({ path: `${out}/desktop-play-online-live-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-play-online-live-light.png` });
    await page.locator('.theme-btn').click();

    // Resign -> confirm -> Game Over modal -> 1-tap Review Game
    await button('Resign').click();
    await button('Confirm Resign').click();
    await page.locator('.play-online-outcome-modal').waitFor({ timeout: 10000 });
    await page.screenshot({ path: `${out}/desktop-play-online-gameover-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-play-online-gameover-light.png` });
    await page.locator('.theme-btn').click();

    await button('Review Game').click();
    await page.getByRole('heading', { name: 'Game Review', exact: true }).waitFor();
    await page.locator('.player').getByText('Bob').waitFor();
    await button('OpenChess home').click();
    await page.locator('.lichess-home-strip').getByText('1748', { exact: true }).waitFor();
    await page.locator('.recent-rows button').first().getByText('Recent Opponent', { exact: true }).waitFor();
    assert.equal(await page.locator('.lichess-resume-banner').count(), 0, 'finished game clears resume banner');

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
    await page.locator('.play-online-outcome-modal').waitFor({ timeout: 10000 });
    assert.equal(abortedLiveGame, true, 'Abort before ply 2 hits /abort endpoint');

    // 5. Disconnect returns Home to clean signed-out state
    await button('OpenChess home').click();
    await button('Settings').click();
    await button('Disconnect').click();
    await button('Connect Lichess').waitFor();
    await button('Done').click();
    assert.equal(await page.locator('.lichess-home-strip').count(), 0);

    assert.deepEqual(errors, [], 'desktop play-online page errors');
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
      return route.fulfill({
        status: 200,
        headers,
        json: {
          id: 'alice',
          username: 'Alice',
          title: 'WIM',
          perfs: {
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
      return route.fulfill({
        status: 200,
        headers: {
          'access-control-allow-origin': '*',
          'content-type': 'application/x-ndjson',
        },
        body: [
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
      state.gameMoves = 'e2e4 e7e5';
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
    const context = await browser.newContext({
      viewport,
      hasTouch: true,
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (err) => errors.push(err.message));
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
      await page.getByRole('heading', { name: 'OpenChess', exact: true }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('.mobile-lichess-home').count(), 0);
      assert.equal(await page.locator('.lichess-resume-banner').count(), 0);

      // More -> Settings shows grouped Lichess Connect row when signed out
      await button('More').tap();
      await button('Settings').tap();
      await button('Connect Lichess').waitFor();
      await button('Go back').tap();

      // 2. Seed signed-in Lichess session & reload
      await seedLichessSession(page);
      await page.reload();
      await page.getByRole('heading', { name: 'OpenChess', exact: true }).waitFor();

      // Home shows Resume Online Game banner, rating/form strip, and auto-synced Recent Games
      await button('Resume Online Game').waitFor();
      await page.locator('.mobile-lichess-home').getByText('@Alice', { exact: true }).waitFor();
      await page.locator('.mobile-lichess-home').getByText('1755', { exact: true }).waitFor();
      await page.locator('.mobile-lichess-home').getByText('1680', { exact: true }).waitFor();
      await page.locator('.mobile-lichess-home').getByText('1810', { exact: true }).waitFor();
      await page.locator('.mobile-lichess-home').getByText('1945', { exact: true }).waitFor();
      await page.locator('.mobile-lichess-home').getByText('+22', { exact: true }).waitFor();
      await page.locator('.mobile-lichess-home').getByText('-4', { exact: true }).waitFor();
      await page.locator('.recent-rows button').first().waitFor();

      if (viewport.width === 390) {
        await page.screenshot({ path: `${out}/mobile-home-signed-in-dark.png` });
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await button('Home').tap();
        await page.screenshot({ path: `${out}/mobile-home-signed-in-light.png` });
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await button('Settings').tap();
        await page.locator('.mobile-lichess-settings').getByText('@Alice').waitFor();
        await page.getByRole('switch', { name: 'Auto-sync recent games' }).waitFor();
        await button('Disconnect').waitFor();
        await page.screenshot({ path: `${out}/mobile-settings-lichess-dark.png` });
        await button('Go back').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await button('Settings').tap();
        await page.locator('.mobile-lichess-settings').getByText('@Alice').waitFor();
        await page.screenshot({ path: `${out}/mobile-settings-lichess-light.png` });
        await button('Go back').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await button('Home').tap();
      }

      // 3. Play -> Play Online -> 5-tab bar + Choose Time + Play a Friend
      await page.locator('.library-footer > button.review-game').tap();
      await page.getByRole('button', { name: /Play Online/ }).tap();
      await page.getByRole('heading', { name: 'Play Online', exact: true }).waitFor();
      assert.equal(await page.locator('.library-footer nav button').count(), 5);

      if (viewport.width === 390) {
        await page.screenshot({ path: `${out}/mobile-play-online-setup-dark.png` });
        await page.locator('.mobile-online-tc-btn').tap();
        const sheet = page.locator('.mobile-online-time-sheet[open]');
        await sheet.waitFor();
        const box = await sheet.boundingBox();
        assert.equal(box.width, viewport.width, 'time picker spans the phone');
        assert.ok(Math.abs(box.y + box.height - viewport.height) < 1, 'time picker anchors to bottom');
        await page.screenshot({ path: `${out}/mobile-play-online-time-dark.png` });
        await button('Done').tap();
      }

      await page.getByRole('button', { name: /Play a Friend/ }).tap();
      await button('Go back').tap();
      await button('Start Game').waitFor();

      // Play a Friend: check >= 16px input & challenge link flow
      await page.getByRole('button', { name: /Play a Friend/ }).tap();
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
        await page.screenshot({ path: `${out}/mobile-play-online-friend-dark.png` });
      }
      await button('Cancel Challenge').tap();
      await button('Public Seeks').tap();

      // 4. Start Game -> Searching overlay -> Live Game -> Fixed Board Contract
      await button('Start Game').tap();
      await page.getByText('Searching…').waitFor();
      const board = page.locator('.guided-board');
      await board.waitFor();
      const fixedBox = await board.boundingBox();
      assert.ok(fixedBox, 'missing .guided-board in searching state');
      assert.equal(fixedBox.x, 0);
      assert.equal(fixedBox.width, viewport.width);
      assert.equal(fixedBox.height, viewport.width);
      if (viewport.width === 390) {
        await page.screenshot({ path: `${out}/mobile-play-online-searching-dark.png` });
      }

      const checkFixed = async (label) => {
        const box = await board.boundingBox();
        assert.deepEqual(
          box,
          fixedBox,
          `${viewport.width}x${viewport.height} ${label}: .guided-board moved from ${JSON.stringify(fixedBox)} to ${JSON.stringify(box)}`,
        );
      };

      // Match starts -> Live board with clocks, anti-cheat lock, Draw/Abort/Resign
      await page.locator('.bot-clock').first().waitFor({ timeout: 10000 });
      await checkFixed('match started');
      assert.equal(await page.locator('.eval-rail').count(), 0, 'eval bar locked out in online game');
      await button('Draw').waitFor();
      await button('Abort').waitFor();
      await button('Resign').waitFor();

      // Play e2 -> e4 and verify e7e5 + incoming draw offer appear with 0 px shift
      await page.getByRole('button', { name: /^e2 white p/ }).click();
      await page.getByRole('button', { name: 'e4', exact: true }).click();
      await page.waitForFunction(
        () => document.querySelectorAll('.mobile-play-live .guided-strip button').length >= 2,
        undefined,
        { timeout: 10000 },
      );
      await checkFixed('after moves');
      await page.getByText('Opponent offered a draw').waitFor();
      await checkFixed('incoming draw offer');

      if (viewport.width === 390) {
        await page.screenshot({ path: `${out}/mobile-play-online-live-dark.png` });
      }

      // Decline draw offer, flip board, verify 0 px shift
      await button('Decline').tap();
      if (viewport.width === 390) {
        await page.waitForFunction(
          () => !document.querySelector('.mobile-online-float-alert'),
          undefined,
          { timeout: 5000 },
        );
        await page.screenshot({ path: `${out}/mobile-play-online-live-clean-dark.png` });
      }
      await button('Flip').tap();
      await page.locator('.guided[data-flipped="true"]').waitFor();
      await checkFixed('after flip');
      await button('Flip').tap();
      await page.locator('.guided[data-flipped="false"]').waitFor();
      await checkFixed('after unflip');

      // Resign -> confirm -> Game Over modal -> dismiss -> Review Game
      await button('Resign').tap();
      await button('Confirm Resign').tap();
      await page.locator('.mobile-online-modal[open]').waitFor({ timeout: 10000 });
      await checkFixed('game over modal');
      if (viewport.width === 390) {
        await page.screenshot({ path: `${out}/mobile-play-online-gameover-dark.png` });
      }
      await page.getByRole('button', { name: 'Close game result', exact: true }).tap();
      await checkFixed('game over modal dismissed');

      await button('Review Game').tap();
      await page.getByRole('heading', { name: 'Game Review', exact: true }).waitFor();
      await page.locator('.ms-players').getByText('Bob').waitFor();

      // Back from Review -> lands cleanly on Play Online / Home without re-entering finished live game
      await button('Go back').tap();

      // Light mode capture of Setup & Live Game at 390x844
      if (viewport.width === 390) {
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await button('Home').tap();
        await page.locator('.library-footer > button.review-game').tap();
        await page.getByRole('button', { name: /Play Online/ }).tap();
        await page.screenshot({ path: `${out}/mobile-play-online-setup-light.png` });

        state.gameMoves = 'e2e4 e7e5';
        state.gameStatus = 'started';
        state.gameWinner = undefined;
        state.seekDelayMs = 0;
        await button('Start Game').tap();
        await page.waitForFunction(
          () => document.querySelectorAll('.mobile-play-live .guided-strip button').length >= 2,
          undefined,
          { timeout: 10000 },
        );
        await page.screenshot({ path: `${out}/mobile-play-online-live-light.png` });
        await button('Resign').tap();
        await button('Confirm Resign').tap();
        await page.locator('.mobile-online-modal[open]').waitFor({ timeout: 10000 });
        await page.screenshot({ path: `${out}/mobile-play-online-gameover-light.png` });
        await button('New Game').tap();
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
      } else {
        // Verify 375x667 light-mode Setup + More navigation without errors
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
        await button('Home').tap();
        await page.locator('.library-footer > button.review-game').tap();
        await page.getByRole('button', { name: /Play Online/ }).tap();
        await page.getByRole('heading', { name: 'Play Online', exact: true }).waitFor();
        await button('More').tap();
        await page.getByRole('switch', { name: 'Dark mode' }).click();
      }

      // Disconnect -> Home returns to clean signed-out state
      await button('Settings').tap();
      await button('Disconnect').tap();
      await button('Connect Lichess').waitFor();
      await button('Home').tap();
      assert.equal(await page.locator('.mobile-lichess-home').count(), 0);

      assert.deepEqual(errors, [], `mobile play-online (${viewport.width}x${viewport.height}) errors`);
    } finally {
      await context.close();
    }
  }
}

module.exports = { playOnlineDesktop, playOnlineMobile };
