import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPortOpen } from './pre-command-guard.mjs';

function readStdin() {
  try {
    return JSON.parse(readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

export async function evaluateMcp(
  payload,
  { portCheck = () => isPortOpen(9222, '127.0.0.1', 80) } = {},
) {
  const toolName = payload?.toolCall?.name ?? '';
  const args = payload?.toolCall?.args ?? {};
  const serverName = args.ServerName ?? args.serverName ?? '';
  const isPlaywright =
    serverName === 'playwright' || toolName.startsWith('browser_');
  if (!isPlaywright) {
    return { decision: 'allow' };
  }
  if (!(await portCheck())) {
    return {
      decision: 'deny',
      reason:
        'browser-box is not running (127.0.0.1:9222 is closed). Run "browser-box start" before calling Playwright MCP tools, and "browser-box stop" immediately after.',
    };
  }
  return { decision: 'allow' };
}

const isMain =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  try {
    const result = await evaluateMcp(readStdin());
    console.log(JSON.stringify(result));
  } catch {
    console.log(JSON.stringify({ decision: 'allow' }));
  }
}
