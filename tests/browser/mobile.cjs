// Run against a running app with: pnpm test:browser:mobile
// BASE_URL, PLAYWRIGHT_CORE, and CHROMIUM may override the defaults.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {
  attachPageErrorGuard,
  contextOptions,
  launchBrowser,
} = require('./page-errors.cjs');
const { mobileSkills, credits } = require('./skills.cjs');
const drawingRetry = require('./drawing-retry.cjs');
const checkLibrary = require('./library.cjs');
const { checkCoachingLines } = require('./coaching-lines.cjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
const pgn =
  '[Event "Mobile smoke"]\n[White "Mobile White"]\n[Black "Mobile Black"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 *';
const out = '/tmp/openchess-qa/screenshots';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await launchBrowser();
  try {
    await require('./review-history.cjs')(browser, base, true);
    await require('./pass-and-play.cjs').checkPassMobile(browser, base);
    await require('./nav-shell.cjs').checkNavMobile(browser, base);
    await require('./connected-home.cjs')(browser, base, true);
    await require('./puzzles.cjs').checkPuzzlesMobile(browser, base);
    await require('./recent.cjs')(browser, base, true);
    await require('./board-sounds.cjs')(browser, base, true);
    await require('./play-bots.cjs').playMobile(browser, base);
    await require('./play-online.cjs').playOnlineMobile(browser, base);
    await require('./mobile-transitions.cjs')(browser, base);
    for (const viewport of [
      { width: 375, height: 667 },
      { width: 390, height: 844 },
    ]) {
      const context = await browser.newContext(
        contextOptions(browser, {
          viewport,
          permissions: ['clipboard-read', 'clipboard-write'],
        }),
      );
      const page = await context.newPage();
      const guard = attachPageErrorGuard(page, { base });
      const stockfish = [];
      context.on('request', (request) => {
        if (request.url().includes('stockfish-19'))
          stockfish.push(request.url());
      });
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
        await page.waitForFunction(
          () =>
            !document.querySelector(
              '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-push, .oc-nav-pane.is-leaving-pop',
            ),
        );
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
        await page
          .getByRole('heading', { name: 'OpenChess', exact: true })
          .waitFor();
        await noOverflow('games');
        await page.evaluate(() => document.fonts.ready);
        assert.deepEqual(stockfish, [], 'Home does not load Stockfish');
        await button('Review').click();
        await page.evaluate(() => {
          const pane = document.querySelector(
            '.oc-nav-pane[data-active="true"]',
          );
          if (pane) pane.scrollTop = pane.scrollHeight;
        });
        const lastSample = await page
          .locator('.oc-nav-pane[data-active="true"] .game-line')
          .last()
          .boundingBox();
        const footer = await page
          .locator('.oc-mobile-tabbar.library-footer')
          .boundingBox();
        assert.ok(
          lastSample.y + lastSample.height <= footer.y,
          'The last sample game should scroll above the fixed footer',
        );
        await page.evaluate(() => {
          const pane = document.querySelector(
            '.oc-nav-pane[data-active="true"]',
          );
          if (pane) pane.scrollTop = 0;
        });
        await button('Home').click();
        await checkLibrary(page, pgn);
        assert.equal(await page.evaluate(() => crossOriginIsolated), false);
        assert.ok(
          stockfish.some((url) => url.includes('.wasm')),
          'review loads WASM',
        );
        assert.ok(
          stockfish.every((url) => url.includes('stockfish-19-lite-single')),
        );
        await page.screenshot({
          path: `${out}/mobile-${viewport.width}-games.png`,
          fullPage: true,
        });
        await button('Review').click();
        await page.getByRole('button', { name: /Scholar/ }).click();
        await page
          .getByRole('heading', { name: 'Game Review', exact: true })
          .waitFor();
        await page
          .locator('.ms-coach')
          .getByText(/4\.Qxf7# ended the game in checkmate/)
          .waitFor();
        await noOverflow('summary');
        await page.locator('.ms-skills-row').waitFor();
        await button('More options').click();
        await page
          .getByRole('heading', { name: 'Settings', exact: true })
          .waitFor();
        await page
          .getByRole('switch', { name: 'Voice', exact: true })
          .waitFor();
        await page
          .getByRole('switch', { name: 'Skills', exact: true })
          .waitFor();
        await page
          .getByRole('switch', { name: 'Show Coach Avatar', exact: true })
          .waitFor();
        await page
          .getByRole('combobox', { name: 'Arrows', exact: true })
          .waitFor();
        await page
          .getByRole('combobox', { name: 'Reviewing as', exact: true })
          .waitFor();
        await page
          .getByRole('combobox', { name: 'Eval Bar Location', exact: true })
          .waitFor();
        await page
          .getByRole('combobox', { name: 'Chess Engine', exact: true })
          .waitFor();
        await page.getByLabel('Review strength').waitFor();
        await page.goBack();
        await page.screenshot({
          path: `${out}/mobile-${viewport.width}-summary.png`,
          fullPage: true,
        });
        await button('All move types').click();
        assert.deepEqual(
          await page
            .locator('.oc-nav-pane[data-active="true"] .ms-grade > span')
            .allTextContents(),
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
        const moment = page
          .locator('.oc-nav-pane[data-active="true"] .ms-moments button')
          .first();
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

        // Exercise the real bubble and header with fixed benchmark copy.
        // Keep sample length independent of the engine's search budget.
        await page.evaluate(() => document.fonts.ready);
        const messages = [
          'Qd8+ offers the queen on d8. Kxd8 is forced and mate follows in the line Bg5+ Kc7 Bd8#.',
          'Black can play Qxf3, taking the knight on f3. With Be4, Bxf3 recaptures after Qxf3.',
          'This allows Nxe5, and after Rxg8, Nxc4+ takes the pawn with check. Consider Kd1 instead.',
        ];
        const measurements = await page
          .locator('.oc-nav-pane[data-active="true"] .guided .coach-bubble')
          .evaluate((bubble, messages) => {
            const body = bubble.querySelector('p');
            const children = [...body.childNodes];
            const board = document.querySelector('.guided-board');
            const read = (text) => {
              const range = document.createRange();
              range.selectNodeContents(body);
              const lines = new Set(
                [...range.getClientRects()].map((rect) => rect.top),
              ).size;
              bubble.scrollTop = 20;
              const result = {
                text,
                lines,
                client: bubble.clientHeight,
                scroll: bubble.scrollHeight,
                top: bubble.scrollTop,
                board: board.getBoundingClientRect().toJSON(),
              };
              bubble.scrollTop = 0;
              return result;
            };
            try {
              const results = [read(body.textContent)];
              for (const message of messages) {
                body.textContent = message;
                results.push(read(message));
              }
              return results;
            } finally {
              body.replaceChildren(...children);
            }
          }, messages);
        for (const { text, client, scroll, top, board } of measurements) {
          assert.equal(
            scroll,
            client,
            `${viewport.width}×${viewport.height}: coach overflow for "${text}"`,
          );
          assert.equal(top, 0, `Coach bubble scrolled for "${text}"`);
          const { x, y, width, height } = board;
          assert.deepEqual({ x, y, width, height }, boardBox);
        }
        assert.ok(
          measurements.slice(1).some(({ lines }) => lines >= 3),
          'Exercises three wrapped coach lines',
        );
        await checkBoard('long coach messages');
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
        await mobileSkills(page, checkBoard);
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
        const a1 = await button('a1 white rook').boundingBox();
        const h8 = await button('h8 black rook').boundingBox();
        assert.ok(a1.x > h8.x && a1.y < h8.y);
        await button('More options').click();
        await button('Flip board').click();
        await page.locator('.guided[data-flipped="false"]').waitFor();
        await checkCoachingLines(page, { browserBack: true, checkBoard });
        const demoCredits = await credits(page);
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
        await button('g7 black pawn').click();
        await button('g6').click();
        await page
          .getByText('Correct. You found the recommended move.')
          .waitFor();
        assert.deepEqual(
          await credits(page),
          demoCredits,
          'retry does not earn skill credit',
        );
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
        await button('Finish review').click();
        await page.getByRole('region', { name: 'Takeaways' }).waitFor();
        const takeaway = page
          .getByRole('region', { name: 'Takeaways' })
          .getByText(/Qh5/);
        await takeaway.waitFor();
        assert.ok((await takeaway.boundingBox()).y < viewport.height - 90);
        await page.getByRole('button', { name: 'Go back' }).click();
        await page
          .getByRole('heading', { name: 'OpenChess', exact: true })
          .waitFor();
        await button('Review').click();
        await button('PGN / FEN').click();
        await page.getByPlaceholder(/\[White/).fill(pgn);
        await button('Open game').click();
        await page
          .getByRole('heading', { name: 'Game Review', exact: true })
          .waitFor();
        await page
          .locator('.oc-nav-pane[data-active="true"]')
          .getByText('Mobile White', { exact: true })
          .waitFor();
        await page.getByRole('button', { name: 'Go back' }).click();
        await button('Home').click();
        await page
          .getByRole('button', { name: /Mobile White.*Mobile Black/ })
          .waitFor();
        await page.screenshot({
          path: `${out}/mobile-${viewport.width}-imported.png`,
          fullPage: true,
        });
        await button('Review').click();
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
          await button('PGN / FEN').click();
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
            await button('h5 black king').click();
            await button('g4').click();
            await page.getByText(/White can play g7/).waitFor();
            await button('h5 black king').click();
            await button('h6').click();
            await page.getByText(/Kh6 draws/).waitFor();
            await button('Retry mistake').click();
            await button('h5 black king').click();
            await button('g6 white pawn').click();
            await page.getByText(/leaves bare kings/).waitFor();
          }
          await button('Back').click();
          await button('Go back').click();
        }
        await button('PGN / FEN').click();
        await page.getByPlaceholder(/\[White/).fill(drawingRetry.pgn);
        await button('Open game').click();
        await button('Start review').click();
        await drawingRetry.checkDrawingRetry(page, { browserBack: true });
        await noOverflow('drawing defense retry');
        await button('Back').click();
        await button('Go back').click();
        await button('Home').click();
        await page
          .locator('.oc-unified-mobile-row')
          .getByRole('button', {
            name: /Drawing Defense White.*Drawing Defense Black/,
          })
          .click();
        await button('Start review').click();
        await drawingRetry.checkDrawingRetry(page, { browserBack: true });
        guard.assertClean(
          `mobile smoke (${viewport.width}x${viewport.height}) page, console, and network errors`,
        );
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
