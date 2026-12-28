import { describe, expect, it } from 'vitest';
import { PLAY_HUB_MODES } from '@/shared/lib/appCatalog';
import {
  onlineCallbackRoute,
  onlineEntry,
  profileStatsRoute,
} from './onlineEntry';

describe('connected navigation', () => {
  it('starts with online play and offers offline bots from the account gate', () => {
    expect(PLAY_HUB_MODES.slice(0, 2).map(({ id }) => id)).toEqual([
      'play-online',
      'play-bots',
    ]);
    for (const status of ['signed_out', 'authenticating', 'error'] as const) {
      expect(onlineEntry(status, false)).toEqual({
        heading: 'Connect Lichess',
        gate: true,
        fallback: 'play-bots',
      });
    }
    expect(onlineEntry('signed_in', false).gate).toBe(true);
    expect(onlineEntry('signed_in', true)).toEqual({
      heading: 'Play Online',
      gate: false,
    });
  });

  it('returns from a matching gate sign-in or cancellation to online play', () => {
    expect(onlineCallbackRoute('?code=test&state=gate', 'gate')).toBe(
      'play-online',
    );
    expect(onlineCallbackRoute('?code=test&state=gate', 'gate', true)).toBe(
      'play',
    );
    expect(onlineCallbackRoute('?error=access_denied&state=gate', 'gate')).toBe(
      'play-online',
    );
    expect(
      onlineCallbackRoute('?error=access_denied&state=gate', 'gate', true),
    ).toBe('play');
    expect(onlineCallbackRoute('?code=test&state=other', 'gate')).toBeNull();
    expect(onlineCallbackRoute('?state=gate', 'gate')).toBeNull();
    expect(onlineCallbackRoute('?code=test&state=gate', null)).toBeNull();
  });

  it('opens Profile & Stats from the username or a specific rating tile', () => {
    expect(profileStatsRoute()).toEqual({
      screen: 'stats',
      statsPerf: undefined,
    });
    expect(profileStatsRoute('blitz')).toEqual({
      screen: 'stats',
      statsPerf: 'blitz',
    });
  });
});
