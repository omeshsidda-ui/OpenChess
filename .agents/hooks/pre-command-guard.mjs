import { readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CDP_PORT = 9222;
const CDP_HOST = '127.0.0.1';

function readStdin() {
  try {
    return JSON.parse(readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

export function isPortOpen(port = CDP_PORT, host = CDP_HOST, timeoutMs = 80) {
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

/**
 * Single-pass shell segmenter/tokenizer.
 * Handles single quotes, double quotes, backslash escapes, and command
 * separators (;, &&, ||, |, newline) without corrupting apostrophes inside
 * double-quoted strings or blinding checks to quoted file paths.
 */
function parseShellSegments(cmd) {
  const segments = [];
  let tokens = [];
  let current = '';
  let hasToken = false;
  let inSingle = false;
  let inDouble = false;

  const pushToken = () => {
    if (hasToken) {
      tokens.push(current);
      current = '';
      hasToken = false;
    }
  };

  const pushSegment = (sep) => {
    pushToken();
    if (tokens.length > 0) {
      segments.push({ tokens, sep });
      tokens = [];
    }
  };

  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i];
    if (inSingle) {
      if (ch === "'") inSingle = false;
      else current += ch;
      continue;
    }
    if (inDouble) {
      if (ch === '\\' && i + 1 < cmd.length) {
        current += cmd[++i];
      } else if (ch === '"') {
        inDouble = false;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '\\' && i + 1 < cmd.length) {
      current += cmd[++i];
      hasToken = true;
    } else if (ch === "'") {
      inSingle = true;
      hasToken = true;
    } else if (ch === '"') {
      inDouble = true;
      hasToken = true;
    } else if (ch === ';' || ch === '\n') {
      pushSegment(ch);
    } else if (ch === '&' && cmd[i + 1] === '&') {
      pushSegment('&&');
      i++;
    } else if (ch === '|' && cmd[i + 1] === '|') {
      pushSegment('||');
      i++;
    } else if (ch === '|') {
      pushSegment('|');
    } else if (/\s/.test(ch)) {
      pushToken();
    } else {
      current += ch;
      hasToken = true;
    }
  }
  pushSegment('');
  return segments;
}

const ENV_ASSIGN_RE = /^[A-Za-z_][A-Za-z0-9_]*=/;
const SHELL_WRAPPERS = new Set(['env', 'time', 'command', 'exec', 'nohup']);
const GIT_VALUE_FLAGS = new Set([
  '-C',
  '-c',
  '--git-dir',
  '--work-tree',
  '--namespace',
  '--config-env',
]);

function unwrapCommand(tokens) {
  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (ENV_ASSIGN_RE.test(tok)) {
      i++;
      continue;
    }
    if (SHELL_WRAPPERS.has(tok)) {
      i++;
      // Skip wrapper flags like `env -i` or `time -p`
      while (i < tokens.length && tokens[i].startsWith('-')) i++;
      continue;
    }
    break;
  }
  if (i >= tokens.length) return { bin: '', args: [] };
  return { bin: path.basename(tokens[i]), args: tokens.slice(i + 1) };
}

function parseGitSubcommand(args) {
  let i = 0;
  while (i < args.length) {
    const arg = args[i];
    if (GIT_VALUE_FLAGS.has(arg)) {
      i += 2;
      continue;
    }
    if (arg.startsWith('-')) {
      i++;
      continue;
    }
    return { sub: arg, subArgs: args.slice(i + 1) };
  }
  return { sub: '', subArgs: [] };
}

function isPreviewsPath(arg) {
  const normalized = arg.replace(/^\.\//, '');
  return normalized === 'previews' || normalized.startsWith('previews/');
}

function isHeavySegment(bin, args) {
  if (bin === 'pnpm') {
    const first = args[0] ?? '';
    if (first === 'build' || /^test:browser(?::\w+)?$/.test(first)) {
      return true;
    }
    if (
      (first === 'exec' || first === 'dlx') &&
      args[1] === 'playwright' &&
      args[2] === 'test'
    ) {
      return true;
    }
  }
  if (bin === 'pnpx' && args[0] === 'playwright' && args[1] === 'test') {
    return true;
  }
  if (bin === 'playwright' && args[0] === 'test') {
    return true;
  }
  if (bin === 'node') {
    const script = args.find((a) => !a.startsWith('-')) ?? '';
    const base = path.basename(script);
    if (
      base === 'run-browser-tests.mjs' ||
      base === 'capture.mjs' ||
      base === 'smoke-live.mjs'
    ) {
      return true;
    }
    if (base === 'verify.mjs') {
      const hasFastOnly =
        args.includes('--fast') &&
        !args.some((a) =>
          ['--browser', '--mobile', '--desktop', '--webkit'].includes(a),
        );
      return !hasFastOnly;
    }
  }
  return false;
}

export async function evaluateCommand(
  payload,
  {
    portCheck = () => isPortOpen(),
    currentPath = process.env.PATH ?? '',
  } = {},
) {
  const cmd = payload?.toolCall?.args?.CommandLine;
  if (!cmd || typeof cmd !== 'string') {
    return { decision: 'allow' };
  }

  const segments = parseShellSegments(cmd);
  let stoppedBrowserBoxBefore = false;
  let needsLocalBin = false;
  let hitsHeavyJobBeforeStop = false;

  for (const seg of segments) {
    const { bin, args } = unwrapCommand(seg.tokens);
    if (!bin) continue;

    if (bin === 'pnpm' || bin === 'pnpx' || bin === 'browser-box') {
      needsLocalBin = true;
    }

    // 1. Block destructive Git operations & staging previews/
    if (bin === 'git') {
      const { sub, subArgs } = parseGitSubcommand(args);
      if (sub === 'push') {
        const positionals = [];
        for (const a of subArgs) {
          if (
            a === '--force' ||
            a === '-f' ||
            a === '--force-with-lease' ||
            a.startsWith('--force-with-lease=') ||
            a === '--force-if-includes'
          ) {
            return {
              decision: 'deny',
              reason:
                'Force-pushing is disabled by OpenChess rules. Push a normal commit instead.',
            };
          }
          if (!a.startsWith('-')) positionals.push(a);
        }
        // Catch `+refspec` force pushes (e.g. `git push origin +HEAD:main`)
        if (positionals.some((p) => p.startsWith('+'))) {
          return {
            decision: 'deny',
            reason:
              'Force-pushing via "+" refspec is disabled by OpenChess rules. Push a normal commit instead.',
          };
        }
      }
      if (sub === 'reset' && subArgs.includes('--hard')) {
        return {
          decision: 'deny',
          reason:
            'Refusing destructive "git reset --hard". Use a safe revert or scoped checkout.',
        };
      }
      if (sub === 'add') {
        for (const a of subArgs) {
          if (!a.startsWith('-') && isPreviewsPath(a)) {
            return {
              decision: 'deny',
              reason:
                'Refusing to stage gitignored previews/ (contains proprietary reference screenshots).',
            };
          }
        }
      }
    }

    // 2. Track browser-box stop ordering relative to heavy Chromium/build jobs
    if (bin === 'browser-box' && args[0] === 'stop') {
      if (seg.sep !== '||') {
        stoppedBrowserBoxBefore = true;
      }
    } else if (isHeavySegment(bin, args) && !stoppedBrowserBoxBefore) {
      hitsHeavyJobBeforeStop = true;
    }
  }

  if (hitsHeavyJobBeforeStop && (await portCheck())) {
    return {
      decision: 'deny',
      reason:
        'browser-box Chrome is still running on 127.0.0.1:9222. Run "browser-box stop" first to free VPS RAM before builds, captures, or Playwright suites.',
    };
  }

  // 3. Auto-inject ~/.local/bin into PATH when invoking pnpm / pnpx / browser-box
  const alreadyHasLocalBin =
    currentPath.includes('.local/bin') || /\.local\/bin/.test(cmd);
  if (needsLocalBin && !alreadyHasLocalBin) {
    return {
      decision: 'allow',
      overwrite: {
        CommandLine: `export PATH="$HOME/.local/bin:$PATH"; ${cmd}`,
      },
    };
  }

  return { decision: 'allow' };
}

const isMain =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  try {
    const result = await evaluateCommand(readStdin());
    console.log(JSON.stringify(result));
  } catch {
    console.log(JSON.stringify({ decision: 'allow' }));
  }
}
