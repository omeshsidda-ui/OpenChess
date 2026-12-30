import { execFileSync } from 'node:child_process';
import net from 'node:net';
import { cpus } from 'node:os';
import { envWithLocalBin, root } from './context.mjs';
import { runBrowserTests } from '../run-browser-tests.mjs';

const KNOWN_FLAGS = new Set([
  '--fast',
  '--browser',
  '--mobile',
  '--desktop',
  '--webkit',
  '--no-build',
]);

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

const rawArgs = process.argv.slice(2);
const unknown = rawArgs.filter((a) => !KNOWN_FLAGS.has(a));
if (unknown.length) {
  console.error(
    `Unknown verify.mjs flag(s): ${unknown.join(', ')}\nUsage: node scripts/agent/verify.mjs [--fast] [--browser] [--desktop] [--mobile] [--webkit] [--no-build]`,
  );
  process.exit(2);
}

const args = new Set(rawArgs);
const fastOnly = args.has('--fast');
const wantBrowser = args.has('--browser');
const wantMobile = args.has('--mobile');
const wantDesktop = args.has('--desktop');
const wantWebkit = args.has('--webkit');
const skipBuild = args.has('--no-build');
const targetedBrowser = wantMobile || wantDesktop || wantWebkit;
const needsBrowser = wantBrowser || targetedBrowser;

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

if (wantBrowser) {
  for (const name of [
    'format:check',
    'lint',
    'typecheck',
    'test',
    'check:licenses',
    ...(skipBuild ? [] : ['build']),
    'check:bundles',
  ]) {
    run(name);
  }
  await runBrowserTests(
    ['test:browser', 'test:browser:mobile', 'test:browser:webkit'],
    env,
  );
} else if (targetedBrowser) {
  if (fastOnly) {
    for (const name of ['lint', 'typecheck', 'test']) {
      run(name);
    }
  }
  if (!skipBuild) {
    run('build');
    run('check:bundles');
  }
  const suites = [];
  if (wantDesktop) suites.push('test:browser');
  if (wantMobile) suites.push('test:browser:mobile');
  if (wantWebkit) suites.push('test:browser:webkit');
  await runBrowserTests(suites, env);
} else if (fastOnly) {
  for (const name of ['lint', 'typecheck', 'test']) {
    run(name);
  }
} else {
  for (const name of [
    'format:check',
    'lint',
    'typecheck',
    'test',
    'check:licenses',
    ...(skipBuild ? [] : ['build']),
    'check:bundles',
  ]) {
    run(name);
  }
}
