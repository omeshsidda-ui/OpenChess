const fs = require('node:fs');
const path = require('node:path');
const { test: base, expect } = require('@playwright/test');

const QA_PREFIX = '/tmp/openchess-qa/';

async function captureContextPages(entry, testInfo, savedScreenshots) {
  const pages = entry.context.pages();
  for (let pIdx = 0; pIdx < pages.length; pIdx++) {
    const page = pages[pIdx];
    if (page.isClosed()) continue;
    const shotPath = testInfo.outputPath(
      `failure-ctx-${entry.idx}-page-${pIdx}.png`,
    );
    try {
      await page.screenshot({ path: shotPath, timeout: 5000 });
      if (fs.existsSync(shotPath)) {
        savedScreenshots.push(shotPath);
      }
    } catch {
      // Page may already be closing or navigated away; proceed safely.
    }
  }
}

const test = base.extend({
  tracedBrowser: async ({ browser }, use, testInfo) => {
    const entries = [];
    const savedTraces = [];
    const savedScreenshots = [];
    let contextIndex = 0;

    const tracedBrowser = new Proxy(browser, {
      get(target, prop) {
        if (prop === 'newContext') {
          return async (...args) => {
            const context = await target.newContext(...args);
            const idx = ++contextIndex;
            const origNewPage = context.newPage.bind(context);
            const origClose = context.close.bind(context);
            const entry = {
              context,
              idx,
              closed: false,
              tracePath: null,
              origClose,
            };
            entries.push(entry);

            await context.tracing.start({
              screenshots: true,
              snapshots: true,
              sources: true,
            });

            context.newPage = async (...pageArgs) => {
              const page = await origNewPage(...pageArgs);
              const origScreenshot = page.screenshot.bind(page);
              page.screenshot = async (options) => {
                if (
                  typeof options?.path === 'string' &&
                  options.path.startsWith(QA_PREFIX)
                ) {
                  if (process.env.CAPTURE_SCREENSHOTS !== '1') {
                    return Buffer.alloc(0);
                  }
                  const rewritten = path.join(
                    QA_PREFIX,
                    testInfo.project.name,
                    options.path.slice(QA_PREFIX.length),
                  );
                  fs.mkdirSync(path.dirname(rewritten), { recursive: true });
                  return origScreenshot({ ...options, path: rewritten });
                }
                return origScreenshot(options);
              };
              return page;
            };

            context.close = async (...closeArgs) => {
              if (!entry.closed) {
                entry.closed = true;
                await captureContextPages(entry, testInfo, savedScreenshots);
                const tracePath = testInfo.outputPath(`trace-${entry.idx}.zip`);
                try {
                  await context.tracing.stop({ path: tracePath });
                  entry.tracePath = tracePath;
                  savedTraces.push(tracePath);
                } catch {
                  // Always close the context even if tracing stop fails.
                }
              }
              return origClose(...closeArgs);
            };

            return context;
          };
        }
        const value = Reflect.get(target, prop, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });

    try {
      await use(tracedBrowser);
    } finally {
      const failed = testInfo.status !== testInfo.expectedStatus;
      for (const entry of entries) {
        if (entry.closed) continue;
        entry.closed = true;
        if (failed) {
          await captureContextPages(entry, testInfo, savedScreenshots);
          const tracePath = testInfo.outputPath(`trace-${entry.idx}.zip`);
          try {
            await entry.context.tracing.stop({ path: tracePath });
            entry.tracePath = tracePath;
            savedTraces.push(tracePath);
          } catch {
            // Proceed to close context cleanly.
          }
        } else {
          await entry.context.tracing.stop().catch(() => {});
        }
        await entry.origClose().catch(() => {});
      }

      if (failed) {
        for (let i = 0; i < savedScreenshots.length; i++) {
          const shotPath = savedScreenshots[i];
          if (fs.existsSync(shotPath)) {
            await testInfo.attach(path.basename(shotPath, '.png'), {
              path: shotPath,
              contentType: 'image/png',
            });
          }
        }
        for (let i = 0; i < savedTraces.length; i++) {
          const tracePath = savedTraces[i];
          if (fs.existsSync(tracePath)) {
            await testInfo.attach(`trace-${i + 1}`, {
              path: tracePath,
              contentType: 'application/zip',
            });
          }
        }
      } else {
        for (const tracePath of savedTraces) {
          fs.rmSync(tracePath, { force: true });
        }
        for (const shotPath of savedScreenshots) {
          fs.rmSync(shotPath, { force: true });
        }
      }
    }
  },
});

module.exports = { test, expect };
