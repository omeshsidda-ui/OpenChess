import { useSyncExternalStore } from 'react';
import { readStorageItem, writeStorageItem } from '@/shared/lib/safeStorage';

export type BoardColorTheme = 'green' | 'blue' | 'wood';

export interface BoardPreferencesState {
  board: BoardColorTheme;
  coordinates: boolean;
  motion: boolean;
  highlight: boolean;
  hints: boolean;
}

const listeners = new Set<() => void>();

let cached: BoardPreferencesState | null = null;

function normalizeBoardColor(
  value: string | null | undefined,
): BoardColorTheme {
  return value === 'blue' || value === 'wood' ? value : 'green';
}

function readBoolPref(
  key: 'coordinates' | 'motion' | 'highlight' | 'hints',
): boolean {
  const fromDom =
    typeof document !== 'undefined'
      ? document.documentElement.dataset[key]
      : undefined;
  const raw = readStorageItem(`openchess-${key}`) ?? fromDom;
  return raw !== 'off';
}

function readBoardColor(): BoardColorTheme {
  const fromDom =
    typeof document !== 'undefined'
      ? document.documentElement.dataset.board
      : undefined;
  return normalizeBoardColor(readStorageItem('openchess-board') ?? fromDom);
}

function loadPreferences(): BoardPreferencesState {
  return {
    board: readBoardColor(),
    coordinates: readBoolPref('coordinates'),
    motion: readBoolPref('motion'),
    highlight: readBoolPref('highlight'),
    hints: readBoolPref('hints'),
  };
}

export function getBoardPreferences(): BoardPreferencesState {
  if (!cached) cached = loadPreferences();
  return cached;
}

export function resetBoardPreferencesCache(): void {
  cached = null;
}

function applyDataset(key: keyof BoardPreferencesState, value: string): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset[key] = value;
  }
  writeStorageItem(`openchess-${key}`, value);
}

export function setBoardColor(board: BoardColorTheme): void {
  const normalized = normalizeBoardColor(board);
  applyDataset('board', normalized);
  cached = { ...getBoardPreferences(), board: normalized };
  for (const listener of listeners) listener();
}

export function setBoardFlag(
  key: 'coordinates' | 'motion' | 'highlight' | 'hints',
  enabled: boolean,
): void {
  applyDataset(key, enabled ? 'on' : 'off');
  cached = { ...getBoardPreferences(), [key]: enabled };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const SERVER_SNAPSHOT: BoardPreferencesState = {
  board: 'green',
  coordinates: true,
  motion: true,
  highlight: true,
  hints: true,
};

export function getScrollBehavior(): ScrollBehavior {
  if (typeof window === 'undefined') return 'auto';
  if (
    document.documentElement.dataset.motion === 'off' ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return 'instant';
  }
  return 'smooth';
}

export function useBoardPreferences() {
  const prefs = useSyncExternalStore(
    subscribe,
    getBoardPreferences,
    () => SERVER_SNAPSHOT,
  );
  return {
    prefs,
    setBoardColor,
    setBoardFlag,
  };
}
