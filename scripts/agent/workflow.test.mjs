import { test } from 'vitest';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  writeFileSync,
  rmSync,
  readFileSync,
  statSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { root } from './context.mjs';
import { deployment } from './deployment-status.mjs';

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'openchess-test-'));
  t.onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));
  const run = (...args) =>
    execFileSync(args[0], args.slice(1), {
      encoding: 'utf8',
      cwd,
      input: args[0] === 'sh' ? '{}' : undefined,
      stdio: 'pipe',
      env: {
        ...process.env,
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_CONFIG_NOSYSTEM: '1',
      },
    }).trim();
  const git = (...args) => run('git', ...args);
  for (const path of [
    'scripts/agent',
    '.agents/hooks',
    'PROGRESS.md',
    '.agents/hooks.json',
    '.codex/hooks.json',
  ])
    cpSync(join(root, path), join(cwd, path), { recursive: true });
  git('init', '-b', 'main');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'user.name', 'Fixture');
  git('add', '.');
  git('commit', '-m', 'initial');
  git('switch', '-c', 'test/handoff');
  const task = (...args) =>
    run(process.execPath, 'scripts/agent/task.mjs', ...args);
  const hook = (tool) => {
    const codex = tool === 'codex';
    const config = JSON.parse(
      readFileSync(
        join(cwd, codex ? '.codex/hooks.json' : '.agents/hooks.json'),
      ),
    );
    const command = codex
      ? config.hooks.SessionStart[0].hooks[0].command
      : config['openchess-context'].SessionStart[0].command;
    const result = JSON.parse(
      run('sh', '-c', codex ? command : 'cd .agents && ' + command),
    );
    return codex
      ? result.hookSpecificOutput.additionalContext
      : result.injectSteps[0].systemMessage.systemMessage;
  };
  return { cwd, git, task, hook };
}

test('both startup adapters see the same private work, including interrupted edits', (t) => {
  const { cwd, git, task, hook } = fixture(t);
  const id = task('start', 'new', 'Fix puzzle return');
  assert.equal(hook('codex'), hook('antigravity'));
  assert.ok(hook('codex').includes('Fix puzzle return'));
  assert.equal(git('status', '--porcelain'), '');
  assert.equal(
    statSync(join(cwd, '.git/openchess-task.json')).mode & 0o777,
    0o600,
  );
  writeFileSync(join(cwd, 'unfinished'), 'work');
  assert.ok(hook('antigravity').includes('unfinished'));
  task('save', id, 'Routing fixed', 'Check mobile');
  assert.throws(() => task('save', id, 'stale', 'replace'));
  assert.ok(hook('codex').includes('Check mobile'));
  git('switch', 'main');
  assert.ok(hook('codex').includes('differs from Git'));
  assert.throws(() => task('start', 'new', 'Replace'));
  writeFileSync(join(cwd, '.git/openchess-task.json'), '{');
  assert.ok(hook('codex').includes('unavailable'));
  assert.throws(() => task('start', 'new', 'Overwrite corrupt file'));
});

test('only a clean matching preview can pass local preflight and merged task cleanup', (t) => {
  const { cwd, git, task, hook } = fixture(t);
  const id = task('start', 'new', 'Test');
  git('commit', '--allow-empty', '-m', 'Change');
  const sha = git('rev-parse', 'HEAD');
  const saved = task('save', id, 'tested', 'preview');
  const revision = task('preview', saved, sha, 'deploy1');
  const check = () => task('check', revision, sha, 'deploy1');
  check();
  assert.throws(() => task('check', revision, sha, 'deploy2'));
  assert.throws(() => task('check', revision, 'wrong', 'deploy1'));
  writeFileSync(join(cwd, 'extra'), 'new change');
  assert.throws(check);
  rmSync(join(cwd, 'extra'));
  git('switch', 'main');
  assert.throws(() => task('finish', revision));
  git('merge', '--ff-only', 'test/handoff');
  task('finish', revision);
  assert.ok(hook('antigravity').includes('No active checkpoint'));
});

test('a newer main requires integrating and testing again before another preview', (t) => {
  const { git, task } = fixture(t);
  const id = task('start', 'new', 'Check base');
  git('commit', '--allow-empty', '-m', 'Change');
  const sha = git('rev-parse', 'HEAD');
  const saved = task('save', id, 'tested', 'preview');
  const revision = task('preview', saved, sha, 'deploy1');
  git('switch', 'main');
  git('commit', '--allow-empty', '-m', 'New base');
  git('switch', 'test/handoff');
  assert.throws(() => task('check', revision, sha, 'deploy1'));
  git('merge', '--no-edit', 'main');
  const fresh = task('save', revision, 'integrated', 'retest');
  assert.throws(() => task('check', fresh, sha, 'deploy1'));
  task('preview', fresh, git('rev-parse', 'HEAD'), 'deploy2');
});

