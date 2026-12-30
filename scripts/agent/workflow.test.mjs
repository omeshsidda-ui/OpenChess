import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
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
  const run = (cmd, args, { input, subdir } = {}) =>
    execFileSync(cmd, args, {
      encoding: 'utf8',
      cwd: subdir ? join(cwd, subdir) : cwd,
      input,
      stdio: 'pipe',
      env: {
        ...process.env,
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_CONFIG_NOSYSTEM: '1',
      },
    }).trim();
  const git = (...args) => run('git', args);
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
      run('sh', ['-c', command], {
        input: '{}',
        subdir: codex ? undefined : '.agents',
      }),
    );
    return codex
      ? result.hookSpecificOutput.additionalContext
      : result.injectSteps[0].systemMessage.systemMessage;
  };

  const runPreToolUse = (toolName, payload) => {
    const config = JSON.parse(
      readFileSync(join(cwd, '.agents/hooks.json'), 'utf8'),
    );
    const groups = config['openchess-guards'].PreToolUse;
    const matching = groups.filter((g) =>
      new RegExp(`^(?:${g.matcher})$`).test(toolName),
    );
    assert.ok(
      matching.length > 0,
      `No PreToolUse matcher matched tool "${toolName}"`,
    );
    const outputs = [];
    for (const group of matching) {
      for (const h of group.hooks) {
        const raw = run('sh', ['-c', h.command], {
          input: JSON.stringify(payload),
          subdir: '.agents',
        });
        outputs.push(JSON.parse(raw));
      }
    }
    return outputs[outputs.length - 1];
  };

  return { cwd, git, hook, runPreToolUse };
}

test('SessionStart adapters produce identical clean snapshots for Antigravity and Codex', (t) => {
  const { cwd, hook } = fixture(t);
  const agy = hook('antigravity');
  const codex = hook('codex');
  assert.equal(codex, agy);
  assert.ok(agy.includes('"branch":"main"'));
  const latestRelease = readFileSync(join(cwd, 'PROGRESS.md'), 'utf8').match(
    /\*\*(v\d+\.\d+\.\d+)\*\*/,
  )?.[1];
  assert.ok(latestRelease, 'PROGRESS.md lists a latest release tag');
  assert.ok(agy.includes(latestRelease));
  writeFileSync(join(cwd, 'unfinished.txt'), 'wip');
  assert.ok(hook('antigravity').includes('unfinished.txt'));
});

test('Antigravity PreToolUse hooks execute end-to-end via .agents/hooks.json stdin/stdout', (t) => {
  const { cwd, git, runPreToolUse } = fixture(t);

  // 1. pre-write-guard denies edit on main via real subprocess
  const writeMain = runPreToolUse('edit_file', {
    cwd,
    workspacePaths: [cwd],
    toolCall: {
      name: 'edit_file',
      args: { Path: join(cwd, 'PROGRESS.md'), Target: 'a', Replacement: 'b' },
    },
  });
  assert.equal(writeMain.decision, 'deny');
  assert.match(writeMain.reason, /directly on main/);

  // Switch to feature branch -> edit allowed via real subprocess
  git('switch', '-c', 'feat/e2e-hook-test');
  const writeFeature = runPreToolUse('write_file', {
    cwd,
    workspacePaths: [cwd],
    toolCall: {
      name: 'write_file',
      args: { Path: join(cwd, 'PROGRESS.md'), Content: 'small update' },
    },
  });
  assert.equal(writeFeature.decision, 'allow');

  // 2. pre-command-guard denies quoted previews staging via real subprocess
  const stageQuotedPreviews = runPreToolUse('run_command', {
    cwd,
    toolCall: {
      name: 'run_command',
      args: { CommandLine: 'git add "previews/ref.png"' },
    },
  });
  assert.equal(stageQuotedPreviews.decision, 'deny');
  assert.match(stageQuotedPreviews.reason, /previews/);

  // 3. pre-mcp-guard allows non-playwright MCP via real subprocess
  const vercelMcp = runPreToolUse('call_mcp_tool', {
    cwd,
    toolCall: {
      name: 'call_mcp_tool',
      args: {
        ServerName: 'vercel-plugin_vercel',
        ToolName: 'list_projects',
      },
    },
  });
  assert.equal(vercelMcp.decision, 'allow');
});

