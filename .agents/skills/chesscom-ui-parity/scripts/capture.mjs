#!/usr/bin/env node
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const webRoot = path.resolve(root, 'apps/web');
const require = createRequire(import.meta.url);
const { chromium } = require('@playwright/test');

const DESKTOP_ROUTES = [
  'home',
  'puzzles',
  'watch',
  'bots',
  'review',
  'train',
  'settings',
];
const MOBILE_ROUTES = [
  'home',
  'puzzles',
  'watch',
  'train',
  'more',
  'bots',
  'review',
  'settings',
];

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

function parseArgs(argv) {
  const opts = {
    mode: 'dev',
    viewport: 'desktop',
    routes: ['home'],
    themes: ['dark', 'light'],
    out: path.resolve(root, 'previews/parity-runs/latest'),
  };
  for (const arg of argv) {
    if (arg.startsWith('--mode=')) opts.mode = arg.slice(7);
    else if (arg.startsWith('--viewport=')) opts.viewport = arg.slice(11);
    else if (arg.startsWith('--routes='))
      opts.routes = arg.slice(9).split(',').filter(Boolean);
    else if (arg.startsWith('--themes='))
      opts.themes = arg.slice(9).split(',').filter(Boolean);
    else if (arg.startsWith('--out=')) opts.out = path.resolve(root, arg.slice(6));
    else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (!['dev', 'prod'].includes(opts.mode)) {
    throw new Error(`Invalid --mode="${opts.mode}". Expected "dev" or "prod".`);
  }
  if (!['desktop', 'mobile'].includes(opts.viewport)) {
    throw new Error(
      `Invalid --viewport="${opts.viewport}". Expected "desktop" or "mobile".`,
    );
  }
  const allowed = opts.viewport === 'mobile' ? MOBILE_ROUTES : DESKTOP_ROUTES;
  const invalid = opts.routes.filter((r) => !allowed.includes(r));
  if (invalid.length) {
    throw new Error(
      `Unsupported ${opts.viewport} route(s): ${invalid.join(', ')}. Supported: ${allowed.join(', ')}`,
    );
  }
  return opts;
}

const VIEWPORTS = {
  desktop: [
    { tag: '1280x720', width: 1280, height: 720 },
    { tag: '1024x720', width: 1024, height: 720 },
  ],
  mobile: [
    { tag: '390x844', width: 390, height: 844 },
    { tag: '375x667', width: 375, height: 667 },
  ],
};

async function startServer(mode) {
  const vite = await import(
    createRequire(path.resolve(webRoot, 'package.json')).resolve('vite')
  );
  if (mode === 'prod') {
    const server = await vite.preview({
      root: webRoot,
      configFile: false,
      base: '/OpenChess/',
      preview: { host: '127.0.0.1', port: 0 },
    });
    const addr = server.httpServer.address();
    return {
      url: `http://127.0.0.1:${addr.port}/OpenChess/`,
      close: () => server.close(),
    };
  }
  const server = await vite.createServer({
    root: webRoot,
    configFile: path.resolve(webRoot, 'vite.config.ts'),
    server: { host: '127.0.0.1', port: 0, strictPort: false },
    logLevel: 'error',
  });
  await server.listen();
  const addr = server.httpServer.address();
  return {
    url: `http://127.0.0.1:${addr.port}/`,
    close: () => server.close(),
  };
}

async function waitForSettledPage(page) {
  await page.waitForFunction(
    () =>
      !document.querySelector(
        '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-push, .oc-nav-pane.is-leaving-pop',
      ),
    { timeout: 10_000 },
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    const imgs = [...document.querySelectorAll('img')].filter((i) => {
      const r = i.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return Promise.race([
          img.decode().catch(() => {}),
          new Promise((r) => setTimeout(r, 2000)),
        ]);
      }),
    );
  });
}

