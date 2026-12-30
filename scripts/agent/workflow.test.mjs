import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'vitest';
import { evaluateCommand } from '../../.agents/hooks/pre-command-guard.mjs';
import { evaluateMcp } from '../../.agents/hooks/pre-mcp-guard.mjs';
import { evaluateWrite } from '../../.agents/hooks/pre-write-guard.mjs';
import { root } from './context.mjs';
import { deployment, evaluateDeployment } from './deployment-status.mjs';

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'openchess-hook-test-'));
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
  for (const rel of [
    'scripts/agent/context.mjs',
    '.agents/hooks',
    'PROGRESS.md',
    '.agents/hooks.json',
    '.codex/hooks.json',
  ]) {
    cpSync(join(root, rel), join(cwd, rel), { recursive: true });
  }
  git('init', '-b', 'main');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'user.name', 'Fixture');
  git('add', '.');
  git('commit', '-m', 'initial');

  const hook = (tool) => {
    const codex = tool === 'codex';
    const config = JSON.parse(
      readFileSync(
        join(cwd, codex ? '.codex/hooks.json' : '.agents/hooks.json'),
        'utf8',
      ),
    );
    const command = codex
      ? config.hooks.SessionStart[0].hooks[0].command
      : config['openchess-context'].SessionStart[0].command;
    const result = JSON.parse(
      run('sh', '-c', codex ? command : `cd .agents && ${command}`),
    );
    return codex
      ? result.hookSpecificOutput.additionalContext
      : result.injectSteps[0].systemMessage.systemMessage;
  };
  return { cwd, git, hook };
}

test('SessionStart adapters produce identical clean snapshots for Antigravity and Codex', (t) => {
  const { cwd, hook } = fixture(t);
  const agy = hook('antigravity');
  const codex = hook('codex');
  assert.equal(codex, agy);
  assert.ok(agy.includes('"branch":"main"'));
  assert.ok(agy.includes('v1.7.1'));
  writeFileSync(join(cwd, 'unfinished.txt'), 'wip');
  assert.ok(hook('antigravity').includes('unfinished.txt'));
});

test('pre-write-guard blocks tracked edits on main and >18 KB rule writes, allows feature branches and previews/', (t) => {
  const { cwd, git } = fixture(t);

  // Blocked on main
  const onMain = evaluateWrite({
    cwd,
    workspacePaths: [cwd],
    toolCall: { name: 'edit_file', args: { Path: join(cwd, 'PROGRESS.md') } },
  });
  assert.equal(onMain.decision, 'deny');
  assert.match(onMain.reason, /directly on main/);

  // Allowed outside repo (e.g. artifact dir) & inside previews/
  const inPreviews = evaluateWrite({
    cwd,
    workspacePaths: [cwd],
    toolCall: {
      name: 'write_file',
      args: { Path: join(cwd, 'previews/handoff/plan.md'), Content: 'ok' },
    },
  });
  assert.equal(inPreviews.decision, 'allow');

  // Switch to feature branch -> normal edit allowed
  git('switch', '-c', 'feat/test-branch');
  const onFeature = evaluateWrite({
    cwd,
    workspacePaths: [cwd],
    toolCall: { name: 'edit_file', args: { Path: join(cwd, 'PROGRESS.md') } },
  });
  assert.equal(onFeature.decision, 'allow');

  // Oversized AGENTS.md write blocked even on feature branch
  const oversizedRule = evaluateWrite({
    cwd,
    workspacePaths: [cwd],
    toolCall: {
      name: 'write_file',
      args: { Path: join(cwd, 'AGENTS.md'), Content: 'x'.repeat(19_000) },
    },
  });
  assert.equal(oversizedRule.decision, 'deny');
  assert.match(oversizedRule.reason, /18000 byte safety cap/);
});

test('pre-command-guard blocks force push, previews staging, browser-box RAM clashes, and auto-heals PATH', async () => {
  const forcePush = await evaluateCommand({
    toolCall: {
      name: 'run_command',
      args: { CommandLine: 'git push --force origin feat/x' },
    },
  });
  assert.equal(forcePush.decision, 'deny');

  const stagePreviews = await evaluateCommand({
    toolCall: {
      name: 'run_command',
      args: { CommandLine: 'git add previews/foo.png' },
    },
  });
  assert.equal(stagePreviews.decision, 'deny');

  const ramClash = await evaluateCommand(
    {
      toolCall: { name: 'run_command', args: { CommandLine: 'pnpm build' } },
    },
    { portCheck: async () => true, currentPath: '/usr/bin' },
  );
  assert.equal(ramClash.decision, 'deny');
  assert.match(ramClash.reason, /browser-box stop/);

  const stopFirstOk = await evaluateCommand(
    {
      toolCall: {
        name: 'run_command',
        args: { CommandLine: 'browser-box stop && pnpm build' },
      },
    },
    { portCheck: async () => true, currentPath: '/usr/bin' },
  );
  assert.equal(stopFirstOk.decision, 'allow');
  assert.ok(stopFirstOk.overwrite.CommandLine.includes('$HOME/.local/bin'));

  // Commit message mentioning pnpm should NOT be rewritten
  const commitMsg = await evaluateCommand(
    {
      toolCall: {
        name: 'run_command',
        args: { CommandLine: 'git commit -m "fix pnpm build script"' },
      },
    },
    { portCheck: async () => false, currentPath: '/usr/bin' },
  );
  assert.equal(commitMsg.decision, 'allow');
  assert.equal(commitMsg.overwrite, undefined);
});

test('pre-mcp-guard blocks playwright MCP when browser-box :9222 is closed and allows other MCP servers', async () => {
  const closedPw = await evaluateMcp(
    {
      toolCall: {
        args: { ServerName: 'playwright', ToolName: 'browser_navigate' },
      },
    },
    { portCheck: async () => false },
  );
  assert.equal(closedPw.decision, 'deny');
  assert.match(closedPw.reason, /browser-box start/);

  const openPw = await evaluateMcp(
    {
      toolCall: {
        args: { ServerName: 'playwright', ToolName: 'browser_navigate' },
      },
    },
    { portCheck: async () => true },
  );
  assert.equal(openPw.decision, 'allow');

  const vercelMcp = await evaluateMcp(
    {
      toolCall: {
        args: {
          ServerName: 'vercel-plugin_vercel',
          ToolName: 'get_access_to_vercel_url',
        },
      },
    },
    { portCheck: async () => false },
  );
  assert.equal(vercelMcp.decision, 'allow');
});

test('deployment-status evaluates ready, pending, and failed CI/Vercel states cleanly', () => {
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
  assert.equal(
    evaluateDeployment(
      {
        total_count: 1,
        check_runs: [
          {
            name: 'verify',
            head_sha: sha,
            status: 'in_progress',
            conclusion: null,
          },
        ],
      },
      statuses,
      sha,
    ).state,
    'pending',
  );
  assert.equal(
    evaluateDeployment(
      {
        total_count: 1,
        check_runs: [
          {
            name: 'verify',
            head_sha: sha,
            status: 'completed',
            conclusion: 'failure',
          },
        ],
      },
      statuses,
      sha,
    ).state,
    'failed',
  );
  assert.throws(() => deployment(checks, statuses, sha, 'other'));
});
