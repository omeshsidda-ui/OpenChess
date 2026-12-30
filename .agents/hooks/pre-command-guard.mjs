import { readFileSync } from 'node:fs';
import net from 'node:net';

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

function stripQuotedText(cmd) {
  return cmd
    .replace(/'[^']*'/g, "''")
    .replace(/"(?:\\.|[^"\\])*"/g, '""');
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

  const unquoted = stripQuotedText(cmd);

  // 1. Block destructive Git operations & staging previews/
  if (/\bgit\s+push\b[^\n;&|]*(?:--force\b|--force-with-lease\b|\s-f\b)/.test(unquoted)) {
    return {
      decision: 'deny',
      reason: 'Force-pushing is disabled by OpenChess rules. Push a normal commit instead.',
    };
  }
  if (/\bgit\s+reset\s+--hard\b/.test(unquoted)) {
    return {
      decision: 'deny',
      reason: 'Refusing destructive "git reset --hard". Use a safe revert or scoped checkout.',
    };
  }
  if (/\bgit\s+add\b[^\n;&|]*\bpreviews(?:\/|\b)/.test(unquoted)) {
    return {
      decision: 'deny',
      reason: 'Refusing to stage gitignored previews/ (contains proprietary reference screenshots).',
    };
  }

  // 2. Block heavy builds / Playwright runs while browser-box Chrome (:9222) eats VPS RAM
  const runsHeavyJob =
    /\bpnpm\s+(?:build|test:browser(?::\w+)?)\b|\bplaywright\s+test\b|\brun-browser-tests\.mjs\b|\bverify\.mjs\b[^\n;&|]*--(?:browser|mobile|desktop|webkit)\b/.test(
      unquoted,
    );
  const stopsBrowserBoxFirst = /\bbrowser-box\s+stop\b/.test(unquoted);
  if (runsHeavyJob && !stopsBrowserBoxFirst && (await portCheck())) {
    return {
      decision: 'deny',
      reason:
        'browser-box Chrome is still running on 127.0.0.1:9222. Run "browser-box stop" first to free VPS RAM before builds or Playwright suites.',
    };
  }

  // 3. Auto-inject ~/.local/bin into PATH when invoking bare pnpm / pnpx / browser-box
  const callsLocalBin =
    /(?:^|[;&|(\n]\s*)(?:pnpm|pnpx|browser-box)\b/.test(unquoted);
  const alreadyHasLocalBin =
    currentPath.includes('.local/bin') || /\.local\/bin/.test(cmd);
  if (callsLocalBin && !alreadyHasLocalBin) {
    return {
      decision: 'allow',
      overwrite: {
        CommandLine: `export PATH="$HOME/.local/bin:$PATH"; ${cmd}`,
      },
    };
  }

  return { decision: 'allow' };
}

if (import.meta.main) {
  try {
    const result = await evaluateCommand(readStdin());
    console.log(JSON.stringify(result));
  } catch {
    console.log(JSON.stringify({ decision: 'allow' }));
  }
}
