import { execFileSync } from 'node:child_process';

export function deployment(checks, statuses, sha, expected) {
  const runs = checks.check_runs;
  const vercel = statuses.statuses.find((s) => s.context === 'Vercel');
  const target = vercel?.target_url && new URL(vercel.target_url);
  const id = target?.pathname.split('/').pop();
  if (
    statuses.sha !== sha ||
    statuses.state !== 'success' ||
    vercel?.state !== 'success' ||
    target?.origin !== 'https://vercel.com' ||
    !id ||
    (expected && expected !== id) ||
    checks.total_count !== runs.length ||
    !runs.some((r) => r.name === 'verify' && r.conclusion === 'success') ||
    !runs.every(
      (r) =>
        r.head_sha === sha &&
        r.status === 'completed' &&
        ['success', 'neutral', 'skipped'].includes(r.conclusion),
    )
  ) {
    throw new Error(
      'Deployment or checks incomplete, failed or changed. Inspect GitHub and Vercel.',
    );
  }
  return { sha, id, details: target.href };
}
if (import.meta.main) {
  const [branch, sha, expected] = process.argv.slice(2);
  if (!branch || !/^[a-f0-9]{40}$/.test(sha))
    throw new Error('Provide branch and full commit.');
  const api = (path) =>
    JSON.parse(
      execFileSync('gh', ['api', 'repos/{owner}/{repo}/' + path], {
        encoding: 'utf8',
        timeout: 20000,
      }),
    );
  const checks = api('commits/' + sha + '/check-runs?per_page=100');
  const statuses = api('commits/' + sha + '/status?per_page=100');
  if (api('commits/' + encodeURIComponent(branch)).sha !== sha)
    throw new Error('Remote branch changed.');
  console.log(JSON.stringify(deployment(checks, statuses, sha, expected)));
}
