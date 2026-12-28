import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const hookState = vi.hoisted(() => ({
  refs: [] as Array<{ current: unknown }>,
  refIndex: 0,
  effects: [] as Array<{
    fn: () => void | (() => void);
    deps?: unknown[];
    cleanup?: () => void;
  }>,
  effectIndex: 0,
}));

vi.mock('react', () => {
  const runEffect = (fn: () => void | (() => void), deps?: unknown[]) => {
    const idx = hookState.effectIndex++;
    const prev = hookState.effects[idx];
    const changed =
      !prev ||
      !deps ||
      !prev.deps ||
      deps.length !== prev.deps.length ||
      deps.some((d, i) => !Object.is(d, prev.deps![i]));
    if (changed) {
      prev?.cleanup?.();
      const cleanup = fn();
      hookState.effects[idx] = {
        fn,
        deps,
        cleanup: typeof cleanup === 'function' ? cleanup : undefined,
      };
    }
  };
  return {
    useRef: <T>(initial: T) => {
      const idx = hookState.refIndex++;
      if (!hookState.refs[idx]) {
        hookState.refs[idx] = { current: initial };
      }
      return hookState.refs[idx] as { current: T };
    },
    useCallback: <T extends (...args: never[]) => unknown>(fn: T) => fn,
    useEffect: runEffect,
    useLayoutEffect: runEffect,
  };
});

import { useDialogMotion } from './useDialogMotion';

type FakeDialog = {
  open: boolean;
  dataset: Record<string, string | undefined>;
  showModal: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
};

function createFakeDialog(initiallyOpen = false): FakeDialog {
  const dialog: FakeDialog = {
    open: initiallyOpen,
    dataset: {},
    showModal: vi.fn(() => {
      dialog.open = true;
    }),
    close: vi.fn(() => {
      dialog.open = false;
    }),
  };
  return dialog;
}

function resetHooks() {
  for (const eff of hookState.effects) eff.cleanup?.();
  hookState.refs = [];
  hookState.refIndex = 0;
  hookState.effects = [];
  hookState.effectIndex = 0;
}

function renderHook(
  dialogRef: { current: FakeDialog | null },
  open: boolean,
  onClose: () => void,
  durationMs?: number,
) {
  hookState.refIndex = 0;
  hookState.effectIndex = 0;
  return useDialogMotion(
    dialogRef as unknown as React.RefObject<HTMLDialogElement | null>,
    open,
    onClose,
    durationMs,
  );
}

describe('useDialogMotion', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetHooks();
  });

  afterEach(() => {
    resetHooks();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function stubMotionEnv({
    reduced = false,
    motion = 'on',
  }: { reduced?: boolean; motion?: string } = {}) {
    const dataset: Record<string, string | undefined> = motion
      ? { motion }
      : {};
    vi.stubGlobal('window', {
      matchMedia: vi.fn().mockReturnValue({ matches: reduced }),
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
    });
    vi.stubGlobal('document', {
      documentElement: { dataset },
    });
  }

  it('opens and closes the native dialog cleanly with open prop changes', () => {
    stubMotionEnv();
    const dialog = createFakeDialog(false);
    const dialogRef = { current: dialog };
    const onClose = vi.fn();

    renderHook(dialogRef, true, onClose);
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBe(true);
    expect(dialog.dataset.closing).toBeUndefined();

    renderHook(dialogRef, false, onClose);
    expect(dialog.close).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBe(false);
    expect(dialog.dataset.closing).toBeUndefined();
  });

  it('animates closing with data-closing="true" and debounces duplicate requests when motion is enabled', () => {
    stubMotionEnv({ reduced: false, motion: 'on' });
    const dialog = createFakeDialog(false);
    const dialogRef = { current: dialog };
    const onClose = vi.fn();

    const { requestClose } = renderHook(dialogRef, true, onClose, 220);
    requestClose();
    requestClose();

    expect(dialog.dataset.closing).toBe('true');
    expect(onClose).not.toHaveBeenCalled();

    vi.advanceTimersByTime(219);
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog.dataset.closing).toBe('true');

    vi.advanceTimersByTime(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog.dataset.closing).toBeUndefined();
  });

  it('closes immediately without exit timer when prefers-reduced-motion is enabled', () => {
    stubMotionEnv({ reduced: true, motion: 'on' });
    const dialog = createFakeDialog(false);
    const dialogRef = { current: dialog };
    const onClose = vi.fn();
    const afterClose = vi.fn();

    const { requestClose } = renderHook(dialogRef, true, onClose, 220);
    requestClose(afterClose);

    expect(dialog.dataset.closing).toBeUndefined();
    expect(afterClose).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes immediately without exit timer when data-motion="off" is set', () => {
    stubMotionEnv({ reduced: false, motion: 'off' });
    const dialog = createFakeDialog(false);
    const dialogRef = { current: dialog };
    const onClose = vi.fn();

    const { requestClose } = renderHook(dialogRef, true, onClose, 220);
    requestClose();

    expect(dialog.dataset.closing).toBeUndefined();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes immediately if dialog is missing or already closed', () => {
    stubMotionEnv({ reduced: false, motion: 'on' });
    const onClose = vi.fn();

    const { requestClose } = renderHook({ current: null }, false, onClose, 220);
    requestClose();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('cancels pending close timer on unmount', () => {
    stubMotionEnv({ reduced: false, motion: 'on' });
    const dialog = createFakeDialog(false);
    const dialogRef = { current: dialog };
    const onClose = vi.fn();

    const { requestClose } = renderHook(dialogRef, true, onClose, 220);
    requestClose();
    expect(dialog.dataset.closing).toBe('true');

    resetHooks();
    vi.advanceTimersByTime(300);
    expect(onClose).not.toHaveBeenCalled();
  });
});
