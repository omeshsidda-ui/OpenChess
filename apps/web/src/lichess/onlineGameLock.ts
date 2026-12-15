import { useSyncExternalStore } from 'react';

const activeOnlineGames = new Set<string>();
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Strict anti-cheat lock: while any online game is active, all local Stockfish
 * sweeps, evaluations, hints, and best-move arrows must be cancelled and blocked.
 */
export function setOnlineGameLock(ownerId: string, active: boolean): void {
  const had = activeOnlineGames.has(ownerId);
  if (active && !had) {
    const wasActive = activeOnlineGames.size > 0;
    activeOnlineGames.add(ownerId);
    if (!wasActive) notify();
  } else if (!active && had) {
    activeOnlineGames.delete(ownerId);
    if (activeOnlineGames.size === 0) notify();
  }
}

export function isOnlineGameActive(): boolean {
  return activeOnlineGames.size > 0;
}

export function subscribeOnlineGameLock(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useOnlineGameActive(): boolean {
  return useSyncExternalStore(
    subscribeOnlineGameLock,
    isOnlineGameActive,
    isOnlineGameActive,
  );
}

export function resetOnlineGameLockForTests(): void {
  if (activeOnlineGames.size === 0) return;
  activeOnlineGames.clear();
  notify();
}
