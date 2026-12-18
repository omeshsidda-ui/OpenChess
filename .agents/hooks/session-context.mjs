import { readFileSync } from 'node:fs';
import { snapshot } from '../../scripts/agent/context.mjs';

try {
  readFileSync(0);
  let message;
  try {
    message = snapshot();
  } catch {
    message =
      'OpenChess snapshot unavailable. Inspect git status -sb and PROGRESS.md manually.';
  }
  const response =
    process.argv[2] === 'codex'
      ? {
          hookSpecificOutput: {
            hookEventName: 'SessionStart',
            additionalContext: message,
          },
        }
      : { injectSteps: [{ systemMessage: { systemMessage: message } }] };
  console.log(JSON.stringify(response));
} catch {
  console.log('{}');
}
