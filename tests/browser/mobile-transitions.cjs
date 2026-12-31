const assert = require('node:assert/strict');
const fs = require('node:fs');
const { attachPageErrorGuard } = require('./page-errors.cjs');
const { installWatchMocks } = require('./watch.cjs');

const out = '/tmp/openchess-qa/screenshots/transitions';

async function settleNav(page) {
  await page.waitForFunction(
    () =>
      !document.querySelector(
        '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-push, .oc-nav-pane.is-leaving-pop, .oc-nav-scrim',
      ),
  );
}

async function waitTwoFrames(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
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
  const guard = attachPageErrorGuard(page, { base });
  await installWatchMocks(page);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const activePuzzleScroll =
    '.oc-nav-pane[data-active="true"] .puzzle-path-trail-scroll';

  try {
    await page.goto(base);
    await page
      .getByRole('heading', { name: 'OpenChess', exact: true })
      .waitFor();
    await page.evaluate(() => document.fonts.ready);

    // 1. Capture DOM identity of the persistent 5-tab bar.
    await page.evaluate(() => {
      window.__ocTabBarNode = document.querySelector('.oc-mobile-tabbar');
    });

    // 2. Top-level 5-tab switches must NOT remount the tab bar and must NOT slide horizontally.
    // Capture Puzzle Path coach layout before mobile-guided.css ever loads (lazy-CSS order baseline).
    let puzzleCoachBeforeGuided = null;
    for (const tab of ['Puzzles', 'Train', 'Watch', 'More', 'Home']) {
      await button(tab).tap();
      await page
        .locator('.oc-mobile-tabbar button[aria-current="page"]', {
          hasText: tab,
        })
        .waitFor();
      await waitTwoFrames(page);
      if (tab === 'Puzzles') {
        await page
          .locator('.oc-nav-pane[data-active="true"] .puzzle-path-coach')
          .waitFor();
        puzzleCoachBeforeGuided = await page.evaluate(() => {
          const coach = document.querySelector(
            '.oc-nav-pane[data-active="true"] .puzzle-path-coach',
          );
          const trail = document.querySelector(
            '.oc-nav-pane[data-active="true"] .puzzle-path-trail-scroll',
          );
          const coachRect = coach?.getBoundingClientRect();
          const trailRect = trail?.getBoundingClientRect();
          return {
            position: coach ? getComputedStyle(coach).position : null,
            coachTop: coachRect ? Math.round(coachRect.top) : -1,
            coachHeight: coachRect ? Math.round(coachRect.height) : -1,
            trailHeight: trailRect ? Math.round(trailRect.height) : -1,
          };
        });
        assert.equal(
          puzzleCoachBeforeGuided.position,
          'absolute',
          'Puzzle Path coach overlays trail with position: absolute before Guided Review loads',
        );
        assert.ok(
          puzzleCoachBeforeGuided.trailHeight >= 500,
          `Expected full-height Puzzle Path trail before Guided Review, got ${puzzleCoachBeforeGuided.trailHeight}px`,
        );
      }
      const result = await page.evaluate(() => ({
        sameNode:
          document.querySelector('.oc-mobile-tabbar') === window.__ocTabBarNode,
        sliding: Boolean(
          document.querySelector(
            '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop',
          ),
        ),
        visible: !document.querySelector('.oc-mobile-tabbar')?.hidden,
      }));
      assert.equal(
        result.sameNode,
        true,
        `Tab ${tab} kept the exact same tab bar DOM node`,
      );
      assert.equal(
        result.sliding,
        false,
        `Tab ${tab} did not trigger horizontal slide`,
      );
      assert.equal(result.visible, true, `Tab ${tab} keeps 5-tab bar visible`);
    }

    // 3. Scroll Review (pushed from Home, which overflows at 390x844) and verify sticky frosted header toggles
    // data-scrolled="true" unconditionally.
    await page.getByRole('button', { name: /Game Review/ }).tap();
    await settleNav(page);
    await page.getByRole('heading', { name: 'Review', exact: true }).waitFor();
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
    assert.ok(
      scrolledOffset.top > 4,
      `Expected Review pane to scroll past 4px, got ${scrolledOffset.top}`,
    );
    assert.equal(
      scrolledOffset.attr,
      'true',
      'Scrolled pane sets data-scrolled="true"',
    );

    await button('Go back').tap();
    await settleNav(page);
    await button('More').tap();
    await page.getByRole('heading', { name: 'More', exact: true }).waitFor();
    await button('Home').tap();
    await page
      .getByRole('heading', { name: 'OpenChess', exact: true })
      .waitFor();

    // 4. Push transition triggers animation & hides tab bar on drill-down (e.g. Play -> Pass & Play),
    // then settles cleanly with transform === 'none' and Back pops smoothly.
    await page.locator('.mobile-home-play-cta').tap();
    await page.waitForFunction(
      () => Boolean(document.querySelector('.oc-nav-pane.is-entering-push')),
      undefined,
      { timeout: 1000 },
    );
    await settleNav(page);
    await page.getByRole('heading', { name: 'Play', exact: true }).waitFor();
    await page.getByRole('button', { name: /Pass & Play/ }).tap();
    await page.waitForFunction(
      () => Boolean(document.querySelector('.oc-nav-pane.is-entering-push')),
      undefined,
      { timeout: 1000 },
    );
    await settleNav(page);
    await button('Start Game').waitFor();
    const passState = await page.evaluate(() => {
      const pane = document.querySelector('.oc-nav-pane[data-active="true"]');
      const bar = document.querySelector('.oc-mobile-tabbar');
      const start = document.querySelector('.pass-start');
      return {
        transform: pane ? getComputedStyle(pane).transform : null,
        barHidden: Boolean(bar?.hidden),
        startBottom: start
          ? innerHeight - start.getBoundingClientRect().bottom
          : 999,
      };
    });
    assert.equal(
      passState.transform,
      'none',
      'Active pane clears transform after push settles',
    );
    assert.equal(
      passState.barHidden,
      true,
      'Drill-down hides persistent 5-tab bar',
    );
    assert.ok(
      passState.startBottom <= 24,
      `Start Game anchors at bottom safe area (got ${passState.startBottom}px)`,
    );
    await page.screenshot({
      path: `${out}/mobile-pass-setup-no-tabbar-390x844.png`,
    });

    // Back triggers pop animation and returns to Play, then Home with tab bar visible
    await button('Go back').tap();
    await page.waitForFunction(
      () => Boolean(document.querySelector('.oc-nav-pane.is-leaving-pop')),
      undefined,
      { timeout: 1000 },
    );
    await settleNav(page);
    await button('Go back').tap();
    await page.waitForFunction(
      () => Boolean(document.querySelector('.oc-nav-pane.is-leaving-pop')),
      undefined,
      { timeout: 1000 },
    );
    await settleNav(page);
    const homeAfterPop = await page.evaluate(() => ({
      visible: !document.querySelector('.oc-mobile-tabbar')?.hidden,
      inert: Boolean(
        document.querySelector('.oc-nav-pane[data-active="true"]')?.inert,
      ),
    }));
    assert.equal(homeAfterPop.visible, true, 'Tab bar returns on pop to Home');
    assert.equal(
      homeAfterPop.inert,
      false,
      'Home pane is interactive after pop settles',
    );

    // 5. Play Bots push + bottom sheet handle + animated open/close
    await page.getByRole('button', { name: /Play Bots/ }).tap();
    await settleNav(page);
    await button('Choose').tap();
    await page.locator('.play-options-sheet[open]').waitFor();
    await page.locator('.play-options-sheet .mobile-sheet-handle').waitFor();
    await button('Close match options').tap();
    await page
      .locator('.play-options-sheet[open]')
      .waitFor({ state: 'detached' });
    await button('Go back').tap();
    await settleNav(page);

    // 6. Home -> Review -> Summary -> Guided keeps Fixed Board Contract 0 px after push settles &
    // Review Settings sheet shows grab handle.
    await page.getByRole('button', { name: /Game Review/ }).tap();
    await settleNav(page);
    await page.getByRole('button', { name: /Scholar/ }).tap();
    await settleNav(page);
    await button('More options').tap();
    await page
      .locator('.mobile-sheet-review-settings .mobile-sheet-handle')
      .waitFor();
    await button('Close').tap();
    await page
      .locator('.mobile-sheet-review-settings[open]')
      .waitFor({ state: 'detached' });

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
    await button('Go back').tap();
    await button('More').tap();
    await button('Board & Gameplay').tap();
    await button('Go back').tap();
    await settleNav(page);
    const afterSpam = await page.evaluate(() => ({
      leaving: document.querySelectorAll('.oc-nav-pane.is-leaving').length,
      scrims: document.querySelectorAll('.oc-nav-scrim').length,
      activeInert: Boolean(
        document.querySelector('.oc-nav-pane[data-active="true"]')?.inert,
      ),
    }));
    assert.equal(
      afterSpam.leaving,
      0,
      'No orphaned leaving panes after rapid navigation',
    );
    assert.equal(
      afterSpam.scrims,
      0,
      'No leftover scrims after rapid navigation',
    );
    assert.equal(
      afterSpam.activeInert,
      false,
      'Active pane is not inert after rapid navigation',
    );

    // 7b. Lazy-CSS order regression: returning to Puzzle Path after Guided Review loaded
    // mobile-guided.css must preserve .puzzle-path-coach overlay layout/height, and
    // returning to Guided Review must preserve exact 0 px .guided-board geometry.
    await button('Puzzles').tap();
    await page
      .locator('.oc-nav-pane[data-active="true"] .puzzle-path-coach')
      .waitFor();
    await waitTwoFrames(page);
    const puzzleCoachAfterGuided = await page.evaluate(() => {
      const coach = document.querySelector(
        '.oc-nav-pane[data-active="true"] .puzzle-path-coach',
      );
      const trail = document.querySelector(
        '.oc-nav-pane[data-active="true"] .puzzle-path-trail-scroll',
      );
      const coachRect = coach?.getBoundingClientRect();
      const trailRect = trail?.getBoundingClientRect();
      return {
        position: coach ? getComputedStyle(coach).position : null,
        coachTop: coachRect ? Math.round(coachRect.top) : -1,
        coachHeight: coachRect ? Math.round(coachRect.height) : -1,
        trailHeight: trailRect ? Math.round(trailRect.height) : -1,
      };
    });
    assert.equal(
      puzzleCoachAfterGuided.position,
      'absolute',
      'Puzzle Path coach stays position: absolute after mobile-guided.css loads',
    );
    assert.ok(
      Math.abs(
        puzzleCoachAfterGuided.coachHeight -
          puzzleCoachBeforeGuided.coachHeight,
      ) <= 1,
      `Puzzle Path coach height preserved after mobile-guided.css loads (before=${puzzleCoachBeforeGuided.coachHeight}px, after=${puzzleCoachAfterGuided.coachHeight}px)`,
    );
    assert.ok(
      Math.abs(
        puzzleCoachAfterGuided.coachTop - puzzleCoachBeforeGuided.coachTop,
      ) <= 1,
      `Puzzle Path coach top preserved after mobile-guided.css loads (before=${puzzleCoachBeforeGuided.coachTop}px, after=${puzzleCoachAfterGuided.coachTop}px)`,
    );
    assert.ok(
      Math.abs(
        puzzleCoachAfterGuided.trailHeight -
          puzzleCoachBeforeGuided.trailHeight,
      ) <= 1,
      `Puzzle Path trail height preserved after mobile-guided.css loads (before=${puzzleCoachBeforeGuided.trailHeight}px, after=${puzzleCoachAfterGuided.trailHeight}px)`,
    );

    // Resume Guided Review from Home and re-verify exact 0 px .guided-board geometry
    await button('Home').tap();
    await page.getByRole('button', { name: /Continue Review/ }).tap();
    await page.locator('.guided-board').waitFor();
    await settleNav(page);
    assert.deepEqual(
      await page.locator('.guided-board').boundingBox(),
      boardA,
      'Guided board keeps exact 0 px geometry after Puzzles -> Guided round-trip',
    );
    await button('Back').tap();
    await settleNav(page);
    await button('Go back').tap();
    await settleNav(page);
    await button('More').tap();
    await page.getByRole('heading', { name: 'More', exact: true }).waitFor();

    // 8a. In-app data-motion="off" disables push/pop slides and dialog exit animation
    await button('Board & Gameplay').tap();
    await settleNav(page);
    const moveAnimSwitch = page.getByRole('switch', {
      name: 'Move animation',
      exact: true,
    });
    await moveAnimSwitch.tap();
    await page.locator('html[data-motion="off"]').waitFor();
    await button('Go back').tap();
    await page.getByRole('heading', { name: 'More', exact: true }).waitFor();
    assert.equal(
      await page.evaluate(() =>
        Boolean(document.querySelector('.oc-nav-pane.is-leaving-pop')),
      ),
      false,
      'data-motion="off" disables pop slide animation',
    );
    await page.getByRole('button', { name: /Review & Coach/ }).tap();
    await page
      .getByRole('heading', { name: 'Review & Coach', exact: true })
      .waitFor();
    assert.equal(
      await page.evaluate(() =>
        Boolean(document.querySelector('.oc-nav-pane.is-entering-push')),
      ),
      false,
      'data-motion="off" disables push slide animation',
    );
    await button('Go back').tap();
    await button('Home').tap();
    await page.getByRole('button', { name: /Play Bots/ }).tap();
    await button('Choose').tap();
    await page.locator('.play-options-sheet[open]').waitFor();
    const closedImmediately = await page.evaluate(() => {
      const dialog = document.querySelector('.play-options-sheet');
      const closeBtn = dialog?.querySelector(
        'button[aria-label="Close match options"]',
      );
      closeBtn?.click();
      return {
        foundCloseBtn: Boolean(closeBtn),
        closingAttr: dialog?.getAttribute('data-closing') ?? null,
      };
    });
    assert.equal(
      closedImmediately.foundCloseBtn,
      true,
      'Found Close match options button in Play Bots sheet',
    );
    await page
      .locator('.play-options-sheet[open]')
      .waitFor({ state: 'detached' });
    assert.equal(
      closedImmediately.closingAttr,
      null,
      'data-motion="off" closes dialogs immediately without data-closing animation phase',
    );
    await button('Go back').tap();
    await button('More').tap();
    await button('Board & Gameplay').tap();
    await moveAnimSwitch.tap();
    await page.locator('html[data-motion="on"]').waitFor();
    await button('Go back').tap();
    await settleNav(page);

    // 8b. Reduced-motion disables push animation
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: /Review & Coach/ }).tap();
    await page
      .getByRole('heading', { name: 'Review & Coach', exact: true })
      .waitFor();
    assert.equal(
      await page.evaluate(() =>
        Boolean(document.querySelector('.oc-nav-pane.is-entering-push')),
      ),
      false,
      'prefers-reduced-motion disables push slide animation',
    );

    // 9. Root tab settle (.is-tab-entering on non-gliding tabs) + Puzzles soft arrival glide
    await button('Go back').tap();
    await settleNav(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => {
      window.__sawTabEnter = Boolean(
        document.querySelector('.oc-nav-pane.is-tab-entering'),
      );
      window.__tabEnterObserver = new MutationObserver(() => {
        if (document.querySelector('.oc-nav-pane.is-tab-entering')) {
          window.__sawTabEnter = true;
        }
      });
      window.__tabEnterObserver.observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['class'],
      });
    });
    await button('Train').tap();
    await page.waitForFunction(() => window.__sawTabEnter === true, undefined, {
      timeout: 3000,
    });
    await page.evaluate(() => {
      window.__tabEnterObserver?.disconnect();
      delete window.__tabEnterObserver;
      delete window.__sawTabEnter;
    });

    const armGlideObserver = () =>
      page.evaluate((sel) => {
        const el = document.querySelector(sel);
        window.__sawPuzzleGlide = Boolean(el && el.dataset.gliding === 'true');
        window.__glideObserver?.disconnect();
        window.__glideObserver = new MutationObserver(() => {
          const active = document.querySelector(sel);
          if (active && active.dataset.gliding === 'true') {
            window.__sawPuzzleGlide = true;
          }
        });
        window.__glideObserver.observe(document.body, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['data-gliding', 'data-active'],
        });
      }, activePuzzleScroll);

    const stopGlideObserver = () =>
      page.evaluate(() => {
        const saw = Boolean(window.__sawPuzzleGlide);
        window.__glideObserver?.disconnect();
        delete window.__glideObserver;
        delete window.__sawPuzzleGlide;
        return saw;
      });

    await armGlideObserver();
    await button('Puzzles').tap();
    await page.locator(activePuzzleScroll).waitFor();
    await page.waitForFunction(
      () => window.__sawPuzzleGlide === true,
      undefined,
      {
        timeout: 4000,
      },
    );
    assert.equal(
      await stopGlideObserver(),
      true,
      'Puzzle Path starts arrival glide on first visit',
    );
    await page.waitForFunction(
      (sel) => !document.querySelector(`${sel}[data-gliding="true"]`),
      activePuzzleScroll,
      { timeout: 3000 },
    );
    const settledPuzzleScroll = await page.evaluate(
      (sel) => document.querySelector(sel)?.scrollTop ?? 0,
      activePuzzleScroll,
    );
    assert.ok(
      settledPuzzleScroll > 0,
      'Puzzle Path glides down to the active tile on arrival',
    );

    // Manual scroll up is preserved across Home -> Puzzles tab revisit
    await page.locator(activePuzzleScroll).evaluate((el) => {
      el.scrollTop = 120;
      el.dispatchEvent(new Event('scroll'));
    });
    await button('Home').tap();
    await page
      .getByRole('heading', { name: 'OpenChess', exact: true })
      .waitFor();
    await button('Puzzles').tap();
    await page.locator(activePuzzleScroll).waitFor();
    await waitTwoFrames(page);
    const preservedPuzzleScroll = await page.evaluate(
      (sel) => document.querySelector(sel)?.scrollTop ?? 0,
      activePuzzleScroll,
    );
    assert.ok(
      preservedPuzzleScroll <= 140,
      `Re-entering Puzzles preserves manual scroll spot (got ${preservedPuzzleScroll})`,
    );

    // Returning near active tile and revisiting triggers interruptible arrival glide
    await page.locator(activePuzzleScroll).evaluate((el, top) => {
      el.scrollTop = top;
      el.dispatchEvent(new Event('scroll'));
    }, settledPuzzleScroll);
    await button('Home').tap();
    await page
      .getByRole('heading', { name: 'OpenChess', exact: true })
      .waitFor();
    await armGlideObserver();
    await button('Puzzles').tap();
    await page.waitForFunction(
      () => window.__sawPuzzleGlide === true,
      undefined,
      {
        timeout: 4000,
      },
    );
    assert.equal(
      await stopGlideObserver(),
      true,
      'Re-entering Puzzles near active tile runs arrival glide',
    );
    await page.locator(activePuzzleScroll).dispatchEvent('wheel');
    await page.waitForFunction(
      (sel) => !document.querySelector(`${sel}[data-gliding="true"]`),
      activePuzzleScroll,
    );

    // Reduced motion snaps straight to active tile target without gliding
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const nearTarget = Math.max(0, settledPuzzleScroll - 30);
    await page.locator(activePuzzleScroll).evaluate((el, top) => {
      el.scrollTop = top;
      el.dispatchEvent(new Event('scroll'));
    }, nearTarget);
    await button('Home').tap();
    await page
      .getByRole('heading', { name: 'OpenChess', exact: true })
      .waitFor();
    await button('Puzzles').tap();
    await page.locator(activePuzzleScroll).waitFor();
    await waitTwoFrames(page);
    const reducedPuzzleState = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      return {
        gliding: el?.dataset.gliding === 'true',
        scrollTop: el?.scrollTop ?? -1,
      };
    }, activePuzzleScroll);
    assert.equal(
      reducedPuzzleState.gliding,
      false,
      'prefers-reduced-motion disables Puzzle Path arrival glide',
    );
    assert.ok(
      Math.abs(reducedPuzzleState.scrollTop - settledPuzzleScroll) <= 4,
      `prefers-reduced-motion snaps scrollTop to target ${settledPuzzleScroll} (got ${reducedPuzzleState.scrollTop})`,
    );

    // 7. Native bottom-sheet swipe-to-dismiss + interactive left-edge swipe-back
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await button('Home').tap();
    await page
      .getByRole('heading', { name: 'OpenChess', exact: true })
      .waitFor();
    await page.locator('.mobile-home-play-cta').tap();
    await settleNav(page);
    await page.getByRole('heading', { name: 'Play', exact: true }).waitFor();

    // Open Play Bots options bottom sheet and test grabber snap-back then swipe-dismiss
    await page.getByRole('button', { name: /Play Bots/ }).tap();
    await settleNav(page);
    await page
      .getByRole('heading', { name: 'Play Bots', exact: true })
      .waitFor();
    await button('Choose').tap();
    const sheet = page.locator('.play-options-sheet[open]');
    await sheet.waitFor();

    // Short drag (30px) snaps back and keeps the sheet open
    await page.evaluate(() => {
      const handle = document.querySelector(
        '.play-options-sheet[open] .mobile-sheet-handle',
      );
      const dialog = document.querySelector('.play-options-sheet[open]');
      if (!handle || !dialog) throw new Error('missing sheet handle');
      const rect = handle.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      handle.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          pointerId: 11,
          clientX: x,
          clientY: y,
          button: 0,
          isPrimary: true,
        }),
      );
      dialog.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          pointerId: 11,
          clientX: x,
          clientY: y + 30,
          button: 0,
          isPrimary: true,
        }),
      );
      dialog.dispatchEvent(
        new PointerEvent('pointerup', {
          bubbles: true,
          pointerId: 11,
          clientX: x,
          clientY: y + 30,
          button: 0,
          isPrimary: true,
        }),
      );
    });
    await page.waitForFunction(() => {
      const dialog = document.querySelector('.play-options-sheet[open]');
      return Boolean(
        dialog && !dialog.dataset.snapping && !dialog.dataset.dragging,
      );
    });
    assert.equal(
      await page.locator('.play-options-sheet[open]').count(),
      1,
      'short drag below threshold snaps back and keeps sheet open',
    );

    // Long drag (165px) dismisses the bottom sheet
    await page.evaluate(() => {
      const handle = document.querySelector(
        '.play-options-sheet[open] .mobile-sheet-handle',
      );
      const dialog = document.querySelector('.play-options-sheet[open]');
      if (!handle || !dialog) throw new Error('missing sheet handle');
      const rect = handle.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      handle.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          pointerId: 12,
          clientX: x,
          clientY: y,
          button: 0,
          isPrimary: true,
        }),
      );
      dialog.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          pointerId: 12,
          clientX: x,
          clientY: y + 165,
          button: 0,
          isPrimary: true,
        }),
      );
      dialog.dispatchEvent(
        new PointerEvent('pointerup', {
          bubbles: true,
          pointerId: 12,
          clientX: x,
          clientY: y + 165,
          button: 0,
          isPrimary: true,
        }),
      );
    });
    await page.waitForFunction(
      () => !document.querySelector('.play-options-sheet[open]'),
    );

    // Interactive left-edge swipe-back on non-board pushed screen (Play Bots -> Play)
    await page.evaluate(() => {
      const pane = document.querySelector(
        '.oc-nav-pane.is-pushed[data-active="true"]',
      );
      if (!pane) throw new Error('missing pushed pane');
      pane.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          pointerId: 21,
          clientX: 12,
          clientY: 320,
          button: 0,
          isPrimary: true,
        }),
      );
      pane.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          pointerId: 21,
          clientX: 40,
          clientY: 322,
          button: 0,
          isPrimary: true,
        }),
      );
      pane.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          pointerId: 21,
          clientX: 210,
          clientY: 324,
          button: 0,
          isPrimary: true,
        }),
      );
      pane.dispatchEvent(
        new PointerEvent('pointerup', {
          bubbles: true,
          pointerId: 21,
          clientX: 210,
          clientY: 324,
          button: 0,
          isPrimary: true,
        }),
      );
    });
    await page.getByRole('heading', { name: 'Play', exact: true }).waitFor();
    await settleNav(page);

    guard.assertClean('mobile transitions page, console, and network errors');
  } finally {
    await context.close();
  }
}

module.exports = checkMobileTransitions;
