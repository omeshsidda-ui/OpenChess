import { describe, expect, it } from 'vitest';
import { shouldPlayLiveWatchMoveSound } from './useLiveWatchGame';

describe('shouldPlayLiveWatchMoveSound', () => {
  it('returns false on initial stream hydration or missing cursors', () => {
    expect(
      shouldPlayLiveWatchMoveSound(
        null,
        { streamKey: 'tv:best:g1', movesLength: 14 },
        true,
        true,
      ),
    ).toBe(false);
    expect(
      shouldPlayLiveWatchMoveSound(
        { streamKey: 'tv:best:g1', movesLength: 14 },
        null,
        true,
        true,
      ),
    ).toBe(false);
  });

  it('returns true only when the active live stream appends a new move on the same game', () => {
    expect(
      shouldPlayLiveWatchMoveSound(
        { streamKey: 'tv:best:g1', movesLength: 14 },
        { streamKey: 'tv:best:g1', movesLength: 15 },
        true,
        true,
      ),
    ).toBe(true);
  });

  it('suppresses sound when switching games, inactive, scrubbed back, or no new moves arrived', () => {
    // Switched to another TV game or broadcast board
    expect(
      shouldPlayLiveWatchMoveSound(
        { streamKey: 'tv:best:g1', movesLength: 14 },
        { streamKey: 'tv:best:g2', movesLength: 20 },
        true,
        true,
      ),
    ).toBe(false);

    // Tab switched away (inactive)
    expect(
      shouldPlayLiveWatchMoveSound(
        { streamKey: 'tv:best:g1', movesLength: 14 },
        { streamKey: 'tv:best:g1', movesLength: 15 },
        false,
        true,
      ),
    ).toBe(false);

    // Spectator scrubbed back in history
    expect(
      shouldPlayLiveWatchMoveSound(
        { streamKey: 'tv:best:g1', movesLength: 14 },
        { streamKey: 'tv:best:g1', movesLength: 15 },
        true,
        false,
      ),
    ).toBe(false);

    // Same ply count (clock/metadata update only)
    expect(
      shouldPlayLiveWatchMoveSound(
        { streamKey: 'tv:best:g1', movesLength: 14 },
        { streamKey: 'tv:best:g1', movesLength: 14 },
        true,
        true,
      ),
    ).toBe(false);
  });
});
