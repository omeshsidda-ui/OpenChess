const assert = require('node:assert/strict');
const fs = require('node:fs');

const out = '/tmp/openchess-qa/screenshots/pass-and-play';

async function withGame(browser, base, viewport, theme, task) {
  const mobile = viewport.width <= 680;
  const context = await browser.newContext({ viewport, hasTouch: mobile });
  try {
    await context.addInitScript(
      (value) => localStorage.setItem('openchess-theme', value),
      theme,
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(base);
    const button = (name) => page.getByRole('button', { name, exact: true });
    await (
      mobile
        ? page.locator('.library-footer > button.review-game')
        : button('Play')
    ).click();
    await page.getByRole('button', { name: /^Pass & Play/ }).click();
    await button('Start Game').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    assert.ok(
      await button('Start Game').evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return (
          rect.top >= 0 &&
          rect.bottom <= innerHeight &&
          element.contains(
            document.elementFromPoint(
              rect.x + rect.width / 2,
              rect.y + rect.height / 2,
            ),
          )
        );
      }),
      'Start Game is visible and unclipped',
    );
    fs.mkdirSync(out, { recursive: true });
    const capture = (state) =>
      page.screenshot({
        path: `${out}/${viewport.width}-${theme}-${state}.png`,
      });
    await capture('setup');
    const move = async (from, to) => {
      for (const square of [from, to]) {
        const locator = page
          .locator('.pass-board')
          .getByRole('button', { name: new RegExp(`^${square}( |$)`) });
        if (mobile) await locator.tap();
        else await locator.click();
      }
    };
    await task({ page, button, move, capture });
    assert.deepEqual(
      errors,
      [],
      `Pass & Play ${viewport.width} ${theme} page and console errors`,
    );
  } finally {
    await context.close();
  }
}

async function checkPassDesktop(browser, base) {
  for (const theme of ['dark', 'light']) {
    await withGame(
      browser,
      base,
      { width: 1280, height: 720 },
      theme,
      async ({ page, button, move, capture }) => {
        const history = async () => {
          await button('Play').hover();
          await page.getByRole('menuitem', { name: 'Game History' }).click();
          await page.getByLabel('Game source').selectOption('pass-and-play');
        };
        await page.getByRole('button', { name: /Time Control/ }).click();
        await button('3+2').click();
        await page.getByLabel('Flip Mode').selectOption('none');
        await page.getByLabel('White', { exact: true }).fill('Ada');
        await page.getByLabel('Black', { exact: true }).fill('Lin');
        const board = page.locator('.pass-board');
        const frame = await board.boundingBox();
        await button('Start Game').click();
        await page.getByLabel('White clock').waitFor();
        await move('f2', 'f3');
        await move('e7', 'e5');
        await button('Takeback').click();
        await page.locator('.pass-board [aria-label="e7 black p"]').waitFor();
        await page.locator('.pass-board [aria-label="f3 white p"]').waitFor();
        await button('Back').click();
        await button('Continue Game').click();
        await page.locator('.pass-board [aria-label="f3 white p"]').waitFor();
        const seconds = (clock) => clock.split(':').reduce((total, part) => total * 60 + Number(part), 0);
        const activeClock = seconds(await page.getByLabel('Black clock').textContent());
        await page.reload();
        await button('Resume Pass & Play').waitFor();
        await page.waitForTimeout(2100);
        await button('Resume Pass & Play').click();
        const restoredClock = seconds(await page.getByLabel('Black clock').textContent());
        assert.ok(
          Math.abs(restoredClock - activeClock) <= 1,
          `Expected the clock to stay paused on Home, got ${restoredClock}`,
        );
        await page.locator('.pass-board [aria-label="f3 white p"]').waitFor();
        await move('e7', 'e5');
        await capture('live');
        await move('g2', 'g4');
        await move('d8', 'h4');
        const result = page.getByRole('dialog', { name: 'Lin wins!' });
        await result.getByText('by Checkmate · 0-1').waitFor();
        assert.deepEqual(await board.boundingBox(), frame);
        await capture('gameover');
        const engine = page.waitForRequest(
          (request) => /stockfish[^/]*\.(wasm|js)/i.test(request.url()),
          { timeout: 30_000 },
        );
        await button('Review Game').click();
        await page
          .getByRole('heading', { name: 'Game Review', exact: true })
          .first()
          .waitFor();
        await engine;
        await history();
        const saved = page
          .getByRole('button', { name: /Ada.*Lin|Lin.*Ada/ })
          .first();
        await saved.waitFor();
        await saved.click();
        await page
          .getByRole('heading', { name: 'Game Review', exact: true })
          .first()
          .waitFor();

        await button('Play').hover();
        await page
          .getByRole('menuitem', { name: 'Pass & Play', exact: true })
          .click();
        await button('Start Game').click();
        await button('Draw').click();
        await page.getByRole('dialog', { name: 'Agree to Draw?' }).waitFor();
        await button('Confirm Draw').click();
        await page.getByText('by Agreement · 1/2-1/2').waitFor();
        assert.equal(await button('Review Game').isDisabled(), true);
        await button('Swap & Rematch').click();
        await page
          .locator('.pass-player[data-side="w"]')
          .getByText('Lin')
          .waitFor();
        await button('Resign').click();
        await button('Resign as Black').click();
        await page.getByText('by Resignation · 1-0').waitFor();
        await button('New Setup').click();
        await button('Start Game').waitFor();
      },
    );
  }
}

