const assert = require('node:assert/strict');
const { attachPageErrorGuard } = require('./page-errors.cjs');
const { assertUiHygiene } = require('./ui-hygiene.cjs');

const CORS_HEADERS = { 'access-control-allow-origin': '*' };

const SAMPLE_BROADCAST_PGN = [
  '[Event "FIDE World Blitz 2026"]',
  '[Site "Istanbul"]',
  '[Date "2026.12.29"]',
  '[Round "1.1"]',
  '[White "Carlsen, Magnus"]',
  '[Black "Nakamura, Hikaru"]',
  '[WhiteElo "2830"]',
  '[BlackElo "2802"]',
  '[WhiteTitle "GM"]',
  '[BlackTitle "GM"]',
  '[ECO "C65"]',
  '[Opening "Ruy Lopez: Berlin Defense"]',
  '[Result "*"]',
  '',
  '1. e4 { [%clk 0:03:02] } 1... e5 { [%clk 0:03:01] } 2. Nf3 { [%clk 0:03:00] } 2... Nc6 { [%clk 0:02:59] } *',
].join('\n');

const SAMPLE_TV_EXPORT_PGN = [
  '[Event "Rated Blitz game"]',
  '[Site "https://lichess.org/tvgame01"]',
  '[White "GM_TopSeed"]',
  '[Black "IM_Challenger"]',
  '[Result "*"]',
  '',
  '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 *',
].join('\n');

