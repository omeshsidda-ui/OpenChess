const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { assertUiHygiene } = require('./ui-hygiene.cjs');

const out = '/tmp/openchess-qa/screenshots/puzzles';
const pack = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, '../../apps/web/src/features/puzzles/puzzles.json'),
    'utf8',
  ),
);

async function loadChessCtor() {
  const mod =
    await import('../../apps/web/node_modules/chess.js/dist/esm/chess.js');
  return mod.Chess;
}

function squareSelector(sq) {
  return `.review-board .square[aria-label="${sq}"], .review-board .square[aria-label^="${sq} "]`;
}

async function playBoardUci(page, uci, mobile = false) {
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promo = uci[4];
  const fromLoc = page.locator(squareSelector(from));
  const toLoc = page.locator(squareSelector(to));
  if (mobile) {
    await fromLoc.tap();
    await toLoc.tap();
  } else {
    await fromLoc.click();
    await toLoc.click();
  }
  if (promo) {
    const names = { q: 'queen', r: 'rook', b: 'bishop', n: 'knight' };
    const promoBtn = page.getByRole('button', {
      name: `Promote to ${names[promo]}`,
    });
    if (mobile) await promoBtn.tap();
    else await promoBtn.click();
  }
}

function findWrongNonMateMove(Chess, puzzle) {
  const board = new Chess(puzzle.fen);
  const setup = puzzle.moves[0];
  board.move({
    from: setup.slice(0, 2),
    to: setup.slice(2, 4),
    promotion: setup[4] || undefined,
  });
  const legal = board.moves({ verbose: true });
  for (const m of legal) {
    if (m.promotion) continue;
    const uci = m.from + m.to;
    if (uci === puzzle.moves[1]) continue;
    const probe = new Chess(board.fen());
    probe.move(m);
    if (probe.isCheckmate()) continue;
    return uci;
  }
  return null;
}

async function solveActivePuzzle(page, mobile = false) {
  const puzzleId = await page
    .locator('[data-puzzle-id]')
    .first()
    .getAttribute('data-puzzle-id');
  assert.ok(puzzleId, 'active puzzle id is present');
  const puzzle = pack.find((p) => p.id === puzzleId);
  assert.ok(puzzle, `puzzle ${puzzleId} exists in CC0 pack`);

  for (let i = 1; i < puzzle.moves.length; i += 2) {
    await page.waitForFunction(
      () =>
        document
          .querySelector('[data-puzzle-id]')
          ?.getAttribute('data-status') === 'playing',
    );
    await playBoardUci(page, puzzle.moves[i], mobile);
    if (i + 2 < puzzle.moves.length) {
      await page.waitForFunction((expectedSteps) => {
        const host = document.querySelector('[data-puzzle-id]');
        return (
          Number(host?.getAttribute('data-step-count') ?? '0') >=
            expectedSteps && host?.getAttribute('data-status') === 'playing'
        );
      }, i + 2);
    }
  }
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-puzzle-id]')
        ?.getAttribute('data-status') === 'solved',
  );
}

async function toggleMobileTheme(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.dataset.theme = t;
    localStorage.setItem('openchess-theme', t);
  }, theme);
  await page
    .locator('[data-puzzle-id], .puzzle-path-root, .puzzle-browse-root')
    .first()
    .evaluate((el, t) => {
      el.classList.remove('dark', 'light');
      el.classList.add(t);
      const hub = el.closest('.mobile-puzzle-hub');
      if (hub) {
        hub.classList.remove('dark', 'light');
        hub.classList.add(t);
      }
    }, theme);
}

