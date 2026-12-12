async function checkCoachingLines(
  page,
  { browserBack = false, checkBoard } = {},
) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Show consequence').click();
  await page.getByText('Verified line · Nf6', { exact: true }).waitFor();
  await checkBoard?.('line replay');
  await button('Next line move').click();
  await button('f7 white q').waitFor();
  await page.getByText('Verified line · Qxf7#', { exact: true }).waitFor();
  await button('Close line').click();
  await button('f6 black n').waitFor();

  await button('Show better line').click();
  await button('g6 black p').waitFor();
  await checkBoard?.('line replay');
  await button('Next line move').click();
  await button('g4 white q').waitFor();
  if (browserBack) await page.goBack();
  else await page.keyboard.press('Escape');
  await button('f6 black n').waitFor();
  await button('Show better line').waitFor();

  await button('Retry mistake').click();
  await button('g8 black n').click();
  await button('f6').click();
  await page.getByText(/can’t tell whether it’s as strong/).waitFor();
  await checkBoard?.('long feedback');
  await button('Exit retry').click();
  await button('f6 black n').waitFor();
}

module.exports = { checkCoachingLines };
