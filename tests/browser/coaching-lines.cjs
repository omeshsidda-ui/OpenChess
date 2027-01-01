const assert = require('node:assert/strict');
const { credits } = require('./skills.cjs');
async function checkCoachingLines(
  page,
  { browserBack = false, checkBoard } = {},
) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const marks = page.locator('.review-board .teaching-mark');
  const arrows = page.locator('.review-board .board-arrow');
  async function toggle(name) {
    await button(browserBack ? 'More options' : 'Review settings').click();
    if (browserBack) {
      const arrowsSelect = page.getByRole('combobox', {
        name: 'Arrows',
        exact: true,
      });
      const current = await arrowsSelect.inputValue();
      const next =
        name === 'Coach marks'
          ? current === 'both'
            ? 'best'
            : current === 'best'
              ? 'both'
              : current === 'coach'
                ? 'off'
                : 'coach'
          : current === 'both'
            ? 'coach'
            : current === 'coach'
              ? 'both'
              : current === 'best'
                ? 'off'
                : 'best';
      await arrowsSelect.selectOption(next);
      await page.goBack();
    } else {
      await page.getByRole('switch', { name, exact: true }).click();
      await button('Done').click();
    }
    await button('Show consequence').waitFor();
    await checkBoard?.(name);
  }
  await page.locator('.mark-description').waitFor();
  assert.equal(await marks.count(), 0);
  await page.evaluate(() => {
    const synth = window.speechSynthesis;
    window.events = [];
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
    synth.getVoices = () => [
      { lang: 'en-US', localService: false, name: 'Remote' },
    ];
    synth.speak = (line) => window.events.push([line.voice.name, line.text]);
    synth.cancel = () => window.events.push('cancel');
    synth.dispatchEvent(new Event('voiceschanged'));
  });
  const settings = page.locator('.coach-settings summary');
  const voice = page.getByRole('switch', {
    name: browserBack ? 'Voice' : 'Coach voice',
    exact: true,
  });
  const avatar = page.getByRole('switch', {
    name: browserBack ? 'Show Coach Avatar' : 'Show avatar',
  });
  if (browserBack) {
    const bubble = page.locator('.coach-bubble');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await bubble.evaluate((el) => {
      el.scrollTop = 0;
      const touch = (clientY) =>
        new Touch({ identifier: 1, target: el, clientY, clientX: 110 });
      el.dispatchEvent(
        new TouchEvent('touchstart', { bubbles: true, touches: [touch(80)] }),
      );
      el.dispatchEvent(
        new TouchEvent('touchend', {
          bubbles: true,
          changedTouches: [touch(140)],
        }),
      );
    });
    await button('Analyze game').waitFor();
    await checkBoard('coach pull');
    await button('Settings').click();
    await page
      .getByRole('heading', { name: 'Settings', exact: true })
      .waitFor();
    await page.goBack();
    await button('Restore coach').click();
    await checkBoard('restore coach');
    await button('Show coach controls').click();
    await button('Restore coach').click();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await button('More options').click();
  }
  if (!browserBack) {
    await button('Review settings').click();
    await settings.click();
  }
  const choose = (name) => page.getByRole('combobox', { name, exact: true });
  await choose('Coach').selectOption('Pip');
  await choose('Tone').selectOption('Encouraging');
  await avatar.uncheck();
  await voice.check();
  await page.getByText(/No local English voice/).waitFor();
  assert.deepEqual(await page.evaluate(() => window.events), []);
  assert.deepEqual(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('openchess-coach')),
    ),
    { name: 'Pip', tone: 'Encouraging', avatar: false, voice: true },
  );
  if (browserBack) await page.goBack();
  else await button('Done').click();
  await page
    .getByText(/Take your time/)
    .first()
    .waitFor();
  assert.equal(await page.locator('.coach-avatar').count(), 0);
  await checkBoard?.('hidden avatar');
  await page.evaluate(() => {
    const synth = window.speechSynthesis;
    const remote = synth.getVoices()[0];
    synth.getVoices = () => [
      remote,
      { lang: 'en-US', localService: true, name: 'Local' },
    ];
    synth.dispatchEvent(new Event('voiceschanged'));
  });
  await page.waitForFunction(() => window.events.length > 0);
  const first = await page.evaluate(() => window.events[0]);
  assert.equal(first[0], 'Local');
  assert.match(first[1], /^Take your time/);
  // Spoken text normalizes SAN while displayed coach text preserves raw SAN.
  assert.doesNotMatch(first[1], /\b[KQRBN][a-h]?[1-8]?x?[a-h][1-8][+#]?\b/);
  assert.match(first[1], /knight|queen|bishop|rook|king|checkmate|takes/i);
  await page
    .getByText(/Qxf7#|Nf6/)
    .first()
    .waitFor();
  await checkBoard?.('coach voice button');
  await page.evaluate(async () => {
    speechSynthesis.dispatchEvent(new Event('voiceschanged'));
    await new Promise(requestAnimationFrame);
  });
  assert.equal(await page.evaluate(() => window.events.length), 1);
  // Verify Stop + Replay coach voice icon button in the title row.
  await button('Stop coach voice').click();
  await page.waitForFunction(() => window.events.at(-1) === 'cancel');
  await button('Replay coach voice').click();
  await page.waitForFunction(() => window.events.length >= 3);
  assert.equal(await page.evaluate(() => window.events[2][0]), 'Local');
  await checkBoard?.('coach voice replay');
  const stopped = async () => {
    await page.waitForFunction(() => window.events.at(-1) === 'cancel');
  };
  await button('Previous move').click();
  await page.waitForFunction(() => window.events.length >= 5);
  assert.equal(await page.evaluate(() => window.events[3]), 'cancel');
  // Pin the tap cadence; separate Playwright clicks can exceed the debounce on slow CI.
  const clockTime = Date.now();
  await page.clock.install({ time: clockTime });
  await page.clock.pauseAt(clockTime + 1000);
  const beforeRapid = await page.evaluate(() => window.events.length);
  const rapidSpoken = () =>
    page.evaluate(
      (n) => window.events.slice(n).filter((e) => Array.isArray(e)),
      beforeRapid,
    );
  try {
    // Dispatch to the real controls without waiting on paused animation frames.
    await button('Next move').dispatchEvent('click');
    await page.clock.runFor(50);
    await button('Previous move').dispatchEvent('click');
    await page.clock.runFor(50);
    await button('Next move').dispatchEvent('click');
    await page.clock.runFor(150);
    assert.equal((await rapidSpoken()).length, 0);
    await page.clock.runFor(300);
    assert.equal((await rapidSpoken()).length, 1);
  } finally {
    await page.clock.resume();
  }
  await button('Show consequence').click();
  await stopped();
  await button('Hide line').click();
  await button('Retry mistake').click();
  await stopped();
  const count = await page.evaluate(() => window.events.length);
  await button('Hint').click();
  assert.equal(await page.evaluate(() => window.events.length), count);
  await button('Exit retry').click();
  await button(browserBack ? 'More options' : 'Review settings').click();
  if (
    !browserBack &&
    (await settings.locator('..').getAttribute('open')) === null
  )
    await settings.click();
  await voice.uncheck();
  await stopped();
  await avatar.check();
  await page.locator('img[alt=Pip]').waitFor();
  await choose('Coach').selectOption('Leo');
  await choose('Tone').selectOption('Direct');
  if (!browserBack) await settings.click();
  if (browserBack) await page.goBack();
  else await button('Done').click();
  await checkBoard?.('coach preferences reset');
  // Verify 1-tap speaker button enables voice & speaks immediately without Settings.
  const beforeOneTap = await page.evaluate(() => window.events.length);
  await button('Enable coach voice').click();
  await page.waitForFunction((n) => window.events.length > n, beforeOneTap);
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('openchess-coach')).voice,
    ),
    true,
  );
  await checkBoard?.('1-tap coach voice');
  await button('Stop coach voice').click();
  await stopped();
  // Verify tap-avatar quick coach switcher without moving the board.
  await page.locator('.coach-avatar').first().click();
  const quickMenu = page.getByRole('group', { name: 'Coach quick settings' });
  await quickMenu.waitFor();
  await quickMenu.getByRole('button', { name: 'Pip', exact: true }).click();
  await page.locator('img[alt=Pip]').first().waitFor();
  await quickMenu.getByRole('button', { name: 'Leo', exact: true }).click();
  await quickMenu
    .getByRole('switch', { name: 'Auto-speak', exact: true })
    .uncheck();
  await page.keyboard.press('Escape');
  await quickMenu.waitFor({ state: 'detached' });
  await checkBoard?.('coach quick menu');
  assert.equal(await arrows.count(), 1);
  await toggle('Coach marks');
  assert.equal(await marks.count(), 0);
  assert.equal(await arrows.getAttribute('data-role'), 'best');
  await toggle('Best move arrow');
  assert.equal(await arrows.count(), 0);
  await toggle('Coach marks');
  assert.equal(await arrows.getAttribute('data-role'), 'plan');
  await toggle('Best move arrow');
  assert.equal(await arrows.count(), 1);
  const beforeTemporaryLines = await credits(page);
  await button('Show consequence').click();
  await page.getByText('Verified line · Nf6', { exact: true }).waitFor();
  await checkBoard?.('line replay');
  await button('Pause').waitFor();
  await button('f7 white queen').waitFor();
  await page.getByText('Verified line · Qxf7#', { exact: true }).waitFor();
  const strip = page.getByRole('group', { name: 'Line moves' });
  await strip.getByRole('button', { name: 'Nf6', exact: true }).click();
  await button('Show').waitFor();
  await button('Previous line move').click();
  await button('g8 black knight').waitFor();
  await checkBoard?.('line parent');
  await page.keyboard.press('ArrowRight');
  await button('f6 black knight').waitFor();
  await button('Next line move').click();
  await button('Replay').click();
  await button('Pause').click();
  await button('Hide line').click();
  await button('f6 black knight').waitFor();

  await button('Show better line').click();
  await button('g6 black pawn').waitFor();
  await page.getByText(/g6 attacks the queen on h5/).waitFor();
  await page.getByText(/Line estimate -0.32 for White/).waitFor();
  await button('Highlight h5').click();
  await page.locator('.teaching-mark[data-role=focus]').waitFor();
  await checkBoard?.('best preview');
  await button('Show').click();
  await button('g4 white queen').waitFor();
  await page
    .locator('.teaching-mark[data-role=focus]')
    .waitFor({ state: 'detached' });
  if (browserBack) await page.goBack();
  else await page.keyboard.press('Escape');
  await button('f6 black knight').waitFor();
  await button('Show better line').waitFor();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button('Show consequence').click();
  await button('Show').waitFor();
  await button('Next line move').click();
  await button('f7 white queen').waitFor();
  await button('Hide line').click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await button('Retry mistake').click();
  assert.equal(await marks.count(), 0);
  assert.equal(await arrows.count(), 0);
  await button('g8 black knight').click();
  await button('f6').click();
  await page.getByText(/After Nf6, White can play Qxf7#/).waitFor();
  await checkBoard?.('searched reply');
  await button('Replay punishment').click();
  await button('f6 black knight').waitFor();
  await button('Next replay move').click();
  await button('f7 white queen').waitFor();
  await checkBoard?.('searched mate');
  await button('Try again').click();
  await button('g8 black knight').waitFor();

  // Hold the response so exiting cannot race a fast worker. Supply a
  // deterministic close pair on the second attempt, independent of CPU speed.
  await page.evaluate(() => {
    const post = Worker.prototype.postMessage;
    window.retryJobs = [];
    Worker.prototype.postMessage = function (data, ...args) {
      if (!data.recommendation) return post.call(this, data, ...args);
      const job = { cancelled: false };
      const terminate = this.terminate.bind(this);
      this.terminate = () => {
        job.cancelled = true;
        terminate();
      };
      job.complete = () => {
        const ranking = (depth) => {
          const reference = {
            depth,
            cp: -20,
            mate: null,
            pv: [data.recommendation, 'h5f3'],
          };
          const played = {
            depth,
            cp: -14,
            mate: null,
            pv: [data.compareMove, 'h5f3'],
          };
          return { best: reference, reference, played, runnerUp: played };
        };
        const candidates = {
          source: 'openchess-local',
          parentFen: data.fen,
          ...ranking(4),
          previous: ranking(3),
        };
        this.dispatchEvent(
          new MessageEvent('message', {
            data: { result: { ...candidates.best, candidates } },
          }),
        );
      };
      window.retryJobs.push(job);
    };
    window.restoreWorker = () => {
      Worker.prototype.postMessage = post;
    };
  });
  const tryQueen = async () => {
    await button('d8 black queen').click();
    await button('e7').click();
    await page.getByText(/Checking Qe7/).waitFor();
  };
  await tryQueen();
  if (browserBack) await page.goBack();
  else await button('Exit retry').click();
  await button('f6 black knight').waitFor();
  await page.waitForFunction(() => window.retryJobs[0]?.cancelled);
  await button('Retry mistake').click();
  await tryQueen();
  await page.evaluate(() => window.retryJobs[0].complete());
  await page.getByText(/Checking Qe7/).waitFor();
  await page.evaluate(() => {
    window.retryJobs[1].complete();
    window.restoreWorker();
  });
  await page.getByText(/Good alternative. Qe7/).waitFor();
  await button('f6 black knight').waitFor();
  await checkBoard?.('alternative accepted');
  await require('./exploration.cjs')(page, checkBoard, browserBack);
  assert.deepEqual(
    await credits(page),
    beforeTemporaryLines,
    'replay, retry, and exploration do not earn skill credit',
  );
}

module.exports = { checkCoachingLines };
