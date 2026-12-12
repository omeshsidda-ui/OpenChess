const assert = require('node:assert/strict');
async function checkCoachingLines(
  page,
  { browserBack = false, checkBoard } = {},
) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const marks = page.locator('.review-board .teaching-mark');
  const arrows = page.locator('.review-board .board-arrow');
  async function toggle(name) {
    if (browserBack) await button('More options').click();
    await page.getByRole('switch', { name, exact: true }).click();
    if (browserBack) await page.goBack();
    await button('Show consequence').waitFor();
    await checkBoard?.(name);
  }
  await page.locator('[data-square-mark=f7]').waitFor();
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
  const voice = page.getByRole('switch', { name: 'Coach voice' });
  const avatar = page.getByRole('switch', { name: 'Show avatar' });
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
    await settings.waitFor();
    await page.goBack();
    await button('Restore coach').click();
    await checkBoard('restore coach');
    await button('Show coach controls').click();
    await button('Restore coach').click();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await button('More options').click();
  }
  await settings.click();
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
  await page.evaluate(async () => {
    speechSynthesis.dispatchEvent(new Event('voiceschanged'));
    await new Promise(requestAnimationFrame);
  });
  assert.equal(await page.evaluate(() => window.events.length), 1);
  const stopped = async () => {
    await page.waitForFunction(() => window.events.at(-1) === 'cancel');
  };
  await button('Previous move').click();
  await page.waitForFunction(() => window.events.length >= 3);
  assert.equal(await page.evaluate(() => window.events[1]), 'cancel');
  await button('Next move').click();
  await button('Show consequence').click();
  await stopped();
  await button('Hide line').click();
  await button('Retry mistake').click();
  await stopped();
  const count = await page.evaluate(() => window.events.length);
  await button('Hint').click();
  assert.equal(await page.evaluate(() => window.events.length), count);
  await button('Exit retry').click();
  if (browserBack) await button('More options').click();
  await settings.click();
  await voice.uncheck();
  await stopped();
  await avatar.check();
  await page.locator('img[alt=Pip]').waitFor();
  await choose('Coach').selectOption('Leo');
  await choose('Tone').selectOption('Direct');
  await settings.click();
  if (browserBack) await page.goBack();
  await checkBoard?.('coach preferences reset');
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
  await button('Show consequence').click();
  await page.getByText('Verified line · Nf6', { exact: true }).waitFor();
  await checkBoard?.('line replay');
  await button('Pause').waitFor();
  await button('f7 white q').waitFor();
  await page.getByText('Verified line · Qxf7#', { exact: true }).waitFor();
  const strip = page.getByRole('group', { name: 'Line moves' });
  await strip.getByRole('button', { name: 'Nf6', exact: true }).click();
  await button('Show').waitFor();
  await button('Previous line move').click();
  await button('g8 black n').waitFor();
  await checkBoard?.('line parent');
  await page.keyboard.press('ArrowRight');
  await button('f6 black n').waitFor();
  await button('Next line move').click();
  await button('Replay').click();
  await button('Pause').click();
  await button('Hide line').click();
  await button('f6 black n').waitFor();

  await button('Show better line').click();
  await button('g6 black p').waitFor();
  await page.getByText(/g6 attacks the queen on h5/).waitFor();
  await page.getByText(/Line estimate -0.32 for White/).waitFor();
  await button('Highlight h5').click();
  await page.locator('.teaching-mark[data-role=focus]').waitFor();
  await checkBoard?.('best preview');
  await button('Show').click();
  await button('g4 white q').waitFor();
  await page
    .locator('.teaching-mark[data-role=focus]')
    .waitFor({ state: 'detached' });
  if (browserBack) await page.goBack();
  else await page.keyboard.press('Escape');
  await button('f6 black n').waitFor();
  await button('Show better line').waitFor();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button('Show consequence').click();
  await button('Show').waitFor();
  await button('Next line move').click();
  await button('f7 white q').waitFor();
  await button('Hide line').click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await button('Retry mistake').click();
  assert.equal(await marks.count(), 0);
  assert.equal(await arrows.count(), 0);
  await button('g8 black n').click();
  await button('f6').click();
  await page.getByText(/can’t tell whether it’s as strong/).waitFor();
  await checkBoard?.('long feedback');
  await button('Exit retry').click();
  await button('f6 black n').waitFor();
}

module.exports = { checkCoachingLines };
