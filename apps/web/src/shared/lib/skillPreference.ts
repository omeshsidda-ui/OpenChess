import { useEffect, useState } from 'react';
import { readStorageItem, writeStorageItem } from './safeStorage';

const preference = 'openchess-skill-earning';
const skillPrefListeners = new Set<() => void>();
let cachedSkillEarning: boolean | null = null;

function readSkillEarning(): boolean {
  const stored = readStorageItem(preference);
  if (stored === 'off') return false;
  if (stored === 'on') return true;
  return cachedSkillEarning ?? true;
}

export function setSkillEarningEnabled(next: boolean): void {
  cachedSkillEarning = next;
  writeStorageItem(preference, next ? 'on' : 'off');
  for (const listener of skillPrefListeners) listener();
}

export function useSkillEarningPreference() {
  const [enabled, setEnabled] = useState(readSkillEarning);
  useEffect(() => {
    const sync = () => setEnabled(readSkillEarning());
    const onStorage = (event: StorageEvent) => {
      if (event.key === preference) sync();
    };
    skillPrefListeners.add(sync);
    window.addEventListener('storage', onStorage);
    return () => {
      skillPrefListeners.delete(sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return {
    enabled,
    toggle: () => setSkillEarningEnabled(!readSkillEarning()),
  };
}
