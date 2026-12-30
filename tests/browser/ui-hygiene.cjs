const assert = require('node:assert/strict');

/**
 * Mechanical UI hygiene checks run on desktop and mobile Playwright pages:
 * - 0 horizontal overflow (scrollWidth <= clientWidth)
 * - 0 broken visible images (complete && naturalWidth > 0)
 * - Mobile only: >= 16px font-size on visible inputs/selects/textareas (prevents iOS Safari zoom)
 */
async function assertUiHygiene(page, { label = 'view', mobile = false } = {}) {
  const report = await page.evaluate((isMobile) => {
    const scrollWidth = document.documentElement.scrollWidth;
    const clientWidth = document.documentElement.clientWidth;

    const brokenImages = [...document.querySelectorAll('img')]
      .filter((img) => {
        const rect = img.getBoundingClientRect();
        const style = getComputedStyle(img);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.visibility !== 'hidden' &&
          style.display !== 'none'
        );
      })
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.getAttribute('src') || img.alt || 'unnamed-img');

    const smallInputs = [];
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
    }

    return { scrollWidth, clientWidth, brokenImages, smallInputs };
  }, mobile);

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
  }
}

module.exports = { assertUiHygiene };
