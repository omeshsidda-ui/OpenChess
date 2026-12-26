const assert = require('node:assert/strict');
const fs = require('node:fs');

const out = '/tmp/openchess-qa/screenshots/transitions';

async function settleNav(page) {
  await page.waitForFunction(
    () =>
      !document.querySelector(
        '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-push, .oc-nav-pane.is-leaving-pop, .oc-nav-scrim',
      ),
  );
}

async function checkMobileTransitions(browser, base) {
  fs.mkdirSync(out, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  const button = (name) => page.getByRole('button', { name, exact: true });

  try {
    await page.goto(base);
    await page.getByRole('heading', { name: 'OpenChess', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);

    // 1. Capture DOM identity of the persistent 5-tab bar.
    await page.evaluate(() => {
      window.__ocTabBarNode = document.querySelector('.oc-mobile-tabbar');
    });

    // 2. Top-level 5-tab switches must NOT remount the tab bar and must NOT slide horizontally.
    for (const tab of ['Puzzles', 'Review', 'Games', 'More', 'Home']) {
      await button(tab).tap();
      await page.waitForTimeout(30);
      const result = await page.evaluate(() => ({
        sameNode: document.querySelector('.oc-mobile-tabbar') === window.__ocTabBarNode,
        sliding: Boolean(
          document.querySelector('.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop'),
        ),
        visible: !document.querySelector('.oc-mobile-tabbar')?.hidden,
      }));
      assert.equal(result.sameNode, true, `Tab ${tab} kept the exact same tab bar DOM node`);
      assert.equal(result.sliding, false, `Tab ${tab} did not trigger horizontal slide`);
      assert.equal(result.visible, true, `Tab ${tab} keeps 5-tab bar visible`);
    }

    // 3. Scroll Home slightly and verify sticky frosted header toggles data-scrolled="true"
    // and scroll position is preserved across tab switch + drill-down push/pop.
    await page.evaluate(() => {
      const pane = document.querySelector('.oc-nav-pane[data-active="true"]');
      if (pane) {
        pane.scrollTop = 180;
        pane.dispatchEvent(new Event('scroll'));
      }
    });
    const scrolledOffset = await page.evaluate(() => {
      const pane = document.querySelector('.oc-nav-pane[data-active="true"]');
      return { top: pane?.scrollTop ?? 0, attr: pane?.dataset.scrolled };
    });
    if (scrolledOffset.top > 4) {
      assert.equal(scrolledOffset.attr, 'true', 'Scrolled pane sets data-scrolled="true"');
    }

    await button('More').tap();
    await page.getByRole('heading', { name: 'More', exact: true }).waitFor();
    await button('Home').tap();
    await page.getByRole('heading', { name: 'OpenChess', exact: true }).waitFor();
    const restoredScroll = await page.evaluate(
      () => document.querySelector('.oc-nav-pane[data-active="true"]')?.scrollTop ?? 0,
    );
    assert.equal(restoredScroll, scrolledOffset.top, 'Home preserves scroll offset across tab switches');

    // 4. Push transition triggers animation & hides tab bar on drill-down (e.g. Pass & Play),
    // then settles cleanly with transform === 'none' and Back pops smoothly.
    await page.getByRole('button', { name: /Pass & Play/ }).tap();
    const sawPushAnim = await page.waitForFunction(
      () => Boolean(document.querySelector('.oc-nav-pane.is-entering-push')),
      { timeout: 1000 },
    ).then(() => true).catch(() => false);
    assert.equal(sawPushAnim, true, 'Drill-down triggers push animation class');
    await settleNav(page);
    await button('Start Game').waitFor();
    const passState = await page.evaluate(() => {
      const pane = document.querySelector('.oc-nav-pane[data-active="true"]');
      const bar = document.querySelector('.oc-mobile-tabbar');
      const start = document.querySelector('.pass-start');
      return {
        transform: pane ? getComputedStyle(pane).transform : null,
        barHidden: Boolean(bar?.hidden),
        startBottom: start ? innerHeight - start.getBoundingClientRect().bottom : 999,
      };
    });
    assert.equal(passState.transform, 'none', 'Active pane clears transform after push settles');
    assert.equal(passState.barHidden, true, 'Drill-down hides persistent 5-tab bar');
    assert.ok(passState.startBottom <= 24, `Start Game anchors at bottom safe area (got ${passState.startBottom}px)`);
    await page.screenshot({ path: `${out}/mobile-pass-setup-no-tabbar-390x844.png` });

    // Back triggers pop animation and returns to Home with tab bar visible
    await button('Go back').tap();
    const sawPopAnim = await page.waitForFunction(
      () => Boolean(document.querySelector('.oc-nav-pane.is-leaving-pop')),
      { timeout: 1000 },
    ).then(() => true).catch(() => false);
    assert.equal(sawPopAnim, true, 'Back triggers pop animation class');
    await settleNav(page);
    const homeAfterPop = await page.evaluate(() => ({
      visible: !document.querySelector('.oc-mobile-tabbar')?.hidden,
      inert: Boolean(document.querySelector('.oc-nav-pane[data-active="true"]')?.inert),
      scrollTop: document.querySelector('.oc-nav-pane[data-active="true"]')?.scrollTop ?? 0,
    }));
    assert.equal(homeAfterPop.visible, true, 'Tab bar returns on pop to Home');
    assert.equal(homeAfterPop.inert, false, 'Home pane is interactive after pop settles');
    assert.equal(homeAfterPop.scrollTop, scrolledOffset.top, 'Home keeps scroll offset after drill-down pop');

    // 5. Play Bots push + bottom sheet handle + animated open/close
    await page.getByRole('button', { name: /Play Bots/ }).tap();
    await settleNav(page);
    await button('Choose').tap();
    await page.locator('.play-options-sheet[open]').waitFor();
    await page.locator('.play-options-sheet .mobile-sheet-handle').waitFor();
    await button('Close match options').tap();
    await page.locator('.play-options-sheet[open]').waitFor({ state: 'detached' });
    await button('Go back').tap();
    await settleNav(page);

    // 6. Review -> Summary -> Guided keeps Fixed Board Contract 0 px after push settles &
    // Review Settings sheet shows grab handle.
    await button('Review').tap();
    await page.getByRole('button', { name: /Scholar/ }).tap();
    await settleNav(page);
    await button('More options').tap();
    await page.locator('.mobile-sheet-review-settings .mobile-sheet-handle').waitFor();
    await button('Close').tap();
    await page.locator('.mobile-sheet-review-settings[open]').waitFor({ state: 'detached' });

    await button('Start review').tap();
    await settleNav(page);
    const boardA = await page.locator('.guided-board').boundingBox();
    assert.equal(boardA.x, 0, 'Guided board x is exact 0 after push settles');
    assert.equal(boardA.width, 390, 'Guided board fills viewport width');
    assert.equal(boardA.height, 390, 'Guided board is square');

    await button('Move list').tap();
    await page.locator('.mobile-sheet[open]').waitFor();
    await button('Close').tap();
    await page.locator('.mobile-sheet[open]').waitFor({ state: 'detached' });
    assert.deepEqual(
      await page.locator('.guided-board').boundingBox(),
      boardA,
      'Guided board stays fixed after animated sheet open/close',
    );

    // 7. Rapid tab/back taps leave zero stuck leaving panes or inert active pane
    await button('Back').tap();
    await button('Go back').tap();
    await button('More').tap();
    await button('Board & Gameplay').tap();
    await button('Go back').tap();
    await settleNav(page);
    const afterSpam = await page.evaluate(() => ({
      leaving: document.querySelectorAll('.oc-nav-pane.is-leaving').length,
      scrims: document.querySelectorAll('.oc-nav-scrim').length,
      activeInert: Boolean(document.querySelector('.oc-nav-pane[data-active="true"]')?.inert),
    }));
    assert.equal(afterSpam.leaving, 0, 'No orphaned leaving panes after rapid navigation');
    assert.equal(afterSpam.scrims, 0, 'No leftover scrims after rapid navigation');
    assert.equal(afterSpam.activeInert, false, 'Active pane is not inert after rapid navigation');

    // 8. Reduced-motion disables push animation
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: /Review & Coach/ }).tap();
    await page.waitForTimeout(20);
    assert.equal(
      await page.evaluate(() =>
        Boolean(document.querySelector('.oc-nav-pane.is-entering-push')),
      ),
      false,
      'prefers-reduced-motion disables push slide animation',
    );
    await page.getByRole('heading', { name: 'Review & Coach', exact: true }).waitFor();

    // 9. Root tab settle (.is-tab-entering on non-gliding tabs) + Puzzles soft arrival glide
    await button('Go back').tap();
    await settleNav(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await button('Review').tap();
    const sawTabEnter = await page
      .waitForFunction(() => Boolean(document.querySelector('.oc-nav-pane.is-tab-entering')), {
        timeout: 800,
      })
      .then(() => true)
      .catch(() => false);
    assert.equal(sawTabEnter, true, 'Switching to Review triggers subtle tab arrival class');
    await button('Puzzles').tap();
    await page.locator('.puzzle-path-trail-scroll').waitFor();
    await page.waitForFunction(
      () => !document.querySelector('.puzzle-path-trail-scroll[data-gliding="true"]'),
    );
    const settledPuzzleScroll = await page.evaluate(
      () => document.querySelector('.puzzle-path-trail-scroll')?.scrollTop ?? 0,
    );
    assert.ok(settledPuzzleScroll > 0, 'Puzzle Path glides down to the active tile on arrival');

    // Manual scroll up is preserved across Home -> Puzzles tab revisit
    await page.locator('.puzzle-path-trail-scroll').evaluate((el) => {
      el.scrollTop = 120;
      el.dispatchEvent(new Event('scroll'));
    });
    await button('Home').tap();
    await page.getByRole('heading', { name: 'OpenChess', exact: true }).waitFor();
    await button('Puzzles').tap();
    await page.waitForTimeout(120);
    const preservedPuzzleScroll = await page.evaluate(
      () => document.querySelector('.puzzle-path-trail-scroll')?.scrollTop ?? 0,
    );
    assert.ok(
      preservedPuzzleScroll <= 140,
      `Re-entering Puzzles preserves manual scroll spot (got ${preservedPuzzleScroll})`,
    );

    // Returning near active tile and revisiting triggers interruptible arrival glide
    await page.locator('.puzzle-path-trail-scroll').evaluate((el, top) => {
      el.scrollTop = top;
      el.dispatchEvent(new Event('scroll'));
    }, settledPuzzleScroll);
    await button('Home').tap();
    await page.getByRole('heading', { name: 'OpenChess', exact: true }).waitFor();
    await button('Puzzles').tap();
    const sawGlide = await page
      .waitForFunction(
        () => Boolean(document.querySelector('.puzzle-path-trail-scroll[data-gliding="true"]')),
        { timeout: 800 },
      )
      .then(() => true)
      .catch(() => false);
    assert.equal(sawGlide, true, 'Re-entering Puzzles near active tile runs arrival glide');
    await page.locator('.puzzle-path-trail-scroll').dispatchEvent('wheel');
    await page.waitForTimeout(30);
    assert.equal(
      await page.evaluate(() =>
        Boolean(document.querySelector('.puzzle-path-trail-scroll[data-gliding="true"]')),
      ),
      false,
      'User wheel input immediately cancels arrival glide',
    );

    // Reduced motion snaps straight to target without gliding
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.puzzle-path-trail-scroll').evaluate((el, top) => {
      el.scrollTop = top;
      el.dispatchEvent(new Event('scroll'));
    }, settledPuzzleScroll);
    await button('Home').tap();
    await page.getByRole('heading', { name: 'OpenChess', exact: true }).waitFor();
    await button('Puzzles').tap();
    await page.waitForTimeout(40);
    assert.equal(
      await page.evaluate(() =>
        Boolean(document.querySelector('.puzzle-path-trail-scroll[data-gliding="true"]')),
      ),
      false,
      'prefers-reduced-motion disables Puzzle Path arrival glide',
    );

    assert.deepEqual(errors, [], 'No page errors during mobile transitions');
  } finally {
    await context.close();
  }
}

module.exports = checkMobileTransitions;
