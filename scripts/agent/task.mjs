import { inspect, update, git } from './context.mjs';

const [action, revision, goal, detail] = process.argv.slice(2);
function note(value) {
  if (!value?.trim() || value.length > 400 || /[\r\n]|https?:\/\//i.test(value))
    throw new Error(
      'Use a short single-line task summary without links or secrets.',
    );
  return value;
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
  if (action === 'save') {
    git('merge-base', '--is-ancestor', task.head, head);
    return {
      goal: task.goal,
      base: git('merge-base', 'main', head),
      phase: 'working',
      done: note(goal),
      next: note(detail),
    };
  }
  if (changes.length || head !== task.head)
    throw new Error('Work changed. Recheck and save.');
  if (git('rev-parse', 'main') !== task.base)
    throw new Error('Base changed. Reconcile main and retest.');
  git('merge-base', '--is-ancestor', task.base, head);
  if (action === 'preview') {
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
  console.log(saved?.id ?? 'Checkpoint cleared');
}
