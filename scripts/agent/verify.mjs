import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { root } from './context.mjs';

const run = (name, env = process.env) =>
  execFileSync('pnpm', [name], { cwd: root, stdio: 'inherit', env });
for (const name of ['lint', 'typecheck', 'test', 'check:licenses', 'build'])
  run(name);
if (process.argv.includes('--browser')) {
  const web = resolve(root, 'apps/web');
  const { preview } = await import(
    createRequire(resolve(web, 'package.json')).resolve('vite')
  );
  const server = await preview({
    root: web,
    configFile: false,
    base: '/OpenChess/',
    preview: { host: '127.0.0.1', port: 0 },
  });
  try {
    const env = {
      ...process.env,
      BASE_URL:
        'http://127.0.0.1:' + server.httpServer.address().port + '/OpenChess/',
    };
    // Keep Vite's event loop free while the browser tests run.
    const { promisify } = await import('node:util');
    const { execFile } = await import('node:child_process');
    for (const name of ['test:browser', 'test:browser:mobile']) {
      const result = promisify(execFile)('pnpm', [name], {
        cwd: root,
        env,
        maxBuffer: 16 * 1024 * 1024,
      });
      result.child.stdout.pipe(process.stdout);
      result.child.stderr.pipe(process.stderr);
      await result;
    }
  } finally {
    await server.close();
  }
}
