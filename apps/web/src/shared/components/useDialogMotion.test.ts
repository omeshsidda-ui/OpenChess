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

import {
  computeSheetRubberBand,
  shouldDismissSheetDrag,
  useDialogMotion,
} from './useDialogMotion';

type PointerHandler = (event: Partial<PointerEvent>) => void;

type FakeDialog = {
  open: boolean;
  dataset: Record<string, string | undefined>;
  style: {
    props: Record<string, string>;
    setProperty: ReturnType<typeof vi.fn>;
    removeProperty: ReturnType<typeof vi.fn>;
  };
  offsetHeight: number;
  showModal: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
  matches: ReturnType<typeof vi.fn>;
  getBoundingClientRect: ReturnType<typeof vi.fn>;
  setPointerCapture: ReturnType<typeof vi.fn>;
  releasePointerCapture: ReturnType<typeof vi.fn>;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
  dispatch: (type: string, event: Partial<PointerEvent>) => void;
};

function createFakeDialog(initiallyOpen = false, isSheet = false): FakeDialog {
  const listeners = new Map<string, Set<PointerHandler>>();
  const props: Record<string, string> = {};
  const dialog: FakeDialog = {
    open: initiallyOpen,
    dataset: {},
    offsetHeight: 400,
    style: {
      props,
      setProperty: vi.fn((name: string, value: string) => {
        props[name] = value;
      }),
      removeProperty: vi.fn((name: string) => {
        delete props[name];
      }),
    },
    showModal: vi.fn(() => {
      dialog.open = true;
    }),
    close: vi.fn(() => {
      dialog.open = false;
    }),
    matches: vi.fn(() => isSheet),
    getBoundingClientRect: vi.fn(() => ({ height: 400 })),
    setPointerCapture: vi.fn(),
    releasePointerCapture: vi.fn(),
    addEventListener: vi.fn((type: string, fn: PointerHandler) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    }),
    removeEventListener: vi.fn((type: string, fn: PointerHandler) => {
      listeners.get(type)?.delete(fn);
    }),
    dispatch(type: string, event: Partial<PointerEvent>) {
      for (const fn of listeners.get(type) ?? []) {
        fn({
          isPrimary: true,
          button: 0,
          pointerId: 1,
          preventDefault: vi.fn(),
          ...event,
        });
      }
    },
  };
  return dialog;
}

function createTarget(matchingSelectors: readonly string[]) {
  return {
    closest: (selector: string) => {
      const parts = selector.split(',').map((s) => s.trim());
      return parts.some((p) => matchingSelectors.includes(p)) ? {} : null;
    },
  } as unknown as HTMLElement;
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

  it('computes smooth rubber-band damping and dismiss thresholds', () => {
    expect(computeSheetRubberBand(0)).toBe(0);
    expect(computeSheetRubberBand(50)).toBe(50);
    const pulledUp = computeSheetRubberBand(-140);
    expect(pulledUp).toBeLessThan(0);
    expect(pulledUp).toBeGreaterThan(-18);

    expect(shouldDismissSheetDrag(115, 0.1, 400)).toBe(true); // >= 112 (28% of 400)
    expect(shouldDismissSheetDrag(50, 0.6, 400)).toBe(true); // velocity flick >= 0.48 with dy >= 36
    expect(shouldDismissSheetDrag(50, 0.1, 400)).toBe(false);
    expect(shouldDismissSheetDrag(20, 0.9, 400)).toBe(false); // too short even if fast
    expect(shouldDismissSheetDrag(-30, 0, 400)).toBe(false);
  });

  it('dismisses a bottom sheet when dragged down past distance threshold from the handle', () => {
    stubMotionEnv({ reduced: false, motion: 'on' });
    const dialog = createFakeDialog(false, true);
    const dialogRef = { current: dialog };
    const onClose = vi.fn();

    renderHook(dialogRef, true, onClose, 200);
    const handleTarget = createTarget(['.mobile-sheet-handle']);

    dialog.dispatch('pointerdown', {
      target: handleTarget,
      clientX: 180,
      clientY: 200,
      timeStamp: 100,
    });
    dialog.dispatch('pointermove', {
      clientX: 180,
      clientY: 330,
      timeStamp: 300,
    });
    expect(dialog.dataset.dragging).toBe('true');
    expect(dialog.style.props['--sheet-drag-y']).toBe('130.0px');

    dialog.dispatch('pointerup', {
      clientX: 180,
      clientY: 330,
      timeStamp: 310,
    });
    expect(dialog.dataset.dragging).toBeUndefined();
    expect(dialog.dataset.dragClosing).toBe('true');
    expect(onClose).not.toHaveBeenCalled();

    vi.advanceTimersByTime(200);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog.dataset.dragClosing).toBeUndefined();
    expect(dialog.style.props['--sheet-drag-y']).toBeUndefined();
  });

  it('applies upward rubber-band resistance and snaps back when released below threshold', () => {
    stubMotionEnv({ reduced: false, motion: 'on' });
    const dialog = createFakeDialog(false, true);
    const dialogRef = { current: dialog };
    const onClose = vi.fn();

    renderHook(dialogRef, true, onClose, 200);
    const handleTarget = createTarget(['.mobile-sheet-handle']);

    dialog.dispatch('pointerdown', {
      target: handleTarget,
      clientX: 180,
      clientY: 200,
      timeStamp: 100,
    });
    dialog.dispatch('pointermove', {
      clientX: 180,
      clientY: 120,
      timeStamp: 200,
    });
    const upwardPx = Number.parseFloat(dialog.style.props['--sheet-drag-y']);
    expect(upwardPx).toBeLessThan(0);
    expect(upwardPx).toBeGreaterThan(-18);

    dialog.dispatch('pointermove', {
      clientX: 180,
      clientY: 245,
      timeStamp: 500,
    });
    dialog.dispatch('pointerup', {
      clientX: 180,
      clientY: 245,
      timeStamp: 520,
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog.dataset.snapping).toBe('true');

    vi.advanceTimersByTime(220);
    expect(dialog.dataset.snapping).toBeUndefined();
    expect(dialog.style.props['--sheet-drag-y']).toBeUndefined();
  });

  it('dismisses immediately under reduced motion and ignores interactive header buttons', () => {
    stubMotionEnv({ reduced: true, motion: 'on' });
    const dialog = createFakeDialog(false, true);
    const dialogRef = { current: dialog };
    const onClose = vi.fn();

    renderHook(dialogRef, true, onClose, 200);

    // Interactive close button inside header must NOT start a drag
    const closeBtnTarget = createTarget(['.mobile-sheet-header', 'button']);
    dialog.dispatch('pointerdown', {
      target: closeBtnTarget,
      clientX: 340,
      clientY: 210,
      timeStamp: 100,
    });
    dialog.dispatch('pointermove', {
      clientX: 340,
      clientY: 360,
      timeStamp: 200,
    });
    expect(dialog.dataset.dragging).toBeUndefined();

    // Dragging handle past threshold under reduced motion closes synchronously
    const handleTarget = createTarget(['.mobile-sheet-handle']);
    dialog.dispatch('pointerdown', {
      target: handleTarget,
      clientX: 180,
      clientY: 200,
      timeStamp: 300,
    });
    dialog.dispatch('pointermove', {
      clientX: 180,
      clientY: 340,
      timeStamp: 400,
    });
    dialog.dispatch('pointerup', {
      clientX: 180,
      clientY: 340,
      timeStamp: 410,
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog.dataset.dragClosing).toBeUndefined();
  });
});
