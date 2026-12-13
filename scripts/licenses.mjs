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
  if (!allowed.has(license)) {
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
    ['Chess Puzzle Blitz SFX', '../apps/web/public/sounds/ATTRIBUTION.txt'],
    ['Spatial chess pieces', '../apps/web/public/pieces/spatial/LICENSE'],
    ['IBM Plex', '../apps/web/public/fonts/LICENSE.txt'],
    ['Nunito Sans', '../apps/web/public/fonts/NunitoSans-LICENSE.txt'],
  ]) {
    notices.push(name + '\n\n' + readFileSync(new URL(path, import.meta.url), 'utf8'));
  }
  mkdirSync(output, { recursive: true });
  writeFileSync(
    join(output, 'LICENSE'),
    readFileSync(new URL('../LICENSE', import.meta.url)),
  );
  writeFileSync(
    join(output, 'THIRD_PARTY_LICENSES.txt'),
    notices.join('\n\n---\n\n'),
  );
}
