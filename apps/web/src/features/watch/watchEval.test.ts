import { describe, expect, it, vi } from 'vitest';
import {
  resetOnlineGameLockForTests,
  setOnlineGameLock,
} from '@/shared/lib/onlineGameLock';
import { formatWatchEval } from './watchEval';
import { isOnlineGameActive } from '@/shared/lib/onlineGameLock';

describe('watchEval formatting & onlineGameLock invariant', () => {
  it('formats White-relative centipawns and preserves mate-zero contract', () => {
    expect(formatWatchEval(null)).toEqual({
      displayText: '0.0',
      whitePercent: 50,
    });
    expect(
      formatWatchEval({ cp: 145, mate: null, pv: [], depth: 14 }).displayText,
    ).toBe('+1.4');
    expect(
      formatWatchEval({ cp: -230, mate: null, pv: [], depth: 14 }).displayText,
    ).toBe('-2.3');
    expect(formatWatchEval({ cp: null, mate: 3, pv: [], depth: 14 })).toEqual({
      displayText: '+M3',
      whitePercent: 98,
    });
    expect(formatWatchEval({ cp: null, mate: -2, pv: [], depth: 14 })).toEqual({
      displayText: '-M2',
      whitePercent: 2,
    });
    expect(formatWatchEval({ cp: null, mate: 0, pv: [], depth: 14 })).toEqual({
      displayText: '#',
      whitePercent: 50,
    });
  });

  it('tracks onlineGameLock state cleanly for Stockfish lockout', () => {
    resetOnlineGameLockForTests();
    expect(isOnlineGameActive()).toBe(false);
    setOnlineGameLock('test-live-match', true);
    expect(isOnlineGameActive()).toBe(true);
    setOnlineGameLock('test-live-match', false);
    expect(isOnlineGameActive()).toBe(false);
    vi.restoreAllMocks();
  });
});