async function installWatchMocks(page) {
  const now = Date.now();
  const broadcastTop = {
    active: [
      {
        tour: {
          id: 'fide-blitz-2026',
          name: 'FIDE World Blitz 2026 | Open',
          tier: 5,
          dates: [now, now + 86_400_000],
          info: {
            format: '19-round Swiss',
            tc: '3+2',
            fideTC: 'blitz',
            location: 'Istanbul',
            standings: 'https://worldrapidandblitz.fide.com/',
          },
        },
        round: {
          id: 'round-1-live',
          name: 'Round 1',
          ongoing: true,
          startsAt: now,
        },
      },
    ],
    upcoming: [],
    past: { currentPageResults: [] },
  };

  const broadcastTour = {
    tour: broadcastTop.active[0].tour,
    defaultRoundId: 'round-1-live',
    rounds: [
      { id: 'round-1-live', name: 'Round 1', ongoing: true, startsAt: now },
      {
        id: 'round-2-next',
        name: 'Round 2',
        ongoing: false,
        startsAt: now + 7_200_000,
      },
    ],
    group: {
      id: 'grp1',
      name: 'FIDE World Blitz 2026',
      tours: [
        { id: 'fide-blitz-2026', name: 'Open', active: true, live: true },
        { id: 'fide-blitz-w', name: 'Women', active: true, live: true },
      ],
    },
  };

  const broadcastRound = {
    tour: broadcastTop.active[0].tour,
    round: broadcastTop.active[0].round,
    games: [
      {
        id: 'board-1',
        name: 'Carlsen, Magnus - Nakamura, Hikaru',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
        lastMove: 'b8c6',
        status: '*',
        players: [
          {
            name: 'Carlsen, Magnus',
            title: 'GM',
            rating: 2830,
            fed: 'NOR',
            clock: 18000,
          },
          {
            name: 'Nakamura, Hikaru',
            title: 'GM',
            rating: 2802,
            fed: 'USA',
            clock: 17900,
          },
        ],
      },
      {
        id: 'board-2',
        name: 'Gukesh D - Praggnanandhaa R',
        fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1',
        lastMove: 'd2d4',
        status: '*',
        players: [
          { name: 'Gukesh D', title: 'GM', rating: 2794, clock: 18200 },
          { name: 'Praggnanandhaa R', title: 'GM', rating: 2767, clock: 18100 },
        ],
      },
    ],
  };

  const tvChannels = {
    best: {
      user: { name: 'GM_TopSeed', title: 'GM', id: 'gm_topseed' },
      rating: 2945,
      gameId: 'tvgame01',
      color: 'white',
    },
    blitz: {
      user: { name: 'IM_BlitzStar', title: 'IM', id: 'im_blitzstar' },
      rating: 2810,
      gameId: 'tvgame02',
      color: 'black',
    },
  };

  const tvGamesNdjson =
    JSON.stringify({
      id: 'tvgame01',
      players: {
        white: { user: { name: 'GM_TopSeed', title: 'GM' }, rating: 2945 },
        black: { user: { name: 'IM_Challenger', title: 'IM' }, rating: 2805 },
      },
      opening: { eco: 'E20', name: 'Nimzo-Indian Defense' },
    }) + '\n';

  const lichessStreamers = [
    {
      name: 'EricRosen',
      title: 'IM',
      stream: {
        service: 'twitch',
        status: 'Live FIDE Blitz Commentary',
        lang: 'en',
      },
      streamer: {
        name: 'Eric Rosen',
        twitch: 'https://www.twitch.tv/imrosen',
      },
    },
  ];

  const chessComStreamers = {
    streamers: [
      {
        username: 'IMRosen',
        is_live: true,
        twitch_url: 'https://twitch.tv/imrosen',
        platforms: [
          {
            type: 'twitch',
            stream_url: 'https://twitch.tv/imrosen',
            is_live: true,
            is_main_live_platform: true,
          },
        ],
      },
      {
        username: 'Bikfoot',
        is_live: true,
        twitch_url: 'https://twitch.tv/bikfoot',
        platforms: [
          {
            type: 'twitch',
            stream_url: 'https://twitch.tv/bikfoot',
            is_live: true,
            is_main_live_platform: true,
          },
        ],
      },
    ],
  };

  await page.route('https://lichess.org/api/broadcast/top', (route) =>
    route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      contentType: 'application/json',
      body: JSON.stringify(broadcastTop),
    }),
  );
  await page.route(
    'https://lichess.org/api/broadcast/fide-blitz-2026',
    (route) =>
      route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        contentType: 'application/json',
        body: JSON.stringify(broadcastTour),
      }),
  );
  await page.route(
    'https://lichess.org/api/broadcast/-/-/round-1-live',
    (route) =>
      route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        contentType: 'application/json',
        body: JSON.stringify(broadcastRound),
      }),
  );
  await page.route(
    'https://lichess.org/api/stream/broadcast/round/round-1-live.pgn',
    (route) =>
      route.fulfill({
        status: 200,
        headers: CORS_HEADERS,
        contentType: 'application/x-chess-pgn',
        body: `${SAMPLE_BROADCAST_PGN}\n\n\n`,
      }),
  );
  await page.route('https://lichess.org/api/tv/channels', (route) =>
    route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      contentType: 'application/json',
      body: JSON.stringify(tvChannels),
    }),
  );
  await page.route('https://lichess.org/api/tv/*/feed', (route) =>
    route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      contentType: 'application/x-ndjson',
      body:
        JSON.stringify({
          t: 'featured',
          d: {
            id: 'tvgame01',
            orientation: 'white',
            players: [
              {
                color: 'white',
                user: { name: 'GM_TopSeed', title: 'GM' },
                rating: 2945,
                seconds: 180,
              },
              {
                color: 'black',
                user: { name: 'IM_Challenger', title: 'IM' },
                rating: 2805,
                seconds: 175,
              },
            ],
            fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
          },
        }) +
        '\n' +
        JSON.stringify({
          t: 'fen',
          d: {
            fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1',
            lm: 'd2d4',
            wc: 178,
            bc: 175,
          },
        }) +
        '\n',
    }),
  );
  await page.route('https://lichess.org/api/tv/*?*', (route) =>
    route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      contentType: 'application/x-ndjson',
      body: tvGamesNdjson,
    }),
  );
  await page.route('https://lichess.org/api/stream/game/*', (route) =>
    route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      contentType: 'application/x-ndjson',
      body:
        JSON.stringify({
          id: 'tvgame01',
          speed: 'blitz',
          status: { name: 'started' },
          fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1',
          lastMove: 'd2d4',
          wc: 178,
          bc: 175,
          players: {
            white: { user: { name: 'GM_TopSeed', title: 'GM' }, rating: 2945 },
            black: {
              user: { name: 'IM_Challenger', title: 'IM' },
              rating: 2805,
            },
          },
        }) + '\n',
    }),
  );
  await page.route('https://lichess.org/game/export/*', (route) =>
    route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      contentType: 'application/x-chess-pgn',
      body: SAMPLE_TV_EXPORT_PGN,
    }),
  );
  await page.route('https://lichess.org/api/streamer/live', (route) =>
    route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      contentType: 'application/json',
      body: JSON.stringify(lichessStreamers),
    }),
  );
  await page.route('https://api.chess.com/pub/streamers', (route) =>
    route.fulfill({
      status: 200,
      headers: CORS_HEADERS,
      contentType: 'application/json',
      body: JSON.stringify(chessComStreamers),
    }),
  );
}

