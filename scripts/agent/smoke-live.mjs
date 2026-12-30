import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('@playwright/test');

const targetUrl = process.argv[2];
if (!targetUrl || !/^https?:\/\//.test(targetUrl)) {
  console.error('Usage: node scripts/agent/smoke-live.mjs <https://url>');
  process.exit(2);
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
  },
  {
    name: 'desktop-light',
    viewport: { width: 1280, height: 720 },
    theme: 'light',
  },
  { name: 'mobile-dark', viewport: { width: 390, height: 844 }, theme: 'dark' },
  {
    name: 'mobile-light',
    viewport: { width: 390, height: 844 },
    theme: 'light',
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
    const context = await browser.newContext({ viewport: spec.viewport });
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
      waitUntil: 'domcontentloaded',
      timeout: 30_000,
    });
    await page.waitForSelector('h1, h2, nav, main', { timeout: 15_000 });
    await page.evaluate(() => document.fonts.ready);

    const metrics = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll('img')].filter((img) => {
        const r = img.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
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

    const status = response?.status() ?? 0;
    const ok =
      status >= 200 &&
      status < 400 &&
      errors.length === 0 &&
      !metrics.overflowX &&
      metrics.brokenImages.length === 0 &&
      metrics.hasOpenChessBrand;

    if (!ok) failed = true;
    results.push({ name: spec.name, status, ok, errors, metrics });
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({ url: targetUrl, ok: !failed, results }, null, 2));
if (failed) process.exit(1);
