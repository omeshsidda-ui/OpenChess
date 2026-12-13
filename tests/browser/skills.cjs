const assert = require('node:assert/strict');

async function credits(page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('openchess');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const request = db
            .transaction('skillCredits')
            .objectStore('skillCredits')
            .getAllKeys();
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
          db.close();
        };
      }),
  );
}

async function mobileSkills(page, checkBoard) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const sheet = page.getByRole('dialog', { name: 'Skills' });
  const toggle = sheet.getByLabel('Earn skill points');
  const goTo = async (san) => {
    await button('Move list').click();
    await page
      .getByRole('dialog', { name: 'Moves' })
      .getByRole('button', { name: san })
      .click();
    await page
      .locator('.guided-strip button.active', { hasText: san })
      .waitFor();
  };

  const before = await credits(page);
  await toggle.uncheck();
  await button('Close').click();
  await goTo(/Bc4/);
  await checkBoard('eligible move with earning paused');
  await button('Skills').click();
  await sheet.getByText(/Earning is paused/).waitFor();
  assert.deepEqual(await credits(page), before);
  await toggle.check();
  await button('Close').click();
  await button('Skills').click();
  await sheet.getByText(/Developed the bishop from f1 to c4/).waitFor();
  await sheet
    .getByText('Development', { exact: true })
    .locator('..')
    .getByText('1 point', { exact: true })
    .waitFor();
  await checkBoard('skills earned');
  const earned = await credits(page);
  assert.ok(earned.length > before.length);
  await button('Close').click();
  await goTo(/Nf6/);
  await goTo(/Bc4/);
  await goTo(/Nf6/);
  assert.deepEqual(await credits(page), earned);
}

async function desktopSkills(page) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const pgn =
    '[White "Skills Test"]\n[Black "Opening"]\n\n1. e4 e5 2. Nf3 Nc6 *';
  async function importGame(text) {
    await button('Import game').click();
    await page.getByPlaceholder(/\[White/).fill(text);
    await button('Open game').click();
    await button('Analyze game').click();
    await page
      .locator('.analysis-status')
      .getByText(/complete.*100%/i)
      .waitFor();
  }
  const visit = async () => {
    await button('Start review').click();
    await page.locator('.move-row').getByText('Nf3', { exact: true }).click();
  };
  const sheet = page.getByRole('dialog', { name: 'Skills' });
  const key = (ledger) =>
    ledger.filter(([, decision]) => decision.endsWith(' g1f3'));
  const before = key(await credits(page));
  await importGame(pgn);
  await page
    .getByRole('region', { name: 'Takeaways' })
    .getByText(/Nf3/)
    .waitFor();
  await visit();
  await button('Skills').click();
  await sheet.getByText(/Developed the knight from g1 to f3/).waitFor();
  await sheet
    .getByText('Development', { exact: true })
    .locator('..')
    .getByText(
      `${before.filter(([, , skill]) => skill === 'development').length + 1} point`,
      { exact: true },
    )
    .waitFor();
  const earned = await credits(page);
  assert.equal(key(earned).length - before.length, 2);
  await button('Close').click();
  await importGame(pgn.replace('Skills Test', 'Skills Reimport'));
  await visit();
  await button('Skills').click();
  await sheet.getByText(/Developed the knight from g1 to f3/).waitFor();
  assert.deepEqual(await credits(page), earned);
  await button('Close').click();

  await page.reload();
  await button('Import game').click();
  await button('Saved games').click();
  await page.getByRole('button', { name: /Skills Test.*Opening/ }).click();
  await page
    .locator('.analysis-status')
    .getByText(/complete.*100%/i)
    .waitFor();
  await visit();
  await button('Skills').click();
  await sheet.getByText(/Developed the knight from g1 to f3/).waitFor();
  assert.deepEqual(await credits(page), earned);
  await button('Close').click();
}

module.exports = { credits, desktopSkills, mobileSkills };
