const assert = require('node:assert/strict');
const { attachPageErrorGuard } = require('./page-errors.cjs');

module.exports = async function checkBoardSounds(browser, base, mobile) {
  const context = await browser.newContext({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
    hasTouch: mobile,
  });
  try {
    const page = await context.newPage();
    const guard = attachPageErrorGuard(page, { base });
    await page.addInitScript(() => {
      // Keep the native decoder and playback, and identify the buffer that actually starts.
      const requests = new WeakMap();
      const clips = new WeakMap();
      window.boardSounds = { loaded: [], played: [], synthCount: 0 };
      const arrayBuffer = Response.prototype.arrayBuffer;
      Response.prototype.arrayBuffer = async function () {
        const buffer = await arrayBuffer.call(this);
        const name = new URL(this.url, location.href).pathname.match(
          /\/sounds\/([a-z-]+)\.mp3$/,
        )?.[1];
        if (name) requests.set(buffer, name);
        return buffer;
      };
      const decode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = async function (buffer) {
        const name = requests.get(buffer);
        const decoded = await decode.call(this, buffer);
        if (name) {
          clips.set(decoded, name);
          window.boardSounds.loaded.push(name);
        }
        return decoded;
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        start.apply(this, args);
        if (clips.has(this.buffer))
          window.boardSounds.played.push(clips.get(this.buffer));
      };
      const oscStart = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        oscStart.apply(this, args);
        window.boardSounds.synthCount += 1;
      };
    });

    const button = (name) => page.getByRole('button', { name, exact: true });
    const toggle = button('Board sounds');
    const boardSetting = page.getByRole('switch', { name: 'Board sounds' });
    const hapticsSetting = page.getByRole('switch', {
      name: 'Haptic feedback',
    });
    const expectPlayed = async (...clips) => {
      await page.waitForFunction(
        (count) => window.boardSounds.played.length >= count,
        clips.length,
      );
      assert.deepEqual(
        await page.evaluate(() => window.boardSounds.played),
        clips,
      );
    };
    const expectSilent = async (...clips) => {
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () => requestAnimationFrame(() => requestAnimationFrame(resolve)),
              30,
            ),
          ),
      );
      assert.deepEqual(
        await page.evaluate(() => window.boardSounds.played),
        clips,
      );
    };
    const loaded = () =>
      page.waitForFunction(() => window.boardSounds.loaded.length === 7);
    await page.goto(base);

    if (mobile) {
      await button('More').tap();
      await button('Board & Gameplay').tap();
      assert.equal(await boardSetting.isChecked(), false);
      assert.equal(await hapticsSetting.isChecked(), true);
      assert.deepEqual(
        await page.evaluate(() => window.boardSounds.loaded),
        [],
      );
      if (process.env.BOARD_SOUNDS_SCREENSHOT) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: process.env.BOARD_SOUNDS_SCREENSHOT });
      }
      await hapticsSetting.tap();
      assert.equal(await hapticsSetting.isChecked(), false);
      await boardSetting.tap();
      await loaded();
      await button('Go back').tap();
      await button('Game Review').tap();
      await page.getByRole('button', { name: /Scholar/ }).tap();
      await expectPlayed('start');
      await button('Start review').tap();
      await page.waitForFunction(
        () =>
          !document.querySelector(
            '.oc-nav-pane.is-entering-push, .oc-nav-pane.is-entering-pop',
          ),
      );
      const board = page.locator('.guided-board');
      const box = await board.boundingBox();
      assert.ok(box);
      await button('Show consequence').tap();
      await button('f7 white queen').waitFor();
      await expectPlayed('start', 'game-end');
      const frames = page.locator('.line-track button');
      await frames.first().tap();
      await button('g8 black knight').waitFor();
      await expectSilent('start', 'game-end');
      await frames.last().tap();
      await button('f7 white queen').waitFor();
      await expectSilent('start', 'game-end');
      await button('Previous line move').tap();
      await expectPlayed('start', 'game-end', 'game-end');
      await page.goBack();
      await button('Previous move').tap();
      const steppedBack = ['start', 'game-end', 'game-end', 'move'];
      await expectPlayed(...steppedBack);
      await button('More options').tap();
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
      await toggle.tap();
      await page.goBack();
      assert.deepEqual(await board.boundingBox(), box);
      await button('Next move').tap();
      await expectSilent(...steppedBack);
      await page.reload();
      await button('More').tap();
      await button('Board & Gameplay').tap();
      assert.equal(await boardSetting.isChecked(), false);
      assert.equal(await hapticsSetting.isChecked(), false);
      await hapticsSetting.tap();
      assert.equal(await hapticsSetting.isChecked(), true);
    } else {
      await button('Learn').click();
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
      assert.deepEqual(
        await page.evaluate(() => window.boardSounds.loaded),
        [],
      );
      await toggle.click();
      await loaded();
      const importGame = async (input) => {
        await page.getByRole('button', { name: /^import game$/i }).click();
        await page.getByPlaceholder(/\[White/).fill(input);
        await button('Open game').click();
        await button('Start review').click();
      };
      await importGame('1. e4 a6 2. e5 d5 3. exd6 *');
      await expectPlayed('start');
      await button('Play moves').click();
      const played = ['start', 'move', 'move', 'move', 'move', 'capture'];
      await expectPlayed(...played);
      await button('Previous move').click();
      const rewound = [...played, 'capture'];
      await expectPlayed(...rewound);
      await button('First move').click();
      await expectSilent(...rewound);
      await button('Last move').click();
      await expectSilent(...rewound);

      await importGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
      await expectPlayed(...rewound, 'start');
      await button('Explore position').click();
      await button('e1 white king').click();
      await button('g1').click();
      const explored = [...rewound, 'start', 'slide'];
      await expectPlayed(...explored);
      await button('Previous line move').click();
      await expectPlayed(...explored, 'slide');
      await button('Next line move').click();
      await expectPlayed(...explored, 'slide', 'slide');
      await importGame('[Result "1-0"]\n\n1. e4 f6 2. Qh5+ g6 1-0');
      const check = [
        ...explored,
        'slide',
        'slide',
        'start',
        'move',
        'move',
        'check',
        'game-end',
      ];
      await button('Play moves').click();
      await expectPlayed(...check);

      await importGame(
        '[SetUp "1"]\n[FEN "8/P7/7k/8/8/8/8/7K w - - 0 1"]\n\n1. a8=Q *',
      );
      await button('Next move').click();
      await expectPlayed(...check, 'start', 'promote');

      await importGame('1. d4 d5 *');
      await expectPlayed(...check, 'start', 'promote', 'start');
      await page.reload();
      await button('Learn').click();
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
      await expectSilent();
      await importGame('1. d4 d5 *');
      await button('Next move').click();
      await expectPlayed('start', 'move');
      await page.reload();
      await button('Learn').click();
      await toggle.click();
      await page.reload();
      await importGame('1. d4 d5 *');
      await button('Next move').click();
      await expectSilent();
      assert.deepEqual(
        await page.evaluate(() => window.boardSounds.loaded),
        [],
      );
    }
    guard.assertClean('board-sounds page, console, and network errors');
  } finally {
    await context.close();
  }
};
