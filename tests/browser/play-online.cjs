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

    // 2. Seed signed-in Lichess PKCE session & reload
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
    await page.reload();
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor();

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

    // Play a Friend challenge link supporting Blitz/Rapid
    await button('Play a Friend').click();
    await button('3+2').click();
    await button('Create Challenge Link').click();
    await page.getByText('Challenge Link Ready').waitFor();
    await page.getByText('https://lichess.org/chal123').waitFor();
    await page.screenshot({ path: `${out}/desktop-play-online-friend-dark.png` });
    await button('Cancel Challenge').click();
    await button('Back').click();

    // 4. Start Seek -> Live Game -> 3-column stage + clocks + anti-cheat lock + Draw/Resign/Abort
    await button('Start Game').click();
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

    // Resign -> Game Over modal -> 1-tap Review Game
    await button('Resign').click();
    await page.locator('.play-online-outcome-modal').waitFor({ timeout: 10000 });
    await page.screenshot({ path: `${out}/desktop-play-online-gameover-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-play-online-gameover-light.png` });
    await page.locator('.theme-btn').click();

    await button('Review Game').click();
    await page.getByRole('heading', { name: 'Game Review', exact: true }).waitFor();
    await page.locator('.player').getByText('Bob').waitFor();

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

module.exports = { playOnlineDesktop };
