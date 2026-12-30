import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const RULE_BYTE_CAP = 18_000;

function readStdin() {
  try {
    return JSON.parse(readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

function getRepoRoot(cwd) {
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

function isRuleFile(rel) {
  return (
    rel === 'AGENTS.md' ||
    rel.endsWith('/AGENTS.md') ||
    rel.startsWith('.agents/rules/')
  );
}

function estimateNewSize(toolName, args, targetPath) {
  const existingBytes = existsSync(targetPath) ? statSync(targetPath).size : 0;
  if (toolName === 'write_file') {
    const contentBytes = Buffer.byteLength(String(args.Content ?? ''), 'utf8');
    return args.Append ? existingBytes + contentBytes : contentBytes;
  }
  if (toolName === 'edit_file') {
    let delta = 0;
    if (Array.isArray(args.Edits)) {
      for (const edit of args.Edits) {
        delta +=
          Buffer.byteLength(String(edit.Replacement ?? ''), 'utf8') -
          Buffer.byteLength(String(edit.Target ?? ''), 'utf8');
      }
    } else if (typeof args.Target === 'string') {
      delta =
        Buffer.byteLength(String(args.Replacement ?? ''), 'utf8') -
        Buffer.byteLength(args.Target, 'utf8');
    }
    return existingBytes + delta;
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

  const cwd = payload?.workspacePaths?.[0] || payload?.cwd || process.cwd();
  const repoRoot = getRepoRoot(cwd);
  if (!repoRoot) {
    return { decision: 'allow' };
  }

  const resolvedTarget = path.resolve(cwd, rawPath);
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

  if (isRuleFile(rel)) {
    const projectedBytes = estimateNewSize(toolName, args, resolvedTarget);
    if (projectedBytes > RULE_BYTE_CAP) {
      return {
        decision: 'deny',
        reason: `Refusing write to "${rel}" (${projectedBytes} bytes > ${RULE_BYTE_CAP} byte safety cap; Antigravity silently truncates rule files at 24,000 bytes). Move detailed reference tables to docs/ instead.`,
      };
    }
  }

  return { decision: 'allow' };
}

if (import.meta.main) {
  try {
    console.log(JSON.stringify(evaluateWrite(readStdin())));
  } catch {
    console.log(JSON.stringify({ decision: 'allow' }));
  }
}