test('pre-write-guard blocks tracked edits on main, >16 KB rules/skills, and multi-occurrence edit_file bloat', (t) => {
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

  // Oversized AGENTS.md write blocked at >16 KB even on feature branch
  const oversizedRule = evaluateWrite({
    cwd,
    workspacePaths: [cwd],
    toolCall: {
      name: 'write_file',
      args: { Path: join(cwd, 'AGENTS.md'), Content: 'x'.repeat(16_500) },
    },
  });
  assert.equal(oversizedRule.decision, 'deny');
  assert.match(oversizedRule.reason, /16000 byte safety cap/);

  // Oversized SKILL.md write also blocked at >16 KB
  const skillDir = join(cwd, '.agents/skills/demo');
  mkdirSync(skillDir, { recursive: true });
  const oversizedSkill = evaluateWrite({
    cwd,
    workspacePaths: [cwd],
    toolCall: {
      name: 'write_file',
      args: { Path: join(skillDir, 'SKILL.md'), Content: 'y'.repeat(17_000) },
    },
  });
  assert.equal(oversizedSkill.decision, 'deny');

  // Multi-occurrence edit_file expansion exceeding 16 KB must be caught
  const agentsPath = join(cwd, 'AGENTS.md');
  writeFileSync(agentsPath, 'TOKEN\n'.repeat(100)); // 600 bytes, 100 occurrences
  const multiOccurrence = evaluateWrite({
    cwd,
    workspacePaths: [cwd],
    toolCall: {
      name: 'edit_file',
      args: {
        Path: agentsPath,
        Target: 'TOKEN',
        Replacement: 'x'.repeat(200), // 100 * 195 + 600 = 20,100 bytes > 16,000
      },
    },
  });
  assert.equal(multiOccurrence.decision, 'deny');
  assert.match(multiOccurrence.reason, /16000 byte safety cap/);
});

test('pre-command-guard blocks force push variants, quoted previews, out-of-order RAM clashes, and heals PATH', async () => {
  for (const cmd of [
    'git push --force origin feat/x',
    'git push -f origin feat/x',
    'git -C /tmp/repo push --force-with-lease origin feat/x',
    'git push origin +HEAD:main',
    'git push --force-if-includes origin feat/x',
    'git -C . reset --hard HEAD~1',
    'git add previews/foo.png',
    'git add "previews/foo.png"',
    "git add 'previews/'",
    'git commit -m "fix player\'s and bot\'s board" && git push --force origin feat/x',
  ]) {
    const res = await evaluateCommand(
      { toolCall: { name: 'run_command', args: { CommandLine: cmd } } },
      { portCheck: async () => false, currentPath: '/usr/bin' },
    );
    assert.equal(res.decision, 'deny', `Expected deny for: ${cmd}`);
  }

  // RAM clashes while :9222 is open
  for (const heavyCmd of [
    'pnpm build',
    'pnpm build; browser-box stop',
    'node .agents/skills/chesscom-ui-parity/scripts/capture.mjs --mode=dev',
    'node scripts/agent/smoke-live.mjs https://playopenchess.app',
    'node scripts/agent/verify.mjs',
  ]) {
    const res = await evaluateCommand(
      { toolCall: { name: 'run_command', args: { CommandLine: heavyCmd } } },
      { portCheck: async () => true, currentPath: '/usr/bin' },
    );
    assert.equal(res.decision, 'deny', `Expected RAM deny for: ${heavyCmd}`);
    assert.match(res.reason, /browser-box stop/);
  }

  // Stopping browser-box BEFORE heavy job is allowed and heals PATH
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

  // Fast verify (--fast only) is allowed even when :9222 is open
  const fastVerifyOk = await evaluateCommand(
    {
      toolCall: {
        name: 'run_command',
        args: { CommandLine: 'node scripts/agent/verify.mjs --fast' },
      },
    },
    { portCheck: async () => true, currentPath: '/usr/bin' },
  );
  assert.equal(fastVerifyOk.decision, 'allow');

  // Env-prefixed pnpm command gets PATH auto-healed
  const envPrefixed = await evaluateCommand(
    {
      toolCall: {
        name: 'run_command',
        args: { CommandLine: 'PW_WORKERS=1 pnpm test:browser' },
      },
    },
    { portCheck: async () => false, currentPath: '/usr/bin' },
  );
  assert.equal(envPrefixed.decision, 'allow');
  assert.ok(envPrefixed.overwrite.CommandLine.includes('$HOME/.local/bin'));

  // Commit message with apostrophes and mentioning pnpm/git push is NOT rewritten or blocked
  const commitMsg = await evaluateCommand(
    {
      toolCall: {
        name: 'run_command',
        args: {
          CommandLine:
            'git commit -m "fix player\'s and bot\'s pnpm build && git push --force note"',
        },
      },
    },
    { portCheck: async () => false, currentPath: '/usr/bin' },
  );
  assert.equal(commitMsg.decision, 'allow');
  assert.equal(commitMsg.overwrite, undefined);
});

