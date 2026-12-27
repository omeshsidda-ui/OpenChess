import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const web = resolve(root, 'apps/web');
const indexHtml = resolve(web, 'dist/index.html');

if (!existsSync(indexHtml)) {
  console.error(
    'apps/web/dist not found — run "pnpm build" first or set BASE_URL.',
  );
  process.exit(1);
}

const port = Number(process.env.PREVIEW_PORT || 4173);
const { preview } = await import(
  createRequire(resolve(web, 'package.json')).resolve('vite')
);
const server = await preview({
  root: web,
  configFile: false,
  base: '/OpenChess/',
  preview: { host: '127.0.0.1', port, strictPort: true },
});

console.log(`Serving OpenChess preview at http://127.0.0.1:${port}/OpenChess/`);

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  await server.close();
  process.exit(0);
}

process.on('SIGINT', () => {
  void shutdown();
});
process.on('SIGTERM', () => {
  void shutdown();
});
