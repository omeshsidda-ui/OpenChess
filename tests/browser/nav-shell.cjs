const assert = require('node:assert/strict');
const fs = require('node:fs');

const out = '/tmp/openchess-qa/screenshots/nav-shell';

async function checkAboutContent(page, base, { mobile = false } = {}) {
  const about = page.locator('.about-openchess');
  await about.getByText('Omesh Sidda', { exact: true }).waitFor();
  await about.getByText('18-year-old Computer Science & Engineering (CSE) student creating and maintaining OpenChess.', { exact: true }).waitFor();

  const project = 'https://github.com/omeshsidda-ui/OpenChess';
  const dev = (await page.locator('script[src$="/@vite/client"]').count()) > 0;
  for (const [name, href] of [
    ['GitHub profile', 'https://github.com/omeshsidda-ui'],
    ['Source Code', project],
    ['Report an Issue', project + '/issues'],
  ]) {
    const link = about.getByRole('link', { name, exact: true });
    assert.equal(await link.getAttribute('href'), href);
    assert.equal(await link.getAttribute('target'), '_blank');
    assert.equal(await link.getAttribute('rel'), 'noopener noreferrer');
  }

  for (const [name, file] of [
    ['Third-Party Licenses', 'THIRD_PARTY_NOTICES.md'],
    ['GPLv3 License', 'LICENSE'],
  ]) {
    const link = about.getByRole('link', { name, exact: true });
    const expected = dev ? project + '/blob/main/' + file : new URL(file, base.replace(/\/?$/, '/')).href;
    assert.equal(await link.evaluate((el) => el.href), expected);
    if (dev) {
      assert.equal(await link.getAttribute('target'), '_blank');
      assert.equal(await link.getAttribute('rel'), 'noopener noreferrer');
    } else {
      const response = await page.request.get(expected);
      assert.ok(response.ok(), file + ' is served');
      assert.ok(!response.headers()['content-type'].includes('text/html'), file + ' is not the SPA fallback');
    }
  }

  if (mobile) {
    assert.ok(await about.getByRole('link').evaluateAll((links) => links.every((link) => {
      const { left, right, height } = link.getBoundingClientRect();
      return left >= 0 && right <= innerWidth && height >= 44;
    })), 'mobile About links fit the viewport and have 44px tap targets');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile About has no horizontal overflow');
    const lastLink = about.getByRole('link').last();
    await lastLink.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    assert.ok(await lastLink.evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }), 'the last About link is reachable above the tab bar');
  }
}

