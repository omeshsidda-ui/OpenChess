import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';

const require = createRequire(import.meta.url);
const { chromium } = require('@playwright/test');

function isPortOpen(port = 9222, host = '127.0.0.1', timeoutMs = 80) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    const done = (open) => {
      socket.destroy();
      resolve(open);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
    socket.once('timeout', () => done(false));
  });
}

const targetUrl = process.argv[2];
if (!targetUrl || !/^https?:\/\//.test(targetUrl)) {
  console.error('Usage: node scripts/agent/smoke-live.mjs <https://url>');
  process.exit(2);
}

if (await isPortOpen()) {
  console.error(
    'browser-box Chrome is still running on 127.0.0.1:9222. Run "browser-box stop" first to free VPS RAM.',
  );
  process.exit(1);
}

const executablePath =
  process.env.CHROMIUM ||
  (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);

const origin = new URL(targetUrl).origin;
const cases = [
  {
    name: 'desktop-dark',
    viewport: { width: 1280, height: 720 },
    theme: 'dark',
    mobile: false,
  },
  {
    name: 'desktop-light',
    viewport: { width: 1280, height: 720 },
    theme: 'light',
    mobile: false,
  },
  {
    name: 'mobile-dark',
    viewport: { width: 390, height: 844 },
    theme: 'dark',
    mobile: true,
  },
  {
    name: 'mobile-light',
    viewport: { width: 390, height: 844 },
    theme: 'light',
    mobile: true,
  },
];

const browser = await chromium.launch({
  executablePath,
  args: ['--no-sandbox'],
});

const results = [];
let failed = false;

try {
  for (const spec of cases) {
    const context = await browser.newContext({
      viewport: spec.viewport,
      reducedMotion: 'reduce',
    });
    await context.addInitScript((theme) => {
      try {
        window.localStorage.setItem('openchess-theme', theme);
      } catch {
        // Ignore storage errors on restricted origins.
      }
    }, spec.theme);
    const page = await context.newPage();
    const errors = [];

    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const loc = msg.location?.()?.url || '';
      if (loc && !loc.startsWith(origin)) return;
      errors.push(`console.error: ${msg.text()}`);
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && res.url().startsWith(origin)) {
        errors.push(`http ${res.status()}: ${res.url()}`);
      }
    });

    const response = await page.goto(targetUrl, {
      waitUntil: 'load',
      timeout: 30_000,
    });
    await page.waitForSelector('h1, h2, nav, main', { timeout: 15_000 });

    const metrics = await page.evaluate(async () => {
      await document.fonts.ready;
      const imgs = [...document.querySelectorAll('img')].filter((img) => {
        const r = img.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      await Promise.all(
        imgs.map((img) => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve();
          return Promise.race([
            img.decode().catch(() => {}),
            new Promise((r) => setTimeout(r, 3000)),
          ]);
        }),
      );
      const brokenImages = imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.src);
      return {
        title: document.title,
        overflowX:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        brokenImages,
        hasOpenChessBrand:
          /openchess/i.test(document.title || '') ||
          /openchess/i.test(document.body?.innerText || ''),
      };
    });

    // Verify client-side hydration & lazy route navigation on dark viewports.
    let hydratedRouteOk = true;
    if (spec.theme === 'dark') {
      try {
        const navScope = spec.mobile
          ? page.locator('footer.oc-mobile-tabbar')
          : page.locator('.desktop-sidebar');
        await navScope
          .getByRole('button', { name: 'Puzzles', exact: true })
          .click();
        await page
          .locator(
            '.puzzle-path-desktop, .mobile-puzzle-hub, .puzzle-path-root',
          )
          .first()
          .waitFor({ timeout: 15_000 });
        const routeOverflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        );
        if (routeOverflow) {
          errors.push('puzzles route horizontal overflow');
          hydratedRouteOk = false;
        }
      } catch (err) {
        errors.push(`hydration click failed: ${err.message}`);
        hydratedRouteOk = false;
      }
    }

    const status = response?.status() ?? 0;
    const ok =
      status >= 200 &&
      status < 400 &&
      errors.length === 0 &&
      !metrics.overflowX &&
      metrics.brokenImages.length === 0 &&
      metrics.hasOpenChessBrand &&
      hydratedRouteOk;

    if (!ok) failed = true;
    results.push({
      name: spec.name,
      status,
      ok,
      hydratedRouteOk,
      errors,
      metrics,
    });
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({ url: targetUrl, ok: !failed, results }, null, 2));
if (failed) process.exit(1);
