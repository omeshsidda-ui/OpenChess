// Run against a running app with: pnpm test:browser:webkit
// BASE_URL and PLAYWRIGHT_CORE may override the defaults.
process.env.PLAYWRIGHT_BROWSER = process.env.PLAYWRIGHT_BROWSER || 'webkit';

const { launchBrowser } = require('./page-errors.cjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';

(async () => {
  const browser = await launchBrowser();
  try {
    await require('./mobile-transitions.cjs')(browser, base);
    await require('./nav-shell.cjs').checkNavMobile(browser, base);
    await require('./pass-and-play.cjs').checkPassMobile(browser, base);
    await require('./play-bots.cjs').playMobile(browser, base);
    console.log('PASS: WebKit mobile suites at 390×844');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
