// Run with: node tests/browser/smoke.cjs
// Optionally set PLAYWRIGHT_CORE to a playwright-core module path and CHROMIUM to the browser executable.
// Start the web dev server separately; BASE_URL defaults to http://localhost:3000.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {
  attachPageErrorGuard,
  contextOptions,
  launchBrowser,
} = require('./page-errors.cjs');
const { desktopSkills, credits } = require('./skills.cjs');
const drawingRetry = require('./drawing-retry.cjs');
const { checkCoachingLines } = require('./coaching-lines.cjs');
const base = process.env.BASE_URL || 'http://localhost:3000';
const pgn =
  '[Event "Browser smoke"]\n[White "Smoke White"]\n[Black "Smoke Black"]\n[WhiteElo "1400"]\n[BlackElo "1460"]\n[Result "0-1"]\n\n1. a3 a6 2. h3 h6 3. Nf3 Nf6 4. d4 d5 5. c4 e6 6. Nc3 Be7 7. Bf4 O-O 8. e3 c5 9. cxd5 exd5 10. dxc5 Bxc5 11. b4 Be7 12. e4 dxe4 0-1';
(async () => {
  const browser = await launchBrowser();
  const context = await browser.newContext(
    contextOptions(browser, {
      viewport: { width: 1440, height: 900 },
      permissions: ['clipboard-read', 'clipboard-write'],
    }),
  );
  const page = await context.newPage();
  const guard = attachPageErrorGuard(page, { base });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const board = page.locator('.chessboard');
  const start = () => button('Start review').click();
  const current = () => page.locator('.current-move').innerText();
  try {
    await require('./review-history.cjs')(browser, base, false);
    await require('./pass-and-play.cjs').checkPassDesktop(browser, base);
    await require('./nav-shell.cjs').checkNavDesktop(browser, base);
    await require('./connected-home.cjs')(browser, base, false);
    await require('./puzzles.cjs').checkPuzzlesDesktop(browser, base);
    await require('./recent.cjs')(browser, base, false);
    await require('./board-sounds.cjs')(browser, base, false);
    await require('./play-bots.cjs').playDesktop(browser, base);
    await require('./play-online.cjs').playOnlineDesktop(browser, base);
    await page.goto(base);
    await page.getByRole('heading', { name: 'Home' }).waitFor();
    await page.getByRole('button', { name: /Review Sample/ }).click();
    await page.getByRole('heading', { name: 'Game Review' }).first().waitFor();
    const pieces = page.locator('.chessboard img.piece');
    await pieces.first().waitFor();
    const faces = await pieces.evaluateAll(async (images) => {
      await Promise.all(images.map((img) => img.decode()));
      return new Set(images.map((img) => img.currentSrc)).size;
    });
    assert.equal(faces, 12, 'all twelve piece assets load on the demo board');
    const fontsLoaded = await page.evaluate(async () => {
      const faces = await Promise.all([
        document.fonts.load('800 16px "Nunito Sans"'),
        document.fonts.load('400 16px "IBM Plex Sans"'),
        document.fonts.load('600 20px "IBM Plex Sans"'),
        document.fonts.load('400 14px "IBM Plex Mono"'),
      ]);
      return faces.every((matches) => matches.length > 0);
    });
    assert.ok(fontsLoaded, 'local interface fonts are available');
    fs.mkdirSync('/tmp/openchess-qa/screenshots', { recursive: true });
    for (const width of [1280, 1366, 1440]) {
      const height = width === 1280 ? 720 : width === 1366 ? 768 : 900;
      await page.setViewportSize({ width, height });
      const frame = await board.boundingBox();
      const player = await page.locator('.white-player').boundingBox();
      const startButton = await button('Start review').boundingBox();
      assert.ok(
        player.y + player.height <= height &&
          startButton.y + startButton.height <= height,
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollHeight === innerHeight,
        ),
      );
      await start();
      assert.deepEqual(
        await board.boundingBox(),
        frame,
        'Start keeps the board fixed',
      );
      await button('Review settings').click();
      await button('Flip board').click();
      await button('Done').click();
      assert.deepEqual(
        await board.boundingBox(),
        frame,
        'Flip keeps the board fixed',
      );
      await page.goBack();
      await button('Start review').waitFor();
      assert.deepEqual(
        await board.boundingBox(),
        frame,
        'Browser Back keeps the board fixed',
      );
      if (width === 1366 && process.env.DESKTOP_SCREENSHOT)
        await page.screenshot({ path: process.env.DESKTOP_SCREENSHOT });
    }
    await page.setViewportSize({ width: 768, height: 1024 });
    const audioTarget = await button('Board sounds').boundingBox();
    assert.ok(
      audioTarget.width >= 44 && audioTarget.height >= 44,
      'tablet sound control fits a finger',
    );
    assert.ok(
      await page
        .locator('.graph')
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
      'the evaluation chart fits its panel on tablets',
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    await page
      .locator('.game-recap')
      .getByText(/4\.Qxf7# ended the game in checkmate/)
      .waitFor();
    assert.equal(
      await page.locator('.desktop-grades .desktop-grade-row').count(),
      10,
    );
    await start();
    await button('Review settings').click();
    await button('Flip board').click();
    await button('Done').click();
    const fixedFrame = await board.boundingBox();
    await page.getByText('Filter moves', { exact: true }).click();
    const filter = page.getByRole('combobox', { name: 'Filter by move type' });
    await filter.selectOption('blunder');
    assert.equal(await page.locator('.move-row').count(), 1);
    await filter.selectOption('');
    await page.getByText('Filter moves', { exact: true }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: '/tmp/openchess-qa/screenshots/demo-dark-mobile.png',
      fullPage: true,
    });
    const initialMobile = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    assert.ok(
      initialMobile.scroll <= initialMobile.client,
      `initial mobile overflow: ${JSON.stringify(initialMobile)}`,
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    assert.match(await current(), /Nf6/);
    await checkCoachingLines(page, {
      checkBoard: async (state) =>
        assert.deepEqual(await board.boundingBox(), fixedFrame, state),
    });
    const demoCredits = await credits(page);
    const knightGlided = await page.evaluate(async () => {
      document.querySelector('[aria-label="Previous move"]').click();
      for (let frame = 0; frame < 32; frame++) {
        await new Promise(requestAnimationFrame);
        const piece = document.querySelector(
          '.chessboard [data-square="g8"] .review-piece.sliding',
        );
        if (!piece?.querySelector('[data-piece="bN"]')) continue;
        const { f: offset } = new DOMMatrix(getComputedStyle(piece).transform);
        if (offset > 4 && offset < piece.offsetHeight * 2 - 4) return true;
      }
      return false;
    });
    assert.ok(
      knightGlided,
      'the knight travels through an intermediate position',
    );
    assert.match(await current(), /Qh5/);
    await button('Next move').click();
    assert.match(await current(), /Nf6/);
    await page.keyboard.press('ArrowLeft');
    assert.match(await current(), /Qh5/);
    await page.keyboard.press('ArrowRight');
    assert.match(await current(), /Nf6/);
    await page.getByRole('button', { name: 'Retry mistake' }).click();
    assert.match(await current(), /Qh5/);
    for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End']) {
      await page.keyboard.press(key);
    }
    assert.match(await current(), /Qh5/);
    await button('Exit retry').waitFor();
    await page.getByRole('button', { name: /^g7 / }).click();
    await page.getByRole('button', { name: 'g6', exact: true }).click();
    await page.getByText('Correct. You found the recommended move.').waitFor();
    assert.deepEqual(
      await credits(page),
      demoCredits,
      'retry does not earn skill credit',
    );
    await desktopSkills(page);
    await button('Import game').click();
    await page.getByPlaceholder(/\[White/).fill(drawingRetry.pgn);
    await button('Open game').click();
    await start();
    await button('Next move').click();
    await drawingRetry.checkDrawingRetry(page);
    await button('Import game').click();
    await button('Open demo game').click();
    await button('Import game').click();
    await button('Saved games').click();
    await page
      .getByRole('button', {
        name: /Drawing Defense White.*Drawing Defense Black/,
      })
      .click();
    await page.locator('.theme-btn').click();
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      'light',
    );
    await start();
    await button('First move').click();
    await button('Next move').click();
    await drawingRetry.checkDrawingRetry(page);
    await page.locator('.theme-btn').click();
    await button('Import game').click();
    await page.getByPlaceholder(/\[White/).fill(pgn);
    await button('Open game').click();
    await page
      .locator('.player')
      .getByText('Smoke White', { exact: true })
      .waitFor();
    await page.getByText(/Anderssen.s Opening/).waitFor();
    await button('Analyze game').click();
    await button('Cancel').waitFor();
    await button('Cancel').click();
    await page.locator('.analysis-status').getByText(/idle/i).waitFor();
    const started = Date.now();
    await button('Analyze game').click();
    await page.locator('.graph path').first().waitFor({ timeout: 30000 });
    const firstMs = Date.now() - started;
    await page
      .locator('.analysis-status')
      .getByText(/complete.*100%/i)
      .waitFor({ timeout: 90000 });
    const rating = page.locator('.game-rating');
    await rating.locator('summary').click({ timeout: 5000 });
    assert.deepEqual(
      await rating.locator('tbody tr:first-child td').allTextContents(),
      ['1400', '1460'],
    );
    assert.equal(await rating.locator('tbody tr:last-child td').count(), 2);
    await rating.locator('summary').click();
    const phases = page.locator('.phase-accuracy:not(.game-rating) summary');
    await phases.click();
    await page.locator('.phase-accuracy table').getByText('Opening').waitFor();
    assert.ok((await page.locator('.phase-verdict:visible').count()) >= 2);
    await phases.click();
    console.log(
      `Analysis: first evaluation ${firstMs} ms, complete ${Date.now() - started} ms`,
    );
    await start();
    await button('First move').click();
    assert.equal(await current(), 'Start');
    await button('Next move').click();
    assert.match(await current(), /a3/);
    await button('Share').click();
    await page.getByText(/Game link (copied|is in the address bar)/).waitFor();
    const share = await page.evaluate(async () =>
      location.hash ? location.href : await navigator.clipboard.readText(),
    );
    assert.ok(share.includes('#'), 'share URL contains hash');
    await button('Import game').click();
    await button('Open demo game').click();
    await button('Import game').click();
    await button('Saved games').click();
    await page
      .getByRole('button', { name: /Smoke White.*Smoke Black/ })
      .first()
      .click();
    await page
      .locator('.player')
      .getByText('Smoke White', { exact: true })
      .waitFor();
    await page
      .locator('.analysis-status')
      .getByText(/complete/i)
      .waitFor({ timeout: 10000 });
    await page.goto(share);
    await page
      .locator('.player')
      .getByText('Smoke White', { exact: true })
      .waitFor();
    assert.match(await current(), /a3/);
    await page.goto(`${base.replace(/\/?$/, '/')}#g=bad!`);
    await page
      .getByText('This game link could not be opened.')
      .first()
      .waitFor();
    await page.goto(base);
    await button('Import Game').click();
    await page
      .getByPlaceholder(/\[White/)
      .fill(
        '[White "Candidate Test"]\n[Black "Response"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1',
      );
    await button('Open game').click();
    const strength = page
      .getByLabel('Review strength')
      .filter({ visible: true });
    assert.equal(await strength.inputValue(), 'quick');
    await strength.selectOption('deep');
    await button('Analyze game').click();
    await page
      .locator('.analysis-status')
      .getByText(/complete.*100%/i)
      .waitFor();
    // The save is asynchronous. Check both the mistake and played-best parent.
    await page.waitForFunction(
      async () => {
        const reviews = await new Promise((resolve, reject) => {
          const open = indexedDB.open('openchess');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result;
            const request = db
              .transaction('reviews')
              .objectStore('reviews')
              .getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
            db.close();
          };
        });
        return reviews.some(({ payload }) => {
          const lines = Object.values(payload).map((value) => value.candidates);
          return (
            lines.some(
              (c) =>
                c?.played.pv.join(' ') === 'g2g4 d8h4' && c.played.mate === -1,
            ) &&
            lines.some(
              (c) =>
                c?.played.pv[0] === 'd8h4' &&
                c.backend === 'stockfish' &&
                c.budgetMs === 220 &&
                c.best.pv[0] === 'd8h4' &&
                c.runnerUp?.depth === c.best.depth &&
                c.runnerUp.pv[0] !== 'd8h4',
            )
          );
        });
      },
      undefined,
      { polling: 100 },
    );
    await page.goto(base);
    await button('Import Game').click();
    await page.getByPlaceholder(/\[White/).fill('7k/P7/8/8/8/8/8/7K w - - 0 1');
    await button('Open game').click();
    await page.getByRole('button', { name: /^a7 white pawn/ }).click();
    await page.getByRole('button', { name: 'a8', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Choose promotion piece' })
      .waitFor();
    await button('Promote to knight').click();
    await page.getByRole('button', { name: 'a8 white knight' }).waitFor();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    await page.locator('.theme-btn').click();
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      'light',
    );
    await page.reload();
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      'light',
    );
    await button('Settings').click();
    assert.equal(await strength.inputValue(), 'deep');
    await button('Done').click();
    fs.mkdirSync('/tmp/openchess-qa/screenshots', { recursive: true });
    await page.screenshot({
      path: '/tmp/openchess-qa/screenshots/desktop.png',
      fullPage: true,
    });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.reload();
    await page.getByRole('heading', { name: 'OpenChess' }).first().waitFor();
    const dimensions = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    await page.screenshot({
      path: '/tmp/openchess-qa/screenshots/mobile.png',
      fullPage: true,
    });
    assert.ok(
      dimensions.scroll <= dimensions.client,
      `mobile overflow: ${JSON.stringify(dimensions)}`,
    );
    await button('More').click();
    await button('Review & Coach').click();
    assert.equal(await strength.inputValue(), 'deep');
    await strength.selectOption('maximum');
    await page.reload();
    await button('More').click();
    await button('Review & Coach').click();
    assert.equal(await strength.inputValue(), 'maximum');
    await page.evaluate(() =>
      localStorage.setItem('openchess-review-strength', 'invalid'),
    );
    await page.reload();
    await button('More').click();
    await button('Review & Coach').click();
    assert.equal(await strength.inputValue(), 'quick');
    await strength.selectOption('quick');
    guard.assertClean('desktop smoke page, console, and network errors');
    console.log(
      'PASS: demo navigation/retry, keyboard, PGN/FEN, promotion, opening, cancellation/restart, local analysis, saved review, share, theme, mobile width',
    );
  } catch (error) {
    fs.mkdirSync('/tmp/openchess-qa/screenshots', { recursive: true });
    await page
      .screenshot({
        path: '/tmp/openchess-qa/screenshots/failure.png',
        fullPage: true,
      })
      .catch(() => {});
    console.error(error);
    console.error('Page errors:', guard.errors);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
