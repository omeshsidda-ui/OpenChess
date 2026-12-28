const pgn = `[White "Drawing Defense White"]
[Black "Drawing Defense Black"]
[SetUp "1"]
[FEN "8/8/3k2P1/8/8/8/6K1/8 b - - 0 1"]
[Result "*"]

1... Kd7 *`;

async function checkDrawingRetry(page, { browserBack } = {}) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const start = async () => {
    await button('Retry mistake').click();
    await button('d6 black king').waitFor();
  };
  const tryDefense = async (square) => {
    await button('d6 black king').click();
    await button(square).click();
  };
  const startPunishment = async ({ reveal = false } = {}) => {
    await tryDefense('c6');
    await page
      .getByText('White can play g7 and win by promoting.', { exact: true })
      .first()
      .waitFor();
    if (reveal) {
      await button('Reveal move').click();
      await page.getByText('Recommended move: Ke7.', { exact: true }).waitFor();
    }
    await button('Replay punishment').click();
    await button('c6 black king').waitFor();
  };

  await button('Show better line').click();
  await button('e7 black king').waitFor();
  await button('Next line move').click();
  await button('g7 white pawn').waitFor();
  await button('Next line move').click();
  await button('f7 black king').waitFor();
  await button('Hide line').click();
  await button('d7 black king').waitFor();

  await start();
  await startPunishment({ reveal: true });
  if (browserBack) await page.goBack();
  else await button('Exit retry').click();
  await button('d7 black king').waitFor();

  await start();
  await startPunishment();
  await button('Next replay move').click();
  await button('g7 white pawn').waitFor();
  await button('c6 black king').waitFor();
  await button('Next replay move').click();
  await button('d7 black king').waitFor();
  await button('Next replay move').click();
  await button('g8 white queen').waitFor();
  await button('Try again').click();
  await button('d6 black king').waitFor();
  await tryDefense('e6');
  await page.getByText(/^Ke6 draws/).waitFor();
  await button('d7 black king').waitFor();

  await start();
  await tryDefense('e7');
  await page.getByText(/^Ke7 draws/).waitFor();
  await button('d7 black king').waitFor();
}

module.exports = { pgn, checkDrawingRetry };
