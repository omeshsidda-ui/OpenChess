const { test } = require('./playwright-test.cjs');

test('review history', async ({ tracedBrowser, baseURL }) => {
  await require('./review-history.cjs')(tracedBrowser, baseURL, false);
});

test('pass and play', async ({ tracedBrowser, baseURL }) => {
  await require('./pass-and-play.cjs').checkPassDesktop(tracedBrowser, baseURL);
});

test('nav shell', async ({ tracedBrowser, baseURL }) => {
  await require('./nav-shell.cjs').checkNavDesktop(tracedBrowser, baseURL);
});

test('connected home', async ({ tracedBrowser, baseURL }) => {
  await require('./connected-home.cjs')(tracedBrowser, baseURL, false);
});

test('puzzles', async ({ tracedBrowser, baseURL }) => {
  await require('./puzzles.cjs').checkPuzzlesDesktop(tracedBrowser, baseURL);
});

test('recent games', async ({ tracedBrowser, baseURL }) => {
  await require('./recent.cjs')(tracedBrowser, baseURL, false);
});

test('board sounds', async ({ tracedBrowser, baseURL }) => {
  await require('./board-sounds.cjs')(tracedBrowser, baseURL, false);
});

test('play bots', async ({ tracedBrowser, baseURL }) => {
  await require('./play-bots.cjs').playDesktop(tracedBrowser, baseURL);
});

test('play online', async ({ tracedBrowser, baseURL }) => {
  await require('./play-online.cjs').playOnlineDesktop(tracedBrowser, baseURL);
});

test('watch', async ({ tracedBrowser, baseURL }) => {
  await require('./watch.cjs').checkWatchDesktop(tracedBrowser, baseURL);
});

test('core review, keyboard, PGN/FEN, promotion, analysis and persistence', async ({
  tracedBrowser,
  baseURL,
}) => {
  await require('./desktop-core.cjs')(tracedBrowser, baseURL);
});