async function checkNavDesktop(browser, base) {
  fs.mkdirSync(out, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const button = (name) => page.getByRole('button', { name, exact: true });

    await page.goto(base);
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);

    // Logo navigates to Home; no redundant "Home" nav row inside <nav>
    assert.equal(
      await page.locator('.desktop-sidebar nav').getByRole('button', { name: 'Home', exact: true }).count(),
      0,
      'redundant Home nav row removed from desktop sidebar',
    );
    await page.locator('.desktop-brand[aria-current="page"]').waitFor();

    // Ensure no commercial/social bloat anywhere in sidebar
    const sidebarText = await page.locator('.desktop-sidebar').innerText();
    for (const forbidden of [
      'Free Trial',
      'Membership',
      'Remove Ads',
      'Year in Chess',
      'ChessTV',
      'Forums',
      'Clubs',
      'News',
      'Friends',
      'Messages',
      'Aimchess',
      'Shop',
    ]) {
      assert.equal(sidebarText.includes(forbidden), false, `unexpected bloat: ${forbidden}`);
    }

    await page.screenshot({ path: `${out}/desktop-home-1280x720.png` });

    for (const theme of ['dark', 'light']) {
      if (theme === 'light') await button('Switch to light theme').click();
      await page.locator(`html[data-theme="${theme}"]`).waitFor();
      await button('Settings').click();
      const dialog = page.getByRole('dialog', { name: 'Settings' });
      await dialog.getByText('About OpenChess', { exact: true }).click();
      await checkAboutContent(page, base);
      assert.ok(await dialog.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= innerHeight &&
          rect.left >= 0 && rect.right <= innerWidth &&
          el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight;
      }), 'desktop Settings fits the viewport with no outer overflow');
      const finalLink = dialog.locator('.about-openchess').getByRole('link').last();
      await finalLink.scrollIntoViewIfNeeded();
      assert.ok(await finalLink.evaluate((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      }), 'the last About link is reachable inside Settings');
      await page.screenshot({ path: `${out}/desktop-about-${theme}-1280x720.png` });
      await dialog.getByText('About OpenChess', { exact: true }).click();
      await dialog.getByRole('button', { name: 'Done' }).click();
    }


    // Open directly so styles prefetched by Play cannot mask a clipped footer.
    await page.getByRole('button', { name: /Browse Openings/ }).click();
    const explore = button('Explore with Engine');
    await explore.waitFor();
    assert.ok(
      await explore.evaluate((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      }),
      'Openings keeps Explore with Engine visible above the fold',
    );
    await button('Back').click();
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor();

    // Hover Play -> submenu opens with Play Bots, Play Online, Pass & Play, Game History
    await button('Play').hover();
    const playMenu = page.getByRole('menu', { name: 'Play menu' });
    await playMenu.waitFor();
    await playMenu.getByRole('menuitem', { name: /Play Bots/ }).waitFor();
    await playMenu.getByRole('menuitem', { name: /Play Online/ }).waitFor();
    await playMenu.getByRole('menuitem', { name: /Pass & Play/ }).waitFor();
    await playMenu.getByRole('menuitem', { name: /Game History/ }).waitFor();

    // Click Play in sidebar -> opens Play Chess hub beside board
    await button('Play').click();
    await page.getByRole('heading', { name: 'Play Chess', exact: true }).waitFor();
    await page.getByRole('button', { name: /Play Bots/ }).waitFor();
    await page.getByRole('button', { name: /Play Online/ }).waitFor();
    await page.getByRole('button', { name: /Pass & Play/ }).waitFor();
    await page.screenshot({ path: `${out}/desktop-play-hub-1280x720.png` });

    await page.getByRole('button', { name: /Pass & Play/ }).click();
    await button('Start Game').waitFor();
    await button('Back').click();

    // Click Play Online -> live Play Online setup (signed-out Connect Lichess CTA)
    await page.getByRole('button', { name: /Play Online/ }).click();
    await page.getByRole('heading', { name: 'Connect Lichess', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Connect Lichess', exact: true }).waitFor();
    await page.screenshot({ path: `${out}/desktop-play-online-signed-out-1280x720.png` });

    // Puzzles submenu -> Puzzles, Daily Puzzle & By Theme
    await button('Puzzles').hover();
    const puzzlesMenu = page.getByRole('menu', { name: 'Puzzles menu' });
    await puzzlesMenu.waitFor();
    await puzzlesMenu.getByRole('menuitem', { name: 'Puzzles', exact: true }).waitFor();
    await puzzlesMenu.getByRole('menuitem', { name: 'By Theme', exact: true }).waitFor();
    await puzzlesMenu.getByRole('menuitem', { name: 'Daily Puzzle', exact: true }).click();
    await page.getByRole('heading', { name: 'Daily Puzzle', exact: true }).waitFor();
    await page.locator('.desktop-review-header').getByRole('button', { name: 'Back', exact: true }).click();
    await button('Learn').hover();
    const navLearn = page.getByRole('menu', { name: 'Learn menu' });
    await navLearn.waitFor();
    await navLearn.getByRole('menuitem', { name: /Game Review/ }).click();
    await page.getByRole('heading', { name: 'Game Review', exact: true }).waitFor();
    await page.screenshot({ path: `${out}/desktop-review-1280x720.png` });

    // Learn submenu -> Openings (live CC0 explorer) & Explore / Analysis
    await button('Learn').hover();
    const learnMenu = page.getByRole('menu', { name: 'Learn menu' });
    await learnMenu.waitFor();
    await learnMenu.getByRole('menuitem', { name: /Openings/ }).click();
    await page.getByRole('heading', { name: 'Openings', exact: true }).waitFor();
    await page.getByRole('button', { name: /Italian Game/ }).click();
    await page.getByText('Italian Game').first().waitFor();

    // Logo returns Home
    await button('OpenChess home').click();
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor();
    assert.deepEqual(errors, [], 'desktop nav-shell page errors');
  } finally {
    await context.close();
  }
}

