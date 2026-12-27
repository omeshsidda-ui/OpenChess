// Run after pnpm build. Optionally override the pinned reference bin with STOCKFISH_DIR.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');
const { Chess } = require(
  require.resolve('chess.js', { paths: [path.resolve('packages/core')] }),
);

function reviewSamples() {
  const board = new Chess();
  board.loadPgn(
    fs.readFileSync(
      'docs/game-review/parity/fixtures/hikaru-jacky72.pgn',
      'utf8',
    ),
  );
  const moves = board.history({ verbose: true });
  const samples = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120].map(
    (ply) => ({ ply, fen: moves[ply].before, played: moves[ply].lan }),
  );
  const controls = [
    ['B1', '5r1k/6pp/7N/3Q4/8/8/8/6K1 w - - 2 2', 'd5g8'],
    ['B2', '5r1k/6pp/8/3Q4/8/8/8/6K1 w - - 2 2', 'd5g8'],
    [
      'B3/4',
      'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5',
      'f3e5',
    ],
    [
      'B5',
      'r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 4 5',
      'f3e5',
    ],
  ];
  for (const [ply, fen, played] of controls) samples.push({ ply, fen, played });
  // Additional positions outside the pilot game and the worker test set.
  for (const [ply, pgn] of [
    ['H1', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7'],
    ['H2', '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 O-O 5. Bd3 d5 6. Nf3 c5'],
    ['H3', '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3'],
    [
      'H4',
      '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7',
    ],
    ['H5', '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6'],
    ['H6', '1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3 6. Bxb4'],
  ]) {
    board.loadPgn(pgn);
    const last = board.history({ verbose: true }).at(-1);
    samples.push({ ply, fen: last.before, played: last.lan });
  }
  for (const [i, pgn] of require('./engine-holdout.json').entries()) {
    board.loadPgn(pgn);
    const last = board.history({ verbose: true }).at(-1);
    samples.push({ ply: 'T' + (i + 1), fen: last.before, played: last.lan });
  }
  for (const sample of samples) {
    const child = new Chess(sample.fen);
    child.move(sample.played);
    sample.child = child.fen();
  }
  return samples;
}

