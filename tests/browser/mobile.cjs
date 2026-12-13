// Run against a running app with: pnpm test:browser:mobile
// BASE_URL, PLAYWRIGHT_CORE, and CHROMIUM may override the defaults.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const drawingRetry = require('./drawing-retry.cjs');
const checkLibrary = require('./library.cjs');
const { checkCoachingLines } = require('./coaching-lines.cjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
const pgn =
  '[Event "Mobile smoke"]\n[White "Mobile White"]\n[Black "Mobile Black"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 *';
const out = '/tmp/openchess-qa/screenshots';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM ||
      (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--no-sandbox'],
  });
  try {
    await require('./recent.cjs')(browser, base, true);
    await require('./board-sounds.cjs')(browser, base, true);
    for (const viewport of [
      { width: 375, height: 667 },
      { width: 390, height: 844 },
    ]) {
      const context = await browser.newContext({
        viewport,
        permissions: ['clipboard-read', 'clipboard-write'],
      });
      const page = await context.newPage();
      const errors = [];
      const stockfish = [];
      context.on('request', (request) => {
        if (request.url().includes('stockfish-19')) stockfish.push(request.url());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      const button = (name) => page.getByRole('button', { name, exact: true });
      const noOverflow = async (label) => {
        const size = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
        assert.ok(
          size.scroll <= size.client,
          `${label}: horizontal overflow ${JSON.stringify(size)}`,
        );
      };
      let boardBox;
      const checkBoard = async (label) => {
        const box = await page.locator('.guided-board').boundingBox();
        assert.ok(box, `${label}: missing .guided-board`);
        assert.equal(
          box.width,
          viewport.width,
          `${label}: expected full width ${viewport.width}, got ${box.width}`,
        );
        assert.equal(box.height, box.width);
        assert.equal(box.x, 0, `${label}: expected x=0, got ${box.x}`);
        if (!boardBox) boardBox = box;
        else
          assert.deepEqual(
            box,
            boardBox,
            `${label}: .guided-board moved from ${JSON.stringify(boardBox)} to ${JSON.stringify(box)}`,
          );
        return box;
      };
      try {
        await page.goto(base);
        await page.getByText('OpenChess', { exact: true }).first().waitFor();
        await noOverflow('games');
        await page.evaluate(() => document.fonts.ready);
        assert.deepEqual(stockfish, [], 'Home does not load Stockfish');
        const lastSample = await page
          .locator('.game-line')
          .last()
          .boundingBox();
        const footer = await page.locator('.library-footer').boundingBox();
        assert.ok(
          lastSample.y + lastSample.height <= footer.y,
          'The last sample game should fit above the fixed footer',
        );
        await checkLibrary(page, pgn);
        assert.equal(await page.evaluate(() => crossOriginIsolated), false);
        assert.ok(stockfish.some((url) => url.includes('.wasm')), 'review loads WASM');
        assert.ok(stockfish.every((url) => url.includes('stockfish-19-lite-single')));
        await page.screenshot({
          path: `${out}/mobile-${viewport.width}-games.png`,
          fullPage: true,
        });
        await page.getByRole('button', { name: /Scholar/ }).click();
        await page
          .getByRole('heading', { name: 'Game Review', exact: true })
          .waitFor();
        await page
          .locator('.ms-coach')
          .getByText(/4\.Qxf7# ended the game in checkmate/)
          .waitFor();
        await noOverflow('summary');
        await page.screenshot({
          path: `${out}/mobile-${viewport.width}-summary.png`,
          fullPage: true,
        });
        await button('All move types').click();
        assert.deepEqual(
          await page.locator('.ms-grade > span').allTextContents(),
          [
            'Brilliant',
            'Great',
            'Best',
            'Excellent',
            'Good',
            'Book',
            'Inaccuracy',
            'Mistake',
            'Miss',
            'Blunder',
          ],
        );
        await noOverflow('expanded grades');
        await button('Show less').click();
        const moment = page.locator('.ms-moments button').first();
        const move = await moment.locator('strong').innerText();
        await moment.click();
        await page.locator('.guided-board').waitFor();
        await checkBoard('moment');
        assert.equal(
          (
            await page.locator('.guided-strip button.active').textContent()
          ).trim(),
          move,
        );
        await page.goBack();
        await button('Review ' + move).click();
        await page.locator('.guided-board').waitFor();
        await checkBoard('review move');
        assert.equal(
          (
            await page.locator('.guided-strip button.active').textContent()
          ).trim(),
          move,
        );
        await page.goBack();
        await button('Explore from starting position').click();
        await page.locator('.guided-board').waitFor();
        await checkBoard('explore');
        await page.goBack();
        await button('Start review').waitFor();
        await button('Start review').click();
        await page.locator('.guided-board').waitFor();
        await checkBoard('start review');
        await noOverflow('guided');
        await button('Previous move').click();
        await page
          .locator('.guided-strip button.active', { hasText: 'Qh5' })
          .waitFor();
        await checkBoard('previous move');
        await button('Next move').click();
        await page
          .locator('.guided-strip button.active', { hasText: move })
          .waitFor();
        await checkBoard('next move');
        await button('Skills').click();
        await page.getByRole('dialog', { name: 'Skills' }).waitFor();
        await checkBoard('skills');
        await page.goBack();
        await button('More options').click();
        const strength = page.getByLabel('Review strength');
        await strength.selectOption('maximum');
        await checkBoard('review strength');
        await page.goBack();
        await button('More options').click();
        assert.equal(await strength.inputValue(), 'maximum');
        await strength.selectOption('quick');
        await button('Flip board').click();
        await page.locator('.guided[data-flipped="true"]').waitFor();
        await checkBoard('black perspective');
        const a1 = await button('a1 white r').boundingBox();
        const h8 = await button('h8 black r').boundingBox();
        assert.ok(a1.x > h8.x && a1.y < h8.y);
        await button('More options').click();
        await button('Flip board').click();
        await page.locator('.guided[data-flipped="false"]').waitFor();
        await checkCoachingLines(page, { browserBack: true, checkBoard });
        await checkBoard('coaching lines');
        await page.screenshot({
          path: `${out}/mobile-${viewport.width}-guided.png`,
          fullPage: true,
        });
        await button('Retry mistake').click();
        await button('Exit retry').waitFor();
        await checkBoard('retry');
        await button('Exit retry').click();
        await button('Retry mistake').waitFor();
        await checkBoard('exit retry');
        await button('Retry mistake').click();
        await button('Hint').click();
        await page.getByText(/Look for a move with your pawn/).waitFor();
        await checkBoard('first hint');
        await button('Hint').click();
        await page.getByText(/pawn on g7/).waitFor();
        await checkBoard('second hint');
        await button('Reveal move').click();
        await page.getByText(/g6/).first().waitFor();
        await checkBoard('reveal');
        await page.goBack();
        await button('Retry mistake').waitFor();
        await checkBoard('back');
        await button('Retry mistake').click();
        await button('g7 black p').click();
        await button('g6').click();
        await page
          .getByText('Correct. You found the recommended move.')
          .waitFor();
        const board = await checkBoard('retry solved');
        const controls = await page.locator('.guided-controls').boundingBox();
        assert.ok(
          board.y + board.height <= controls.y &&
            controls.y + controls.height <= viewport.height + 1,
        );
        await button('Move list').click();
        await page.getByRole('dialog', { name: 'Moves' }).waitFor();
        await checkBoard('move list');
        await page.keyboard.press('Escape');
        await page
          .getByRole('dialog', { name: 'Moves' })
          .waitFor({ state: 'hidden' });
        await checkBoard('move list closed');
        await button('More options').click();
        await button('Share').click();
        const shared = await page.evaluate(async () =>
          location.hash ? location.href : await navigator.clipboard.readText(),
        );
        assert.ok(shared.includes('#g='), 'shared URL contains game');
        await page.goto(shared);
        await page.locator('.guided-board').waitFor();
        await checkBoard('shared');
        await page.getByRole('button', { name: 'Back', exact: true }).click();
        await page
          .getByRole('heading', { name: 'Game Review', exact: true })
          .waitFor();
        await page.getByRole('button', { name: 'Go back' }).click();
        await page
          .getByRole('heading', { name: 'OpenChess', exact: true })
          .waitFor();
        await button('Review a Game').click();
        await page.getByPlaceholder(/\[White/).fill(pgn);
        await button('Open game').click();
        await page
          .getByRole('heading', { name: 'Game Review', exact: true })
          .waitFor();
        await page.getByText('Mobile White', { exact: true }).waitFor();
        await page.getByRole('button', { name: 'Go back' }).click();
        await page
          .getByRole('button', { name: /Mobile White.*Mobile Black/ })
          .waitFor();
        await page.screenshot({
          path: `${out}/mobile-${viewport.width}-imported.png`,
          fullPage: true,
        });
        for (const lesson of [
          {
            moves: '1. f3 e5 2. g4 Qh4# 0-1',
            target: /game continued with Qh4#/,
          },
          {
            moves:
              '[SetUp "1"]\n[FEN "8/8/6P1/7k/4K3/8/8/8 b - - 0 1"]\n\n1... Kg5 *',
            target: /White can play g7/,
          },
        ]) {
          await button('Review a Game').click();
          await page.getByPlaceholder(/\[White/).fill(lesson.moves);
          await button('Open game').click();
          if (lesson.moves.startsWith('1.')) {
            await page
              .getByText(/Fool.s Mate/)
              .first()
              .waitFor();
            await page
              .getByRole('button', { name: /2\. g4/ })
              .first()
              .waitFor();
          }
          await button('Start review').click();
          await page.getByText(lesson.target).first().waitFor();
          if (lesson.moves.startsWith('[')) {
            await button('Retry mistake').click();
            await button('h5 black k').click();
            await button('g4').click();
            await page.getByText(/White can play g7/).waitFor();
            await button('h5 black k').click();
            await button('h6').click();
            await page.getByText(/Kh6 draws/).waitFor();
            await button('Retry mistake').click();
            await button('h5 black k').click();
            await button('g6 white p').click();
            await page.getByText(/leaves bare kings/).waitFor();
          }
          await button('Back').click();
          await button('Go back').click();
        }
        await button('Review a Game').click();
        await page.getByPlaceholder(/\[White/).fill(drawingRetry.pgn);
        await button('Open game').click();
        await button('Start review').click();
        await drawingRetry.checkDrawingRetry(page, { browserBack: true });
        await noOverflow('drawing defense retry');
        await button('Back').click();
        await button('Go back').click();
        await page
          .locator('.game-line')
          .getByRole('button', {
            name: /Drawing Defense White.*Drawing Defense Black/,
          })
          .click();
        await button('Start review').click();
        await drawingRetry.checkDrawingRetry(page, { browserBack: true });
        assert.deepEqual(errors, []);
      } catch (error) {
        await page
          .screenshot({
            path: `${out}/mobile-${viewport.width}-failure.png`,
            fullPage: true,
          })
          .catch(() => {});
        throw error;
      } finally {
        await context.close();
      }
    }
    console.log('PASS: mobile flows at 375×667 and 390×844');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
