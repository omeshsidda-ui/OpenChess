const assert = require('node:assert/strict');
const fs = require('node:fs');

const out =
  process.env.CONNECTED_HOME_SCREENSHOTS ||
  '/tmp/openchess-qa/screenshots/connected-home';
const pgn =
  '[Site "https://lichess.org/synced1"]\n[White "Alice"]\n[Black "Carlos"]\n[BlackElo "1724"]\n[TimeControl "600+5"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0';
const profile = {
  id: 'alice',
  username: 'Alice',
  createdAt: Date.UTC(2023, 4, 15),
  profile: {
    flag: 'US',
    firstName: 'Alice',
    lastName: 'K.',
  },
  perfs: {
    rapid: { rating: 1755, games: 55, prog: 22 },
    bullet: { rating: 1640, games: 40, prog: 8 },
    blitz: { rating: 1680, games: 80, prog: -4 },
    correspondence: { rating: 1830, games: 10, prog: 6 },
    classical: { rating: 1810, games: 20, prog: 11 },
    puzzle: { rating: 1945, games: 120, prog: 15 },
  },
  count: { all: 155, win: 80, loss: 60, draw: 15, playing: 0 },
};

async function mockLichess(page, base) {
  let authorized = false;
  await page.route('https://lichess.org/oauth?**', (route) => {
    const params = new URL(route.request().url()).searchParams;
    assert.equal(params.get('code_challenge_method'), 'S256');
    assert.ok(params.get('code_challenge'));
    assert.equal(params.get('redirect_uri'), new URL(base).href);
    authorized = true;
    return route.fulfill({
      status: 302,
      headers: {
        location: base + '?code=connected-home&state=' + params.get('state'),
      },
    });
  });
  const headers = { 'access-control-allow-origin': '*' };
  const today = new Date();
  const points = [120, 20, 7, 1].map((days, index) => {
    const date = new Date(today.getTime() - days * 86_400_000);
    return [
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      [1690, 1705, 1701, 1755][index],
    ];
  });
  await page.route('https://lichess.org/api/**', (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const json = (body) => route.fulfill({ headers, json: body });
    if (pathname === '/api/token') {
      const params = new URLSearchParams(route.request().postData());
      assert.ok(authorized);
      assert.equal(params.get('code'), 'connected-home');
      assert.ok(params.get('code_verifier'));
      return json({
        access_token: 'lip_mock',
        token_type: 'Bearer',
        expires_in: 3600,
      });
    }
    if (pathname === '/api/account') return json(profile);
    if (pathname === '/api/account/playing') return json({ nowPlaying: [] });
    if (pathname === '/api/rel/following') {
      return route.fulfill({
        headers,
        body: [
          JSON.stringify({
            id: 'santhoshchinni',
            username: 'santhoshchinni',
            online: true,
          }),
          JSON.stringify({
            id: 'fortunatealig',
            username: 'FortunateAlig',
            seenAt: Date.now() - 9 * 60_000,
          }),
        ].join('\n'),
      });
    }
    if (pathname === '/api/users/status') return json([]);
    if (pathname === '/api/stream/event')
      return route.fulfill({ headers, body: '\n' });
    if (pathname.toLowerCase() === '/api/games/user/alice') {
      return route.fulfill({
        headers,
        body: JSON.stringify({
          id: 'synced1',
          pgn,
          status: 'mate',
          lastMoveAt: Date.now(),
        }),
      });
    }
    if (pathname === '/api/user/alice/rating-history') {
      return json(
        Object.keys(profile.perfs).map((perf) => ({ name: perf, points })),
      );
    }
    if (pathname.startsWith('/api/user/alice/perf/')) {
      const perf = profile.perfs[pathname.split('/').at(-1)];
      return json({
        perf: { glicko: { rating: perf.rating }, nb: perf.games },
        rank: 120,
        percentile: 77.2,
        stat: {
          highest: { int: 1900, at: '2026-11-20T19:10:52.073Z' },
          bestWins: {
            results: [
              {
                opRating: 1865,
                opId: { name: 'StrongOpp', id: 'strongopp' },
                at: '2026-11-18T12:00:00.000Z',
                gameId: 'bestwin1',
              },
            ],
          },
          resultStreak: {
            win: {
              cur: { v: 2 },
              max: { v: 6 },
            },
          },
          count: { all: perf.games, win: 20, draw: 5, loss: 10, opAvg: 1712 },
        },
      });
    }
    throw new Error('Unexpected API call to ' + pathname);
  });
}