async function navigateRoute(page, route, isMobile) {
  const timeout = 15_000;
  if (!isMobile) {
    const sidebar = page.locator('.desktop-sidebar');
    if (route === 'home') {
      await page.getByRole('heading', { name: 'Home', exact: true }).waitFor({ timeout });
    } else if (route === 'puzzles') {
      await sidebar.getByRole('button', { name: 'Puzzles', exact: true }).click();
      await page.locator('.puzzle-path-desktop, .puzzles-panel').first().waitFor({ timeout });
    } else if (route === 'watch') {
      await sidebar.getByRole('button', { name: 'Watch', exact: true }).click();
      await page.getByRole('heading', { name: 'Watch', exact: true }).waitFor({ timeout });
    } else if (route === 'bots') {
      await sidebar.getByRole('button', { name: 'Play', exact: true }).click();
      const switcher = page.getByRole('tablist', { name: 'Play mode' });
      await switcher.waitFor({ timeout });
      await switcher.getByRole('tab', { name: 'Bots', exact: true }).click();
      await page.getByRole('heading', { name: 'Play Bots', exact: true }).waitFor({ timeout });
    } else if (route === 'review') {
      await page.getByRole('button', { name: /Review Sample/ }).click();
      await page.getByRole('heading', { name: 'Game Review' }).first().waitFor({ timeout });
    } else if (route === 'train') {
      await sidebar.getByRole('button', { name: 'Learn', exact: true }).hover();
      const menu = page.getByRole('menu', { name: 'Learn menu' });
      await menu.waitFor({ timeout });
      await menu.getByRole('menuitem', { name: /^Train/ }).click();
      await page.getByRole('heading', { name: 'Train', exact: true }).waitFor({ timeout });
    } else if (route === 'settings') {
      await sidebar.getByRole('button', { name: 'Settings', exact: true }).click();
      await page.locator('dialog.desktop-settings[open]').waitFor({ timeout });
    }
  } else {
    const tabbar = page.locator('footer.oc-mobile-tabbar');
    if (route === 'home') {
      await page.getByRole('heading', { name: 'OpenChess', exact: true }).waitFor({ timeout });
    } else if (route === 'puzzles') {
      await tabbar.getByRole('button', { name: 'Puzzles', exact: true }).click();
      await page.locator('.mobile-puzzle-hub, .puzzle-path-root').first().waitFor({ timeout });
    } else if (route === 'watch') {
      await tabbar.getByRole('button', { name: 'Watch', exact: true }).click();
      await page.getByRole('heading', { name: 'Watch', exact: true }).waitFor({ timeout });
    } else if (route === 'train') {
      await tabbar.getByRole('button', { name: 'Train', exact: true }).click();
      await page.getByRole('heading', { name: 'Train', exact: true }).first().waitFor({ timeout });
    } else if (route === 'more') {
      await tabbar.getByRole('button', { name: 'More', exact: true }).click();
      await page.getByRole('heading', { name: 'More', exact: true }).waitFor({ timeout });
    } else if (route === 'bots') {
      await page.getByRole('button', { name: /Play Bots/ }).click();
      await page.getByRole('heading', { name: 'Play Bots', exact: true }).waitFor({ timeout });
    } else if (route === 'review') {
      await page.getByRole('button', { name: /Game Review/ }).click();
      await page.getByRole('heading', { name: 'Review', exact: true }).waitFor({ timeout });
    } else if (route === 'settings') {
      await tabbar.getByRole('button', { name: 'More', exact: true }).click();
      await page.getByRole('heading', { name: 'More', exact: true }).waitFor({ timeout });
      await page.getByRole('button', { name: /Board & Gameplay/ }).click();
      await page.getByRole('heading', { name: 'Board & Gameplay', exact: true }).waitFor({ timeout });
    }
  }
  await waitForSettledPage(page);
}

const opts = parseArgs(process.argv.slice(2));
if (await isPortOpen()) {
  throw new Error(
    'browser-box Chrome is still running on 127.0.0.1:9222. Run "browser-box stop" first to free VPS RAM before running capture.mjs.',
  );
}

const sizes = VIEWPORTS[opts.viewport];
const isMobile = opts.viewport === 'mobile';
mkdirSync(opts.out, { recursive: true });

let server = null;
let browser = null;
let shuttingDown = false;

async function cleanup() {
  if (shuttingDown) return;
  shuttingDown = true;
  if (browser) await browser.close().catch(() => {});
  if (server) await server.close().catch(() => {});
}

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.once(sig, () => {
    void cleanup().finally(() => process.exit(130));
  });
}

const report = {
  mode: opts.mode,
  viewport: opts.viewport,
  baseUrl: null,
  captures: [],
};

