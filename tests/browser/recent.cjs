const assert = require('node:assert/strict');
const { attachPageErrorGuard } = require('./page-errors.cjs');

module.exports = async function recentGames(browser, base, mobile) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1280, height: 900 },
  });
  const guard = attachPageErrorGuard(page, {
    base,
    allowConsole: [/429|Failed to load resource/i],
  });
  page.setDefaultTimeout(20000);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const games = Array.from({ length: 5 }, (_, i) => ({
    id: 'test' + i,
    lastMoveAt: Date.UTC(2026, 11, 10, 14, 30 - i),
    status: 'mate',
    pgn:
      '[Site "https://lichess.org/test' +
      i +
      '"]\n[White "Knight' +
      i +
      '"]\n[Black "Tester"]\n[TimeControl "180+2"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1',
  }));
  let requests = 0;
  const headers = { 'access-control-allow-origin': '*' };
  await page.route('https://lichess.org/api/cloud-eval**', (r) =>
    r.fulfill({ status: 404, headers }),
  );
  await page.route('https://lichess.org/api/games/user/**', (r) => {
    requests++;
    return r.fulfill({
      headers,
      body: games.map((g) => JSON.stringify(g)).join('\n'),
    });
  });
  await page.route('https://api.chess.com/**', (r) =>
    r.fulfill({
      headers,
      json: r.request().url().endsWith('/archives')
        ? {
            archives: ['https://api.chess.com/pub/player/tester/games/2026/12'],
          }
        : {
            games: games.map((g, i) => ({
              url: 'https://www.chess.com/game/live/' + i,
              end_time: g.lastMoveAt / 1000 - 30,
              pgn: g.pgn.replace('Knight', 'Rook'),
            })),
          },
    }),
  );
  try {
    await page.goto(base);
    if (mobile) await page.getByRole('button', { name: /Game Review/ }).click();
    for (const source of ['Lichess', 'Chess.com']) {
      if (!mobile) await button('Import Game').click();
      await (
        mobile
          ? button(source)
          : page
              .locator('.import-dialog')
              .getByRole('button', { name: source, exact: true })
      ).click();
      await page.locator('#import-player-search').fill('tester');
      await page.getByLabel(/Remember on this device/).check();
      await button('Find games').click();
      await page.locator('.import-games button').first().waitFor();
      await button('Close import').click();
      await page.locator('.import-dialog').waitFor({ state: 'hidden' });
    }
    await page.reload();
    await button('All').waitFor();
    assert.equal(requests, 1);
    const rows = page.locator(
      mobile
        ? '.oc-unified-mobile-row > button:first-child'
        : '.oc-unified-desktop-row > button:first-child',
    );
    assert.equal(await rows.count(), mobile ? 4 : 5);
    await rows.first().getByText('Win', { exact: true }).waitFor();
    await rows
      .first()
      .getByText(/Knight0/)
      .waitFor();
    if (mobile && process.env.CAPTURE_RECENT)
      await page.screenshot({ path: 'docs/design/screens/recent.png' });
    await page.locator('.recent-tabs').getByText('Chess.com').click();
    assert.equal(await rows.count(), mobile ? 4 : 5);
    assert.match(await rows.first().innerText(), /Rook0/);
    await rows.first().click();
    if (mobile) {
      await button('Start review').click();
      await page.locator('.guided[data-flipped=true]').waitFor();
      await page.goBack();
      await button('Start review').waitFor();
      await page.goBack();
      await page.locator('.recent-tabs').getByText('Chess.com').click();
      // Opening Rook0 saved it locally, yet UnifiedGameList deduplicates it (still 4 preview rows, not duplicated)
      assert.equal(await rows.count(), 4);
      await rows.nth(1).click();
      await button('Start review').click();
      await page
        .locator('.guided-strip button', { hasText: 'Qh4#' })
        .first()
        .click();
      await page.getByText(/Last book move.*1W, 0D, 0L/).waitFor();
      await page.goBack();
      await button('Start review').waitFor();
      await page.goBack();
    } else {
      await page.locator('.white-player').getByText('Tester').waitFor();
      await button('OpenChess home').click();
    }
    await page.route('https://lichess.org/api/games/user/**', (r) =>
      r.fulfill({ headers, status: 429 }),
    );
    await button('Refresh games').click();
    await page.getByText(/limiting requests/).waitFor();
    await button('Accounts').click();
    await button('Remove Chess.com').click();
    if (mobile) {
      await page
        .getByRole('dialog', { name: 'Remove public username?' })
        .getByRole('button', { name: 'Remove username' })
        .click();
    }
    await button(
      mobile ? 'Find games on Chess.com' : 'Add Chess.com',
    ).waitFor();
    await page.reload();
    await rows.first().waitFor();
    // 5 Lichess feed games + saved Chess.com game(s) merged into one deduplicated preview
    assert.equal(await rows.count(), mobile ? 4 : 5);
    assert.match(await rows.first().innerText(), /Knight0/);
    if (mobile) {
      await button('View All Games').click();
      await button('Options for Rook0 vs Tester').waitFor();
    }
    guard.assertClean('recent games page, console, and network errors');
  } finally {
    await page.close();
  }
};