async function checkNavMobile(browser, base) {
  fs.mkdirSync(out, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const button = (name) => page.getByRole('button', { name, exact: true });

    await page.goto(base);
    await page.getByRole('heading', { name: 'OpenChess', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);

    // 5-tab bottom bar: Home, Puzzles, Review, Games, More
    const tabs = await page.locator('.library-footer nav button').allInnerTexts();
    assert.deepEqual(
      tabs.map((t) => t.trim()),
      ['Home', 'Puzzles', 'Review', 'Games', 'More'],
    );
    await page.screenshot({ path: `${out}/mobile-home-390x844.png` });

    // Prominent green Play button pinned above bottom bar on Home -> native Play hub
    await page.locator('.library-footer > button.review-game').tap();
    await page.getByRole('heading', { name: 'Play', exact: true }).waitFor();
    await page.getByRole('button', { name: /Play Bots/ }).waitFor();
    await page.getByRole('button', { name: /Play Online/ }).waitFor();
    await page.getByRole('button', { name: /Pass & Play/ }).waitFor();
    await page.screenshot({ path: `${out}/mobile-play-hub-390x844.png` });

    await page.getByRole('button', { name: /Pass & Play/ }).tap();
    await button('Start Game').waitFor();
    await button('Go back').tap();

    // Tapping Play Online while signed out shows inline Connect Lichess gate with 5-tab bar
    await page.getByRole('button', { name: /Play Online/ }).tap();
    await page.getByRole('heading', { name: 'Connect Lichess', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Connect Lichess', exact: true }).waitFor();

    // Puzzles tab -> Puzzle Path landing, then Solve Puzzles -> live fixed-board Puzzles screen
    await button('Puzzles').tap();
    await page.locator('.mobile-puzzle-hub .puzzle-path-root').waitFor();
    await page.getByRole('button', { name: 'Solve Puzzles', exact: true }).tap();
    await page.locator('.mobile-puzzles').waitFor();
    await page.locator('.mobile-puzzles .guided-board').waitFor();
    await page.screenshot({ path: `${out}/mobile-puzzles-390x844.png` });
    await page.locator('.mobile-puzzles .guided-header').getByRole('button', { name: 'Back', exact: true }).tap();
    await page.locator('.mobile-puzzle-hub .puzzle-path-root').waitFor();

    // Review tab -> Learn & Review hub
    await button('Review').tap();
    await page.getByRole('heading', { name: 'Review', exact: true }).waitFor();
    await button('Openings').waitFor();
    await button('Analysis / Explore').waitFor();
    await page.getByRole('button', { name: /Endgames/ }).waitFor();
    await page.locator('.spotlight').tap();
    await page.getByRole('heading', { name: 'Game Review', exact: true }).waitFor();
    await page.screenshot({ path: `${out}/mobile-review-390x844.png` });
    await button('Go back').tap();

    // More tab -> native iOS grouped list
    await button('More').tap();
    await page.getByRole('button', { name: /Usernames \/ Profile/ }).waitFor();
    await page.getByRole('switch', { name: 'Dark mode' }).waitFor();
    await button('Board & Sounds').waitFor();
    await button('Analysis / Explore').waitFor();
    await button('Openings').waitFor();
    await button('Settings').waitFor();
    await button('About OpenChess').waitFor();
    await page.screenshot({ path: `${out}/mobile-more-390x844.png` });

    for (const { width, height } of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
      await page.setViewportSize({ width, height });
      for (const theme of ['dark', 'light']) {
        if ((await page.locator('html').getAttribute('data-theme')) !== theme) {
          await page.getByRole('switch', { name: 'Dark mode' }).tap();
        }
        await page.locator(`html[data-theme="${theme}"]`).waitFor();
        for (const tab of ['More', 'Home']) {
          await button(tab).tap();
          await button('About OpenChess').tap();
          await page.getByRole('heading', { name: 'About OpenChess', exact: true }).waitFor();
          await checkAboutContent(page, base, { mobile: true });
          if (tab === 'More') {
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.screenshot({ path: `${out}/mobile-about-${theme}-${width}x${height}.png` });
          }
          await button('Go back').tap();
          await page.locator('.library-footer nav button[aria-current="page"]').filter({ hasText: tab }).waitFor();
        }
        await button('More').tap();
      }
    }

    assert.deepEqual(errors, [], 'mobile nav-shell page errors');
  } finally {
    await context.close();
  }
}

module.exports = { checkNavDesktop, checkNavMobile };