try {
  server = await startServer(opts.mode);
  report.baseUrl = server.url;
  const executablePath =
    process.env.CHROMIUM ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  browser = await chromium.launch({
    executablePath,
    args: ['--no-sandbox'],
  });

  for (const theme of opts.themes) {
    for (const vp of sizes) {
      // Only capture secondary viewport on dark theme to keep passes fast.
      if (vp !== sizes[0] && theme !== 'dark') continue;
      for (const route of opts.routes) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          reducedMotion: 'reduce',
        });
        await context.addInitScript((t) => {
          window.localStorage.setItem('openchess-theme', t);
        }, theme);
        const page = await context.newPage();
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));

        await page.goto(server.url, { waitUntil: 'load' });
        await page.waitForSelector('h1, h2, nav, main', { timeout: 15_000 });
        await waitForSettledPage(page);
        await navigateRoute(page, route, isMobile);

        const filename = `${route}-${theme}-${vp.tag}.png`;
        const filePath = path.join(opts.out, filename);
        await page.screenshot({ path: filePath, fullPage: false });

        const dom = await page.evaluate((mobile) => {
          const rect = (sel) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return {
              x: Math.round(r.x),
              y: Math.round(r.y),
              w: Math.round(r.width),
              h: Math.round(r.height),
            };
          };
          const headingEl = [...document.querySelectorAll('h1, h2')].find(
            (el) => {
              const r = el.getBoundingClientRect();
              return (
                r.width > 0 &&
                r.height > 0 &&
                !el.closest('[hidden], [aria-hidden="true"], [inert]')
              );
            },
          );
          const visibleHeading =
            headingEl?.textContent?.trim() ||
            headingEl?.getAttribute('aria-label') ||
            headingEl?.querySelector('img[alt]')?.getAttribute('alt') ||
            null;
          const imgs = [...document.querySelectorAll('img')].filter((i) => {
            const r = i.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          });
          const brokenImages = imgs.filter(
            (i) => !i.complete || i.naturalWidth === 0,
          ).length;

          const smallInputs = [];
          const smallPrimaryTargets = [];
          if (mobile) {
            for (const el of document.querySelectorAll('input, select, textarea')) {
              const type = (el.getAttribute('type') || '').toLowerCase();
              if (['hidden', 'checkbox', 'radio', 'range', 'file'].includes(type)) continue;
              const r = el.getBoundingClientRect();
              if (r.width <= 0 || r.height <= 0) continue;
              const fs = parseFloat(getComputedStyle(el).fontSize || '0');
              if (fs > 0 && fs < 15.9) smallInputs.push({ tag: el.tagName, fontSize: fs });
            }
            const primarySel =
              'footer.oc-mobile-tabbar button, .mobile-home-play-cta, .guided-controls button, .review-game, .review-game-secondary';
            for (const el of document.querySelectorAll(primarySel)) {
              const r = el.getBoundingClientRect();
              if (
                r.width <= 0 ||
                r.height <= 0 ||
                el.closest('[hidden], [aria-hidden="true"], [inert]')
              ) {
                continue;
              }
              if (r.width < 43.5 || r.height < 43.5) {
                smallPrimaryTargets.push({
                  label: el.getAttribute('aria-label') || el.textContent?.trim() || 'button',
                  w: Math.round(r.width),
                  h: Math.round(r.height),
                });
              }
            }
          }

          return {
            heading: visibleHeading ?? null,
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            overflowX:
              document.documentElement.scrollWidth >
              document.documentElement.clientWidth,
            scrollHeight: document.documentElement.scrollHeight,
            brokenImages,
            smallInputs,
            smallPrimaryTargets,
            boardBox: rect('.guided-board') || rect('.chessboard'),
            sidebarBox: rect('aside.desktop-sidebar'),
            tabbarBox: rect('.oc-mobile-tabbar'),
          };
        }, isMobile);

        report.captures.push({
          route,
          theme,
          viewport: vp.tag,
          file: path.relative(root, filePath),
          pageErrors,
          dom,
        });
        await context.close();
      }
    }
  }
} finally {
  await cleanup();
}

const metricsPath = path.join(opts.out, 'metrics.json');
writeFileSync(metricsPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ metricsPath, count: report.captures.length }));
