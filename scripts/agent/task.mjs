import { inspect, update, git } from './context.mjs';

const [action, revision, ...args] = process.argv.slice(2);
const [goal, detail] = args;
function note(value) {
  if (!value?.trim() || value.length > 400 || /[\r\n]|https?:\/\//i.test(value))
    throw new Error(
      'Use a short single-line task summary without links or secrets.',
    );
  return value;
}
// This records actual observations from the working agent. Never execute saved text.
function short(value) {
  if (note(value).length > 120)
    throw new Error('Summarize in 120 characters or fewer.');
  return value.trim().replace(/\s+/g, ' ');
}

function record(task, head, changes) {
  if (action === 'plan') {
    if (task.criteria || !args.length || args.length > 5)
      throw new Error('Choose one to five outcomes once per task.');
    return args.map((value) => ({ outcome: short(value), status: 'pending' }));
  }
  const criteria = task.criteria;
  const item = criteria?.[Number(goal) - 1];
  if (!item || args.length !== 2)
    throw new Error('Supply an existing outcome number and evidence.');
  const evidence = short(detail);
  if (action === 'pass') {
    if (changes.length)
      throw new Error('Commit the tested changes before recording a pass.');
    Object.assign(item, { status: 'passed', evidence, verified: head });
  } else {
    if (item.status === 'stalled')
      throw new Error(
        'Stop retrying. Diagnose from new evidence or report the blocker.',
      );
    const signature = evidence.toLowerCase();
    const failures = [...(item.failures ?? []), signature];
    const stalled =
      failures.length >= 3 || failures.slice(0, -1).includes(signature);
    Object.assign(item, {
      status: stalled ? 'stalled' : 'retry',
      failures,
      evidence,
    });
  }
  return criteria;
}

function apply({ task, branch, head, changes }) {
  if (!branch || branch === 'main') throw new Error('Use a feature branch.');
  if (action === 'start' && !task)
    return {
      goal: note(goal),
      phase: 'building',
      base: git('rev-parse', 'main'),
    };
  if (!task || task.branch !== branch)
    throw new Error('Check current task and branch.');
  if (['save', 'plan', 'pass', 'fail'].includes(action)) {
    git('merge-base', '--is-ancestor', task.head, head);
    const criteria =
      action === 'save' ? task.criteria : record(task, head, changes);
    for (const item of criteria ?? []) {
      if (
        item.status === 'passed' &&
        (item.verified !== head || changes.length)
      ) {
        item.status = 'recheck';
      }
    }
    const stalled = criteria?.some((item) => item.status === 'stalled');
    const retry = criteria?.some((item) => item.status === 'retry');
    return {
      goal: task.goal,
      base: git('merge-base', 'main', head),
      phase: stalled ? 'stalled' : retry ? 'repair' : 'working',
      done: action === 'save' ? note(goal) : task.done,
      next: action === 'save' ? note(detail) : undefined,
      criteria,
    };
  }
  if (changes.length || head !== task.head)
    throw new Error('Work changed. Recheck and save.');
  if (git('rev-parse', 'main') !== task.base)
    throw new Error('Base changed. Reconcile main and retest.');
  git('merge-base', '--is-ancestor', task.base, head);
  if (action === 'preview') {
    if (
      task.criteria?.some(
        (item) => item.status !== 'passed' || item.verified !== head,
      )
    )
      throw new Error(
        'Verify all planned outcomes on this commit before preview.',
      );
    if (
      goal !== head ||
      head === task.base ||
      !/^[a-zA-Z0-9_-]{6,100}$/.test(note(detail))
    )
      throw new Error('Expected tested commit and Vercel deployment ID.');
    return {
      ...task,
      phase: 'awaiting review',
      deployment: detail,
      next: 'Await explicit approval of this preview.',
    };
  }
  if (action === 'check') {
    if (
      task.phase !== 'awaiting review' ||
      goal !== head ||
      detail !== task.deployment
    )
      throw new Error('Preview mismatch.');
    console.log(
      'Local preview matches. Verify remote checks and explicit user approval separately.',
    );
    return;
  }
  throw new Error('Unknown task action.');
}
if (action === 'check') {
  const state = inspect();
  if (state.task?.id !== revision) throw new Error('Stale task.');
  apply(state);
} else {
  const saved = update(revision, (state) => {
    if (action === 'finish') {
      if (
        !state.task ||
        state.branch !== 'main' ||
        state.changes.length ||
        state.task.phase !== 'awaiting review'
      )
        throw new Error('Expected clean main after merge.');
      git('merge-base', '--is-ancestor', state.task.head, state.head);
      return null;
    }
    return apply(state);
  });
  if (saved?.phase === 'stalled')
    console.error(
      'Stop repeated attempts. Investigate the cause and preserve the failing check.',
    );
  console.log(saved?.id ?? 'Checkpoint cleared');
}
