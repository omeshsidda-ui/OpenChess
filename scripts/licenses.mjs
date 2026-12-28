import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { basename, join } from 'node:path';

const allowed = new Set([
  'MIT',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'Apache-2.0',
  'CC0-1.0',
  '0BSD',
  'BlueOak-1.0.0',
  '(MIT OR CC0-1.0)',
]);

// Reviewed packages whose npm tarballs omit a standalone LICENSE file.
// Their upstream licenses are verified in package.json and THIRD_PARTY_NOTICES.md.
const reviewedWithoutLicenseFile = new Map([
  [
    'onnxruntime-web',
    'MIT (Microsoft Corporation, https://github.com/microsoft/onnxruntime/blob/main/LICENSE)',
  ],
  [
    'onnxruntime-common',
    'MIT (Microsoft Corporation, https://github.com/microsoft/onnxruntime/blob/main/LICENSE)',
  ],
  [
    'onnxruntime-node',
    'MIT (Microsoft Corporation, https://github.com/microsoft/onnxruntime/blob/main/LICENSE; Node-only optional dep, not bundled in browser)',
  ],
  ['guid-typescript', 'ISC (https://github.com/snico100/guid-typescript)'],
]);

// Vercel can restore installed packages without pnpm's global store index.
// Enumerate the complete production graph and read the installed manifests.
const projects = JSON.parse(
  execFileSync(
    'pnpm',
    ['list', '-r', '--prod', '--depth', 'Infinity', '--json'],
    {
      encoding: 'utf8',
    },
  ),
);
const workspaces = new Set(projects.map(({ path }) => path));
const paths = new Set();
function collect(tree) {
  for (const dependency of Object.values({
    ...tree.dependencies,
    ...tree.optionalDependencies,
  })) {
    if (!workspaces.has(dependency.path)) paths.add(dependency.path);
    // pnpm may expand transitive dependencies only on a later occurrence.
    collect(dependency);
  }
}
projects.forEach(collect);

const output = process.argv[2];
const notices = [];
for (const path of [...paths].sort()) {
  const manifestPath = join(path, 'package.json');
  // Platform-specific optionalDependencies not installed on this OS/arch.
  if (!existsSync(manifestPath)) continue;
  const { name, version, license } = JSON.parse(
    readFileSync(manifestPath, 'utf8'),
  );
  const reviewedEngine =
    license === 'GPL-3.0' && name === 'stockfish' && version === '19.0.2';
  const reviewedNodeSharpLibvips =
    license === 'LGPL-3.0-or-later' && name.startsWith('@img/sharp-libvips-');
  if (!allowed.has(license) && !reviewedEngine && !reviewedNodeSharpLibvips)
    throw new Error(
      `Unreviewed production license ${license}: ${name}@${version}`,
    );
  const files = readdirSync(path).filter((file) =>
    /^(licen[cs]e|notice|copying)(\.|$)/i.test(file),
  );
  if (!files.length) {
    if (reviewedNodeSharpLibvips) {
      notices.push(
        `${name}@${version} · ${license} (Node-only optional dependency of sharp; not bundled in browser build)\n`,
      );
      continue;
    }
    const fallbackNotice = reviewedWithoutLicenseFile.get(name);
    if (!fallbackNotice)
      throw new Error(`Package ${name} has no bundled license file`);
    notices.push(`${name}@${version} · ${fallbackNotice}\n`);
    continue;
  }
  for (const file of files)
    notices.push(
      `${name} · ${basename(file)}\n\n${readFileSync(join(path, file), 'utf8').trim()}\n`,
    );
}

if (output) {
  for (const [name, path] of [
    ['OpenChess source and Stockfish credits', '../SOURCE.txt'],
    ['OpenChess prior contributions', '../LICENSE-MIT'],
    ['Chess board sounds', '../apps/web/public/sounds/ATTRIBUTION.txt'],
    [
      'Spatial chess pieces',
      '../apps/web/src/shared/assets/pieces/spatial/LICENSE',
    ],
    ['IBM Plex', '../apps/web/public/fonts/LICENSE.txt'],
    ['Nunito Sans', '../apps/web/public/fonts/NunitoSans-LICENSE.txt'],
    [
      'Lichess opening book attribution',
      '../apps/web/public/openings/ATTRIBUTION.txt',
    ],
    ['Lichess opening book CC0 license', '../apps/web/public/openings/CC0.txt'],
    [
      'Lichess puzzle pack attribution',
      '../apps/web/public/puzzles/ATTRIBUTION.txt',
    ],
  ]) {
    notices.push(
      name + '\n\n' + readFileSync(new URL(path, import.meta.url), 'utf8'),
    );
  }
  mkdirSync(output, { recursive: true });
  for (const file of [
    'LICENSE',
    'LICENSE-MIT',
    'SOURCE.txt',
    'THIRD_PARTY_NOTICES.md',
  ])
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
    'tsconfig.base.json',
    'vitest.config.ts',
    '.oxlintrc.json',
    '.prettierrc.json',
    '.prettierignore',
    'scripts/licenses.mjs',
    'apps/web/index.html',
    'apps/web/tsconfig.json',
    'apps/web/vite.config.ts',
    'apps/web/public',
    'packages/core/tsconfig.json',
    'packages/engine-uci/tsconfig.json',
    'packages/engine-uci/wasm',
    'packages/engine-uci/README.md',
    'packages/review-engine/tsconfig.json',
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
