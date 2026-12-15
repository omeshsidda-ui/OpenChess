import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isOnlineGameActive,
  resetOnlineGameLockForTests,
  setOnlineGameLock,
  subscribeOnlineGameLock,
} from './onlineGameLock';

describe('onlineGameLock', () => {
  afterEach(() => {
    resetOnlineGameLockForTests();
  });

  it('tracks multiple concurrent lock owners without premature release', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeOnlineGameLock(listener);

    expect(isOnlineGameActive()).toBe(false);

    setOnlineGameLock('owner-a', true);
    expect(isOnlineGameActive()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    // Duplicate lock activation for same owner should not emit redundant notifications
    setOnlineGameLock('owner-a', true);
    expect(listener).toHaveBeenCalledTimes(1);

    // Second concurrent owner leaves active state unchanged (true -> true)
    setOnlineGameLock('owner-b', true);
    expect(isOnlineGameActive()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    // Releasing owner-a keeps lock active while owner-b holds it
    setOnlineGameLock('owner-a', false);
    expect(isOnlineGameActive()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    // Releasing owner-b clears the lock and notifies once
    setOnlineGameLock('owner-b', false);
    expect(isOnlineGameActive()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);

    // Releasing an already inactive owner is a no-op
    setOnlineGameLock('owner-b', false);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    setOnlineGameLock('owner-c', true);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
