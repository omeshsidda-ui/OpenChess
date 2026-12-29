const { test } = require('./playwright-test.cjs');

test('mobile transitions and lazy CSS cascade', async ({
  tracedBrowser,
  baseURL,
}) => {
  await require('./mobile-transitions.cjs')(tracedBrowser, baseURL);
});

test('nav shell', async ({ tracedBrowser, baseURL }) => {
  await require('./nav-shell.cjs').checkNavMobile(tracedBrowser, baseURL);
});

test('pass and play', async ({ tracedBrowser, baseURL }) => {
  await require('./pass-and-play.cjs').checkPassMobile(tracedBrowser, baseURL);
});

test('play bots', async ({ tracedBrowser, baseURL }) => {
  await require('./play-bots.cjs').playMobile(tracedBrowser, baseURL);
});

test('watch and train tabs', async ({ tracedBrowser, baseURL }) => {
  await require('./watch.cjs').checkWatchMobile(tracedBrowser, baseURL);
});