async function capture(page, name, primary) {
  await page.evaluate(() => document.fonts.ready);
  const primaryBox = await primary.boundingBox();
  const viewport = page.viewportSize();
  assert.ok(
    primaryBox &&
      primaryBox.y >= 0 &&
      primaryBox.y + primaryBox.height <= viewport.height,
    name + ' primary action is fully visible',
  );
  const layout = await page.evaluate(() => {
    const selectors = [
      '.desktop-sidebar',
      '.library-header',
      '.library-footer',
      '.desktop-home-hero',
      '.desktop-home-play-cta',
      '.mobile-lichess-rating-card',
      '.play-online-signed-out',
      '.profile-identity',
      '.profile-history',
      '.profile-breakdown',
      '.training-summary',
      '.oc-unified-desktop-list',
      '.oc-unified-mobile-list',
      '.desktop-review-card',
      '.mobile-play-online-setup',
    ];
    const regions = Object.fromEntries(
      selectors.flatMap((selector) => {
        const element = document.querySelector(selector);
        if (!element) return [];
        const { x, y, width, height } = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return [
          [
            selector,
            {
              x,
              y,
              width,
              height,
              background: style.backgroundColor,
              radius: style.borderRadius,
            },
          ],
        ];
      }),
    );
    const clipped = [
      ...document.querySelectorAll('main button, main select'),
    ].flatMap((el) => {
      const rect = el.getBoundingClientRect();
      if (
        !rect.width ||
        !rect.height ||
        getComputedStyle(el).visibility === 'hidden'
      )
        return [];
      const inCarousel = Boolean(el.closest('[data-home-carousel="true"]'));
      const outOfViewport =
        !inCarousel && (rect.x < -1 || rect.right > innerWidth + 1);
      return outOfViewport ||
        el.scrollWidth > el.clientWidth + 1 ||
        el.scrollHeight > el.clientHeight + 1
        ? [
            (
              el.innerText ||
              el.getAttribute('aria-label') ||
              el.className
            ).trim(),
          ]
        : [];
    });
    return {
      overflow: document.documentElement.scrollWidth > innerWidth,
      clipped,
      regions,
    };
  });
  assert.equal(layout.overflow, false, name + ' page fits the viewport');
  assert.deepEqual(layout.clipped, [], name + ' controls fit');
  if (
    process.env.CAPTURE_SCREENSHOTS === '1' ||
    process.env.CONNECTED_HOME_SCREENSHOTS
  ) {
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(
      `${out}/${name}.json`,
      JSON.stringify(layout.regions, null, 2),
    );
  }
  await page.screenshot({ path: `${out}/${name}.png`, animations: 'disabled' });
}

