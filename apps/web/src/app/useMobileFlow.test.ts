import { describe, expect, it } from 'vitest';
import {
  canEdgeSwipeBack,
  classifyTransition,
  getEdgeSwipeFallback,
  isRootTabRoute,
  routeIdentityKey,
  shouldCommitEdgeSwipe,
  type MobileRoute,
} from './useMobileFlow';

describe('useMobileFlow navigation classification', () => {
  it('identifies the 5 root tabs and treats drill-downs/sub-routes as non-root', () => {
    const roots: MobileRoute[] = [
      { screen: 'games' },
      { screen: 'puzzles' },
      { screen: 'puzzles', puzzle: { view: 'browse' } },
      { screen: 'train' },
      { screen: 'watch' },
      { screen: 'watch', watch: { section: 'hub' } },
      { screen: 'more' },
    ];
    for (const r of roots) {
      expect(isRootTabRoute(r), JSON.stringify(r)).toBe(true);
    }

    const pushed: MobileRoute[] = [
      { screen: 'play' },
      { screen: 'play-online' },
      { screen: 'play-bots' },
      { screen: 'pass-and-play' },
      { screen: 'play-live' },
      { screen: 'pass-and-play-live' },
      { screen: 'play-online-live' },
      { screen: 'review' },
      { screen: 'history' },
      { screen: 'watch', watch: { section: 'events' } },
      { screen: 'watch', watch: { section: 'event', tourId: 'fide1' } },
      { screen: 'watch', watch: { section: 'tv', channel: 'blitz' } },
      { screen: 'watch', watch: { section: 'streamers' } },
      {
        screen: 'watch',
        watch: { section: 'board', source: 'tv', channel: 'best' },
      },
      { screen: 'openings' },
      { screen: 'profile' },
      { screen: 'stats' },
      { screen: 'accounts' },
      { screen: 'board' },
      { screen: 'review-coach' },
      { screen: 'about' },
      { screen: 'coming-soon', comingSoon: 'endgames' },
      { screen: 'summary' },
      { screen: 'guided' },
      { screen: 'puzzles', puzzle: { view: 'solve', mode: 'path' } },
      { screen: 'history', historyGameId: 'abc' },
    ];
    for (const r of pushed) {
      expect(isRootTabRoute(r), JSON.stringify(r)).toBe(false);
    }
  });

  it('classifies top-level tab switches as tab (no horizontal slide)', () => {
    expect(
      classifyTransition({ screen: 'games' }, { screen: 'train' }, 0, 1),
    ).toBe('tab');
    expect(
      classifyTransition({ screen: 'train' }, { screen: 'watch' }, 1, 2),
    ).toBe('tab');
    expect(
      classifyTransition({ screen: 'watch' }, { screen: 'more' }, 2, 1),
    ).toBe('tab');
    expect(
      classifyTransition(
        { screen: 'games' },
        { screen: 'puzzles', puzzle: { view: 'path' } },
        0,
        1,
      ),
    ).toBe('tab');
  });

  it('classifies forward drill-downs as push and back navigation as pop', () => {
    expect(
      classifyTransition({ screen: 'games' }, { screen: 'profile' }, 0, 1),
    ).toBe('push');
    expect(
      classifyTransition({ screen: 'profile' }, { screen: 'stats' }, 1, 2),
    ).toBe('push');
    expect(
      classifyTransition({ screen: 'stats' }, { screen: 'profile' }, 2, 1),
    ).toBe('pop');
    expect(
      classifyTransition({ screen: 'profile' }, { screen: 'games' }, 1, 0),
    ).toBe('pop');
    expect(
      classifyTransition({ screen: 'games' }, { screen: 'play-online' }, 0, 1),
    ).toBe('push');
    expect(
      classifyTransition({ screen: 'play-online' }, { screen: 'games' }, 1, 0),
    ).toBe('pop');
    expect(
      classifyTransition({ screen: 'summary' }, { screen: 'guided' }, 1, 2),
    ).toBe('push');
    expect(
      classifyTransition({ screen: 'guided' }, { screen: 'summary' }, 2, 1),
    ).toBe('pop');
    expect(
      classifyTransition(
        { screen: 'puzzles', puzzle: { view: 'path' } },
        { screen: 'puzzles', puzzle: { view: 'solve', mode: 'path' } },
        1,
        2,
      ),
    ).toBe('push');
    expect(
      classifyTransition(
        { screen: 'puzzles', puzzle: { view: 'solve', mode: 'path' } },
        { screen: 'puzzles', puzzle: { view: 'path' } },
        2,
        1,
      ),
    ).toBe('pop');
  });

  it('classifies same-screen overlay/state updates as none so the board never slides', () => {
    expect(
      classifyTransition(
        { screen: 'guided' },
        { screen: 'guided', overlay: 'moves' },
        2,
        3,
      ),
    ).toBe('none');
    expect(
      classifyTransition(
        { screen: 'guided', overlay: 'moves' },
        { screen: 'guided' },
        3,
        2,
      ),
    ).toBe('none');
    expect(
      classifyTransition(
        { screen: 'guided' },
        { screen: 'guided', overlay: 'retry' },
        2,
        3,
      ),
    ).toBe('none');
    expect(
      classifyTransition(
        { screen: 'history' },
        { screen: 'history', overlay: 'options', gameId: 'g1' },
        0,
        1,
      ),
    ).toBe('none');
  });

  it('respects explicit transition overrides (e.g. replace import overlay with summary)', () => {
    expect(
      classifyTransition(
        { screen: 'review', overlay: 'import' },
        { screen: 'summary' },
        1,
        1,
        'push',
      ),
    ).toBe('push');
    expect(
      classifyTransition(
        { screen: 'play-bots' },
        { screen: 'games' },
        1,
        0,
        'none',
      ),
    ).toBe('none');
  });

  it('keeps puzzle hub/solver and watch hub/subview keys distinct', () => {
    expect(routeIdentityKey({ screen: 'puzzles' })).toBe('tab:puzzles');
    expect(
      routeIdentityKey({ screen: 'puzzles', puzzle: { view: 'browse' } }),
    ).toBe('tab:puzzles');
    expect(
      routeIdentityKey({
        screen: 'puzzles',
        puzzle: { view: 'solve', mode: 'rated' },
      }),
    ).toBe('puzzles:solve');
    expect(routeIdentityKey({ screen: 'watch' })).toBe('tab:watch');
    expect(
      routeIdentityKey({ screen: 'watch', watch: { section: 'events' } }),
    ).toBe('watch:events');
    expect(
      routeIdentityKey({
        screen: 'watch',
        watch: { section: 'board', source: 'tv', channel: 'blitz' },
      }),
    ).toBe('watch:board:tv:blitz');
  });

  it('enables left-edge swipe-back only on non-board pushed routes without active overlays', () => {
    const allowed: MobileRoute[] = [
      { screen: 'play' },
      { screen: 'play-bots' },
      { screen: 'pass-and-play' },
      { screen: 'play-online' },
      { screen: 'history' },
      { screen: 'review' },
      { screen: 'summary' },
      { screen: 'profile' },
      { screen: 'stats' },
      { screen: 'accounts' },
      { screen: 'review-coach' },
      { screen: 'about' },
      { screen: 'coming-soon', comingSoon: 'endgames' },
      { screen: 'watch', watch: { section: 'events' } },
      { screen: 'watch', watch: { section: 'tv', channel: 'best' } },
    ];
    for (const r of allowed) {
      expect(canEdgeSwipeBack(r), JSON.stringify(r)).toBe(true);
    }

    const blocked: MobileRoute[] = [
      { screen: 'games' },
      { screen: 'puzzles' },
      { screen: 'train' },
      { screen: 'watch' },
      { screen: 'more' },
      { screen: 'play-live' },
      { screen: 'pass-and-play-live' },
      { screen: 'play-online-live' },
      { screen: 'guided' },
      { screen: 'openings' },
      { screen: 'board' },
      { screen: 'puzzles', puzzle: { view: 'solve', mode: 'path' } },
      {
        screen: 'watch',
        watch: { section: 'board', source: 'tv', channel: 'best' },
      },
      { screen: 'history', overlay: 'options', gameId: 'g1' },
      { screen: 'summary', overlay: 'more' },
    ];
    for (const r of blocked) {
      expect(canEdgeSwipeBack(r), JSON.stringify(r)).toBe(false);
    }
  });

  it('resolves logical edge-swipe fallbacks and swipe commit thresholds', () => {
    expect(getEdgeSwipeFallback({ screen: 'play-bots' })).toBe('play');
    expect(getEdgeSwipeFallback({ screen: 'pass-and-play' })).toBe('play');
    expect(getEdgeSwipeFallback({ screen: 'accounts' })).toBe('more');
    expect(getEdgeSwipeFallback({ screen: 'profile' })).toBe('games');
    expect(getEdgeSwipeFallback({ screen: 'stats' })).toBe('more');
    expect(
      getEdgeSwipeFallback({ screen: 'watch', watch: { section: 'events' } }),
    ).toBe('watch');
    expect(getEdgeSwipeFallback({ screen: 'history' })).toBe('games');

    expect(shouldCommitEdgeSwipe(130, 0.1, 390)).toBe(true);
    expect(shouldCommitEdgeSwipe(55, 0.55, 390)).toBe(true);
    expect(shouldCommitEdgeSwipe(55, 0.15, 390)).toBe(false);
    expect(shouldCommitEdgeSwipe(30, 0.9, 390)).toBe(false);
    expect(shouldCommitEdgeSwipe(-10, 0.5, 390)).toBe(false);
  });
});
