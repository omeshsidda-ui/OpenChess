import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export async function runBrowserTests(scripts, baseEnv = process.env) {
  if (!scripts.length) {
    throw new Error(
      'Usage: node scripts/run-browser-tests.mjs <pnpm-script> [...more]',
    );
  }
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
    const address = server.httpServer.address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to bind ephemeral preview port');
    }
    const env = {
      ...baseEnv,
      BASE_URL: `http://127.0.0.1:${address.port}/OpenChess/`,
    };
    // Keep Vite's event loop free while the browser tests run.
    for (const name of scripts) {
      const result = execFileAsync('pnpm', [name], {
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

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  await runBrowserTests(process.argv.slice(2));
}
