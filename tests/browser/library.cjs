const assert = require('node:assert/strict');

module.exports = async function checkLibrary(page, pgn) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('More').click();
  const dark = page.getByRole('switch', { name: 'Dark mode' });
  assert.equal(await dark.isChecked(), true);
  await dark.click();
  await button('Board & Gameplay').click();
  await page.getByLabel('Board color').selectOption('blue');
  await page.getByRole('switch', { name: 'Show coordinates' }).click();
  await page.goBack();
  await dark.click();
  await button('Game Review').click();
  await button('Lichess').click();
  await page.route('https://lichess.org/api/games/user/**', (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      contentType: 'application/x-ndjson',
      body: JSON.stringify({ id: 'sample', pgn }) + '\n',
    }),
  );
  const playerSearch = page.getByRole('searchbox', {
    name: 'Lichess username',
  });
  assert.equal(
    await playerSearch.evaluate((el) => getComputedStyle(el).fontSize),
    '16px',
  );
  assert.equal(await playerSearch.getAttribute('autocomplete'), 'off');
  await playerSearch.fill('test');
  await button('Find games').click();
  await page.locator('.import-games button').first().waitFor();
  await page.goBack();
  await button('PGN / FEN').click();
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 568 });
  assert.ok(
    await page
      .locator('.import-tabs')
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
    'all import sources fit on a narrow phone',
  );
  const body = await page.locator('.import-body').boundingBox();
  const open = await button('Open game').boundingBox();
  assert.ok(open.y + open.height <= body.y + body.height, 'Open game fits');
  await page.setViewportSize(viewport);
  const notation = page.locator('#import-pgn-input');
  assert.equal(
    await notation.evaluate((el) => getComputedStyle(el).fontSize),
    '16px',
  );
  const file = page.getByLabel('Upload PGN file');
  await file.setInputFiles({
    name: 'large.pgn',
    mimeType: 'text/plain',
    buffer: Buffer.alloc(100001),
  });
  await page.getByText(/exceeds the 100,000/).waitFor();
  await file.setInputFiles({
    name: 'mobile.pgn',
    mimeType: 'text/plain',
    buffer: Buffer.from(pgn),
  });
  await page.getByText('mobile.pgn', { exact: true }).waitFor();
  await button('Open game').click();
  await button('Start review').click();
  await button('Next move').click();
  const move = await page.locator('.guided-strip .active').innerText();
  await page.reload();
  await page.getByRole('button', { name: /Continue Review/ }).click();
  assert.equal(await page.locator('.guided-strip .active').innerText(), move);
  assert.equal(await page.locator('html').getAttribute('data-board'), 'blue');
  assert.equal(await page.locator('.guided-rank').first().isVisible(), false);
  await page.goBack();
  await button('Go back').click();
  await button('More').click();
  await button('Game History').click();
  await button('Search games').click();
  const historySearch = page.getByRole('searchbox', { name: 'Search players' });
  assert.equal(
    await historySearch.evaluate((el) => getComputedStyle(el).fontSize),
    '16px',
  );
  assert.equal(await historySearch.getAttribute('autocomplete'), 'off');
  await historySearch.fill('nomatch');
  await page.getByText('No matching games').waitFor();
  await page.getByLabel('Game source').selectOption('lichess');
  await button('Clear filters').click();
  assert.equal(await historySearch.inputValue(), '');
  assert.equal(await page.getByLabel('Game source').inputValue(), 'all');
  await historySearch.fill('Mobile');
  const options = button('Options for Mobile White vs Mobile Black');
  await options.click();
  await button('Copy PGN').click();
  await page.getByText('PGN copied.').waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), pgn);
  await page.goBack();
  await options.click();
  await button('Delete game').click();
  await button('Delete permanently').click();
  await page.getByText('No games yet').waitFor();
  await button('Go back').click();
  await button('Game Review').click();
  await page.getByText('Try sample').waitFor();
  await button('Go back').click();
  await button('Board & Gameplay').click();
  await page.getByLabel('Board color').selectOption('green');
  await page.getByRole('switch', { name: 'Show coordinates' }).click();
  await button('Go back').click();
  await button('Home').click();
};