async function checkPuzzlesDesktop(browser, base) {
  fs.mkdirSync(out, { recursive: true });
  const Chess = await loadChessCtor();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });
  try {
    const page = await context.newPage();
    const errors = [];
    const puzzleRequests = [];
    page.on('pageerror', (err) => errors.push(err.message));
    context.on('request', (req) => {
      if (req.url().includes('puzzles')) puzzleRequests.push(req.url());
    });

    await page.goto(base);
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);

    // Home does NOT eagerly download the puzzle pack chunk
    assert.deepEqual(puzzleRequests, [], 'Home does not load puzzle pack');

    // Capture Home dark & light
    await page.screenshot({ path: `${out}/desktop-home-dark-1280x720.png` });
    await page.locator('.theme-btn').click();
    await page.screenshot({ path: `${out}/desktop-home-light-1280x720.png` });
    await page.locator('.theme-btn').click();

    // Open Puzzles via sidebar -> lands on Puzzle Path
    await page.getByRole('button', { name: 'Puzzles', exact: true }).click();
    await page.locator('.puzzle-path-desktop').waitFor();
    await page.getByText('Ready to sharpen your tactics?').waitFor();
    await page.locator('.puzzle-stone.current .puzzle-stone-knight').waitFor();
    await page.waitForFunction(
      () => document.querySelectorAll('.puzzle-stone').length === 20,
    );
    assert.ok(puzzleRequests.length > 0, 'Puzzles lazy-loads puzzle pack');
    await assertUiHygiene(page, {
      label: 'desktop puzzle path',
      mobile: false,
    });

    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollHeight === innerHeight &&
          document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
      ),
      'desktop Puzzle Path fits 1280x720 without scroll',
    );

    // Capture Puzzle Path dark & light
    await page.screenshot({
      path: `${out}/desktop-puzzle-path-dark-1280x720.png`,
    });
    await page.locator('.theme-btn').click();
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      'light',
    );
    await page.screenshot({
      path: `${out}/desktop-puzzle-path-light-1280x720.png`,
    });
    await page.locator('.theme-btn').click();

    // Verify locked next-tier preview tiles do not alter .puzzle-stone count
    assert.equal(
      await page.locator('.puzzle-next-stone').count(),
      12,
      '12 next-tier preview tiles rendered',
    );

    // Scroll to top -> verify floating return button appears and returns to Knight tile
    await page.locator('.puzzle-path-trail-scroll').evaluate((el) => {
      el.scrollTop = 0;
      el.dispatchEvent(new Event('scroll'));
    });
    await page
      .getByRole('button', { name: 'Scroll to current level', exact: true })
      .waitFor();
    await page
      .getByRole('button', { name: 'Scroll to current level', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Scroll to current level', exact: true })
      .waitFor({ state: 'hidden' });

    // Verify 8-Tier Roadmap modal opens from Desktop sidebar and shows all 8 tiers
    await page
      .getByRole('button', { name: 'View All 8 Tiers', exact: true })
      .click();
    await page
      .getByRole('heading', { name: 'Puzzle Tiers', exact: true })
      .waitFor();
    assert.equal(
      await page.locator('[data-tier-row]').count(),
      8,
      'desktop tier roadmap lists all 8 tiers',
    );
    await page
      .getByRole('button', { name: 'Close tier roadmap', exact: true })
      .click();
    await page
      .getByRole('heading', { name: 'Puzzle Tiers', exact: true })
      .waitFor({ state: 'hidden' });

    // Open bottom-left Browse -> in-place Quick Mode Drawer (≡ morphs to ✕)
    await page.getByRole('button', { name: 'Browse', exact: true }).click();
    await page.locator('.puzzle-path-drawer').waitFor();
    await page.getByRole('button', { name: 'Close', exact: true }).waitFor();
    await page.getByRole('button', { name: /Daily Puzzle/ }).waitFor();
    await page.getByRole('button', { name: /Healthy Mix/ }).waitFor();
    await page.getByRole('button', { name: /Puzzle Streak/ }).waitFor();
    await page.getByRole('button', { name: /Puzzle Storm/ }).waitFor();
    await page.getByRole('button', { name: /Puzzle Themes/ }).waitFor();
    await page.getByRole('button', { name: /Puzzle History/ }).waitFor();

    // Capture Quick Mode Drawer dark & light
    await page.screenshot({
      path: `${out}/desktop-puzzle-drawer-dark-1280x720.png`,
    });
    await page.locator('.theme-btn').click();
    await page.screenshot({
      path: `${out}/desktop-puzzle-drawer-light-1280x720.png`,
    });
    await page.locator('.theme-btn').click();

    // Launch Puzzle Storm from drawer and capture dark & light
    await page.getByRole('button', { name: /Puzzle Storm/ }).click();
    await page.getByTestId('storm-clock').waitFor();
    await page.waitForFunction(
      () =>
        document
          .querySelector('[data-puzzle-id]')
          ?.getAttribute('data-status') === 'playing',
    );
    await page.screenshot({
      path: `${out}/desktop-puzzle-storm-dark-1280x720.png`,
    });
    await page.locator('.theme-btn').click();
    await page.screenshot({
      path: `${out}/desktop-puzzle-storm-light-1280x720.png`,
    });
    await page.locator('.theme-btn').click();
    await page.getByRole('button', { name: 'End Storm', exact: true }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'End Storm', exact: true })
      .click();
    await page.locator('.puzzle-browse-desktop').waitFor();
    await page.locator('.puzzle-mini-board .piece').first().waitFor();
    await page.screenshot({
      path: `${out}/desktop-puzzle-browse-dark-1280x720.png`,
    });

    // Return to Path and tap Solve Puzzles
    await page
      .getByRole('button', { name: /Path/, exact: false })
      .first()
      .click();
    await page.locator('.puzzle-path-desktop').waitFor();
    await page
      .getByRole('button', { name: 'Solve Puzzles', exact: true })
      .click();
    await page.locator('[data-puzzle-id]').first().waitFor();
    await page.waitForFunction(
      () =>
        document
          .querySelector('[data-puzzle-id]')
          ?.getAttribute('data-status') === 'playing',
    );

    // Decluttered solving assertions: no Setup: chips, no Explore button during active solving
    assert.equal(
      await page.getByText(/^Setup:/).count(),
      0,
      'Setup chip hidden during active solving',
    );
    assert.equal(
      await page
        .getByRole('button', { name: 'Explore Position', exact: true })
        .count(),
      0,
      'Explore Position hidden until solved',
    );
    await page.getByText(/to move — Find the winning tactic/).waitFor();

    const board = page.locator('.chessboard');
    const frame = await board.boundingBox();
    assert.ok(frame, 'desktop puzzle board rendered');
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollHeight === innerHeight &&
          document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
      ),
      'desktop solving screen fits 1280x720 without scroll',
    );

    // Find a puzzle with a non-mate wrong move
    let puzzleId = await page
      .locator('[data-puzzle-id]')
      .first()
      .getAttribute('data-puzzle-id');
    let puzzle = pack.find((p) => p.id === puzzleId);
    let wrongMove = findWrongNonMateMove(Chess, puzzle);
    if (!wrongMove) {
      await page.getByRole('button', { name: 'Next Puzzle' }).click();
      await page.waitForFunction(
        () =>
          document
            .querySelector('[data-puzzle-id]')
            ?.getAttribute('data-status') === 'playing',
      );
      puzzleId = await page
        .locator('[data-puzzle-id]')
        .first()
        .getAttribute('data-puzzle-id');
      puzzle = pack.find((p) => p.id === puzzleId);
      wrongMove = findWrongNonMateMove(Chess, puzzle);
    }
    assert.ok(wrongMove, 'found legal non-mate wrong move');

    // Hint highlights piece square and keeps board fixed
    await page.getByRole('button', { name: 'Hint', exact: true }).click();
    const expectedFrom = puzzle.moves[1].slice(0, 2);
    await page
      .locator(squareSelector(expectedFrom))
      .locator('.teaching-mark[data-role="focus"]')
      .waitFor();
    assert.deepEqual(
      await board.boundingBox(),
      frame,
      'Hint keeps board fixed',
    );

    // Wrong move -> rating drop -> Retry
    await playBoardUci(page, wrongMove, false);
    await page.locator('.puzzle-feedback[data-status="wrong"]').waitFor();
    assert.ok(
      Number(
        await page
          .getByTestId('puzzle-rating')
          .innerText()
          .then((s) => s.match(/^\d+/)?.[0]),
      ) < 1200,
      'rating decreases on first wrong move',
    );
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await page.locator('.puzzle-feedback[data-status="playing"]').waitFor();
    assert.deepEqual(
      await board.boundingBox(),
      frame,
      'Retry keeps board fixed',
    );

    // Solve puzzle -> points & solved feedback + Explore Position revealed
    await solveActivePuzzle(page, false);
    await page.getByText(/Puzzle solved!/).waitFor();
    assert.ok(
      Number(
        await page
          .getByTestId('puzzle-points')
          .innerText()
          .then((s) => s.match(/^\d+/)?.[0]),
      ) > 0,
      'Puzzle Points awarded after solving',
    );
    await page
      .getByRole('button', { name: 'Explore Position', exact: true })
      .waitFor();
    assert.deepEqual(
      await board.boundingBox(),
      frame,
      'Solve keeps board fixed',
    );

    // Capture Solving Screen dark & light
    await page.screenshot({ path: `${out}/desktop-puzzles-dark-1280x720.png` });
    await page.locator('.theme-btn').click();
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      'light',
    );
    await page.screenshot({
      path: `${out}/desktop-puzzles-light-1280x720.png`,
    });
    await page.locator('.theme-btn').click();

    // Browse -> Puzzle Themes -> Mate -> Solution -> Explore Position
    await page
      .getByRole('button', { name: 'Browse puzzle modes', exact: true })
      .click();
    await page.getByRole('button', { name: /Puzzle Themes/ }).click();
    await page.getByRole('button', { name: /^Mate/ }).click();
    await page.waitForFunction(
      () =>
        document
          .querySelector('[data-puzzle-id]')
          ?.getAttribute('data-status') === 'playing',
    );
    await page.getByRole('button', { name: 'Solution', exact: true }).click();
    await page.locator('.puzzle-feedback[data-status="solution"]').waitFor();
    await page
      .getByRole('button', { name: 'Explore Position', exact: true })
      .click();
    await page.getByText('Explore position').first().waitFor();

    assert.deepEqual(errors, [], 'desktop puzzles page errors');
  } finally {
    await context.close();
  }
}

