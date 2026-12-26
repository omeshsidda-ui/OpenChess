import { execFileSync } from 'node:child_process';
import { root } from './context.mjs';
import { runBrowserTests } from '../run-browser-tests.mjs';

const run = (name, env = process.env) =>
  execFileSync('pnpm', [name], { cwd: root, stdio: 'inherit', env });
for (const name of [
  'format:check',
  'lint',
  'typecheck',
  'test',
  'check:licenses',
  'build',
])
  run(name);
if (process.argv.includes('--browser')) {
  await runBrowserTests([
    'test:browser',
    'test:browser:mobile',
    'test:browser:webkit',
  ]);
}
