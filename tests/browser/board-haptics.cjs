const { expect } = require('./playwright-test.cjs');
const { attachPageErrorGuard } = require('./page-errors.cjs');

module.exports = async function checkBoardHaptics(browser, baseURL) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'no-preference',
  });
  try {
    const page = await context.newPage();
    const guard = attachPageErrorGuard(page, { base: baseURL });
    await page.addInitScript(() => {
      const probe = (window.hapticsProbe = { calls: [], throws: false });
      Object.defineProperty(navigator, 'vibrate', {
        configurable: true,
        value: (pattern) => {
          probe.calls.push(pattern);
          if (probe.throws) throw new Error('Vibration blocked');
          return false;
        },
      });
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const calls = () => page.evaluate(() => window.hapticsProbe.calls);
    const clearCalls = () =>
      page.evaluate(() => {
        window.hapticsProbe.calls.length = 0;
      });
    await page.goto(baseURL);
    await button('More').tap();
    await button('Board & Gameplay').tap();
    const animation = page.getByRole('switch', { name: 'Move animation' });
    const haptics = page.getByRole('switch', { name: 'Haptic feedback' });
    await animation.tap();
    await expect(animation).not.toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
    await expect(haptics).toBeChecked();
    await clearCalls();
    await haptics.tap();
    await expect(haptics).not.toBeChecked();
    expect(await calls()).toEqual([]);
    await haptics.tap();
    await expect(haptics).toBeChecked();
    expect(await calls()).toEqual([7]);
    expect(
      await page.evaluate(() => localStorage.getItem('openchess-haptics')),
    ).toBe('on');
    await expect(
      page.getByRole('status').filter({ hasText: /vibration request/ }),
    ).toBeVisible();

    await button('Go back').tap();
    await button('Home').tap();
    await page.locator('.mobile-home-play-cta').tap();
    await page.getByRole('button', { name: /^Pass & Play/ }).tap();
    await button('Start Game').tap();
    const board = page.locator('.mobile-pass-play-live .pass-board');
    const move = async (piece, to, movedPiece) => {
      await board.getByRole('button', { name: piece, exact: true }).tap();
      await board.getByRole('button', { name: to, exact: true }).tap();
      await expect(
        board.getByRole('button', { name: movedPiece, exact: true }),
      ).toBeVisible();
    };
    await clearCalls();
    await move('e2 white pawn', 'e4', 'e4 white pawn');
    expect(await calls()).toEqual([9]);

    await page.evaluate(() => {
      window.hapticsProbe.throws = true;
    });
    await move('d7 black pawn', 'd5', 'd5 black pawn');
    expect(await calls()).toEqual([9, 9]);

    await page.evaluate(() => {
      Object.defineProperty(navigator, 'vibrate', { value: undefined });
    });
    await move('g1 white knight', 'f3', 'f3 white knight');
    expect(await calls()).toEqual([9, 9]);
    guard.assertClean('Pass & Play vibration errors');
  } finally {
    await context.close();
  }
};
