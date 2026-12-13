import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const allowed = new Set([
  'MIT',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'Apache-2.0',
  'CC0-1.0',
  '0BSD',
]);
const report = JSON.parse(
  execFileSync('pnpm', ['licenses', 'list', '--prod', '--json'], {
    encoding: 'utf8',
  }),
);
const output = process.argv[2];
const notices = [];

for (const [license, packages] of Object.entries(report)) {
  const reviewedEngine =
    license === 'GPL-3.0' &&
    packages.every(
      ({ name, versions }) =>
        name === 'stockfish' &&
        versions.length === 1 &&
        versions[0] === '19.0.2',
    );
  if (!allowed.has(license) && !reviewedEngine) {
    throw new Error(
      `Unreviewed production license ${license}: ${packages.map(({ name }) => name).join(', ')}`,
    );
  }
  if (!output) continue;
  for (const item of packages) {
    for (const path of item.paths) {
      const files = readdirSync(path).filter((file) =>
        /^(licen[cs]e|notice|copying)(\.|$)/i.test(file),
      );
      if (!files.length)
        throw new Error(`Package ${item.name} has no bundled license file`);
      for (const file of files) {
        notices.push(
          `${item.name} · ${basename(file)}\n\n${readFileSync(join(path, file), 'utf8').trim()}\n`,
        );
      }
    }
  }
}

if (output) {
  for (const [name, path] of [
    ['OpenChess source and Stockfish credits', '../SOURCE.txt'],
    ['OpenChess prior contributions', '../LICENSE-MIT'],
    ['Chess Puzzle Blitz SFX', '../apps/web/public/sounds/ATTRIBUTION.txt'],
    ['Spatial chess pieces', '../apps/web/public/pieces/spatial/LICENSE'],
    ['IBM Plex', '../apps/web/public/fonts/LICENSE.txt'],
    ['Nunito Sans', '../apps/web/public/fonts/NunitoSans-LICENSE.txt'],
  ]) {
    notices.push(
      name + '\n\n' + readFileSync(new URL(path, import.meta.url), 'utf8'),
    );
  }
  mkdirSync(output, { recursive: true });
  for (const file of ['LICENSE', 'LICENSE-MIT', 'SOURCE.txt'])
    writeFileSync(join(output, file), readFileSync(file));

  // Include exactly the project inputs for this build, even in a checkout
  // without .git. Upstream engine source and the net are pinned in SOURCE.txt.
  execFileSync('tar', [
    '-czf',
    join(output, 'OpenChess-source.tar.gz'),
    'LICENSE',
    'LICENSE-MIT',
    'SOURCE.txt',
    'THIRD_PARTY_NOTICES.md',
    'README.md',
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'tsconfig.json',
    'scripts/licenses.mjs',
    'apps/web/index.html',
    'apps/web/vite.config.ts',
    'apps/web/public',
    'packages/engine-uci/wasm',
    'packages/engine-uci/README.md',
    ...[
      'apps/web',
      'packages/core',
      'packages/engine-uci',
      'packages/review-engine',
    ].flatMap((dir) => [dir + '/package.json', dir + '/src']),
  ]);
  writeFileSync(
    join(output, 'THIRD_PARTY_LICENSES.txt'),
    notices.join('\n\n---\n\n'),
  );
}
