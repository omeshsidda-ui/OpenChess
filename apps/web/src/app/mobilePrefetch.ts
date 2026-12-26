import type { LibraryPage } from '@/app/useMobileFlow';

type Loader = () => Promise<unknown>;

const SCREEN_LOADERS: Record<string, Loader> = {
  games: () => import('@/features/home/MobileGames'),
  review: () => import('@/features/home/MobileGames'),
  history: () => import('@/features/home/MobileGames'),
  more: () => import('@/features/home/MobileGames'),
  accounts: () => import('@/features/home/MobileGames'),
  board: () => import('@/features/home/MobileGames'),
  'review-coach': () => import('@/features/home/MobileGames'),
  about: () => import('@/features/home/MobileGames'),
  'coming-soon': () => import('@/features/home/MobileGames'),
  stats: () => import('@/features/home/ProfileStats'),
  'play-online': () => import('@/features/play-online/MobilePlayOnline'),
  'play-online-live': () => import('@/features/play-online/MobilePlayOnline'),
  'play-bots': () => import('@/features/bots/PlayBotsSetup'),
  'play-live': () => import('@/features/bots/MobilePlay'),
  'pass-and-play': () => import('@/features/pass-and-play/PassAndPlaySetup'),
  'pass-and-play-live': () => import('@/features/pass-and-play/MobilePassAndPlay'),
  openings: () => import('@/features/openings/OpeningsExplorer'),
  puzzles: () =>
    Promise.all([
      import('@/features/puzzles/MobilePuzzleHub'),
      import('@/features/puzzles/PuzzlePath'),
    ]),
  'puzzle-solve': () => import('@/features/puzzles/PuzzlesPanel'),
  summary: () => import('@/features/review/MobileSummary'),
  guided: () => import('@/features/review/MobileGuided'),
  sheet: () => import('@/features/review/MobileSheet'),
  import: () => import('@/app/ImportDialog'),
};

const prefetched = new Set<string>();

/**
 * Warm lazy JS/CSS chunks for a mobile screen without touching heavy data assets
 * (Stockfish WASM and puzzles.json remain strictly on-demand).
 */
export function prefetchMobileScreen(
  screen: LibraryPage | 'play-live' | 'play-online-live' | 'pass-and-play-live' | 'summary' | 'guided' | 'puzzle-solve' | 'sheet' | 'import',
): Promise<void> {
  if (prefetched.has(screen)) return Promise.resolve();
  const loader = SCREEN_LOADERS[screen];
  if (!loader) return Promise.resolve();
  prefetched.add(screen);
  return loader()
    .then(() => undefined)
    .catch(() => {
      prefetched.delete(screen);
    });
}

let idleScheduled = false;

/** Warm lightweight mobile UI route chunks after initial Home paint settles. */
export function scheduleIdleMobilePrefetch(): () => void {
  if (idleScheduled || typeof window === 'undefined') return () => {};
  idleScheduled = true;
  const targets = [
    'play-online',
    'play-bots',
    'pass-and-play',
    'summary',
    'guided',
    'stats',
    'openings',
    'sheet',
    'import',
    'puzzles',
  ] as const;

  let cancelled = false;
  let timerId: number | undefined;
  let idleId: number | undefined;

  const run = () => {
    if (cancelled) return;
    let index = 0;
    const step = () => {
      if (cancelled || index >= targets.length) return;
      void prefetchMobileScreen(targets[index++]);
      timerId = window.setTimeout(step, 180);
    };
    step();
  };

  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof win.requestIdleCallback === 'function') {
    idleId = win.requestIdleCallback(run, { timeout: 2200 });
  } else {
    timerId = win.setTimeout(run, 900);
  }

  return () => {
    cancelled = true;
    if (idleId !== undefined && typeof win.cancelIdleCallback === 'function') {
      win.cancelIdleCallback(idleId);
    }
    if (timerId !== undefined) {
      win.clearTimeout(timerId);
    }
  };
}
