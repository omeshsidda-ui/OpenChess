const assert = require('node:assert/strict');
const fs = require('node:fs');

function launchBrowser() {
  const pw = require(process.env.PLAYWRIGHT_CORE || '@playwright/test');
  const browserName = (
    process.env.PLAYWRIGHT_BROWSER || 'chromium'
  ).toLowerCase();
  if (browserName === 'webkit') {
    return pw.webkit.launch();
  }
  if (browserName !== 'chromium') {
    throw new Error(`Unsupported PLAYWRIGHT_BROWSER: ${browserName}`);
  }
  return pw.chromium.launch({
    executablePath:
      process.env.CHROMIUM ||
      (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--no-sandbox'],
  });
}

function contextOptions(browser, options = {}) {
  const browserName =
    typeof browser?.browserType === 'function'
      ? browser.browserType().name()
      : 'chromium';
  if (browserName !== 'chromium' && 'permissions' in options) {
    const copy = { ...options };
    delete copy.permissions;
    return copy;
  }
  return options;
}

function matchesAny(value, patterns) {
  return patterns.some((pattern) =>
    pattern instanceof RegExp ? pattern.test(value) : value.includes(pattern),
  );
}

function isSameOrigin(url, baseOrigin) {
  if (!baseOrigin) return true;
  try {
    return new URL(url).origin === baseOrigin;
  } catch {
    return false;
  }
}

function attachPageErrorGuard(
  page,
  {
    base,
    allowConsole = [],
    allowFailedRequests = [],
    allowHttpErrors = [],
  } = {},
) {
  let baseOrigin = null;
  if (base) {
    try {
      baseOrigin = new URL(base).origin;
    } catch {
      baseOrigin = null;
    }
  }

  const errors = [];

  page.on('pageerror', (error) => {
    errors.push(`pageerror: ${error?.message || String(error)}`);
  });

  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    const locUrl = message.location?.()?.url || '';
    if (locUrl && baseOrigin && !isSameOrigin(locUrl, baseOrigin)) return;
    if (matchesAny(text, allowConsole)) return;
    errors.push(`console.error: ${text}`);
  });

  page.on('requestfailed', (request) => {
    const url = request.url();
    if (!isSameOrigin(url, baseOrigin)) return;
    const reason = request.failure()?.errorText || 'failed';
    if (/ERR_ABORTED|cancel|NS_BINDING_ABORTED/i.test(reason)) return;
    if (matchesAny(url, allowFailedRequests)) return;
    errors.push(`requestfailed: ${request.method()} ${url} (${reason})`);
  });

  page.on('response', (response) => {
    const status = response.status();
    if (status < 400) return;
    const url = response.url();
    if (!isSameOrigin(url, baseOrigin)) return;
    if (matchesAny(url, allowHttpErrors)) return;
    errors.push(`http ${status}: ${url}`);
  });

  return {
    errors,
    assertClean(label = 'unexpected page, console, or network errors') {
      assert.deepEqual(errors, [], label);
    },
  };
}

async function waitForSettledAnimations(page, selector = null) {
  await page.waitForFunction((sel) => {
    const el = sel ? document.querySelector(sel) : document.documentElement;
    if (!el) return false;
    const animations =
      typeof el.getAnimations === 'function'
        ? el.getAnimations({ subtree: true })
        : [];
    return animations.every((anim) => {
      const timing =
        anim.effect && typeof anim.effect.getTiming === 'function'
          ? anim.effect.getTiming()
          : null;
      if (timing && timing.iterations === Infinity) return true;
      return anim.playState !== 'running';
    });
  }, selector);
}

module.exports = {
  attachPageErrorGuard,
  contextOptions,
  launchBrowser,
  waitForSettledAnimations,
};
