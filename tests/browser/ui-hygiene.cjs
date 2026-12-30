const assert = require('node:assert/strict');

const DEFAULT_PRIMARY_MOBILE_SELECTORS = [
  'footer.oc-mobile-tabbar button',
  '.mobile-home-play-cta',
  '.guided-controls button',
  '.review-game',
  '.review-game-secondary',
].join(', ');

/**
 * Mechanical UI hygiene checks run on desktop and mobile Playwright pages:
 * - 0 horizontal overflow (scrollWidth <= clientWidth)
 * - 0 broken visible images (complete && naturalWidth > 0, after settling decode)
 * - Mobile only: >= 16px font-size on visible text/select inputs (prevents iOS Safari zoom)
 * - Mobile only: >= 44x44px hit box on primary navigation/action controls
 */
async function assertUiHygiene(
  page,
  {
    label = 'view',
    mobile = false,
    primaryTargetSelectors = DEFAULT_PRIMARY_MOBILE_SELECTORS,
  } = {},
) {
  const report = await page.evaluate(
    async ({ isMobile, selectors }) => {
      const scrollWidth = document.documentElement.scrollWidth;
      const clientWidth = document.documentElement.clientWidth;

      const visibleImages = [...document.querySelectorAll('img')].filter(
        (img) => {
          const rect = img.getBoundingClientRect();
          const style = getComputedStyle(img);
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            style.visibility !== 'hidden' &&
            style.display !== 'none'
          );
        },
      );

      // Give freshly mounted visible images a brief chance to finish decoding.
      await Promise.all(
        visibleImages.map((img) => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve();
          return Promise.race([
            img.decode().catch(() => {}),
            new Promise((r) => setTimeout(r, 1500)),
          ]);
        }),
      );

      const brokenImages = visibleImages
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute('src') || img.alt || 'unnamed-img');

      const smallInputs = [];
      const smallPrimaryTargets = [];
      if (isMobile) {
        for (const el of document.querySelectorAll('input, select, textarea')) {
          const type = (el.getAttribute('type') || '').toLowerCase();
          if (['hidden', 'checkbox', 'radio', 'range', 'file'].includes(type)) {
            continue;
          }
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          if (
            rect.width <= 0 ||
            rect.height <= 0 ||
            style.visibility === 'hidden' ||
            style.display === 'none'
          ) {
            continue;
          }
          const fontSize = parseFloat(style.fontSize || '0');
          if (fontSize > 0 && fontSize < 15.9) {
            smallInputs.push({
              tag: el.tagName.toLowerCase(),
              name:
                el.getAttribute('aria-label') ||
                el.getAttribute('name') ||
                el.getAttribute('placeholder') ||
                'input',
              fontSize,
            });
          }
        }

        for (const el of document.querySelectorAll(selectors)) {
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          if (
            rect.width <= 0 ||
            rect.height <= 0 ||
            style.visibility === 'hidden' ||
            style.display === 'none' ||
            el.closest('[hidden], [aria-hidden="true"], [inert]')
          ) {
            continue;
          }
          if (rect.width < 43.5 || rect.height < 43.5) {
            smallPrimaryTargets.push({
              label:
                el.getAttribute('aria-label') ||
                el.textContent?.trim().slice(0, 32) ||
                el.className ||
                'button',
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            });
          }
        }
      }

      return {
        scrollWidth,
        clientWidth,
        brokenImages,
        smallInputs,
        smallPrimaryTargets,
      };
    },
    { isMobile: mobile, selectors: primaryTargetSelectors },
  );

  assert.ok(
    report.scrollWidth <= report.clientWidth,
    `${label}: horizontal overflow (${report.scrollWidth} > ${report.clientWidth})`,
  );
  assert.deepEqual(report.brokenImages, [], `${label}: broken visible images`);
  if (mobile) {
    assert.deepEqual(
      report.smallInputs,
      [],
      `${label}: mobile text/select inputs < 16px cause iOS Safari auto-zoom`,
    );
    assert.deepEqual(
      report.smallPrimaryTargets,
      [],
      `${label}: primary mobile touch targets < 44x44px`,
    );
  }
}

module.exports = { assertUiHygiene, DEFAULT_PRIMARY_MOBILE_SELECTORS };