async function checkWatchMobile(browser, base) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    const guard = attachPageErrorGuard(page, { base });
    await installWatchMocks(page);
    const button = (name) => page.getByRole('button', { name, exact: true });

    await page.goto(base);
    await page
      .getByRole('heading', { name: 'OpenChess', exact: true })
      .waitFor();

    // 1. Train tab renders Coming Soon cleanly
    await button('Train').tap();
    await page
      .getByRole('heading', { name: 'Train', exact: true })
      .first()
      .waitFor();
    await page.getByText('Coming Soon', { exact: true }).waitFor();

    // 2. Watch tab renders Events Today, Streamers (deduplicated!), Playing Now, and Broadcast Schedule
    await button('Watch').tap();
    await page.getByRole('heading', { name: 'Watch', exact: true }).waitFor();
    const eventsRegion = page.getByRole('region', { name: 'Events Today' });
    await eventsRegion.getByText('FIDE World Blitz 2026 | Open').waitFor();
    await page.getByText('Eric Rosen').waitFor();
    await page.getByText('Bikfoot').waitFor();
    assert.equal(
      await page.getByText('IMRosen').count(),
      0,
      'Duplicate Twitch handle IMRosen was merged into Eric Rosen',
    );
    await page.getByText('GM_TopSeed').waitFor();
    await page.getByText('Broadcast Schedule').waitFor();
    const hubLiveDot = eventsRegion.locator(
      '[class*="liveBadge"] [class*="liveDot"]',
    );
    await hubLiveDot.waitFor();
    const pulseAnim = await hubLiveDot.evaluate(
      (el) => getComputedStyle(el, '::after').animationName,
    );
    assert.ok(
      pulseAnim && pulseAnim !== 'none',
      `LIVE badge dot has GPU pulse animation (got ${pulseAnim})`,
    );
    await assertUiHygiene(page, { label: 'mobile watch hub', mobile: true });

    // 3. Drill down into FIDE Event -> Board 1 -> verify 0 px fixed board geometry on Flip & Eval toggle
    await eventsRegion
      .getByRole('button', { name: /FIDE World Blitz 2026/ })
      .tap();
    await page.getByText('Carlsen, Magnus').waitFor();
    await page.getByRole('button', { name: /Carlsen, Magnus/ }).tap();
    const board = page.locator('.guided-board');
    await board.waitFor();
    await page.waitForFunction(
      () =>
        !document.querySelector(
          '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop',
        ),
    );
    const boxInitial = await board.boundingBox();
    assert.ok(
      boxInitial && boxInitial.width > 300,
      'Watch board renders visibly',
    );

    await button('Flip board').tap();
    assert.deepEqual(
      await board.boundingBox(),
      boxInitial,
      'Flip preserves 0 px fixed-board geometry',
    );

    await page.getByRole('button', { name: 'Eval', exact: true }).tap();
    assert.deepEqual(
      await board.boundingBox(),
      boxInitial,
      'Eval toggle preserves 0 px fixed-board geometry',
    );

    // Board sounds quick toggle on Mobile Watch board (defaults OFF, 0 px shift)
    const soundBtn = page.getByRole('button', {
      name: 'Board sounds',
      exact: true,
    });
    await soundBtn.waitFor();
    assert.equal(
      await soundBtn.getAttribute('aria-pressed'),
      'false',
      'Watch board sounds default OFF',
    );
    await soundBtn.tap();
    assert.equal(await soundBtn.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(
      await board.boundingBox(),
      boxInitial,
      'Board sounds toggle preserves 0 px fixed-board geometry',
    );
    await soundBtn.tap();

    // 4. 1-tap Review handoff into OpenChess Game Review
    await button('Review').tap();
    await page
      .getByRole('heading', { name: 'Game Review', exact: true })
      .waitFor();

    guard.assertClean('mobile watch page, console, and network errors');
  } finally {
    await context.close();
  }
}

async function checkWatchDesktop(browser, base) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });
  try {
    const page = await context.newPage();
    const guard = attachPageErrorGuard(page, { base });
    await installWatchMocks(page);

    await page.goto(base);
    await page
      .locator('.desktop-sidebar')
      .getByRole('button', { name: 'Watch', exact: true })
      .waitFor();

    // Click Watch in the Desktop left sidebar
    await page
      .locator('.desktop-sidebar')
      .getByRole('button', { name: 'Watch', exact: true })
      .click();
    await page.getByRole('heading', { name: 'Watch', exact: true }).waitFor();
    await page
      .getByRole('region', { name: 'Events Today' })
      .getByText('FIDE World Blitz 2026 | Open')
      .waitFor();
    await page.getByText('GM_TopSeed').waitFor();
    await page.getByText('Eric Rosen').waitFor();
    await assertUiHygiene(page, { label: 'desktop watch hub', mobile: false });

    // Open Live TV workspace and verify 1280x720 fit with zero clipped controls
    await page.getByRole('tab', { name: 'Live TV', exact: true }).click();
    await page.getByText('GM_TopSeed').first().waitFor();
    const reviewBtn = page.getByRole('button', {
      name: 'Review Game',
      exact: true,
    });
    await reviewBtn.waitFor();
    const btnBox = await reviewBtn.boundingBox();
    assert.ok(
      btnBox && btnBox.y + btnBox.height <= 720,
      'Desktop Watch Review Game CTA fits inside 1280x720 viewport without clipping',
    );

    // 1-click Review Game handoff
    await reviewBtn.click();
    await page
      .getByRole('heading', { name: 'Game Review', exact: true })
      .waitFor();

    guard.assertClean('desktop watch page, console, and network errors');
  } finally {
    await context.close();
  }
}

module.exports = {
  installWatchMocks,
  checkWatchMobile,
  checkWatchDesktop,
};
