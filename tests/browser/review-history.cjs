const assert = require('node:assert/strict');
const { attachPageErrorGuard } = require('./page-errors.cjs');

const pgn =
  '[White "Review History White"]\n[Black "Review History Black"]\n[Result "*"]\n\n1. d4 d5 2. c4 e6 *';

module.exports = async function checkReviewHistory(browser, base, mobile) {
  const context = await browser.newContext({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
  });
  try {
    const page = await context.newPage();
    const guard = attachPageErrorGuard(page, { base });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const board = page.locator(mobile ? '.guided-board' : '.chessboard');
    const move = page.locator(
      mobile ? '.guided-strip .active' : '.current-move',
    );
    await page.goto(base);
    if (mobile) {
      await page.getByRole('button', { name: /Game Review/ }).click();
      await page.getByRole('button', { name: /Try sample/ }).click();
    } else {
      await page.getByRole('button', { name: /Review Sample/ }).click();
    }
    await button('Start review').click();
    await button('Next move').click();
    const firstMove = await move.innerText();
    const frame = await board.boundingBox();

    if (mobile) await button('More options').click();
    await button('Import game').click();
    await (
      mobile
        ? page.locator('#import-pgn-input')
        : page.getByPlaceholder(/\[White/)
    ).fill(pgn);
    await button('Open game').click();
    await button('Start review').click();
    await button('Next move').click();
    const secondMove = await move.innerText();
    assert.notEqual(
      firstMove,
      secondMove,
      'Games have distinct selected moves',
    );

    await page.goBack();
    await button('Start review').waitFor();
    await page.goBack();
    await page.waitForFunction(
      () =>
        !document.querySelector(
          '.oc-nav-pane.is-entering-pop, .oc-nav-pane.is-entering-push',
        ),
    );
    assert.equal(
      await move.innerText(),
      firstMove,
      'Back restores the first game and move',
    );
    assert.deepEqual(
      await board.boundingBox(),
      frame,
      'Back keeps the board fixed',
    );
    await page.goForward();
    await button('Start review').waitFor();
    await page.goForward();
    await page.waitForFunction(
      () =>
        !document.querySelector(
          '.oc-nav-pane.is-entering-pop, .oc-nav-pane.is-entering-push',
        ),
    );
    assert.equal(
      await move.innerText(),
      secondMove,
      'Forward restores the second game and move',
    );
    assert.deepEqual(
      await board.boundingBox(),
      frame,
      'Forward keeps the board fixed',
    );
    guard.assertClean('review-history page, console, and network errors');
  } finally {
    await context.close();
  }
};
