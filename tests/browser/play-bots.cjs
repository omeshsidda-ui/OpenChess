const assert = require('node:assert/strict');
const fs = require('node:fs');

const out = '/tmp/openchess-qa/screenshots';

async function playDesktop(browser, base) {
  fs.mkdirSync(out, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const button = (name) => page.getByRole('button', { name, exact: true });

    await page.goto(base);
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);

    // Quick-action strip & preview cards on Desktop Home
    await button('Play Bots').waitFor();
    await button('Import Game').waitFor();
    await page.getByRole('region', { name: 'Saved games' }).or(page.getByText(/Your imported and bot games/)).waitFor();

    await page.screenshot({ path: `${out}/desktop-home-dark.png` });
    await page.locator('.theme-btn').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    await page.screenshot({ path: `${out}/desktop-home-light.png` });
    await page.locator('.theme-btn').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');

    // Navigate to Play Bots
    await button('Play Bots').click();
    await page.getByRole('heading', { name: 'Play Bots', exact: true }).waitFor();
    assert.equal(await page.locator('.eval-rail').count(), 0, 'eval bar hidden during Play');

    await page.getByRole('radio', { name: /Pip 800/ }).click();
    await button('3 | 2').click();
    await button('White').click();
    await button('Friendly').click();
    await button('Start Game').click();

    await page.locator('.bot-clock').first().waitFor();
    await page.getByRole('button', { name: /^e2 white p/ }).click();
    await page.getByRole('button', { name: 'e4', exact: true }).click();

    // Wait for bot reply (2 moves in move list)
    await page.waitForFunction(
      () => document.querySelectorAll('.desktop-play-moves .move-row').length >= 2,
      undefined,
      { timeout: 15000 },
    );

    await page.screenshot({ path: `${out}/desktop-play-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-play-light.png` });
    await page.locator('.theme-btn').click();

    // Hint & Takeback
    await button('Hint').click();
    await page.locator('.play-hint-banner').waitFor({ timeout: 10000 });
    await button('Takeback').click();
    await page.waitForFunction(
      () => document.querySelectorAll('.desktop-play-moves .move-row').length === 0,
    );

    // Play a move, wait for reply, resign, and hand off to Review
    await page.getByRole('button', { name: /^d2 white p/ }).click();
    await page.getByRole('button', { name: 'd4', exact: true }).click();
    await page.waitForFunction(
      () => document.querySelectorAll('.desktop-play-moves .move-row').length >= 2,
      undefined,
      { timeout: 15000 },
    );
    await button('Resign').click();
    await page.locator('.play-outcome-card').waitFor();
    await button('Review Game').click();
    await page.getByRole('heading', { name: 'Game Review', exact: true }).waitFor();
    await page.locator('.player').getByText('Pip (800)').waitFor();

    // Verify saved in Game History on Home with a Review label
    await button('OpenChess home').click();
    await page.locator('.desktop-review-pill').first().waitFor();
    assert.deepEqual(errors, [], 'desktop play-bots page errors');
  } finally {
    await context.close();
  }
}

async function playMobile(browser, base) {
  fs.mkdirSync(out, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const button = (name) => page.getByRole('button', { name, exact: true });

    await page.goto(base);
    await page.getByRole('heading', { name: 'OpenChess', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);

    // Tap Play CTA on Mobile Home -> Play hub -> Play Bots
    await page.locator('.library-footer > button.review-game').tap();
    await page.getByRole('heading', { name: 'Play', exact: true }).waitFor();
    await page.getByRole('button', { name: /Play Bots/ }).tap();
    await page.getByRole('heading', { name: 'Play Bots', exact: true }).waitFor();

    await page.screenshot({ path: `${out}/mobile-setup-dark.png`, fullPage: true });
    await button('More').tap();
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await page.goBack();
    await page.getByRole('heading', { name: 'Play Bots', exact: true }).waitFor();
    await page.screenshot({ path: `${out}/mobile-setup-light.png`, fullPage: true });
    await button('More').tap();
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await page.goBack();
    await page.getByRole('heading', { name: 'Play Bots', exact: true }).waitFor();

    await page.getByRole('radio', { name: /Pip 800/ }).tap();
    await button('5 min').tap();
    await button('White').tap();
    await button('Friendly').tap();
    await button('Start Game').tap();

    const board = page.locator('.guided-board');
    await board.waitFor();
    const fixedBox = await board.boundingBox();
    assert.ok(fixedBox, 'missing .guided-board on Mobile Play');
    assert.equal(fixedBox.x, 0);
    assert.equal(fixedBox.width, 390);
    assert.equal(fixedBox.height, 390);

    const checkFixed = async (label) => {
      const box = await board.boundingBox();
      assert.deepEqual(box, fixedBox, `${label}: .guided-board shifted`);
    };

    // Play 1. e4 & wait for bot reply
    await page.getByRole('button', { name: /^e2 white p/ }).click();
    await page.getByRole('button', { name: 'e4', exact: true }).click();
    await page.waitForFunction(
      () => document.querySelectorAll('.mobile-play-live .guided-strip button').length >= 2,
      undefined,
      { timeout: 15000 },
    );
    await checkFixed('after bot reply');
    await page.screenshot({ path: `${out}/mobile-play-dark.png`, fullPage: true });

    // Flip, Hint, Takeback keep board fixed
    await page.locator('.guided-controls').getByRole('button', { name: 'Flip', exact: true }).tap();
    await checkFixed('after flip');
    await page.locator('.guided-controls').getByRole('button', { name: 'Flip', exact: true }).tap();
    await checkFixed('after flip back');

    await button('Hint').tap();
    await page.locator('.mobile-play-name').getByText(/Hint:/).waitFor({ timeout: 10000 });
    await checkFixed('after hint');

    await button('Takeback').tap();
    await page.waitForFunction(
      () => document.querySelectorAll('.mobile-play-live .guided-strip button').length === 0,
    );
    await checkFixed('after takeback');

    // Play again, resign -> Game Over modal -> Review Game
    await page.getByRole('button', { name: /^e2 white p/ }).click();
    await page.getByRole('button', { name: 'e4', exact: true }).click();
    await page.waitForFunction(
      () => document.querySelectorAll('.mobile-play-live .guided-strip button').length >= 2,
      undefined,
      { timeout: 15000 },
    );
    await button('Resign').tap();
    await page.locator('.mobile-play-modal[open]').waitFor();
    await checkFixed('game over modal open');

    await button('Review Game').tap();
    await page.getByRole('heading', { name: 'Game Review', exact: true }).waitFor();
    await page.getByText('Pip (800)').waitFor();

    // Light mode live play screenshot
    await button('Go back').tap();
    await button('More').tap();
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await page.goBack();
    await button('Start Game').tap();
    await board.waitFor();
    await page.screenshot({ path: `${out}/mobile-play-light.png`, fullPage: true });

    assert.deepEqual(errors, [], 'mobile play-bots page errors');
  } finally {
    await context.close();
  }
}

module.exports = { playDesktop, playMobile };
