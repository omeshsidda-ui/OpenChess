const assert = require('node:assert/strict');
const fs = require('node:fs');

const out = '/tmp/openchess-qa/screenshots';

async function checkNoHorizontalOverflow(page, label) {
  const size = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  assert.ok(
    size.scroll <= size.client,
    `${label}: horizontal overflow ${JSON.stringify(size)}`,
  );
}

async function checkNoClippedBotLabels(page, label) {
  const clipped = await page.evaluate(() => {
    const problems = [];
    for (const el of document.querySelectorAll(
      '.play-hero-identity, .play-hero-tagline, .play-bot-tile-meta strong, .play-bot-tile-meta small',
    )) {
      if (el.scrollWidth > el.clientWidth + 1) {
        problems.push(`${el.className}:${el.textContent} (${el.scrollWidth}>${el.clientWidth})`);
      }
    }
    return problems;
  });
  assert.deepEqual(clipped, [], `${label}: clipped bot text`);
}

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
    await page
      .getByRole('region', { name: 'Saved games' })
      .or(page.getByText(/Your played and imported games/))
      .waitFor();

    await page.screenshot({ path: `${out}/desktop-home-dark.png` });
    await page.locator('.theme-btn').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    await page.screenshot({ path: `${out}/desktop-home-light.png` });
    await page.locator('.theme-btn').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');

    // Navigate to Play Bots -> Step 1: Bot Picker
    await button('Play Bots').click();
    await page.getByRole('heading', { name: 'Play Bots', exact: true }).waitFor();
    assert.equal(await page.locator('.eval-rail').count(), 0, 'eval bar hidden during Play');

    for (const tier of ['Beginner', 'Intermediate', 'Advanced', 'Master']) {
      await page.getByRole('heading', { name: tier, exact: true }).waitFor();
    }
    assert.equal(await page.getByRole('radio').count(), 10, '10 bots shown');
    await checkNoClippedBotLabels(page, 'desktop picker');

    // Select Atlas, verify Hero Spotlight updates, then select Pip 800
    await page.getByRole('radio', { name: /Atlas 2200/ }).click();
    await page.locator('.play-hero-bubble').getByText(/Atlas/).waitFor();
    await page.screenshot({ path: `${out}/desktop-bots-master-dark.png` });
    await page.getByRole('radio', { name: /Pip 800/ }).click();
    await page.locator('.play-hero-bubble').getByText("Hi, I'm Pip! Let's play!").waitFor();

    await page.screenshot({ path: `${out}/desktop-bots-step1-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-bots-step1-light.png` });
    await page.locator('.theme-btn').click();

    // Step 2: Quick Match Options inside right panel
    await button('Choose').click();
    await button('10 min').waitFor();
    await button('5 min').waitFor();
    await button('3 | 2').waitFor();
    await button('Untimed').waitFor();
    await button('3 | 2').click();
    await button('White').click();
    await button('Friendly').click();
    await page.screenshot({ path: `${out}/desktop-bots-step2-dark.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-bots-step2-light.png` });
    await page.locator('.theme-btn').click();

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

    // Pause via Back -> Continue Game appears -> resume live match
    await page.locator('.desktop-review-header').getByRole('button', { name: 'Back', exact: true }).click();
    await button('Continue Game').waitFor();
    await button('Continue Game').click();
    await page.waitForFunction(
      () => document.querySelectorAll('.desktop-play-moves .move-row').length >= 2,
    );

    await page.goBack();
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor();
    await page.goForward();
    await page.locator('.desktop-play-moves .move-row').nth(1).waitFor();
    await page.reload();
    await button('Resume Bot Game').click();
    await page.locator('[aria-label="e4 white p"]').waitFor();
    assert.equal(await page.locator('.desktop-play-moves .move-row').count(), 2);
    await page.goBack();
    await button('Resume Bot Game').waitFor();
    await page.goForward();
    await page.locator('.desktop-play-moves .move-row').nth(1).waitFor();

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
    await button('Confirm Resign').click();
    await page.locator('.play-outcome-card').waitFor();
    await button('View in Games').click();
    await page.getByRole('heading', { name: 'Game History' }).waitFor();
    const saved = page.getByRole('button', { name: /You.*Pip.*Review/ });
    await saved.waitFor();
    assert.equal(await saved.evaluate((element) => element === document.activeElement), true);
    await page.goBack();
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

    // Tap Play CTA on Mobile Home -> Play hub -> Play Bots (Step 1)
    await page.locator('.library-footer > button.review-game').tap();
    await page.getByRole('heading', { name: 'Play', exact: true }).waitFor();
    await page.getByRole('button', { name: /Play Bots/ }).tap();
    await page.getByRole('heading', { name: 'Play Bots', exact: true }).waitFor();

    for (const tier of ['Beginner', 'Intermediate', 'Advanced', 'Master']) {
      await page.getByRole('heading', { name: tier, exact: true }).waitFor();
    }
    assert.equal(await page.getByRole('radio').count(), 10, '10 bots shown on mobile');
    await checkNoHorizontalOverflow(page, 'mobile setup step 1');
    await checkNoClippedBotLabels(page, 'mobile picker');

    await page.getByRole('radio', { name: /Pip 800/ }).tap();
    await page.locator('.play-hero-bubble').getByText("Hi, I'm Pip! Let's play!").waitFor();

    await page.screenshot({ path: `${out}/mobile-setup-dark.png` });
    await button('More').tap();
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await page.goBack();
    await page.getByRole('heading', { name: 'Play Bots', exact: true }).waitFor();
    await page.screenshot({ path: `${out}/mobile-setup-light.png` });

    // Step 2 sheet in light mode screenshot, then back to dark mode
    await button('Choose').tap();
    await page.locator('.play-options-sheet[open]').waitFor();
    await page.screenshot({ path: `${out}/mobile-options-light.png` });
    await page.getByRole('button', { name: 'Close match options', exact: true }).tap();

    await button('More').tap();
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await page.goBack();
    await page.getByRole('heading', { name: 'Play Bots', exact: true }).waitFor();

    await button('Choose').tap();
    await page.locator('.play-options-sheet[open]').waitFor();
    await page.screenshot({ path: `${out}/mobile-options-dark.png` });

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

    // Back -> Continue Game appears in footer -> resume keeps board fixed & moves intact
    await page.locator('.guided-header').getByRole('button', { name: 'Back', exact: true }).tap();
    await button('Continue Game').waitFor();
    await page.screenshot({ path: `${out}/mobile-setup-continue-dark.png` });
    await button('Continue Game').tap();
    await board.waitFor();
    await checkFixed('after continue game');
    await page.waitForFunction(
      () => document.querySelectorAll('.mobile-play-live .guided-strip button').length >= 2,
    );

    await page.reload();
    await button('Resume Bot Game').tap();
    await page.locator('[aria-label="e4 white p"]').waitFor();
    await checkFixed('after reloading and resuming from Home');
    await page.locator('.guided-header').getByRole('button', { name: 'Back', exact: true }).tap();
    await button('Resume Bot Game').waitFor();
    await page.goForward();
    await board.waitFor();
    await checkFixed('after browser Forward');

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
    await button('Confirm Resign').tap();
    await page.locator('.mobile-play-modal[open]').waitFor();
    await checkFixed('game over modal open');

    await button('Review Game').tap();
    await page.getByRole('heading', { name: 'Game Review', exact: true }).waitFor();
    await page.getByText('Pip (800)').waitFor();

    // Light mode live play screenshot
    await button('Go back').tap();
    await page.locator('.mobile-play-modal[open]').waitFor();
    await button('Change Bot').tap();
    await button('More').tap();
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await page.goBack();
    await button('Choose').tap();
    await page.locator('.play-options-sheet[open]').waitFor();
    await button('Start Game').tap();
    await board.waitFor();
    await page.screenshot({ path: `${out}/mobile-play-light.png`, fullPage: true });

    assert.deepEqual(errors, [], 'mobile play-bots page errors');
  } finally {
    await context.close();
  }
}

module.exports = { playDesktop, playMobile };
