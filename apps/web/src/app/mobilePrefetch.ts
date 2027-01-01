import type { MobilePrefetchScreen } from '@/shared/lib/navigationTypes';
import { registerMobilePrefetcher } from '@/shared/lib/screenPrefetch';

type Loader = () => Promise<unknown>;

const SCREEN_LOADERS: Record<string, Loader> = {
  games: () => import('@/features/home/MobileGames'),
  train: () => import('@/features/home/MobileGames'),
  watch: () => import('@/features/watch/MobileWatchRouter'),
  review: () => import('@/features/home/MobileGames'),
  history: () => import('@/features/home/MobileGames'),
  more: () => import('@/features/home/MobileGames'),
  accounts: () => import('@/features/home/MobileGames'),
  board: () => import('@/features/home/MobileGames'),
  'review-coach': () => import('@/features/home/MobileGames'),
  about: () => import('@/features/home/MobileGames'),
  'coming-soon': () => import('@/features/home/MobileGames'),
  profile: () => import('@/features/home/MobileProfile'),
  stats: () => import('@/features/home/stats/MobileStats'),
  'play-online': () => import('@/features/play-online/MobilePlayOnline'),
  'play-online-live': () => import('@/features/play-online/MobilePlayOnline'),
  'play-bots': () => import('@/features/bots/PlayBotsSetup'),
  'play-live': () => import('@/features/bots/MobilePlay'),
  'pass-and-play': () => import('@/features/pass-and-play/PassAndPlaySetup'),
  'pass-and-play-live': () =>
    import('@/features/pass-and-play/MobilePassAndPlay'),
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
  screen: MobilePrefetchScreen,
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

registerMobilePrefetcher(prefetchMobileScreen);

let idleScheduled = false;

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

function shouldSkipIdlePrefetch(): boolean {
  if (typeof navigator === 'undefined') return true;
  const connection = (
    navigator as Navigator & { connection?: NetworkInformationLike }
  ).connection;
  if (!connection) return false;
  if (connection.saveData) return true;
  return (
    connection.effectiveType === '2g' || connection.effectiveType === 'slow-2g'
  );
}

/** Warm lightweight mobile root tab chunks after initial Home paint settles. */
export function scheduleIdleMobilePrefetch(): () => void {
  if (
    idleScheduled ||
    typeof window === 'undefined' ||
    shouldSkipIdlePrefetch()
  ) {
    return () => {};
  }
  idleScheduled = true;
  const targets = ['games', 'train', 'watch', 'more'] as const;

  let cancelled = false;
  let completed = false;
  let timerId: number | undefined;
  let idleId: number | undefined;

  const run = () => {
    if (cancelled) return;
    let index = 0;
    const step = () => {
      if (cancelled) return;
      if (index >= targets.length) {
        completed = true;
        return;
      }
      void prefetchMobileScreen(targets[index++]);
      if (index >= targets.length) {
        completed = true;
        return;
      }
      timerId = window.setTimeout(step, 180);
    };
    step();
  };

  const win = window as Window & {
    requestIdleCallback?: (
      cb: () => void,
      opts?: { timeout: number },
    ) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof win.requestIdleCallback === 'function') {
    idleId = win.requestIdleCallback(run, { timeout: 3000 });
  } else {
    timerId = win.setTimeout(run, 2500);
  }

  return () => {
    cancelled = true;
    if (!completed) {
      idleScheduled = false;
    }
    if (idleId !== undefined && typeof win.cancelIdleCallback === 'function') {
      win.cancelIdleCallback(idleId);
    }
    if (timerId !== undefined) {
      win.clearTimeout(timerId);
    }
  };
}

export function resetMobilePrefetchForTests(): void {
  idleScheduled = false;
  prefetched.clear();
}
