import { execFileSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const TERMINAL_OK = new Set(['success', 'neutral', 'skipped']);

export function evaluateDeployment(checks, statuses, sha, expected) {
  const runs = checks.check_runs ?? [];
  const vercel = (statuses.statuses ?? []).find((s) => s.context === 'Vercel');
  const target = vercel?.target_url ? new URL(vercel.target_url) : null;
  const id = target?.pathname.split('/').pop();

  if (statuses.sha !== sha) {
    return { state: 'error', reason: 'Commit status SHA mismatch.' };
  }
  if (expected && id && expected !== id) {
    return {
      state: 'error',
      reason: `Expected Vercel deployment ${expected}, got ${id}.`,
    };
  }

  const failedRuns = runs.filter(
    (r) =>
      r.head_sha === sha &&
      r.status === 'completed' &&
      !TERMINAL_OK.has(r.conclusion),
  );
  if (failedRuns.length) {
    const summary = failedRuns
      .map((r) => `${r.name}: ${r.conclusion} (${r.html_url || 'no url'})`)
      .join('; ');
    return { state: 'failed', reason: `Failed check-runs: ${summary}` };
  }

  if (vercel && ['failure', 'error'].includes(vercel.state)) {
    return {
      state: 'failed',
      reason: `Vercel deployment ${vercel.state}: ${vercel.target_url || 'no url'}`,
    };
  }

  const allRunsReady =
    checks.total_count === runs.length &&
    runs.some((r) => r.name === 'verify' && r.conclusion === 'success') &&
    runs.every(
      (r) =>
        r.head_sha === sha &&
        r.status === 'completed' &&
        TERMINAL_OK.has(r.conclusion),
    );

  const vercelReady =
    statuses.state === 'success' &&
    vercel?.state === 'success' &&
    target?.origin === 'https://vercel.com' &&
    Boolean(id);

  if (allRunsReady && vercelReady) {
    return {
      state: 'ready',
      result: {
        sha,
        id,
        details: target.href,
        checkCount: runs.length,
      },
    };
  }

  const pendingRuns = runs
    .filter((r) => r.status !== 'completed')
    .map((r) => r.name);
  return {
    state: 'pending',
    pendingRuns,
    vercelState: vercel?.state ?? 'missing',
    totalRuns: runs.length,
  };
}

export function deployment(checks, statuses, sha, expected) {
  const verdict = evaluateDeployment(checks, statuses, sha, expected);
  if (verdict.state !== 'ready') {
    throw new Error(
      verdict.reason ||
        'Deployment or checks incomplete, failed or changed. Inspect GitHub and Vercel.',
    );
  }
  return verdict.result;
}

function ghApi(path) {
  return JSON.parse(
    execFileSync('gh', ['api', `repos/{owner}/{repo}/${path}`], {
      encoding: 'utf8',
      timeout: 20000,
    }),
  );
}

function parseCli(argv) {
  let wait = false;
  let timeoutSec = 600;
  let intervalSec = 20;
  const positional = [];
  for (const arg of argv) {
    if (arg === '--wait') wait = true;
    else if (arg.startsWith('--timeout=')) timeoutSec = Number(arg.slice(10));
    else if (arg.startsWith('--interval=')) intervalSec = Number(arg.slice(11));
    else positional.push(arg);
  }
  const [branch, sha, expected] = positional;
  return { wait, timeoutSec, intervalSec, branch, sha, expected };
}

if (import.meta.main) {
  const { wait, timeoutSec, intervalSec, branch, sha, expected } = parseCli(
    process.argv.slice(2),
  );
  if (!branch || !/^[a-f0-9]{40}$/.test(sha ?? '')) {
    throw new Error(
      'Usage: node scripts/agent/deployment-status.mjs [--wait] [--timeout=600] [--interval=20] <branch> <full-sha> [expected-deploy-id]',
    );
  }

  const deadline = Date.now() + timeoutSec * 1000;
  while (true) {
    const remoteSha = ghApi(`commits/${encodeURIComponent(branch)}`).sha;
    if (remoteSha !== sha) {
      throw new Error(
        `Remote branch ${branch} moved to ${remoteSha} (expected ${sha}).`,
      );
    }
    const checks = ghApi(`commits/${sha}/check-runs?per_page=100`);
    const statuses = ghApi(`commits/${sha}/status?per_page=100`);
    const verdict = evaluateDeployment(checks, statuses, sha, expected);

    if (verdict.state === 'ready') {
      console.log(JSON.stringify(verdict.result));
      break;
    }
    if (!wait || verdict.state === 'failed' || verdict.state === 'error') {
      throw new Error(
        verdict.reason ||
          `Checks/deployment still pending (vercel=${verdict.vercelState}, runs=${verdict.totalRuns}).`,
      );
    }
    if (Date.now() >= deadline) {
      throw new Error(
        `Timed out after ${timeoutSec}s waiting for CI/Vercel (vercel=${verdict.vercelState}, pending=${verdict.pendingRuns.join(',')}).`,
      );
    }
    process.stderr.write(
      `[wait] vercel=${verdict.vercelState} runs=${verdict.totalRuns} pending=${verdict.pendingRuns.length}\n`,
    );
    await delay(intervalSec * 1000);
  }
}