async function checkPassMobile(browser, base) {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 375, height: 667 },
  ]) {
    for (const theme of ['dark', 'light']) {
      await withGame(
        browser,
        base,
        viewport,
        theme,
        async ({ page, button, move, capture }) => {
          const board = page.locator('.mobile-pass-play-live .guided-board');
          const flipMode = page.getByLabel('Flip Mode');
          const white = page.getByLabel('White', { exact: true });
          assert.ok(
            await white.evaluate(
              (input) => parseFloat(getComputedStyle(input).fontSize) >= 16,
            ),
          );
          await page.getByLabel('Starting Position').selectOption('custom');
          const fen = page.getByRole('textbox', { name: 'FEN', exact: true });
          assert.ok(
            await fen.evaluate(
              (input) => parseFloat(getComputedStyle(input).fontSize) >= 16,
            ),
          );
          await fen.fill('invalid');
          assert.equal(await button('Start Game').isDisabled(), true);
          await page.getByLabel('Starting Position').selectOption('standard');

          await button('Start Game').tap();
          await board.waitFor();
          const initial = await board.boundingBox();
          assert.equal(initial.x, 0);
          assert.equal(initial.width, viewport.width);
          assert.equal(initial.height, viewport.width);
          const fixed = async (label) => {
            assert.deepEqual(await board.boundingBox(), initial, label);
            assert.ok(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
              ),
              label,
            );
          };
          await move('e2', 'e4');
          assert.equal(
            await page
              .locator('.pass-players .pass-player')
              .first()
              .getAttribute('data-side'),
            'w',
          );
          await fixed('auto-animated move and flip');
          await button('Takeback').tap();
          await fixed('takeback');
          await button('Back').tap();
          await flipMode.selectOption('rotate-top');
          await button('Start Game').tap();
          await board.waitFor();
          const rotation = '180deg';
          const transform = (side) =>
            board
              .locator(`.piece.${side}`)
              .first()
              .evaluate((el) => getComputedStyle(el).rotate);
          assert.equal(await transform('b'), rotation);
          assert.equal(await transform('w'), 'none');
          await move('e2', 'e4');
          await fixed('rotate-top move');
          await button('Options').tap();
          await page
            .getByRole('dialog', { name: 'Options', exact: true })
            .waitFor();
          await fixed('options opened');
          await capture('options');
          await button('Flip Board').tap();
          await fixed('options closed and manual flip');
          assert.equal(await transform('w'), rotation);
          assert.equal(await transform('b'), 'none');
          await move('e7', 'e5');
          await fixed('move with rotated top pieces');
          await button('Takeback').tap();
          await fixed('rotated takeback');
          await page.reload();
          await button('Resume Pass & Play').tap();
          await page.locator('.pass-board [aria-label="e4 white p"]').waitFor();
          await fixed('after reloading and resuming from Home');
          assert.equal(await transform('w'), rotation);
          await capture('live');
          await button('Draw').tap();
          await button('Confirm Draw').tap();
          await page
            .getByRole('dialog', { name: 'Draw', exact: true })
            .waitFor();
          await fixed('game over dialog');
          await capture('gameover');
          await button('New Setup').tap();
          await page.getByLabel('Starting Position').selectOption('custom');
          await fen.fill('7k/8/8/8/8/8/p7/7K b - - 0 9');
          await button('Start Game').tap();
          await move('a2', 'a1');
          await page
            .getByRole('dialog', { name: 'Choose promotion piece' })
            .waitFor();
          await fixed('promotion overlay');
          await button('Promote to knight').tap();
          await page.getByText('by Insufficient material · 1/2-1/2').waitFor();
          await fixed('promotion outcome');
          const engine = page.waitForRequest(
            (request) => /stockfish[^/]*\.(wasm|js)/i.test(request.url()),
            { timeout: 30_000 },
          );
          await button('Review Game').tap();
          await page
            .getByRole('heading', { name: 'Game Review', exact: true })
            .waitFor();
          await engine;
          await page.goBack();
          await page.getByText('by Insufficient material · 1/2-1/2').waitFor();
          await button('View in Games').tap();
          await page.getByRole('heading', { name: 'Games', exact: true }).waitFor();
          assert.equal(await page.locator('.game-line button:focus').count(), 1);
          await button('Search games').tap();
          await page.getByLabel('Game source').selectOption('pass-and-play');
          assert.equal(await page.locator('.game-line').count(), 2);
        },
      );
    }
  }
}

module.exports = { checkPassDesktop, checkPassMobile };
