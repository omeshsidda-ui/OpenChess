const assert = require('node:assert/strict');
const { attachPageErrorGuard } = require('./page-errors.cjs');

module.exports = async function checkExploration(
  page,
  checkBoard,
  browserBack = Boolean(checkBoard),
) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const resume = () =>
    page.evaluate(() => localStorage.getItem('review-position'));
  const original = await resume();
  async function flip() {
    await button('More options').click();
    await button('Flip board').click();
    await button('Retry mistake').waitFor();
  }
  if (browserBack) {
    await flip();
    await button('More options').click();
  }
  await button('Explore position').click();
  await page.getByText(/Engine line · Qxf7#/).waitFor();
  await checkBoard?.('explore analysis');
  await button('Play best').click();
  await page.getByText('Checkmate.', { exact: true }).waitFor();
  await button('f7 white queen').waitFor();
  await button('Previous line move').click();
  await button('Practice').click();
  await page.getByText('Your move.', { exact: true }).waitFor();
  assert.equal(await page.locator('.review-board .board-arrow').count(), 0);
  await button('b1 white knight').click();
  await button('c3').click();
  await page
    .getByRole('group', { name: 'Line moves' })
    .locator('.line-track button')
    .nth(2)
    .waitFor();
  await page.getByText('Your move.', { exact: true }).waitFor();
  await checkBoard?.('practice reply');
  await button('Stop practice').click();
  await button('Previous line move').click();
  await button('Previous line move').click();
  await button('b1 white knight').click();
  await button('c3').click();
  await button('c3 white knight').waitFor();
  await checkBoard?.('explore branch');
  assert.equal(await resume(), original);
  await button('Share').click();
  await page.getByText(/Game link (copied|is in the address bar)/).waitFor();
  const url = await page.evaluate(() =>
    location.hash ? location.href : navigator.clipboard.readText(),
  );
  const recipient = await page
    .context()
    .browser()
    .newPage({ viewport: page.viewportSize() });
  const recipientGuard = attachPageErrorGuard(recipient, { base: url });
  try {
    await recipient.goto(url);
    await recipient
      .getByRole('button', { name: 'c3 white knight', exact: true })
      .waitFor();
    if (browserBack)
      await recipient.locator('.guided[data-flipped=true]').waitFor();
    await recipient.getByRole('button', { name: 'Return to review' }).click();
    await recipient
      .getByRole('button', { name: 'b1 white knight', exact: true })
      .waitFor();
    await recipient
      .getByRole('button', { name: 'Retry mistake', exact: true })
      .waitFor();
    recipientGuard.assertClean('exploration share recipient errors');
  } finally {
    await recipient.close();
  }
  await page.bringToFront();
  if (browserBack) await page.goBack();
  else await page.keyboard.press('Escape');
  await button('Retry mistake').waitFor();
  await button('b1 white knight').waitFor();
  await button('f6 black knight').waitFor();
  assert.equal(await resume(), original);
  await checkBoard?.('return from exploration');
  if (browserBack) await flip();
};
