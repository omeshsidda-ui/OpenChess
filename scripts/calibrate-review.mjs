// Runs OpenChess's real worker.ts + Stockfish 19 Lite + useAnalysis + review-engine
// directly in Node against calibration-games.json (or --heldout for heldout-games.json).
import { spawn } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

const heldout = process.argv.includes('--heldout');
const strict = process.argv.includes('--strict');
const filter = process.argv
  .find((arg) => arg.startsWith('--game='))
  ?.slice('--game='.length);
const strength = process.env.STRENGTH || 'quick';
if (!['quick', 'deep', 'maximum'].includes(strength)) {
  throw new Error(`Invalid STRENGTH=${strength}; use quick | deep | maximum`);
}

const [stockfishBin] = globSync(
  'node_modules/.pnpm/stockfish@19.*/node_modules/stockfish/bin/stockfish-19-lite-single.js',
);
if (!stockfishBin) {
  throw new Error('Stockfish binary not found; run pnpm install first');
}

const spawnedWorkers = new Set();

// Shim a minimal Web Worker around stockfish-19-lite-single.js so stockfish.ts
// and worker.ts execute their real browser logic unmodified in Node.
class NodeStockfishWorker {
  constructor() {
    this.onmessage = null;
    this.onerror = null;
    this.child = spawn(process.execPath, [resolve(stockfishBin)], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    spawnedWorkers.add(this);
    this.rl = createInterface({ input: this.child.stdout });
    this.rl.on('line', (line) => {
      if (this.onmessage) this.onmessage({ data: line });
    });
    this.child.on('error', (err) => {
      if (this.onerror) {
        this.onerror({
          message: err.message,
          preventDefault() {},
        });
      }
    });
  }
  postMessage(message) {
    if (!this.child.killed && this.child.stdin.writable) {
      this.child.stdin.write(String(message) + '\n');
    }
  }
  terminate() {
    spawnedWorkers.delete(this);
    this.rl.close();
    this.child.kill();
  }
}

globalThis.Worker = NodeStockfishWorker;
if (!globalThis.self) globalThis.self = globalThis;
try {
  if (!globalThis.self.location) {
    globalThis.self.location = new URL('http://127.0.0.1/');
  }
} catch {
  // Read-only global location in newer runtimes is fine if URL resolves.
}

const webRequire = createRequire(resolve('apps/web/package.json'));
const { createServer } = await import(
  pathToFileURL(webRequire.resolve('vite'))
);
const server = await createServer({
  configFile: false,
  resolve: {
    alias: {
      '@': resolve('apps/web/src'),
    },
  },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});

const fixtureFile = heldout
  ? 'packages/review-engine/test/fixtures/heldout-games.json'
  : 'packages/review-engine/test/fixtures/calibration-games.json';
const allGames = JSON.parse(readFileSync(fixtureFile, 'utf8'));
const games = filter ? allGames.filter((g) => g.id === filter) : allGames;
if (!games.length)
  throw new Error(`No fixture games matched in ${fixtureFile}`);

try {
  const { mainline, parseGame } = await server.ssrLoadModule(
    '/packages/core/src/index.ts',
  );
  const { reviewGame, narrate, reviewedSkills } = await server.ssrLoadModule(
    '/packages/review-engine/src/index.ts',
  );
  const { traceOpening } = await server.ssrLoadModule(
    '/apps/web/src/features/openings/openings.ts',
  );
  const { writeReviewStrength } = await server.ssrLoadModule(
    '/apps/web/src/shared/lib/reviewStrength.ts',
  );
  const { createAnalysisController } = await server.ssrLoadModule(
    '/apps/web/src/features/review/useAnalysis.ts',
  );

  // Route worker.ts responses synchronously through a shared handler.
  let pendingResolve = null;
  let pendingReject = null;
  globalThis.self.postMessage = (payload) => {
    if (payload?.error) {
      const rej = pendingReject;
      pendingResolve = null;
      pendingReject = null;
      rej?.(new Error(payload.error));
      return;
    }
    const res = pendingResolve;
    pendingResolve = null;
    pendingReject = null;
    res?.(payload?.result);
  };
  await server.ssrLoadModule('/packages/engine-uci/src/worker.ts');

  const createNodeEngine = () => ({
    async evaluate(fen, options = {}) {
      if (options.signal?.aborted) throw new Error('Aborted');
      return await new Promise((res, rej) => {
        pendingResolve = res;
        pendingReject = rej;
        globalThis.self.onmessage({
          data: {
            fen,
            depth: options.depth,
            budgetMs: options.budgetMs,
            compareMove: options.compareMove,
            recommendation: options.recommendation,
            startFen: options.startFen,
            moves: options.moves,
          },
        });
      });
    },
    dispose() {},
  });

  writeReviewStrength(strength);

  let passedChecks = 0;
  let totalChecks = 0;
  const failures = [];

  console.log(
    `OpenChess Calibration (${heldout ? 'HELD-OUT' : 'CALIBRATION'} | strength=${strength} | games=${games.length})`,
  );

  for (const fixture of games) {
    const tree = parseGame(fixture.pgn);
    const nodes = mainline(tree);
    const book = traceOpening(nodes).ids;
    const t0 = performance.now();

    const evaluations = await new Promise((res, rej) => {
      const ctrl = createAnalysisController(
        {},
        {
          createEngine: createNodeEngine,
          fetchCloudEvaluation: async () => null,
        },
      );
      ctrl
        .start(nodes, book, nodes[0].id, (done) => res(done), true, false)
        .catch(rej);
      // Poll controller error state if start swallowed an error into state.
      const timer = setInterval(() => {
        const st = ctrl.getState();
        if (st.status === 'error') {
          clearInterval(timer);
          rej(new Error(st.error || 'Analysis failed'));
        } else if (st.status === 'complete') {
          clearInterval(timer);
        }
      }, 25);
    });

    const elapsedMs = Math.round(performance.now() - t0);
    const report = narrate(
      nodes,
      reviewGame(nodes, evaluations, book, tree.tags),
      tree.tags,
    );
    const skills = reviewedSkills(nodes, report, book);

    const counts = {};
    for (const move of Object.values(report.moves)) {
      counts[move.label] = (counts[move.label] ?? 0) + 1;
    }

    const lichessAcc = fixture.lichessSummary
      ? ` (Lichess W:${fixture.lichessSummary.white?.accuracy ?? '-'}% B:${fixture.lichessSummary.black?.accuracy ?? '-'}%)`
      : '';
    console.log(
      `\n[${fixture.id}] ${nodes.length - 1} plies · ${elapsedMs}ms · Accuracy W:${report.accuracy.white ?? '-'}% B:${report.accuracy.black ?? '-'}%${lichessAcc} · Skills:${skills.length}`,
    );
    console.log(
      '  Labels:',
      Object.entries(counts)
        .map(([k, v]) => `${k}=${v}`)
        .join(' '),
    );

    for (const cp of fixture.checkpoints) {
      totalChecks++;
      const node = nodes[cp.ply];
      const rev = node ? report.moves[node.id] : undefined;
      const ok = Boolean(rev && cp.expectedOneOf.includes(rev.label));
      if (ok) passedChecks++;
      else {
        failures.push({
          game: fixture.id,
          ply: cp.ply,
          san: cp.san,
          expected: cp.expectedOneOf,
          actual: rev?.label,
          loss: rev?.loss,
          bestMove: rev?.bestMove,
        });
      }
      const tag = ok ? 'PASS' : 'FAIL';
      console.log(
        `  [${tag}] ply ${cp.ply} (${cp.san}): got=${rev?.label ?? 'missing'} expected=[${cp.expectedOneOf.join('|')}] loss=${rev?.loss ?? '-'} best=${rev?.bestMove ?? '-'} | coach="${rev?.coach ?? ''}"`,
      );
    }
  }

  console.log(`\nScore: ${passedChecks}/${totalChecks} checkpoints passed.`);
  if (strict && failures.length) {
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  for (const w of spawnedWorkers) w.terminate();
  await server.close();
  process.exit(process.exitCode ?? 0);
}
