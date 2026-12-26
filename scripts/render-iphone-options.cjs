const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright-core');
const output = '/tmp/iphone-studies';
const options = [
  [
    'scoresheet',
    [
      '#f7f8fa',
      '#fff',
      '#191c20',
      '#52606d',
      '#c5ccd4',
      '#244dd8',
      '#fff',
      '#dce1e7',
      '#8394a6',
      '#aac2ff',
    ],
    `
    .guided-header {border-bottom:2px solid var(--ink)}
    .guided-header strong {font:650 22px Plex,sans-serif;letter-spacing:-.04em}
    .guided-body {padding-inline:14px}
    .guided-scrubber {order:-1;margin:6px 0;border-block:1px solid var(--line)}
    .guided-strip button {border:0;border-radius:0;font:13px PlexMono,monospace}
    .guided-coach-title strong {font:600 19px PlexMono,monospace}
    .guided-controls button {border-radius:2px!important}
  `,
  ],
  [
    'night-analysis',
    [
      '#141417',
      '#202025',
      '#f1eff6',
      '#bbb8c8',
      '#42404c',
      '#c3b3ff',
      '#201539',
      '#ccc8d7',
      '#777388',
      '#b8a2ed',
    ],
    `
    .guided-header {border:0;height:62px}.guided-header strong {font:600 19px Plex,sans-serif}
    .guided-eval {order:5;padding-block:8px}.guided-scrubber {order:6;margin:0}
    .guided-coach {background:var(--surface);border:0;border-left:3px solid var(--action);padding:12px 14px;margin:10px 0}
    .guided-coach-title strong {font:650 21px Plex,sans-serif}
    .guided-body {padding-inline:8px}.guided-controls {background:var(--canvas)}
  `,
  ],
  [
    'match-report',
    [
      '#faf6ef',
      '#faf6ef',
      '#271f1a',
      '#67584c',
      '#c8b9a9',
      '#a03922',
      '#fff',
      '#e5d9c6',
      '#aa8c74',
      '#ebbb82',
    ],
    `
    .guided-coach {order:-2;border:0;margin:0;padding:10px 0 13px}
    .guided-coach-title strong {font:700 29px/1.1 Plex,sans-serif;letter-spacing:-.055em}
    .guided-coach p {font:16px/1.35 Plex,sans-serif;margin-bottom:0}
    .guided-header {height:50px}.guided-header strong {font:700 13px PlexMono,monospace;text-transform:uppercase;letter-spacing:.08em}
    .guided-eval {border-top:2px solid var(--ink);padding-top:7px}
    .guided-strip button {border:0;border-radius:0}.guided-controls .guided-secondary {border:0}
  `,
  ],
  [
    'board-first',
    [
      '#fff',
      '#fff',
      '#171717',
      '#555',
      '#ccc',
      '#191919',
      '#fff',
      '#ececec',
      '#919191',
      '#f8cf64',
    ],
    `
    .guided-body {padding:0}.guided-header {border:0;height:52px}.guided-header strong {font:700 20px Plex,sans-serif;letter-spacing:-.05em}
    .guided-eval {order:3;margin:3px 16px}.guided-coach {order:4;border:0;padding:12px 16px}.guided-scrubber {order:5;margin:0 12px}
    .guided-player {padding:0 14px}.guided-board,.guided-files {width:100%}
    .guided-coach-title strong {font:650 24px Plex,sans-serif;letter-spacing:-.04em}
    .guided-controls {border-top:2px solid var(--ink)}.guided-controls .guided-primary {border-radius:0}
    .guided-strip button {border-color:transparent}.guided-strip button.active {border-radius:0}
  `,
  ],
];
(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      ...devices['iPhone 13'],
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    await page.goto('http://127.0.0.1:3000');
    await page.getByRole('button', { name: /Scholar/ }).click();
    await page
      .getByRole('button', { name: 'Start review', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Retry mistake', exact: true })
      .waitFor();
    const coach = await page.locator('.guided-coach').innerText();
    await page.screenshot({ path: '/tmp/openchess-original.png' });
    let fonts = '';
    for (const [family, dir] of [
      ['Plex', 'sans'],
      ['PlexMono', 'mono'],
    ]) {
      for (const weight of [400, 600]) {
        const file =
          'apps/web/public/study-fonts/ibm-plex-' +
          dir +
          '-latin-' +
          weight +
          '-normal.woff2';
        fonts +=
          '@font-face{font-family:' +
          family +
          ';font-weight:' +
          weight +
          ';src:url(data:font/woff2;base64,' +
          fs.readFileSync(file).toString('base64') +
          ') format("woff2")}';
      }
    }
    await page.addStyleTag({ content: fonts });
    for (const [name, values, layout] of options) {
      const keys = [
        'canvas',
        'surface',
        'ink',
        'ink-muted',
        'line',
        'action',
        'on-action',
        'square-light',
        'square-dark',
        'marked',
      ];
      const vars = keys.map((key, i) => '--' + key + ':' + values[i]).join(';');
      const style = await page.addStyleTag({
        content: `.guided { ${vars}; --font-ui:Plex,sans-serif;--font-display:Plex,sans-serif;--accent-ink:var(--ink);--warning-ink:var(--ink) }
        .guided .square-light {background:var(--square-light)}.guided .square-dark {background:var(--square-dark)}
        .guided .last-square {background:var(--marked)}.guided .last-badge {background:var(--ink);color:var(--canvas)}
        .guided .guided-rank {color:#29272b}.guided .board-arrow {color:var(--ink)}
        .guided-eval strong,.guided-strip {font-family:PlexMono,monospace}
        .guided-strip button.active {background:var(--action);color:var(--on-action)}
        ${layout}`,
      });
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      assert.equal(await page.locator('.guided-coach').innerText(), coach);
      assert.equal(await page.locator('.guided-board button').count(), 64);
      const board = await page.locator('.guided-board').boundingBox(),
        footer = await page.locator('.guided-controls').boundingBox();
      assert.ok(
        board.y + board.height <= footer.y + 1 &&
          footer.y + footer.height <= page.viewportSize().height + 1,
      );
      const panel = await page.locator('.guided-coach p').boundingBox();
      assert.ok(
        panel.y + panel.height <= footer.y + 1,
        name + ' coach must fit',
      );
      await page.locator('.guided-strip .active').evaluate((el) => {
        el.parentElement.scrollLeft =
          el.offsetLeft -
          el.parentElement.offsetLeft -
          el.parentElement.clientWidth / 2 +
          el.offsetWidth / 2;
      });
      await page.screenshot({ path: output + '/' + name + '.png' });
      await style.evaluate((el) => el.remove());
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
