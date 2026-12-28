const { chromium } = require('@playwright/test');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    const btn = (n) => page.getByRole('button', { name: n, exact: true });
    const log = async (id) =>
      console.log(
        'PILOT',
        id,
        (await page.locator('body').innerText())
          .replace(/\s+/g, ' ')
          .slice(0, 2400),
      );
    await page.goto('http://127.0.0.1:3000');
    await btn('Import game').click();
    await page
      .getByPlaceholder(/\[White/)
      .fill(
        '[Event "Parity pilot"]\n[White "Pilot White"]\n[Black "Pilot Black"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1',
      );
    await btn('Open game').click();
    await btn('Start review').waitFor();
    await log('summary-early');
    await page.waitForTimeout(10000);
    await log('summary-settled');
    await btn('Start review').click();
    await page.locator('.guided-board').waitFor();
    await log('guided');
    if (await btn('Retry mistake').isVisible()) {
      await btn('Retry mistake').click();
      await log('retry');
      await btn('Reveal move').click();
      await log('reveal');
      await page.goBack();
    }
    await btn('Back').click();
    await log('return');
    await btn('Go back').click();
    await page
      .getByRole('button', { name: /Pilot White.*Pilot Black/ })
      .click();
    await log('reopen');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