async function checkPuzzlesMobile(browser, base) {
  fs.mkdirSync(out, { recursive: true });
  const Chess = await loadChessCtor();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    const errors = [];
    const puzzleRequests = [];
    page.on('pageerror', (err) => errors.push(err.message));
    context.on('request', (req) => {
      if (req.url().includes('puzzles')) puzzleRequests.push(req.url());
    });

    await page.goto(base);
    await page
      .getByRole('heading', { name: 'OpenChess', exact: true })
      .waitFor();
    await page.evaluate(() => document.fonts.ready);

    // Home does NOT eagerly load puzzles
    assert.deepEqual(
      puzzleRequests,
      [],
      'Mobile Home does not load puzzle pack',
    );

    const homeNavStyle = await page.evaluate(() => {
      const footer = document.querySelector('.library-footer');
      const btn = document.querySelector('.library-footer nav button');
      const fs = footer ? getComputedStyle(footer) : null;
      const bs = btn ? getComputedStyle(btn) : null;
      return {
        footerBorderTop: fs?.borderTopWidth,
        btnBorder: bs?.borderTopWidth,
        btnBg: bs?.backgroundColor,
      };
    });
    assert.equal(homeNavStyle.footerBorderTop, '0px');
    assert.equal(homeNavStyle.btnBorder, '0px');
    assert.equal(homeNavStyle.btnBg, 'rgba(0, 0, 0, 0)');

    // Capture Mobile Home dark & light
    await page.screenshot({ path: `${out}/mobile-home-dark-390x844.png` });
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'light';
      localStorage.setItem('openchess-theme', 'light');
    });
    await page.locator('.library').evaluate((el) => {
      el.classList.remove('dark');
      el.classList.add('light');
    });
    await page.screenshot({ path: `${out}/mobile-home-light-390x844.png` });
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'dark';
      localStorage.setItem('openchess-theme', 'dark');
    });
    await page.locator('.library').evaluate((el) => {
      el.classList.remove('light');
      el.classList.add('dark');
    });

    // Tap bottom Puzzles tab -> Puzzle Path landing
    await page.getByRole('button', { name: 'Puzzles', exact: true }).tap();
    await page.locator('.mobile-puzzle-hub .puzzle-path-mobile').waitFor();
    await page.getByText('Ready to sharpen your tactics?').waitFor();
    await page.locator('.puzzle-stone.current .puzzle-stone-knight').waitFor();
    assert.ok(
      puzzleRequests.length > 0,
      'Mobile Puzzles lazy-loads puzzle pack',
    );

    // Verify persistent mobile bottom nav matches Home cleanly (zero button borders/boxes or extra footer border)
    const puzzleNavStyle = await page.evaluate(() => {
      const footer = document.querySelector('.oc-mobile-tabbar.library-footer');
      const btn = document.querySelector(
        '.oc-mobile-tabbar.library-footer nav button',
      );
      const fs = footer ? getComputedStyle(footer) : null;
      const bs = btn ? getComputedStyle(btn) : null;
      return {
        footerBorderTop: fs?.borderTopWidth,
        btnBorder: bs?.borderTopWidth,
        btnBg: bs?.backgroundColor,
      };
    });
    assert.deepEqual(
      puzzleNavStyle,
      homeNavStyle,
      'Mobile Puzzle Path bottom nav matches Home',
    );

    // Capture Mobile Puzzle Path dark & light (trail bottom)
    await page.waitForFunction(
      () => document.querySelectorAll('.puzzle-stone').length === 20,
    );
    await page.waitForFunction(
      () =>
        !document.querySelector(
          '.puzzle-path-trail-scroll[data-gliding="true"]',
        ),
    );
    assert.equal(
      await page.locator('.puzzle-next-stone').count(),
      12,
      'mobile 12 next-tier preview tiles',
    );
    await page.screenshot({
      path: `${out}/mobile-puzzle-path-dark-390x844.png`,
    });
    await toggleMobileTheme(page, 'light');
    await page.screenshot({
      path: `${out}/mobile-puzzle-path-light-390x844.png`,
    });
    await toggleMobileTheme(page, 'dark');

    // Verify seamless woodland overscroll backdrop (no grey void), zero scrollable dead zone below Tile 1, and Wood Lv 2 XP badge
    const pathVisualState = await page.evaluate(() => {
      const stage = document.querySelector('.puzzle-path-stage');
      const scroller = document.querySelector('.puzzle-path-trail-scroll');
      const xpBadge = document.querySelector(
        '.puzzle-xp-scrim .puzzle-tier-badge',
      );
      const tabbar = document.querySelector('.oc-mobile-tabbar');
      const maxScroll = scroller
        ? Math.max(0, scroller.scrollHeight - scroller.clientHeight)
        : 0;
      return {
        stageBg: stage ? getComputedStyle(stage).backgroundColor : null,
        scrollerBg: scroller
          ? getComputedStyle(scroller).backgroundColor
          : null,
        remainingBelowTile1: scroller ? maxScroll - scroller.scrollTop : 999,
        xpBadgeWood: xpBadge?.classList.contains('tier-wood') ?? false,
        xpBadgeText: xpBadge?.textContent?.trim() ?? '',
        tabPuzzleView: tabbar?.getAttribute('data-puzzle-view') ?? null,
      };
    });
    assert.notEqual(
      pathVisualState.stageBg,
      'rgb(48, 47, 44)',
      'Puzzle Path stage never falls back to flat dark grey surface',
    );
    assert.equal(
      pathVisualState.scrollerBg,
      pathVisualState.stageBg,
      'Puzzle Path scroller matches woodland green backdrop for iOS rubber-band overscroll',
    );
    assert.ok(
      pathVisualState.remainingBelowTile1 <= 16,
      `No empty scrollable plain green void below Tile 1 (got ${pathVisualState.remainingBelowTile1}px)`,
    );
    assert.equal(
      pathVisualState.xpBadgeWood,
      true,
      'XP bar right badge shows current Wood tier for level 1 -> 2',
    );
    assert.equal(
      pathVisualState.xpBadgeText,
      '2',
      'XP bar right badge shows next level 2 at Wood level 1',
    );
    assert.equal(
      pathVisualState.tabPuzzleView,
      'path',
      'Tab bar marks active puzzle subview as path',
    );

    // Tap header tier badge -> opens 8-Tier Roadmap bottom sheet with all 8 tiers + Prestige card
    await page
      .getByRole('button', { name: /View tier roadmap/ })
      .first()
      .tap();
    await page
      .getByRole('heading', { name: 'Puzzle Tiers', exact: true })
      .waitFor();
    assert.equal(
      await page.locator('[data-tier-row]').count(),
      8,
      'mobile tier roadmap lists all 8 puzzle tiers',
    );
    assert.equal(
      await page
        .locator('[data-tier-row="wood"]')
        .getAttribute('data-tier-state'),
      'current',
      'Wood tier marked current on initial roadmap',
    );
    await page.getByTestId('prestige-roadmap-card').waitFor();
    await page
      .getByRole('button', { name: 'Close tier roadmap', exact: true })
      .tap();
    await page
      .getByRole('heading', { name: 'Puzzle Tiers', exact: true })
      .waitFor({ state: 'hidden' });

    // Tap interactive cozy cottage scenery hotspot -> triggers tap reaction without breaking stone taps
    const cabinHotspot = page.locator('[data-scenery-prop="cabin"]');
    await cabinHotspot.waitFor();
    await cabinHotspot.tap();
    assert.equal(
      await cabinHotspot.getAttribute('data-reacting'),
      'true',
      'tapping cabin scenery activates tap reaction state',
    );

    // Scroll up to next-tier cloud horizon -> verify coach hides & ↓ button appears
    await page.locator('.puzzle-path-trail-scroll').evaluate((el) => {
      el.scrollTop = 180;
      el.dispatchEvent(new Event('scroll'));
    });
    const returnBtn = page.getByRole('button', {
      name: 'Scroll to current level',
      exact: true,
    });
    await returnBtn.waitFor();
    assert.equal(
      await returnBtn.getAttribute('data-direction'),
      'down',
      'Scrolled above active tile shows down return arrow',
    );
    await page.waitForFunction(
      () =>
        document
          .querySelector('.puzzle-path-mobile .puzzle-path-coach')
          ?.getAttribute('aria-hidden') === 'true' &&
        document
          .querySelector('.puzzle-path-mobile')
          ?.getAttribute('data-zone') === 'sky',
    );
    await page.screenshot({
      path: `${out}/mobile-puzzle-path-clouds-dark-390x844.png`,
    });
    await toggleMobileTheme(page, 'light');
    await page.screenshot({
      path: `${out}/mobile-puzzle-path-clouds-light-390x844.png`,
    });
    await toggleMobileTheme(page, 'dark');

    // Tap quick-scroll button to return to active Knight tile & restore coach + meadow zone
    await returnBtn.tap();
    await returnBtn.waitFor({ state: 'hidden' });
    await page.waitForFunction(
      () =>
        !document
          .querySelector('.puzzle-path-mobile .puzzle-path-coach')
          ?.hasAttribute('aria-hidden') &&
        document
          .querySelector('.puzzle-path-mobile')
          ?.getAttribute('data-zone') === 'meadow',
    );

    // Tap bottom-left Browse (≡) -> in-place Quick Mode Drawer (≡ morphs to ✕)
    await page.getByRole('button', { name: 'Browse', exact: true }).tap();
    await page.locator('.puzzle-path-drawer').waitFor();
    await page.getByRole('button', { name: 'Close', exact: true }).waitFor();
    await page.getByRole('button', { name: /Daily Puzzle/ }).waitFor();
    await page.getByRole('button', { name: /Healthy Mix/ }).waitFor();
    await page.getByRole('button', { name: /Puzzle Streak/ }).waitFor();
    await page.getByRole('button', { name: /Puzzle Storm/ }).waitFor();
    await page.getByRole('button', { name: /Puzzle Themes/ }).waitFor();
    await page.getByRole('button', { name: /Puzzle History/ }).waitFor();
    await page.screenshot({
      path: `${out}/mobile-puzzle-drawer-dark-390x844.png`,
    });
    await toggleMobileTheme(page, 'light');
    await page.screenshot({
      path: `${out}/mobile-puzzle-drawer-light-390x844.png`,
    });
    await toggleMobileTheme(page, 'dark');

    // Launch Puzzle Storm on Mobile from drawer -> capture dark & light -> check fixed board
    await page.getByRole('button', { name: /Puzzle Storm/ }).tap();
    await page.locator('.mobile-puzzles').waitFor();
    await page.getByTestId('storm-clock').waitFor();
    await page.goBack();
    await page.locator('.puzzle-path-mobile').waitFor();
    await page.goForward();
    await page.getByTestId('storm-clock').waitFor();
    await page.waitForFunction(
      () =>
        document
          .querySelector('.mobile-puzzles')
          ?.getAttribute('data-status') === 'playing',
    );
    await page.screenshot({
      path: `${out}/mobile-puzzle-storm-dark-390x844.png`,
    });
    await toggleMobileTheme(page, 'light');
    await page.screenshot({
      path: `${out}/mobile-puzzle-storm-light-390x844.png`,
    });
    await toggleMobileTheme(page, 'dark');
    await page.getByRole('button', { name: 'End Storm', exact: true }).tap();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'End Storm', exact: true })
      .tap();
    await page.locator('.puzzle-browse-mobile').waitFor();
    await page.locator('.puzzle-mini-board .piece').first().waitFor();
    await page.screenshot({
      path: `${out}/mobile-puzzle-browse-dark-390x844.png`,
    });

    // Both kinds of Back return a rated puzzle to Browse.
    const rated = page.locator(
      '.mobile-puzzles[data-mode="rated"][data-status="playing"]',
    );
    const browse = page.locator('.puzzle-browse-mobile');
    await page.getByRole('button', { name: /Healthy Mix \(Rated\)/ }).tap();
    await rated.waitFor();
    await page.waitForFunction(
      () =>
        !document.querySelector(
          '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop',
        ),
    );
    const ratedFrame = await rated.locator('.guided-board').boundingBox();
    await page.goBack();
    await browse.waitFor();
    await page.goForward();
    await rated.waitFor();
    await page.waitForFunction(
      () =>
        !document.querySelector(
          '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop',
        ),
    );
    assert.deepEqual(
      await rated.locator('.guided-board').boundingBox(),
      ratedFrame,
    );
    await rated.getByRole('button', { name: 'Back', exact: true }).tap();
    await browse.waitFor();

    await page.getByRole('button', { name: /Puzzle Themes/ }).tap();
    const themes = page.getByRole('heading', {
      name: 'Puzzle Themes',
      exact: true,
    });
    await themes.waitFor();
    await page
      .getByRole('button', { name: /^Mate\b/ })
      .first()
      .tap();
    await page
      .locator('.mobile-puzzles[data-mode="theme"][data-status="playing"]')
      .waitFor();
    await page.goBack();
    await themes.waitFor();
    await page.getByRole('button', { name: 'Back to Browse' }).tap();

    // Return to Path and tap Solve Puzzles
    await page
      .getByRole('button', { name: /Path/, exact: false })
      .first()
      .tap();
    await page.locator('.puzzle-path-mobile').waitFor();
    await page
      .getByRole('button', { name: 'Solve Puzzles', exact: true })
      .tap();
    await page.locator('.mobile-puzzles').waitFor();
    await page.locator('.mobile-puzzles .guided-board').waitFor();
    await page.waitForFunction(
      () =>
        document
          .querySelector('.mobile-puzzles')
          ?.getAttribute('data-status') === 'playing',
    );

    // Verify decluttered solving: no Setup: chips, no Explore button during active solving
    assert.equal(
      await page.getByText(/^Setup/).count(),
      0,
      'Mobile Setup chip hidden',
    );
    assert.equal(
      await page
        .getByRole('button', { name: 'Explore Position', exact: true })
        .count(),
      0,
      'Mobile Explore hidden until solved',
    );
    await page.getByText(/to move — Find the winning tactic/).waitFor();

    let boardBox;
    const checkBoard = async (label) => {
      await page.waitForFunction(
        () =>
          !document.querySelector(
            '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop',
          ),
      );
      const box = await page
        .locator('.mobile-puzzles .guided-board')
        .boundingBox();
      assert.ok(box, `${label}: missing .guided-board`);
      assert.equal(box.width, 390, `${label}: full width 390`);
      assert.equal(box.height, 390, `${label}: square height 390`);
      assert.equal(box.x, 0, `${label}: x=0`);
      if (!boardBox) boardBox = box;
      else assert.deepEqual(box, boardBox, `${label}: .guided-board moved`);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      assert.equal(overflow, false, `${label}: no horizontal overflow`);
      return box;
    };

    await checkBoard('mobile puzzles initial');

    let puzzleId = await page
      .locator('.mobile-puzzles')
      .getAttribute('data-puzzle-id');
    let puzzle = pack.find((p) => p.id === puzzleId);
    let wrongMove = findWrongNonMateMove(Chess, puzzle);
    if (!wrongMove) {
      await page
        .getByRole('button', { name: 'Next Puzzle', exact: true })
        .tap();
      await page.waitForFunction(
        () =>
          document
            .querySelector('.mobile-puzzles')
            ?.getAttribute('data-status') === 'playing',
      );
      puzzleId = await page
        .locator('.mobile-puzzles')
        .getAttribute('data-puzzle-id');
      puzzle = pack.find((p) => p.id === puzzleId);
      wrongMove = findWrongNonMateMove(Chess, puzzle);
    }
    assert.ok(wrongMove, 'mobile found legal non-mate wrong move');

    // Hint
    await page.getByRole('button', { name: 'Hint', exact: true }).tap();
    const expectedFrom = puzzle.moves[1].slice(0, 2);
    await page
      .locator(squareSelector(expectedFrom))
      .locator('.teaching-mark[data-role="focus"]')
      .waitFor();
    await checkBoard('mobile puzzles hint');

    // Wrong move + Retry
    await playBoardUci(page, wrongMove, true);
    await page.locator('.mobile-puzzles[data-status="wrong"]').waitFor();
    await checkBoard('mobile puzzles wrong');
    await page.getByRole('button', { name: 'Retry', exact: true }).tap();
    await page.locator('.mobile-puzzles[data-status="playing"]').waitFor();
    await checkBoard('mobile puzzles retry');

    // Solve puzzle -> Explore revealed, board stays fixed 0px
    await solveActivePuzzle(page, true);
    await page.getByText(/Puzzle solved!/).waitFor();
    await page
      .getByRole('button', { name: 'Explore Position', exact: true })
      .waitFor();
    await checkBoard('mobile puzzles solved');

    await page.screenshot({ path: `${out}/mobile-puzzles-dark-390x844.png` });
    await toggleMobileTheme(page, 'light');
    await page.screenshot({ path: `${out}/mobile-puzzles-light-390x844.png` });
    await toggleMobileTheme(page, 'dark');

    const solver = page.locator('.mobile-puzzles');
    const solvedId = await solver.getAttribute('data-puzzle-id');
    const resume = () =>
      page.evaluate(() => localStorage.getItem('review-position'));
    const before = await resume();
    for (const exit of ['Return', 'Back']) {
      await page
        .getByRole('button', { name: 'Explore Position', exact: true })
        .tap();
      await page.getByText('Explore position').first().waitFor();
      if (exit === 'Return')
        await page.getByRole('button', { name: 'Return to puzzle' }).tap();
      else await page.goBack();
      await page.getByText(/Puzzle solved!/).waitFor();
      assert.equal(await solver.getAttribute('data-puzzle-id'), solvedId);
      assert.equal(await resume(), before);
      await checkBoard('mobile puzzle after ' + exit);
    }
    await page.getByRole('button', { name: 'Next Puzzle', exact: true }).tap();
    await page.locator('.mobile-puzzles[data-status="playing"]').waitFor();

    await page.getByRole('button', { name: 'Solution', exact: true }).tap();
    const solution = page.locator(
      '.puzzle-mobile-bubble[data-status="solution"]',
    );
    await solution.waitFor();
    const text = await solution.innerText();
    await page
      .getByRole('button', { name: 'Explore Position', exact: true })
      .tap();
    await page.getByRole('button', { name: 'Return to puzzle' }).tap();
    await solution.waitFor();
    assert.equal(await solution.innerText(), text);
    await checkBoard('mobile puzzle solution after exploration');

    await solver.getByRole('button', { name: 'Back', exact: true }).tap();
    await page.locator('.puzzle-path-mobile').waitFor();
    await page.getByRole('button', { name: 'Browse', exact: true }).tap();
    await page.getByRole('button', { name: /Puzzle History/ }).tap();
    const history = page.getByRole('heading', {
      name: 'Puzzle History',
      exact: true,
    });
    const replay = page.locator('.puzzle-history-row').first();
    const replayLabel = await replay.locator('strong').innerText();
    await replay.tap();
    await page.locator('.mobile-puzzles[data-status="playing"]').waitFor();
    const replayId = await solver.getAttribute('data-puzzle-id');
    assert.ok(replayLabel.startsWith('#' + replayId + ' · '));
    await page.goBack();
    await history.waitFor();

    // Verify Level-Up Celebration Modal triggers on returning to Puzzle Path after crossing level threshold
    await page.getByRole('button', { name: 'Back to Browse' }).tap();
    await page
      .getByRole('button', { name: /Path/, exact: false })
      .first()
      .tap();
    await page.locator('.puzzle-path-mobile').waitFor();
    await page
      .getByRole('button', { name: 'Solve Puzzles', exact: true })
      .tap();
    await page.locator('.mobile-puzzles[data-status="playing"]').waitFor();
    // Solve up to 2 path puzzles to guarantee crossing Wood Lv 1 (40 XP) -> Lv 2
    for (let attempt = 0; attempt < 2; attempt++) {
      await solveActivePuzzle(page, true);
      const pts = Number(
        await page
          .locator('.mobile-puzzles')
          .getByTestId('puzzle-points')
          .innerText()
          .then((s) => s.match(/\d+/)?.[0] ?? '0'),
      );
      if (pts >= 40) break;
      await page
        .getByRole('button', { name: 'Next Puzzle', exact: true })
        .tap();
      await page.locator('.mobile-puzzles[data-status="playing"]').waitFor();
    }
    await solver.getByRole('button', { name: 'Back', exact: true }).tap();
    await page.locator('.puzzle-path-mobile').waitFor();
    const celebration = page.locator('dialog.puzzle-celebration-modal[open]');
    await celebration.waitFor({ timeout: 5000 });
    await celebration.getByText(/Level Up|Tier Promotion/).waitFor();
    await celebration
      .getByRole('button', { name: 'Continue', exact: true })
      .tap();
    await celebration.waitFor({ state: 'hidden' });

    // Verify Home Hero renders live non-Wood tier badge (Stone) & 14-day master flame without eagerly loading puzzle pack
    await page.route('https://lichess.org/api/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{}',
      });
    });
    await page.evaluate(() => {
      const raw = localStorage.getItem('openchess-puzzle-stats');
      const parsed = raw ? JSON.parse(raw) : {};
      parsed.points = 860;
      parsed.dailyStreak = 14;
      localStorage.setItem('openchess-puzzle-stats', JSON.stringify(parsed));
      localStorage.setItem(
        'openchess-lichess-auth',
        JSON.stringify({
          accessToken: 'lip_test_token',
          tokenType: 'Bearer',
          scope: 'board:play',
          expiresAt: Date.now() + 3600_000,
          createdAt: Date.now(),
        }),
      );
      localStorage.setItem(
        'openchess-lichess-profile',
        JSON.stringify({
          id: 'alice',
          username: 'Alice',
          perfs: { rapid: { rating: 1500, games: 10, prog: 0 } },
          count: { all: 10, win: 5, loss: 5, draw: 0, playing: 0 },
          fetchedAt: Date.now(),
        }),
      );
    });
    await page.goto(base);
    await page
      .getByRole('heading', { name: 'OpenChess', exact: true })
      .waitFor();
    await page
      .locator('[data-home-carousel="true"] [data-tier-badge="stone"]')
      .waitFor();
    assert.equal(
      await page.locator('header [data-streak-tier="master"]').count(),
      1,
      'Mobile Home Header renders master flame tier for 14-day streak',
    );

    assert.deepEqual(errors, [], 'mobile puzzles page errors');
  } finally {
    await context.close();
  }
}

module.exports = { checkPuzzlesDesktop, checkPuzzlesMobile };
