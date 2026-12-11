const assert = require('node:assert/strict');

module.exports = async function checkLibrary(page, pgn) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Settings').click();
  const dark = page.getByRole('switch', { name: 'Dark mode' });
  assert.equal(await dark.isChecked(), true);
  await dark.click();
  await button('Board').click();
  await page.getByLabel('Board color').selectOption('blue');
  await page.getByRole('switch', { name: 'Show coordinates' }).click();
  await page.goBack();
  await dark.click();
  await page.goBack();
  await button('Lichess').click();
  await page.route('https://lichess.org/api/games/user/**', (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      contentType: 'application/x-ndjson',
      body: JSON.stringify({ id: 'sample', pgn }) + '\n',
    }),
  );
  await page.locator('#import-username-input').fill('test');
  await button('Find games').click();
  await page.locator('.import-games button').first().waitFor();
  await page.goBack();
  await button('PGN / FEN').click();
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
  await button('My Games').click();
  await button('Search games').click();
  await page.getByLabel('Search players').fill('nomatch');
  await page.getByText('No matching games').waitFor();
  await page.getByLabel('Search players').fill('Mobile');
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
  await button('Home').click();
  await page.getByText('Try sample').waitFor();
  await button('Settings').click();
  await button('Board').click();
  await page.getByLabel('Board color').selectOption('green');
  await page.getByRole('switch', { name: 'Show coordinates' }).click();
  await button('Home').click();
};
