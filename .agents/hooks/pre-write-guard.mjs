import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RULE_BYTE_CAP = 16_000;

function readStdin() {
  try {
    return JSON.parse(readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

function existingParentDir(dir) {
  let curr = dir;
  while (curr && !existsSync(curr)) {
    const parent = path.dirname(curr);
    if (parent === curr) return null;
    curr = parent;
  }
  return curr || null;
}

function getRepoRoot(cwd) {
  if (!cwd || !existsSync(cwd)) return null;
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], {
      cwd,
      encoding: 'utf8',
      timeout: 2000,
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return null;
  }
}

function getBranch(repoRoot) {
  try {
    return execFileSync('git', ['branch', '--show-current'], {
      cwd: repoRoot,
      encoding: 'utf8',
      timeout: 2000,
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return '';
  }
}

function isRuleOrSkillFile(rel) {
  return (
    rel === 'AGENTS.md' ||
    rel.endsWith('/AGENTS.md') ||
    rel === 'GEMINI.md' ||
    rel.endsWith('/GEMINI.md') ||
    rel.startsWith('.agents/rules/') ||
    (rel.startsWith('.agents/skills/') && rel.endsWith('/SKILL.md'))
  );
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  return Math.max(0, haystack.split(needle).length - 1);
}

function estimateNewSize(toolName, args, targetPath) {
  const exists = existsSync(targetPath);
  const existingBytes = exists ? statSync(targetPath).size : 0;
  if (toolName === 'write_file') {
    const contentBytes = Buffer.byteLength(String(args.Content ?? ''), 'utf8');
    return args.Append ? existingBytes + contentBytes : contentBytes;
  }
  if (toolName === 'edit_file') {
    const existingText = exists ? readFileSync(targetPath, 'utf8') : '';
    const edits = Array.isArray(args.Edits)
      ? args.Edits
      : typeof args.Target === 'string'
        ? [{ Target: args.Target, Replacement: args.Replacement }]
        : [];
    let delta = 0;
    for (const edit of edits) {
      const target = String(edit.Target ?? '');
      const replacement = String(edit.Replacement ?? '');
      const occurrences = exists
        ? Math.max(1, countOccurrences(existingText, target))
        : 1;
      delta +=
        occurrences *
        (Buffer.byteLength(replacement, 'utf8') -
          Buffer.byteLength(target, 'utf8'));
    }
    return Math.max(0, existingBytes + delta);
  }
  return existingBytes;
}

export function evaluateWrite(payload) {
  const toolName = payload?.toolCall?.name ?? '';
  const args = payload?.toolCall?.args ?? {};
  const rawPath = args.Path ?? args.path;
  if (!rawPath || typeof rawPath !== 'string') {
    return { decision: 'allow' };
  }

  const cwd = payload?.cwd || payload?.workspacePaths?.[0] || process.cwd();
  const resolvedTarget = path.resolve(cwd, rawPath);
  const targetProbeDir = existingParentDir(path.dirname(resolvedTarget));
  const repoRoot = getRepoRoot(targetProbeDir) || getRepoRoot(cwd);
  if (!repoRoot) {
    return { decision: 'allow' };
  }

  const rel = path.relative(repoRoot, resolvedTarget).replace(/\\/g, '/');

  // Outside the repository (e.g. artifact dir, /tmp) or inside gitignored previews/
  if (
    rel.startsWith('..') ||
    path.isAbsolute(rel) ||
    rel === 'previews' ||
    rel.startsWith('previews/')
  ) {
    return { decision: 'allow' };
  }

  const branch = getBranch(repoRoot);
  if (branch === 'main') {
    return {
      decision: 'deny',
      reason: `Refusing to modify tracked repo file "${rel}" directly on main. Create a feature branch first (e.g. git switch -c feat/... or fix/...).`,
    };
  }

  if (isRuleOrSkillFile(rel)) {
    const projectedBytes = estimateNewSize(toolName, args, resolvedTarget);
    if (projectedBytes > RULE_BYTE_CAP) {
      return {
        decision: 'deny',
        reason: `Refusing write to "${rel}" (${projectedBytes} bytes > ${RULE_BYTE_CAP} byte safety cap; Antigravity silently truncates rules/skills at 24,000 bytes). Move detailed reference tables to docs/ instead.`,
      };
    }
  }

  return { decision: 'allow' };
}

const isMain =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  try {
    console.log(JSON.stringify(evaluateWrite(readStdin())));
  } catch {
    console.log(JSON.stringify({ decision: 'allow' }));
  }
}
