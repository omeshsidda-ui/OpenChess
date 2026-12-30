#!/usr/bin/env node
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const webRoot = path.resolve(root, 'apps/web');
const require = createRequire(import.meta.url);
const { chromium } = require('@playwright/test');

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

async function navigateRoute(page, route, isMobile) {
  if (route === 'home') return;
  const clickFirst = async (names) => {
    for (const name of names) {
      const btn = page.getByRole('button', { name, exact: true }).first();
      if ((await btn.count()) > 0 && (await btn.isVisible())) {
        await btn.click();
        return true;
      }
    }
    return false;
  };
  if (route === 'puzzles') await clickFirst(['Puzzles']);
  else if (route === 'watch') await clickFirst(['Watch']);
  else if (route === 'train') await clickFirst(['Train']);
  else if (route === 'more') await clickFirst(['More']);
  else if (route === 'bots') {
    if (isMobile) {
      await clickFirst(['Play']);
      await clickFirst(['Play Bots']);
    } else {
      await clickFirst(['Play']);
      await clickFirst(['Bots', 'Play Bots']);
    }
  } else if (route === 'review') {
    await clickFirst(['Review Sample', 'Game Review']);
  } else if (route === 'settings') {
    await clickFirst(['Settings', 'More']);
  }
  await page.evaluate(() => document.fonts.ready);
}

const opts = parseArgs(process.argv.slice(2));
const sizes = VIEWPORTS[opts.viewport] || VIEWPORTS.desktop;
const isMobile = opts.viewport === 'mobile';
mkdirSync(opts.out, { recursive: true });

const server = await startServer(opts.mode);
const executablePath =
  process.env.CHROMIUM ||
  (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
const browser = await chromium.launch({
  executablePath,
  args: ['--no-sandbox'],
});

const report = {
  mode: opts.mode,
  viewport: opts.viewport,
  baseUrl: server.url,
  captures: [],
};

try {
  for (const theme of opts.themes) {
    for (const vp of sizes) {
      // Only capture secondary viewport on dark theme to keep passes fast.
      if (vp !== sizes[0] && theme !== 'dark') continue;
      for (const route of opts.routes) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
        });
        await context.addInitScript((t) => {
          window.localStorage.setItem('openchess-theme', t);
        }, theme);
        const page = await context.newPage();
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(e.message));

        await page.goto(server.url, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('h1, h2, nav, main', { timeout: 15_000 });
        await page.evaluate(() => document.fonts.ready);
        await navigateRoute(page, route, isMobile);

        const filename = `${route}-${theme}-${vp.tag}.png`;
        const filePath = path.join(opts.out, filename);
        await page.screenshot({ path: filePath, fullPage: false });

        const dom = await page.evaluate(() => {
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
          const imgs = [...document.querySelectorAll('img')].filter((i) => {
            const r = i.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          });
          const brokenImages = imgs.filter(
            (i) => !i.complete || i.naturalWidth === 0,
          ).length;
          return {
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            overflowX:
              document.documentElement.scrollWidth >
              document.documentElement.clientWidth,
            scrollHeight: document.documentElement.scrollHeight,
            brokenImages,
            boardBox: rect('.guided-board') || rect('.chessboard'),
            sidebarBox: rect('aside, nav.desktop-sidebar'),
            tabbarBox: rect('.oc-mobile-tabbar'),
          };
        });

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
  await browser.close();
  await server.close();
}

const metricsPath = path.join(opts.out, 'metrics.json');
writeFileSync(metricsPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ metricsPath, count: report.captures.length }));
