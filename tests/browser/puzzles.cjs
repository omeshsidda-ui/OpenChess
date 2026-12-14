const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const out = '/tmp/openchess-qa/screenshots/puzzles';
const pack = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, '../../apps/web/src/data/puzzles.json'),
    'utf8',
  ),
);

async function loadChessCtor() {
  const mod = await import(
    '../../apps/web/node_modules/chess.js/dist/esm/chess.js'
  );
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
        document.querySelector('[data-puzzle-id]')?.getAttribute('data-status') ===
        'playing' ||
        document.querySelector('.puzzle-feedback')?.getAttribute('data-status') ===
        'playing',
    );
    await playBoardUci(page, puzzle.moves[i], mobile);
    if (i + 2 < puzzle.moves.length) {
      await page.waitForFunction(
        (expectedSteps) =>
          document.querySelectorAll('.puzzle-move-chip, .mobile-puzzles .guided-strip button')
            .length >= expectedSteps,
        i + 2,
      );
    }
  }
  await page.waitForFunction(() => {
    const el =
      document.querySelector('.mobile-puzzles') ||
      document.querySelector('.puzzle-feedback');
    return el?.getAttribute('data-status') === 'solved';
  });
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

    // Open Puzzles via sidebar submenu
    await page.getByRole('button', { name: 'Puzzles', exact: true }).hover();
    const menu = page.getByRole('menu', { name: 'Puzzles menu' });
    await menu.waitFor();
    await menu.getByRole('menuitem', { name: 'Puzzles', exact: true }).waitFor();
    await menu.getByRole('menuitem', { name: 'Daily Puzzle', exact: true }).waitFor();
    await menu.getByRole('menuitem', { name: 'By Theme', exact: true }).waitFor();
    await menu.getByRole('menuitem', { name: 'Puzzles', exact: true }).click();

    await page.getByRole('heading', { name: 'Puzzles', exact: true }).waitFor();
    await page.locator('[data-puzzle-id]').first().waitFor();
    assert.ok(puzzleRequests.length > 0, 'Puzzles lazy-loads puzzle pack');

    const board = page.locator('.chessboard');
    const frame = await board.boundingBox();
    assert.ok(frame, 'desktop puzzle board rendered');
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollHeight === innerHeight &&
          document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
      'desktop puzzles fits 1280x720 without scroll',
    );

    // Find a puzzle that has a non-mate wrong move
    let puzzleId = await page
      .locator('[data-puzzle-id]')
      .first()
      .getAttribute('data-puzzle-id');
    let puzzle = pack.find((p) => p.id === puzzleId);
    let wrongMove = findWrongNonMateMove(Chess, puzzle);
    if (!wrongMove) {
      await page.getByRole('button', { name: 'Next Puzzle' }).click();
      puzzleId = await page
        .locator('[data-puzzle-id]')
        .first()
        .getAttribute('data-puzzle-id');
      puzzle = pack.find((p) => p.id === puzzleId);
      wrongMove = findWrongNonMateMove(Chess, puzzle);
    }
    assert.ok(wrongMove, 'found legal non-mate wrong move');

    // Use Hint -> highlights piece square
    await page.getByRole('button', { name: 'Hint', exact: true }).click();
    const expectedFrom = puzzle.moves[1].slice(0, 2);
    await page
      .locator(squareSelector(expectedFrom))
      .locator('.teaching-mark[data-role="focus"]')
      .waitFor();
    assert.deepEqual(await board.boundingBox(), frame, 'Hint keeps board fixed');

    // Play wrong move -> verify feedback + rating drop -> click Retry
    await playBoardUci(page, wrongMove, false);
    await page.locator('.puzzle-feedback[data-status="wrong"]').waitFor();
    assert.ok(
      Number(await page.getByTestId('puzzle-rating').innerText().then((s) => s.match(/^\d+/)?.[0])) < 1200,
      'rating decreases on first wrong move',
    );
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await page.locator('.puzzle-feedback[data-status="playing"]').waitFor();
    assert.deepEqual(await board.boundingBox(), frame, 'Retry keeps board fixed');

    // Solve the puzzle
    await solveActivePuzzle(page, false);
    await page.getByText(/Puzzle solved!/).waitFor();
    assert.equal(await page.getByTestId('puzzle-solved').innerText(), '1');
    assert.equal(await page.getByTestId('puzzle-streak').innerText(), '1d');
    assert.deepEqual(await board.boundingBox(), frame, 'Solve keeps board fixed');

    // Dark & Light screenshots at 1280x720
    await page.screenshot({ path: `${out}/desktop-puzzles-dark-1280x720.png` });
    await page.locator('.theme-btn').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    await page.screenshot({ path: `${out}/desktop-puzzles-light-1280x720.png` });
    await page.locator('.theme-btn').click();

    // Filter by theme -> Mate, then Next Puzzle -> Solution -> Explore Position
    await page.getByRole('button', { name: 'Mate', exact: true }).click();
    await page.locator('.puzzle-feedback[data-status="playing"]').waitFor();
    await page.getByRole('button', { name: 'Solution', exact: true }).click();
    await page.locator('.puzzle-feedback[data-status="solution"]').waitFor();
    await page.getByRole('button', { name: 'Explore Position', exact: true }).click();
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
    await page.getByRole('heading', { name: 'OpenChess', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);

    // Home does NOT eagerly load puzzles
    assert.deepEqual(puzzleRequests, [], 'Mobile Home does not load puzzle pack');

    // Tap bottom Puzzles tab
    await page.getByRole('button', { name: 'Puzzles', exact: true }).tap();
    await page.locator('.mobile-puzzles').waitFor();
    await page.locator('.mobile-puzzles .guided-board').waitFor();
    assert.ok(puzzleRequests.length > 0, 'Mobile Puzzles lazy-loads puzzle pack');

    let boardBox;
    const checkBoard = async (label) => {
      const box = await page.locator('.mobile-puzzles .guided-board').boundingBox();
      assert.ok(box, `${label}: missing .guided-board`);
      assert.equal(box.width, 390, `${label}: full width 390`);
      assert.equal(box.height, 390, `${label}: square height 390`);
      assert.equal(box.x, 0, `${label}: x=0`);
      if (!boardBox) boardBox = box;
      else assert.deepEqual(box, boardBox, `${label}: .guided-board moved`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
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
      await page.getByRole('button', { name: 'Next', exact: true }).tap();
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

    // Solve puzzle
    await solveActivePuzzle(page, true);
    await page.getByText(/Puzzle solved!/).waitFor();
    await checkBoard('mobile puzzles solved');

    await page.screenshot({ path: `${out}/mobile-puzzles-dark-390x844.png` });

    // Light mode screenshot via localStorage + reload or More -> Dark mode toggle before entering
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'light';
      localStorage.setItem('openchess-theme', 'light');
    });
    await page.locator('.mobile-puzzles').evaluate((el) => {
      el.classList.remove('dark');
      el.classList.add('light');
    });
    await page.screenshot({ path: `${out}/mobile-puzzles-light-390x844.png` });
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'dark';
      localStorage.setItem('openchess-theme', 'dark');
    });
    await page.locator('.mobile-puzzles').evaluate((el) => {
      el.classList.remove('light');
      el.classList.add('dark');
    });

    // Open Mode & Theme sheet, pick Mate, check board fixed
    await page.getByRole('button', { name: 'Filter puzzles', exact: true }).tap();
    await page.getByRole('button', { name: 'Mate', exact: true }).tap();
    await page.locator('.mobile-puzzles[data-status="playing"]').waitFor();
    await checkBoard('mobile puzzles filtered');

    // 1-tap Explore Position
    await page.getByRole('button', { name: 'Explore Position', exact: true }).tap();
    await page.getByText('Explore position').first().waitFor();

    assert.deepEqual(errors, [], 'mobile puzzles page errors');
  } finally {
    await context.close();
  }
}

module.exports = { checkPuzzlesDesktop, checkPuzzlesMobile };