test('remote verification requires matching SHA, CI and successful Vercel deployment', () => {
  const sha = 'a'.repeat(40);
  const checks = {
    total_count: 1,
    check_runs: [
      {
        name: 'verify',
        head_sha: sha,
        status: 'completed',
        conclusion: 'success',
      },
    ],
  };
  const statuses = {
    sha,
    state: 'success',
    statuses: [
      {
        context: 'Vercel',
        state: 'success',
        target_url: 'https://vercel.com/team/app/deploy1',
      },
    ],
  };
  assert.equal(deployment(checks, statuses, sha).id, 'deploy1');
  assert.throws(() => deployment(checks, statuses, sha, 'other'));
  assert.throws(() => deployment(checks, statuses, 'other'));
  assert.throws(() => deployment(checks, { ...statuses, statuses: [] }, sha));
  assert.throws(() =>
    deployment(checks, { ...statuses, state: 'pending' }, sha),
  );
  checks.check_runs[0].conclusion = 'failure';
  assert.throws(() => deployment(checks, statuses, sha));
});

test('outcomes survive handoff, repeated symptoms stall and evidence is commit-specific', (t) => {
  const { task, git, hook, cwd } = fixture(t);
  const start = task('start', 'new', 'Puzzle return');
  let id = task('plan', start, 'Same puzzle', 'Review preserved');
  assert.throws(() => task('plan', id, 'Reset'));
  id = task('fail', id, '1', 'Wrong route');
  id = task('save', id, 'Investigated', 'Inspect overlay');
  id = task('fail', id, '1', 'wrong  ROUTE');
  assert.ok(hook('codex').includes('stalled'));
  assert.equal(hook('codex'), hook('antigravity'));
  assert.throws(() => task('fail', id, '1', 'again'));
  id = task(
    'save',
    id,
    'History entry reproduced',
    'Inspect route transitions',
  );
  assert.ok(hook('antigravity').includes('stalled'));
  git('commit', '--allow-empty', '-m', 'Fix');
  const sha = git('rev-parse', 'HEAD');
  id = task('pass', id, '2', 'Verified saved move');
  assert.throws(() => task('preview', id, sha, 'deploy1'));
  writeFileSync(join(cwd, 'new'), 'change');
  assert.throws(() => task('pass', id, '1', 'Verified'));
  rmSync(join(cwd, 'new'));
  id = task('pass', id, '1', 'Mobile test verifies ID');
  git('commit', '--allow-empty', '-m', 'New change');
  id = task('save', id, 'Updated', 'Recheck');
  assert.ok(hook('codex').includes('recheck'));
  const head = git('rev-parse', 'HEAD');
  assert.throws(() => task('preview', id, head, 'deploy2'));
  id = task('pass', id, '1', 'Checked ID');
  id = task('pass', id, '2', 'Checked saved move');
  id = task('preview', id, head, 'deploy2');
  task('check', id, head, 'deploy2');
}, 15000);

test('three distinct failed repairs stop without allowing a stale session to reset the count', (t) => {
  const { task, hook } = fixture(t);
  const start = task('start', 'new', 'Check recovery');
  const first = task('plan', start, 'Restores game');
  let id = first;
  for (const error of ['Clock', 'Pieces', 'History'])
    id = task('fail', id, '1', error);
  assert.throws(() => task('pass', first, '1', 'Old check'));
  assert.ok(hook('antigravity').includes('stalled'));
  assert.throws(() => task('fail', id, '1', 'Fourth'));
}, 10000);

test('linked worktrees keep independent tasks and preview approvals', (t) => {
  const { task, git, cwd, hook } = fixture(t);
  const start = task('start', 'new', 'First task');
  git('commit', '--allow-empty', '-m', 'First');
  const sha = git('rev-parse', 'HEAD');
  const ready = task('save', start, 'Verified', 'Preview');
  const id = task('preview', ready, sha, 'firstDeploy');
  const sibling = mkdtempSync(join(tmpdir(), 'oc-sibling-'));
  t.onTestFinished(() => rmSync(sibling, { recursive: true, force: true }));
  git('worktree', 'add', '-b', 'test/other', sibling, 'main');
  execFileSync(
    process.execPath,
    [join(sibling, 'scripts/agent/task.mjs'), 'start', 'new', 'Other task'],
    { cwd },
  );
  task('check', id, sha, 'firstDeploy');
  assert.ok(!hook('codex').includes('Other task'));
});