module.exports = async function connectedHome(browser, base, mobile) {
  for (const theme of ['dark', 'light']) {
    const context = await browser.newContext({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1280, height: 720 },
      hasTouch: mobile,
    });
    try {
      await context.addInitScript(
        (value) => localStorage.setItem('openchess-theme', value),
        theme,
      );
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await mockLichess(page, new URL(base).href);
      const button = (name) => page.getByRole('button', { name, exact: true });
      const heading = (name) =>
        page.getByRole('heading', { name, exact: true });
      const homeButton = button(mobile ? 'Go back' : 'OpenChess home');
      const settleMobile = () =>
        mobile
          ? page.waitForFunction(
              () =>
                !document.querySelector(
                  '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop, .oc-nav-pane.is-leaving-push, .oc-nav-pane.is-leaving-pop',
                ),
            )
          : Promise.resolve();
      const screenshots = (screen) =>
        `${mobile ? 'mobile' : 'desktop'}-${screen}-${theme}`;
      const openPlay = async () => {
        if (mobile) {
          await page.locator('.mobile-home-play-cta').click();
          await heading('Play').waitFor();
          await settleMobile();
          await button('Start Game').click();
        } else {
          await page.locator('.desktop-home-play-cta').click();
        }
      };

      await page.goto(base);
      await heading(mobile ? 'OpenChess' : 'Home').waitFor();
      if (mobile) {
        await button('Profile').click();
        await heading('Your profile').waitFor();
        await settleMobile();
        await page.getByText('Local profile on this device').waitFor();
        await button('Connect Lichess').waitFor();
        await capture(
          page,
          screenshots('profile-signed-out'),
          button('Connect Lichess'),
        );
        await button('Close profile').click();
        await heading('OpenChess').waitFor();
        await settleMobile();
      } else {
        await button('Profile & Stats').click();
        await heading('Profile & Stats').waitFor();
        await page
          .getByText('Connect Lichess to sync live ratings and game history.')
          .waitFor();
        await page.getByText('0 reviewed', { exact: true }).waitFor();
        await homeButton.click();
      }
      await settleMobile();
      await openPlay();
      await heading(mobile ? 'Connect Lichess' : 'Play Online').waitFor();
      await settleMobile();
      await capture(
        page,
        screenshots('connect-lichess'),
        button('Connect Lichess'),
      );
      await button('Play Bots Offline Instead').click();
      await heading('Play Bots').waitFor();
      await page.goBack();
      await heading(mobile ? 'Connect Lichess' : 'Play Online').waitFor();
      await button('Connect Lichess').click();

      await heading(mobile ? 'Play' : 'Play Online').waitFor();
      await button('Start Game').waitFor();
      await settleMobile();
      assert.equal(
        new URL(page.url()).search,
        '',
        'OAuth callback query cleared',
      );
      if (!mobile) {
        const board = await page.locator('.chessboard').boundingBox();
        assert.ok(
          board.width >= 500 && board.width === board.height,
          'desktop setup renders a full-size board',
        );
      }
      await capture(
        page,
        screenshots('play-online-setup'),
        button('Start Game'),
      );
      await homeButton.click();
      await settleMobile();
      const row = page
        .locator(
          mobile
            ? '.oc-unified-mobile-row > button:first-child'
            : '.oc-unified-desktop-row > button:first-child',
        )
        .first();
      await row.getByText('Win', { exact: true }).waitFor();
      assert.match(await row.innerText(), /Carlos \(1724\)/);
      assert.match(await row.innerText(), /10\+5|10 min \+ 5s/);
      if (!mobile) {
        await row.getByText('Review', { exact: true }).waitFor();
      }
      const homeCta = mobile
        ? page.locator('.mobile-home-play-cta')
        : page.locator('.desktop-home-play-cta');
      if (mobile) {
        await page.getByText('Solve!', { exact: true }).waitFor();
        await page
          .getByRole('heading', { name: 'Friends', exact: true })
          .waitFor();
        await page.getByText('santhoshchinni', { exact: true }).waitFor();
        await button('View All Games').waitFor();
        const layout = await page.evaluate(() => {
          const pane = document.querySelector(
            '.oc-nav-pane[data-active="true"]',
          );
          const scroller = pane?.querySelector('.mobile-home-scroll');
          const header = pane?.querySelector('.library-header');
          const playCta = pane?.querySelector('.mobile-home-play-cta');
          const hero = pane?.querySelector(
            '[aria-label="Featured activities"]',
          );
          const ratingsHead = pane?.querySelector(
            '[aria-label="Lichess player stats"] h2',
          );
          const ratingsCard = pane?.querySelector(
            '.mobile-lichess-rating-card',
          );
          const headerBefore = header?.getBoundingClientRect().y ?? -1;
          const playBefore = playCta?.getBoundingClientRect().y ?? -1;
          if (scroller) {
            scroller.scrollTop = 140;
            scroller.dispatchEvent(new Event('scroll'));
          }
          const headerAfter = header?.getBoundingClientRect().y ?? -1;
          const playAfter = playCta?.getBoundingClientRect().y ?? -1;
          const scrolledAttr = pane
            ?.querySelector('.library.is-mobile-home')
            ?.getAttribute('data-scrolled');
          if (scroller) {
            scroller.scrollTop = 0;
            scroller.dispatchEvent(new Event('scroll'));
          }
          const smallTargets = [
            ...(pane?.querySelectorAll('button, a') ?? []),
          ].flatMap((el) => {
            const r = el.getBoundingClientRect();
            if (!r.width || !r.height) return [];
            const s = getComputedStyle(el);
            if (s.visibility === 'hidden' || s.display === 'none') return [];
            return r.width < 44 || r.height < 44
              ? [
                  `${(el.innerText || el.getAttribute('aria-label') || '').trim()} (${Math.round(r.width)}x${Math.round(r.height)})`,
                ]
              : [];
          });
          return {
            paneOverscrollY: pane
              ? getComputedStyle(pane).overscrollBehaviorY
              : null,
            paneOverflowY: pane ? getComputedStyle(pane).overflowY : null,
            scrollOverscrollY: scroller
              ? getComputedStyle(scroller).overscrollBehaviorY
              : null,
            headerPadL: header ? getComputedStyle(header).paddingLeft : null,
            smallTargets,
            headerLocked: headerBefore === 0 && headerAfter === 0,
            playLocked: playBefore === playAfter && playBefore > 0,
            scrolledAttr,
            heroToRatings:
              hero && ratingsHead
                ? Math.round(
                    ratingsHead.getBoundingClientRect().y -
                      hero.getBoundingClientRect().bottom,
                  )
                : 999,
            ratingsHeadToCards:
              ratingsHead && ratingsCard
                ? Math.round(
                    ratingsCard.getBoundingClientRect().y -
                      ratingsHead.getBoundingClientRect().bottom,
                  )
                : 999,
          };
        });
        assert.equal(
          layout.paneOverscrollY,
          'none',
          'Mobile nav pane disables vertical rubber-band overscroll',
        );
        assert.equal(
          layout.paneOverflowY,
          'hidden',
          'Mobile Home nav pane uses fixed-pane overflow: hidden',
        );
        assert.equal(
          layout.headerPadL,
          '12px',
          'Mobile Home header preserves 12px horizontal padding',
        );
        assert.deepEqual(
          layout.smallTargets,
          [],
          'All Mobile Home controls satisfy >= 44x44px tap target',
        );
        assert.equal(
          layout.scrollOverscrollY,
          'none',
          'Home scroll viewport disables vertical rubber-band overscroll',
        );
        assert.equal(
          layout.headerLocked,
          true,
          'Home header stays locked at y=0 while content scrolls',
        );
        assert.equal(
          layout.playLocked,
          true,
          'Home Play CTA stays locked above the tab bar while content scrolls',
        );
        assert.equal(
          layout.scrolledAttr,
          'true',
          'Home scroll viewport toggles data-scrolled="true" for header divider',
        );
        assert.ok(
          layout.heroToRatings <= 20,
          `Expected tight Hero->Ratings gap <= 20px, got ${layout.heroToRatings}`,
        );
        assert.ok(
          layout.ratingsHeadToCards <= 12,
          `Expected tight Ratings heading->cards gap <= 12px, got ${layout.ratingsHeadToCards}`,
        );
      } else {
        const hero = await page.locator('.desktop-home-hero').boundingBox();
        assert.ok(
          hero.height >= 230 && hero.height < 450,
          'desktop Home shows all preview boards',
        );
        const recent = await row.boundingBox();
        assert.ok(
          recent.y + recent.height <= 720,
          'first recent game fits above the fold',
        );
      }
      await capture(page, screenshots('home'), homeCta);

      await button('@Alice').click();
      if (mobile) {
        await heading('@Alice').waitFor();
        await settleMobile();
        const profilePane = page.locator('.oc-nav-pane[data-active="true"]');
        await profilePane.getByText('May 2023').waitFor();
        await profilePane.getByText('Alice K.').waitFor();
        await profilePane
          .getByRole('heading', { name: 'Milestones' })
          .waitFor();
        // Ensure simultaneous Home + Profile keep DOM IDs unique.
        const duplicateIds = await page.evaluate(() => {
          const seen = new Set();
          const dups = [];
          for (const el of document.querySelectorAll('[id]')) {
            if (seen.has(el.id)) dups.push(el.id);
            seen.add(el.id);
          }
          return dups;
        });
        assert.deepEqual(
          duplicateIds,
          [],
          `Expected zero duplicate DOM IDs, found: ${duplicateIds.join(', ')}`,
        );
        // Bottom tab bar is hidden on full-screen Profile.
        assert.equal(
          await page.locator('.oc-mobile-tabbar').isVisible(),
          false,
        );
        await capture(
          page,
          screenshots('profile'),
          profilePane.getByRole('button', { name: 'Add Friends' }),
        );
        // Capture lower half showing reused Friends + Game History sections.
        await profilePane.evaluate((el) => {
          el.scrollTop = el.scrollHeight;
        });
        await capture(
          page,
          screenshots('profile-bottom'),
          profilePane.getByRole('button', { name: 'View All Games' }),
        );
        await profilePane.evaluate((el) => {
          el.scrollTop = 0;
        });
        // Opening Profile's Friends sheet must not collide with Home's sheet.
        await profilePane.getByRole('button', { name: 'Add Friends' }).click();
        const profileFriendsDialog = page.getByRole('dialog', {
          name: 'Manage friends',
        });
        await profileFriendsDialog.waitFor();
        assert.equal(
          await page.locator('dialog[open]').count(),
          1,
          'Only one Manage friends dialog should open',
        );
        await button('Close friends').click();
        await profileFriendsDialog.waitFor({ state: 'detached' });

        // Drill into Stats from Profile's Ratings View All button.
        await profilePane
          .getByRole('region', { name: 'Lichess player stats' })
          .getByRole('button', { name: 'View All' })
          .click();
        await heading('Stats').waitFor();
        await settleMobile();
        const statsPane = page.locator('.oc-nav-pane[data-active="true"]');
        await statsPane
          .getByRole('img', { name: 'Rapid rating history' })
          .waitFor();
        await statsPane.getByText('77.2%').waitFor();
        await statsPane.getByText('1,900').waitFor();
        assert.equal(
          await page.locator('.oc-mobile-tabbar').isVisible(),
          false,
          'Bottom tab bar is hidden on full-screen Mobile Stats',
        );
        // Zero duplicate DOM IDs while Profile and Stats coexist during transition.
        const statsDupIds = await page.evaluate(() => {
          const seen = new Set();
          const dups = [];
          for (const el of document.querySelectorAll('[id]')) {
            if (seen.has(el.id)) dups.push(el.id);
            seen.add(el.id);
          }
          return dups;
        });
        assert.deepEqual(statsDupIds, [], 'No duplicate DOM IDs on Stats');
        // Select 30D chip and verify scrubber keyboard behavior.
        const tf30 = statsPane.getByRole('button', {
          name: '30D',
          exact: true,
        });
        await tf30.click();
        assert.equal(await tf30.getAttribute('aria-pressed'), 'true');
        const slider = statsPane.getByRole('slider', {
          name: 'Inspect rating by date',
        });
        assert.equal(await slider.getAttribute('max'), '2');
        await slider.press('Home');
        assert.match(await slider.getAttribute('aria-valuetext'), /^1705 on/);
        await capture(page, screenshots('profile-stats-scrub'), tf30);
        await slider.blur();
        await capture(page, screenshots('profile-stats'), tf30);

        // Expand Show More Stats and verify Highlights + Average Opponent Rating.
        await statsPane
          .getByRole('button', { name: 'Show More Stats' })
          .click();
        await statsPane.getByText('StrongOpp').waitFor();
        await statsPane.getByText('1,712').waitFor();
        await statsPane.evaluate((el) => {
          el.scrollTop = el.scrollHeight;
        });
        await capture(
          page,
          screenshots('profile-stats-expanded'),
          statsPane.getByRole('button', { name: 'Show Less Stats' }),
        );
        await statsPane.evaluate((el) => {
          el.scrollTop = 0;
        });

        // Switch pools using the bottom sheet picker.
        await statsPane
          .getByRole('button', { name: 'Select rating category: Rapid' })
          .click();
        const pickerDialog = page.getByRole('dialog', {
          name: 'Choose rating category',
        });
        await pickerDialog.waitFor();
        await capture(
          page,
          screenshots('profile-stats-picker'),
          pickerDialog.locator('[data-perf="rapid"]'),
        );
        await pickerDialog.locator('[data-perf="blitz"]').click();
        await pickerDialog.waitFor({ state: 'detached' });
        await statsPane
          .getByRole('img', { name: 'Blitz rating history' })
          .waitFor();
        await statsPane
          .getByRole('button', { name: 'Select rating category: Blitz' })
          .waitFor();

        // Test White/Black local split filter switches cleanly.
        const whiteBtn = statsPane.getByRole('button', {
          name: 'White',
          exact: true,
        });
        await whiteBtn.click();
        assert.equal(await whiteBtn.getAttribute('aria-pressed'), 'true');

        await statsPane
          .getByRole('button', { name: 'Select rating category: Blitz' })
          .click();
        await pickerDialog.locator('[data-perf="puzzle"]').click();
        await pickerDialog.waitFor({ state: 'detached' });
        const puzzleActivity = statsPane.getByRole('region', {
          name: 'Puzzle activity',
        });
        await puzzleActivity.waitFor();
        assert.match(await puzzleActivity.innerText(), /120/);
        assert.equal(
          await statsPane
            .getByRole('button', { name: 'White', exact: true })
            .count(),
          0,
        );
        assert.equal(
          await statsPane.getByText('Wins', { exact: true }).count(),
          0,
        );

        // Navigate back to Profile and confirm Bullet tile pre-selects Bullet.
        await page.goBack();
        await heading('@Alice').waitFor();
        await settleMobile();
        await page
          .locator('[data-perf="bullet"]')
          .filter({ visible: true })
          .first()
          .click();
        await page
          .getByRole('img', { name: 'Bullet rating history' })
          .waitFor();
        await page
          .getByRole('button', { name: 'Select rating category: Bullet' })
          .waitFor();
        await page.goBack();
        await heading('@Alice').waitFor();
        await settleMobile();
        await button('Close profile').click();
        await heading('OpenChess').waitFor();
        await settleMobile();
        await button('Friends').click();
        const friendsDialog = page.getByRole('dialog', {
          name: 'Manage friends',
        });
        await friendsDialog.waitFor();
        await friendsDialog.getByText('@santhoshchinni').waitFor();
        await button('Close friends').click();
        await friendsDialog.waitFor({ state: 'detached' });
        await button('Challenge santhoshchinni').click();
        await heading('Play a Friend').waitFor();
        await settleMobile();
        assert.equal(
          await page.getByLabel('Lichess username').inputValue(),
          'santhoshchinni',
          'Challenge friend pre-fills username in Play a Friend',
        );
        await page.goBack();
        await settleMobile();
      } else {
        await heading('Profile & Stats').waitFor();
        await page.getByRole('img', { name: 'Rapid rating history' }).waitFor();
        await page.getByText('20W · 5D · 10L').first().waitFor();
        const timeframe = page.getByRole('combobox', {
          name: 'Rating history timeframe',
        });
        await timeframe.selectOption('30');
        const slider = page.getByRole('slider', {
          name: 'Inspect rating by date',
        });
        assert.equal(await slider.getAttribute('max'), '2');
        await slider.press('Home');
        assert.match(await slider.getAttribute('aria-valuetext'), /^1705 on/);
        await slider.blur();
        await capture(page, screenshots('profile-stats'), timeframe);
        await page.goBack();
        await page
          .locator('[data-perf="blitz"]')
          .filter({ visible: true })
          .first()
          .click();
        await page.getByRole('img', { name: 'Blitz rating history' }).waitFor();
        assert.equal(
          await button('Blitz').getAttribute('aria-pressed'),
          'true',
        );
      }
      assert.deepEqual(
        errors,
        [],
        screenshots('flow') + ' has no console or page errors',
      );
    } finally {
      await context.close();
    }
  }
};
