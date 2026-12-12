// Run after pnpm build. STOCKFISH_DIR points to the bin directory of stockfish@19.0.2.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { Chess } = require(
  require.resolve('chess.js', { paths: [path.resolve('packages/core')] }),
);

(async () => {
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
  const worker = fs
    .readdirSync('apps/web/dist/assets')
    .find((name) => /^worker-.*\.js$/.test(name));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage();
    await page.route('http://benchmark.test/**', (route) => {
      const file = path.basename(route.request().url());
      if (file === 'start')
        return route.fulfill({
          body: '<html></html>',
          contentType: 'text/html',
        });
      const folder =
        file === worker ? 'apps/web/dist/assets' : process.env.STOCKFISH_DIR;
      if (
        file !== worker &&
        !/^stockfish-19-lite-single\.(wasm|js)$/.test(file)
      )
        return route.abort();
      return route.fulfill({ path: path.join(folder, file) });
    });
    await page.goto('http://benchmark.test/start');
    const results = await page.evaluate(
      async ({ worker, samples }) => {
        const local = new Worker(worker, { type: 'module' });
        const sf = new Worker('stockfish-19-lite-single.js');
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
        await request(sf, 'uci', (s) => s === 'uciok');
        await request(sf, 'isready', (s) => s === 'readyok');
        const rows = [];
        for (const { ply, fen, played } of samples) {
          const start = performance.now();
          const { result } = await request(
            local,
            { fen, depth: 18, budgetMs: 280, compareMove: played },
            () => true,
          );
          const ms = Math.round(performance.now() - start);
          sf.postMessage('position fen ' + fen);
          const move = await request(sf, 'go nodes 50000', (s) =>
            s.startsWith('bestmove'),
          );
          rows.push({
            ply,
            local: result.pv[0],
            depth: result.depth,
            ms,
            stockfish: move.split(' ')[1],
          });
        }
        return rows;
      },
      { worker, samples },
    );
    console.table(results);
    console.log(
      'Same first choice',
      results.filter((r) => r.local === r.stockfish).length,
      '/',
      results.length,
    );
  } finally {
    await browser.close();
  }
})();