(async () => {
  // Keep the solver's answer out of both workers and avoid compareMove bias.
  const puzzles = process.argv.includes('--puzzles')
    ? require('../docs/game-review/parity/fixtures/lichess-puzzles.json')
    : undefined;
  const samples = puzzles
    ? puzzles.map(({ id, fen, moves }) => {
        const board = new Chess(fen);
        board.move(moves[0]);
        return { ply: id, fen: board.fen() };
      })
    : reviewSamples();
  const assets = 'apps/web/dist/assets';
  const file = fs
    .readdirSync(assets)
    .find((name) => /^worker-.*\.js$/.test(name));
  const local = process.env.LOCAL_WORKER || path.join(assets, file);
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage();
    await page.route('http://benchmark.test/**', (route) => {
      const name = path.basename(route.request().url());
      if (name === 'start')
        return route.fulfill({
          body: '<html></html>',
          contentType: 'text/html',
        });
      if (name === 'local.js') return route.fulfill({ path: local });
      if (/^stockfish-19-lite-single-[\w-]+\.(wasm|js)$/.test(name))
        return route.fulfill({ path: path.join(assets, name) });
      if (!/^stockfish-19-lite-single\.(wasm|js)$/.test(name))
        return route.abort();
      return route.fulfill({
        path: path.join(
          process.env.STOCKFISH_DIR ||
            'packages/engine-uci/node_modules/stockfish/bin',
          name,
        ),
      });
    });
    await page.goto('http://benchmark.test/start');
    // Sample Linux renderer RSS after each local result, before loading Stockfish.
    const cdp = await browser.newBrowserCDPSession();
    await page.exposeFunction('rendererMiB', async () => {
      if (process.platform !== 'linux') return null;
      const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
      let kb = 0;
      for (const { type, id } of processInfo)
        if (type === 'renderer') {
          const status = fs.readFileSync('/proc/' + id + '/status', 'utf8');
          kb += Number(status.match(/VmRSS:\s+(\d+)/)[1]);
        }
      return Math.round(kb / 1024);
    });
    const results = await page.evaluate(async (samples) => {
      function request(engine, data, done) {
        return new Promise((resolve, reject) => {
          const timer = setTimeout(
            () => reject(Error('Worker timed out')),
            20000,
          );
          engine.onerror = (e) => reject(Error(e.message));
          engine.onmessage = ({ data }) => {
            if (done(data)) {
              clearTimeout(timer);
              resolve(data);
            }
          };
          engine.postMessage(data);
        });
      }
      const rows = [];
      const cold = performance.now();
      const engine = new Worker('local.js', { type: 'module' });
      for (const { ply, fen, played } of samples) {
        const start = rows.length ? performance.now() : cold;
        const { result, error } = await request(
          engine,
          { fen, depth: 18, budgetMs: 280, compareMove: played },
          () => true,
        );
        if (error) throw Error(error);
        rows.push({
          ply,
          ms: Math.round(performance.now() - start),
          depth: result.depth,
          MiB: await window.rendererMiB(),
          backend: result.candidates?.backend,
          first: result.pv[0],
          second: result.candidates?.runnerUp?.pv[0],
          reply: result.comparison?.pv[1],
          lines: [
            result,
            result.comparison,
            result.candidates?.runnerUp,
          ].filter(Boolean),
        });
      }
      engine.terminate();
      const sf = new Worker('stockfish-19-lite-single.js');
      await request(sf, 'uci', (s) => s === 'uciok');
      async function oracle(fen, count, search = 'go nodes 50000') {
        sf.postMessage('ucinewgame');
        sf.postMessage('setoption name MultiPV value ' + count);
        await request(sf, 'isready', (s) => s === 'readyok');
        sf.postMessage('position fen ' + fen);
        let first, pair;
        const best = await request(sf, search, (s) => {
          const info = s.match(
            /^info depth (\d+) .* multipv ([12]) .* pv (\S+)/,
          );
          if (info && !/upperbound|lowerbound/.test(s)) {
            if (info[2] === '1') first = info;
            else if (first?.[1] === info[1]) pair = [first[3], info[3]];
          }
          return s.startsWith('bestmove');
        });
        return count === 1 ? best.split(' ')[1] : pair;
      }
      for (const [i, { fen, child }] of samples.entries()) {
        if (!child) {
          rows[i].single = await oracle(fen, 1, 'go movetime 280');
          continue;
        }
        const [sf1, sf2] = await oracle(fen, 2);
        Object.assign(rows[i], {
          sf1,
          sf2,
          sfReply: await oracle(child, 1),
          single: await oracle(fen, 1),
        });
      }
      return rows;
    }, samples);
    for (const [i, row] of results.entries()) {
      if (row.second && row.first === row.second)
        throw Error('Duplicate candidate');
      if (row.lines[1] && row.lines[1].pv[0] !== samples[i].played)
        throw Error('Wrong played move');
      for (const line of row.lines) {
        const position = new Chess(samples[i].fen);
        if (line.depth !== row.depth) throw Error('Mixed depths');
        for (const move of line.pv) {
          if (position.isGameOver() || position.move(move).lan !== move)
            throw Error('Invalid PV');
        }
      }
      delete row.lines;
    }
    console.log(browser.version(), local);
    if (puzzles) {
      const rows = results.map(({ ply, first, single, depth, ms }, i) => {
        const { theme, moves } = puzzles[i];
        for (const move of [first, single]) {
          if (move && new Chess(samples[i].fen).move(move).lan !== move)
            throw Error('Illegal engine move at ' + ply);
        }
        return {
          ply,
          theme,
          depth,
          ms,
          local: first,
          stockfish: single,
          solution: moves[1],
        };
      });
      console.table(rows);
      for (const engine of ['local', 'stockfish']) {
        const matches = rows.filter(
          (row) => row[engine] === row.solution,
        ).length;
        console.log(engine, matches, '/', rows.length, 'first solution moves');
      }
      return;
    }
    console.table(results);
    for (const [group, rows] of [
      ['pilot', results.slice(0, 12)],
      ['controls', results.slice(12, 16)],
      ['additional', results.slice(16, 22)],
      ['holdout', results.slice(22)],
    ]) {
      const matches = (a, b) =>
        rows.filter((r) => r[a] && r[a] === r[b]).length;
      console.log(group, {
        n: rows.length,
        single: matches('first', 'single'),
        first: matches('first', 'sf1'),
        available: rows.filter((r) => r.second).length,
        second: rows.some((r) => r.second) ? matches('second', 'sf2') : null,
        reply: matches('reply', 'sfReply'),
        replyPositions: rows.filter((r) => r.sfReply !== '(none)').length,
      });
    }
    const mean = (key) =>
      results.reduce((sum, r) => sum + r[key], 0) / results.length;
    console.log({
      meanMs: mean('ms'),
      meanDepth: mean('depth'),
      maxSampleMiB: Math.max(...results.map((r) => r.MiB)),
    });
  } finally {
    await browser.close();
  }
})();
