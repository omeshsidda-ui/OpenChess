// After pnpm build, run with Node 24. Uses the production worker in-process
// and the actual review package. This isolates grading from rendering costs.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const web = createRequire(resolve('apps/web/package.json'));
const { createServer } = await import(pathToFileURL(web.resolve('vite')));
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { mainline, parseGame, playMove } = await server.ssrLoadModule(
    '/packages/core/src/index.ts',
  );
  const { reviewGame, refinementRoots, decisionBeforeMate } =
    await server.ssrLoadModule('/packages/review-engine/src/index.ts');
  // Optionally point Vite at a second local review source tree. Feed
  // both versions the exact same searches, including timing-dependent PVs.
  const baseline = process.env.REVIEW_BASELINE
    ? (await server.ssrLoadModule(process.env.REVIEW_BASELINE)).reviewGame
    : undefined;
  const { isOpeningMove } = await server.ssrLoadModule(
    '/apps/web/src/features/openings/openings.ts',
  );
  const { reviewBudgets } = await server.ssrLoadModule(
    '/apps/web/src/shared/lib/reviewStrength.ts',
  );
  const assets = 'apps/web/dist/assets';
  let response;
  globalThis.self = {
    postMessage(data) {
      response = data;
    },
  };
  await import(
    pathToFileURL(
      resolve(
        assets,
        readdirSync(assets).find((name) => /^worker-.*\.js$/.test(name)),
      ),
    )
  );
  const games = [
    '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Qd3 e5 6. dxe5 Qa5+ 7. Bd2 Qxe5 8. O-O-O Nxe4 9. Qd8+ Kxd8 10. Bg5+ Kc7 11. Bd8# 1-0',
    '1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ Nxf6 23. Be7# 1-0',
    '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O d3 8. Qb3 Qf6 9. e5 Qg6 10. Re1 Nge7 11. Ba3 b5 12. Qxb5 Rb8 13. Qa4 Bb6 14. Nbd2 Bb7 15. Ne4 Qf5 16. Bxd3 Qh5 17. Nf6+ gxf6 18. exf6 Rg8 19. Rad1 Qxf3 20. Rxe7+ Nxe7 21. Qxd7+ Kxd7 22. Bf5+ Ke8 23. Bd7+ Kf8 24. Bxe7# 1-0',
  ];
  if (process.argv.includes('--coaching')) {
    games.push(
      '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0',
      readFileSync(
        'docs/game-review/parity/fixtures/hikaru-jacky72.pgn',
        'utf8',
      ),
    );
  }
  for (const [id, pgn] of games.entries()) {
    const tree = parseGame(pgn),
      nodes = mainline(tree),
      book = new Set();
    for (
      let i = 1;
      i < nodes.length && isOpeningMove(nodes[i - 1].fen, nodes[i].uci);
      i++
    )
      book.add(nodes[i].id);
    book.delete(decisionBeforeMate(nodes));
    const moves = nodes.slice(1).map((n) => n.uci);
    const scored = nodes.slice(1).filter((n) => !book.has(n.id));
    function analyze(level) {
      const data = {},
        budget = reviewBudgets[level];
      function search(i, refine) {
        const node = nodes[i];
        response = null;
        self.onmessage({
          data: {
            fen: node.fen,
            startFen: nodes[0].fen,
            moves: moves.slice(0, i),
            compareMove: refine ? moves[i] : undefined,
            depth: refine ? 18 : 10,
            budgetMs: refine ? budget.refine : budget.sweep,
          },
        });
        if (!response?.result) throw Error(response?.error);
        const result = response.result,
          prior = data[node.id];
        data[node.id] =
          prior?.depth > result.depth && prior.pv.length
            ? { ...prior, candidates: result.candidates }
            : result;
      }
      for (let i = book.size; i < nodes.length; i++) search(i, false);
      const roots = refinementRoots(nodes, reviewGame(nodes, data, book));
      for (const i of roots) search(i, true);
      const completed = reviewGame(nodes, data, book, tree.tags);
      const report = completed.moves;
      if (baseline) {
        const old = baseline(nodes, data, book, tree.tags);
        const count = (moves) =>
          scored.filter(
            (n) =>
              moves[n.id].label === 'best' &&
              moves[n.id].coach === 'This matches the engine’s first choice.',
          ).length;
        for (const n of scored) {
          const a = old.moves[n.id],
            b = report[n.id];
          if (
            a.label !== b.label ||
            a.loss !== b.loss ||
            a.bestMove !== b.bestMove
          )
            throw Error('Changed grading at ' + n.san);
          if (a.coach !== b.coach)
            console.log(
              'Changed',
              id + 1,
              level,
              nodes.indexOf(n),
              n.san,
              b.coach,
            );
        }
        for (const key of ['accuracy', 'turningPoints', 'rating', 'phases'])
          if (JSON.stringify(old[key]) !== JSON.stringify(completed[key]))
            throw Error('Changed report field ' + key);
        console.log({
          level,
          genericBefore: count(old.moves),
          genericAfter: count(report),
        });
      }
      if (process.argv.includes('--coaching')) {
        let lines = 0,
          plies = 0,
          highlights = 0;
        for (const n of scored) {
          const m = report[n.id];
          if (
            m.lines?.played &&
            ['best', 'great', 'brilliant'].includes(m.label)
          ) {
            highlights++;
            console.log(level, nodes.indexOf(n), n.san, m.label, m.coach);
          }
          for (const [kind, line] of Object.entries(m.lines ?? {})) {
            if (line.moves[0] !== (kind === 'played' ? n.uci : m.bestMove))
              throw Error('Wrong replay root at ' + n.san);
            let state = { tree, nodeId: n.parentId };
            for (const move of line.moves) {
              state = playMove(state.tree, state.nodeId, move);
              plies++;
            }
            lines++;
          }
        }
        console.log({ level, lines, plies, highlights });
      }
      return report;
    }
    const quick = analyze('quick'),
      deep = analyze('deep');
    const changes = scored.filter(
      (n) => quick[n.id].label !== deep[n.id].label,
    );
    console.log({
      game: id + 1,
      scored: scored.length,
      changes: changes.length,
      unscored: scored.filter((n) =>
        [quick, deep].some((r) => r[n.id].label === 'unscored'),
      ).length,
    });
    for (const n of scored) {
      const a = quick[n.id],
        b = deep[n.id];
      if ([a, b].some((m) => ['brilliant', 'great', 'miss'].includes(m.label)))
        console.log(
          nodes.indexOf(n),
          n.san,
          a.label,
          b.label,
          a.bestMove,
          b.bestMove,
        );
    }
  }
} finally {
  await server.close();
}
