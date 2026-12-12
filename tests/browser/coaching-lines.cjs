const assert = require('node:assert/strict');
async function checkCoachingLines(
  page,
  { browserBack = false, checkBoard } = {},
) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const marks = page.locator('.review-board .teaching-mark');
  const arrows = page.locator('.review-board .board-arrow');
  async function toggle(name) {
    if (browserBack) await button('More options').click();
    await page.getByRole('switch', { name, exact: true }).click();
    if (browserBack) await page.goBack();
    await button('Show consequence').waitFor();
    await checkBoard?.(name);
  }
  await page.locator('[data-square-mark=f7]').waitFor();
  assert.equal(await arrows.count(), 1);
  await toggle('Coach marks');
  assert.equal(await marks.count(), 0);
  assert.equal(await arrows.getAttribute('data-role'), 'best');
  await toggle('Best move arrow');
  assert.equal(await arrows.count(), 0);
  await toggle('Coach marks');
  assert.equal(await arrows.getAttribute('data-role'), 'plan');
  await toggle('Best move arrow');
  assert.equal(await arrows.count(), 1);
  await button('Show consequence').click();
  await page.getByText('Verified line · Nf6', { exact: true }).waitFor();
  await checkBoard?.('line replay');
  await button('Pause').waitFor();
  await button('f7 white q').waitFor();
  await page.getByText('Verified line · Qxf7#', { exact: true }).waitFor();
  const strip = page.getByRole('group', { name: 'Line moves' });
  await strip.getByRole('button', { name: 'Nf6', exact: true }).click();
  await button('Show').waitFor();
  await button('Previous line move').click();
  await button('g8 black n').waitFor();
  await checkBoard?.('line parent');
  await page.keyboard.press('ArrowRight');
  await button('f6 black n').waitFor();
  await button('Next line move').click();
  await button('Replay').click();
  await button('Pause').click();
  await button('Hide line').click();
  await button('f6 black n').waitFor();

  await button('Show better line').click();
  await button('g6 black p').waitFor();
  await page.getByText(/g6 attacks the queen on h5/).waitFor();
  await page.getByText(/Line estimate -0.32 for White/).waitFor();
  await button('Highlight h5').click();
  await page.locator('.teaching-mark[data-role=focus]').waitFor();
  await checkBoard?.('best preview');
  await button('Show').click();
  await button('g4 white q').waitFor();
  await page
    .locator('.teaching-mark[data-role=focus]')
    .waitFor({ state: 'detached' });
  if (browserBack) await page.goBack();
  else await page.keyboard.press('Escape');
  await button('f6 black n').waitFor();
  await button('Show better line').waitFor();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button('Show consequence').click();
  await button('Show').waitFor();
  await button('Next line move').click();
  await button('f7 white q').waitFor();
  await button('Hide line').click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await button('Retry mistake').click();
  assert.equal(await marks.count(), 0);
  assert.equal(await arrows.count(), 0);
  await button('g8 black n').click();
  await button('f6').click();
  await page.getByText(/can’t tell whether it’s as strong/).waitFor();
  await checkBoard?.('long feedback');
  await button('Exit retry').click();
  await button('f6 black n').waitFor();
}

module.exports = { checkCoachingLines };
