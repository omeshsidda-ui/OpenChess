import { describe, expect, it, vi } from 'vitest';
import { attachPreventTopPull, type TopPullElement } from './usePreventTopPull';

function createMockScrollEl(initialScrollTop = 0) {
  const listeners = new Map<string, Set<EventListener>>();
  const el: TopPullElement & { scrollTop: number } = {
    scrollTop: initialScrollTop,
    addEventListener(type, listener) {
      const fn =
        typeof listener === 'function'
          ? listener
          : listener.handleEvent.bind(listener);
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type, listener) {
      const fn =
        typeof listener === 'function'
          ? listener
          : listener.handleEvent.bind(listener);
      listeners.get(type)?.delete(fn);
    },
  };

  function emit(
    type: string,
    payload: {
      touches?: Array<{ clientX: number; clientY: number }>;
      target?: { closest: (sel: string) => unknown };
      cancelable?: boolean;
    } = {},
  ) {
    const preventDefault = vi.fn();
    const event = {
      touches: payload.touches ?? [],
      target: payload.target ?? { closest: () => null },
      cancelable: payload.cancelable ?? true,
      preventDefault,
    } as unknown as Event;
    for (const fn of listeners.get(type) ?? []) fn(event);
    return { preventDefault };
  }

  return { el, emit };
}

describe('attachPreventTopPull', () => {
  it('blocks downward pull-down when pinned at scrollTop === 0', () => {
    const { el, emit } = createMockScrollEl(0);
    const cleanup = attachPreventTopPull(el);
    emit('touchstart', { touches: [{ clientX: 100, clientY: 100 }] });
    const move = emit('touchmove', {
      touches: [{ clientX: 101, clientY: 118 }],
    });
    expect(move.preventDefault).toHaveBeenCalledTimes(1);
    cleanup();
  });

  it('never blocks touches originating inside a nested dialog', () => {
    const { el, emit } = createMockScrollEl(0);
    const cleanup = attachPreventTopPull(el);
    const dialogTarget = {
      closest: (sel: string) => (sel.includes('dialog') ? {} : null),
    };
    emit('touchstart', {
      touches: [{ clientX: 100, clientY: 100 }],
      target: dialogTarget,
    });
    const move = emit('touchmove', {
      touches: [{ clientX: 100, clientY: 140 }],
      target: dialogTarget,
    });
    expect(move.preventDefault).not.toHaveBeenCalled();
    cleanup();
  });

  it('does not lock out horizontal carousel swipes after initial small jitter', () => {
    const { el, emit } = createMockScrollEl(0);
    const cleanup = attachPreventTopPull(el);
    emit('touchstart', { touches: [{ clientX: 100, clientY: 100 }] });
    // Tiny diagonal jitter below threshold should not cancel gesture
    const jitter = emit('touchmove', {
      touches: [{ clientX: 101, clientY: 103 }],
    });
    expect(jitter.preventDefault).not.toHaveBeenCalled();
    // Horizontal commit locks axis to x
    const horiz = emit('touchmove', {
      touches: [{ clientX: 120, clientY: 105 }],
    });
    expect(horiz.preventDefault).not.toHaveBeenCalled();
    // Subsequent slight vertical drift remains unlocked
    const drift = emit('touchmove', {
      touches: [{ clientX: 130, clientY: 140 }],
    });
    expect(drift.preventDefault).not.toHaveBeenCalled();
    cleanup();
  });

  it('allows upward scrolling and downward scrolling when scrollTop > 0', () => {
    const { el, emit } = createMockScrollEl(0);
    const cleanup = attachPreventTopPull(el);
    emit('touchstart', { touches: [{ clientX: 100, clientY: 200 }] });
    const up = emit('touchmove', { touches: [{ clientX: 100, clientY: 160 }] });
    expect(up.preventDefault).not.toHaveBeenCalled();
    emit('touchend');

    el.scrollTop = 40;
    emit('touchstart', { touches: [{ clientX: 100, clientY: 100 }] });
    const down = emit('touchmove', {
      touches: [{ clientX: 100, clientY: 140 }],
    });
    expect(down.preventDefault).not.toHaveBeenCalled();
    cleanup();
  });
});
