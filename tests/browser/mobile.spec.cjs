const { test } = require('./playwright-test.cjs');

test('review history', async ({ tracedBrowser, baseURL }) => {
  await require('./review-history.cjs')(tracedBrowser, baseURL, true);
});

test('pass and play', async ({ tracedBrowser, baseURL }) => {
  await require('./pass-and-play.cjs').checkPassMobile(tracedBrowser, baseURL);
});

test('mobile haptics with Move animation off', async ({
  tracedBrowser,
  baseURL,
}) => {
  await require('./board-haptics.cjs')(tracedBrowser, baseURL);
});

test('nav shell', async ({ tracedBrowser, baseURL }) => {
  await require('./nav-shell.cjs').checkNavMobile(tracedBrowser, baseURL);
});

test('connected home', async ({ tracedBrowser, baseURL }) => {
  await require('./connected-home.cjs')(tracedBrowser, baseURL, true);
});

test('puzzles', async ({ tracedBrowser, baseURL }) => {
  await require('./puzzles.cjs').checkPuzzlesMobile(tracedBrowser, baseURL);
});

test('recent games', async ({ tracedBrowser, baseURL }) => {
  await require('./recent.cjs')(tracedBrowser, baseURL, true);
});

test('board sounds', async ({ tracedBrowser, baseURL }) => {
  await require('./board-sounds.cjs')(tracedBrowser, baseURL, true);
});

test('play bots', async ({ tracedBrowser, baseURL }) => {
  await require('./play-bots.cjs').playMobile(tracedBrowser, baseURL);
});

test('accounts and sync', async ({ tracedBrowser, baseURL }) => {
  await require('./play-online.cjs').accountsSyncMobile(tracedBrowser, baseURL);
});

test('play online', async ({ tracedBrowser, baseURL }) => {
  await require('./play-online.cjs').playOnlineMobile(tracedBrowser, baseURL);
});

test('watch and train tabs', async ({ tracedBrowser, baseURL }) => {
  await require('./watch.cjs').checkWatchMobile(tracedBrowser, baseURL);
});

test('mobile transitions and lazy CSS cascade', async ({
  tracedBrowser,
  baseURL,
}) => {
  await require('./mobile-transitions.cjs')(tracedBrowser, baseURL);
});

test('core review and 0px fixed board (375x667)', async ({
  tracedBrowser,
  baseURL,
}) => {
  await require('./mobile-core.cjs')(tracedBrowser, baseURL, {
    width: 375,
    height: 667,
  });
});

test('core review and 0px fixed board (390x844)', async ({
  tracedBrowser,
  baseURL,
}) => {
  await require('./mobile-core.cjs')(tracedBrowser, baseURL, {
    width: 390,
    height: 844,
  });
});