test('pre-mcp-guard blocks lazy and eager playwright MCP when :9222 is closed and allows others', async () => {
  const closedLazy = await evaluateMcp(
    {
      toolCall: {
        name: 'call_mcp_tool',
        args: { ServerName: 'playwright', ToolName: 'browser_navigate' },
      },
    },
    { portCheck: async () => false },
  );
  assert.equal(closedLazy.decision, 'deny');
  assert.match(closedLazy.reason, /browser-box start/);

  const closedEager = await evaluateMcp(
    {
      toolCall: {
        name: 'browser_navigate',
        args: { url: 'https://example.com' },
      },
    },
    { portCheck: async () => false },
  );
  assert.equal(closedEager.decision, 'deny');

  const openPw = await evaluateMcp(
    {
      toolCall: {
        name: 'call_mcp_tool',
        args: { ServerName: 'playwright', ToolName: 'browser_navigate' },
      },
    },
    { portCheck: async () => true },
  );
  assert.equal(openPw.decision, 'allow');

  const vercelMcp = await evaluateMcp(
    {
      toolCall: {
        name: 'call_mcp_tool',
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
  // Trailing slash in Vercel target_url still resolves deployment ID
  assert.equal(
    deployment(
      checks,
      {
        ...statuses,
        statuses: [
          {
            context: 'Vercel',
            state: 'success',
            target_url: 'https://vercel.com/team/app/deploy1/',
          },
        ],
      },
      sha,
    ).id,
    'deploy1',
  );
  // Non-Vercel commit status failure fails fast instead of hanging pending
  assert.equal(
    evaluateDeployment(
      checks,
      {
        sha,
        state: 'failure',
        statuses: [
          {
            context: 'Vercel',
            state: 'success',
            target_url: 'https://vercel.com/team/app/deploy1',
          },
          { context: 'security/check', state: 'failure' },
        ],
      },
      sha,
    ).state,
    'failed',
  );
  assert.equal(
    evaluateDeployment(
      { total_count: 0, check_runs: [] },
      { sha, state: 'pending', statuses: [] },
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
  assert.equal(
    evaluateDeployment(
      checks,
      {
        sha,
        state: 'failure',
        statuses: [
          {
            context: 'Vercel',
            state: 'failure',
            target_url: 'https://vercel.com/team/app/deploy1',
          },
        ],
      },
      sha,
    ).state,
    'failed',
  );
  assert.throws(() => deployment(checks, statuses, sha, 'other'));
});
