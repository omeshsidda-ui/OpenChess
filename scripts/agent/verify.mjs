import { execFileSync } from 'node:child_process';
import net from 'node:net';
import { cpus } from 'node:os';
import { envWithLocalBin, root } from './context.mjs';
import { runBrowserTests } from '../run-browser-tests.mjs';

function isCdpPortOpen(port = 9222, host = '127.0.0.1', timeoutMs = 80) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    const done = (open) => {
      socket.destroy();
      resolve(open);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
    socket.once('timeout', () => done(false));
  });
}

const args = new Set(process.argv.slice(2));
const fastOnly = args.has('--fast');
const wantBrowser = args.has('--browser');
const wantMobile = args.has('--mobile');
const wantDesktop = args.has('--desktop');
const wantWebkit = args.has('--webkit');
const skipBuild = args.has('--no-build');
const needsBrowser = wantBrowser || wantMobile || wantDesktop || wantWebkit;

const defaultWorkers = String(
  Math.max(1, Math.min(2, Math.floor(cpus().length / 2))),
);
const env = envWithLocalBin({
  ...process.env,
  PW_WORKERS: process.env.PW_WORKERS || defaultWorkers,
});

const run = (name) =>
  execFileSync('pnpm', [name], { cwd: root, stdio: 'inherit', env });

if (needsBrowser || !fastOnly) {
  if (await isCdpPortOpen()) {
    throw new Error(
      'browser-box Chrome is still running on 127.0.0.1:9222. Run "browser-box stop" first to free VPS RAM.',
    );
  }
}

if (fastOnly) {
  for (const name of ['lint', 'typecheck', 'test']) {
    run(name);
  }
} else if (wantMobile || wantDesktop || wantWebkit) {
  if (!skipBuild) {
    run('build');
    run('check:bundles');
  }
  const suites = [];
  if (wantDesktop) suites.push('test:browser');
  if (wantMobile) suites.push('test:browser:mobile');
  if (wantWebkit) suites.push('test:browser:webkit');
  await runBrowserTests(suites, env);
} else {
  for (const name of [
    'format:check',
    'lint',
    'typecheck',
    'test',
    'check:licenses',
    'build',
    'check:bundles',
  ]) {
    run(name);
  }
  if (wantBrowser) {
    await runBrowserTests(
      ['test:browser', 'test:browser:mobile', 'test:browser:webkit'],
      env,
    );
  }
}
