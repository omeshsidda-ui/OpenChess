const assert = require('node:assert/strict');
const fs = require('node:fs');
const {
  attachPageErrorGuard,
  waitForSettledAnimations,
} = require('./page-errors.cjs');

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
        problems.push(
          `${el.className}:${el.textContent} (${el.scrollWidth}>${el.clientWidth})`,
        );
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
    const guard = attachPageErrorGuard(page, { base });
    const button = (name) => page.getByRole('button', { name, exact: true });

    await page.goto(base);
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);

    // Quick-action strip & preview cards on Desktop Home
    await page.getByRole('button', { name: /Play Bots/ }).waitFor();
    await button('Import Game').waitFor();
    await page
      .getByRole('region', { name: 'Recent Games', exact: true })
      .waitFor();

    await page.screenshot({ path: `${out}/desktop-home-dark.png` });
    await page.locator('.theme-btn').click();
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      'light',
    );
    await page.screenshot({ path: `${out}/desktop-home-light.png` });
    await page.locator('.theme-btn').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');

    // Navigate to Play Bots -> Step 1: Bot Picker
    await page.getByRole('button', { name: /Play Bots/ }).click();
    await page
      .getByRole('heading', { name: 'Play Bots', exact: true })
      .waitFor();
    assert.equal(
      await page.locator('.eval-rail').count(),
      0,
      'eval bar hidden during Play',
    );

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
    await page
      .locator('.play-hero-bubble')
      .getByText("Hi, I'm Pip! Let's play!")
      .waitFor();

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
    await page.getByRole('button', { name: /^e2 white pawn/ }).click();
    await page.getByRole('button', { name: 'e4', exact: true }).click();

    // Wait for bot reply (2 moves in move list)
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.desktop-play-moves .move-row').length >= 2,
      undefined,
      { timeout: 15000 },
    );

    // Pause via Back -> Continue Game appears -> resume live match
    await page
      .locator('.desktop-review-header')
      .getByRole('button', { name: 'Back', exact: true })
      .click();
    await button('Continue Game').waitFor();
    await button('Continue Game').click();
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.desktop-play-moves .move-row').length >= 2,
    );

    await page.goBack();
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor();
    await page.goForward();
    await page.locator('.desktop-play-moves .move-row').nth(1).waitFor();
    await page.reload();
    await button('Resume Bot Game').click();
    await page.locator('[aria-label="e4 white pawn"]').waitFor();
    assert.equal(
      await page.locator('.desktop-play-moves .move-row').count(),
      2,
    );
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
    await page
      .locator('.desktop-bot-bubble, .play-hint-banner')
      .getByText(/Hint:/i)
      .waitFor({ timeout: 10000 });
    await button('Takeback').click();
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.desktop-play-moves .move-row').length === 0,
    );

    // Play a move, wait for reply, resign, and hand off to Review
    await page.getByRole('button', { name: /^d2 white pawn/ }).click();
    await page.getByRole('button', { name: 'd4', exact: true }).click();
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.desktop-play-moves .move-row').length >= 2,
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
    assert.equal(
      await saved.evaluate((element) => element === document.activeElement),
      true,
    );
    await page.goBack();
    await button('Review Game').click();
    await page
      .getByRole('heading', { name: 'Game Review', exact: true })
      .waitFor();
    await page.locator('.player').getByText('Pip (800)').waitFor();

    // Verify saved in Game History on Home with a Review label
    await button('OpenChess home').click();
    await page.locator('.desktop-review-pill').first().waitFor();
    guard.assertClean('desktop play-bots page, console, and network errors');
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
    const guard = attachPageErrorGuard(page, { base });
    const button = (name) => page.getByRole('button', { name, exact: true });

    await page.goto(base);
    await page
      .getByRole('heading', { name: 'OpenChess', exact: true })
      .waitFor();
    await page.evaluate(() => document.fonts.ready);

    // Tap inline Play Bots card on Mobile Home -> Play Bots (Step 1)
    await page.getByRole('button', { name: /Play Bots/ }).tap();
    await page
      .getByRole('heading', { name: 'Play Bots', exact: true })
      .waitFor();

    for (const tier of ['Beginner', 'Intermediate', 'Advanced', 'Master']) {
      await page.getByRole('heading', { name: tier, exact: true }).waitFor();
    }
    assert.equal(
      await page.getByRole('radio').count(),
      10,
      '10 bots shown on mobile',
    );
    await checkNoHorizontalOverflow(page, 'mobile setup step 1');
    await checkNoClippedBotLabels(page, 'mobile picker');

    await page.getByRole('radio', { name: /Pip 800/ }).tap();
    await page
      .locator('.play-hero-bubble')
      .getByText("Hi, I'm Pip! Let's play!")
      .waitFor();

    const waitSettled = () =>
      page.waitForFunction(
        () =>
          !document.querySelector(
            '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-push, .oc-nav-pane.is-leaving-pop',
          ),
      );
    await waitSettled();
    await page.screenshot({ path: `${out}/mobile-setup-dark.png` });
    await button('Go back').tap();
    await waitSettled();
    await button('More').tap();
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await button('Home').tap();
    await page.getByRole('button', { name: /Play Bots/ }).tap();
    await page
      .getByRole('heading', { name: 'Play Bots', exact: true })
      .waitFor();
    await waitSettled();
    await page.screenshot({ path: `${out}/mobile-setup-light.png` });

    // Step 2 sheet in light mode screenshot, then back to dark mode
    await button('Choose').tap();
    await page.locator('.play-options-sheet[open]').waitFor();
    await waitForSettledAnimations(page, '.play-options-sheet[open]');
    await page.screenshot({ path: `${out}/mobile-options-light.png` });
    await page
      .getByRole('button', { name: 'Close match options', exact: true })
      .tap();
    await page
      .locator('.play-options-sheet[open]')
      .waitFor({ state: 'detached' });

    await button('Go back').tap();
    await waitSettled();
    await button('More').tap();
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await button('Home').tap();
    await page.getByRole('button', { name: /Play Bots/ }).tap();
    await page
      .getByRole('heading', { name: 'Play Bots', exact: true })
      .waitFor();
    await waitSettled();

    await button('Choose').tap();
    await page.locator('.play-options-sheet[open]').waitFor();
    await waitForSettledAnimations(page, '.play-options-sheet[open]');
    await page.screenshot({ path: `${out}/mobile-options-dark.png` });

    await button('5 min').tap();
    await button('White').tap();
    await button('Friendly').tap();
    await button('Start Game').tap();

    const board = page.locator('.guided-board');
    await board.waitFor();
    await page.waitForFunction(
      () =>
        !document.querySelector(
          '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop',
        ),
    );
    const fixedBox = await board.boundingBox();
    assert.ok(fixedBox, 'missing .guided-board on Mobile Play');
    assert.equal(fixedBox.x, 0);
    assert.equal(fixedBox.width, 390);
    assert.equal(fixedBox.height, 390);

    const checkFixed = async (label) => {
      await waitSettled();
      const box = await board.boundingBox();
      assert.deepEqual(box, fixedBox, `${label}: .guided-board shifted`);
    };

    // Play 1. e4 & wait for bot reply
    await page.getByRole('button', { name: /^e2 white pawn/ }).click();
    await page.getByRole('button', { name: 'e4', exact: true }).click();
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.mobile-play-live .guided-strip button')
          .length >= 2,
      undefined,
      { timeout: 15000 },
    );
    await checkFixed('after bot reply');

    // Back -> Continue Game appears in footer -> resume keeps board fixed & moves intact
    await page
      .locator('.guided-header')
      .getByRole('button', { name: 'Go back', exact: true })
      .tap();
    await button('Continue Game').waitFor();
    await page.screenshot({ path: `${out}/mobile-setup-continue-dark.png` });
    await button('Continue Game').tap();
    await board.waitFor();
    await checkFixed('after continue game');
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.mobile-play-live .guided-strip button')
          .length >= 2,
    );

    await page.reload();
    await button('Resume Bot Game').tap();
    await page.locator('[aria-label="e4 white pawn"]').waitFor();
    await checkFixed('after reloading and resuming from Home');
    await page
      .locator('.guided-header')
      .getByRole('button', { name: 'Go back', exact: true })
      .tap();
    await button('Resume Bot Game').waitFor();
    await page.goForward();
    await board.waitFor();
    await checkFixed('after browser Forward');

    await page.screenshot({
      path: `${out}/mobile-play-dark.png`,
      fullPage: true,
    });

    // Options popover (bottom-left) -> Flip Board -> unflip with 0 px shift
    await button('Options').tap();
    const botMenu = page.getByRole('menu', { name: 'Game options' });
    await botMenu.waitFor();
    await waitForSettledAnimations(page, '.live-options-popover');
    const menuBox = await botMenu.boundingBox();
    const optBox = await button('Options').boundingBox();
    assert.ok(menuBox && optBox, 'bot options popover and trigger present');
    assert.ok(
      menuBox.y + menuBox.height <= optBox.y,
      'bot options opens above bottom bar',
    );
    assert.ok(menuBox.x <= 20, 'bot options anchors bottom-left');
    for (const label of [
      'Restart Game',
      'Change Bot',
      'Flip Board',
      'Settings',
      'Enable Sounds',
    ]) {
      const item = botMenu.getByRole('menuitem', { name: label, exact: true });
      await item.waitFor();
      const itemBox = await item.boundingBox();
      assert.ok(itemBox && itemBox.height >= 44, `${label} menu item >= 44px`);
    }
    await page.screenshot({ path: `${out}/mobile-play-options-dark.png` });
    await botMenu
      .getByRole('menuitem', { name: 'Flip Board', exact: true })
      .tap();
    await page.locator('.guided[data-flipped="true"]').waitFor();
    await checkFixed('after flip');
    await button('Options').tap();
    await page.getByRole('menuitem', { name: 'Flip Board', exact: true }).tap();
    await page.locator('.guided[data-flipped="false"]').waitFor();
    await checkFixed('after flip back');

    // Hint & Undo keep board fixed
    await button('Hint').tap();
    await page
      .locator('.bot-live-bubble')
      .getByText(/Hint:/)
      .waitFor({ timeout: 10000 });
    await checkFixed('after hint');

    await button('Undo').tap();
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.mobile-play-live .guided-strip button')
          .length === 0,
    );
    await checkFixed('after undo');

    // Play again, test move strip stepping, resign -> modal-free king badges + 5-button bar -> Review Game
    await page.getByRole('button', { name: /^e2 white pawn/ }).click();
    await page.getByRole('button', { name: 'e4', exact: true }).click();
    await page.waitForFunction(
      () =>
        document.querySelectorAll('.mobile-play-live .guided-strip button')
          .length >= 2,
      undefined,
      { timeout: 15000 },
    );
    await page.locator('.mobile-play-live .guided-strip button').first().tap();
    await page.locator('.live-return-pill').waitFor();
    await checkFixed('stepped back to move 1');
    await page.locator('.live-return-pill').tap();
    assert.equal(await page.locator('.live-return-pill').count(), 0);
    await checkFixed('returned to live');

    await button('Resign').tap();
    await button('Confirm Resign').tap();
    const gameOverModal = page.locator('dialog.mobile-game-over-modal[open]');
    await gameOverModal.waitFor();
    await gameOverModal.getByText('Pip Won').waitFor();
    await gameOverModal.getByRole('button', { name: 'Game Review' }).waitFor();
    await gameOverModal.getByRole('button', { name: 'Rematch' }).waitFor();
    await gameOverModal.getByRole('button', { name: 'Change Bot' }).waitFor();
    await waitSettled();
    await checkFixed('game over modal');
    await page.screenshot({
      path: `${out}/mobile-play-gameover-modal-dark.png`,
    });

    // Dismiss modal -> reveals finished board cleanly with king badges and footer controls
    await page
      .getByRole('button', { name: 'Close game result', exact: true })
      .tap();
    await page.waitForFunction(
      () => !document.querySelector('dialog.mobile-game-over-modal[open]'),
    );
    await page.locator('.end-king-badge.is-winner').waitFor();
    await page.locator('.end-king-badge.is-loser').waitFor();
    await page.locator('.live-review-pill').waitFor();
    await button('New').waitFor();
    await button('Back one move').waitFor();
    await button('Forward one move').waitFor();
    await checkFixed('game over state');
    await page.screenshot({ path: `${out}/mobile-play-gameover-dark.png` });

    // Back one move hides king badges; Forward brings them back
    await button('Back one move').tap();
    assert.equal(await page.locator('.end-king-badge').count(), 0);
    await button('Forward one move').tap();
    await page.locator('.end-king-badge.is-winner').waitFor();

    // Re-open Game Over modal via header Trophy button and launch 1-tap Game Review
    await page
      .getByRole('button', { name: 'Show game result', exact: true })
      .tap();
    await gameOverModal.waitFor();
    await checkFixed('game over modal reopened');
    await gameOverModal.getByRole('button', { name: 'Game Review' }).tap();
    await page
      .getByRole('heading', { name: 'Game Review', exact: true })
      .waitFor();
    await waitSettled();
    await page
      .locator('.oc-nav-pane[data-active="true"]')
      .getByText('Pip (800)', { exact: true })
      .waitFor();

    // Back from Review -> lands on finished bot screen with modal staying dismissed -> New -> light mode start & live
    await button('Go back').tap();
    await waitSettled();
    await page.locator('.live-review-pill').waitFor();
    assert.equal(
      await page.locator('dialog.mobile-game-over-modal[open]').count(),
      0,
    );
    await button('New').tap();
    await waitSettled();
    await button('Go back').tap();
    await waitSettled();
    await button('More').tap();
    await page.getByRole('switch', { name: 'Dark mode' }).click();
    await button('Home').tap();
    await page.getByRole('button', { name: /Play Bots/ }).tap();
    await waitSettled();
    await button('Choose').tap();
    await page.locator('.play-options-sheet[open]').waitFor();
    await button('Untimed').tap();
    await button('White').tap();
    await button('Queen').tap();
    await page
      .locator('.play-options-sheet[open]')
      .getByText('Pip starts without a Queen.')
      .waitFor();
    await button('Start Game').tap();
    await board.waitFor();
    await waitSettled();
    await page
      .locator('.bot-live-bubble')
      .getByText("Hi, I'm Pip! Let's play!")
      .waitFor();
    assert.equal(
      await board.locator('[data-square="d8"] img.piece').count(),
      0,
      'Queen odds removes bot black queen from d8',
    );
    assert.equal(
      await board.locator('[data-square="d1"] img.piece').count(),
      1,
      'Player keeps white queen on d1',
    );
    await page.locator('.bot-live-mode-tag').getByText('Queen Odds').waitFor();
    await page.screenshot({
      path: `${out}/mobile-play-light.png`,
      fullPage: true,
    });

    guard.assertClean('mobile play-bots page, console, and network errors');
  } finally {
    await context.close();
  }
}

module.exports = { playDesktop, playMobile };
