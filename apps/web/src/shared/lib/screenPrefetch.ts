import type { MobilePrefetchScreen } from './navigationTypes';

type MobilePrefetcher = (screen: MobilePrefetchScreen) => Promise<void>;

let registeredPrefetcher: MobilePrefetcher | null = null;

export function registerMobilePrefetcher(
  prefetcher: MobilePrefetcher | null,
): void {
  registeredPrefetcher = prefetcher;
}

export function prefetchMobileScreen(
  screen: MobilePrefetchScreen,
): Promise<void> {
  if (!registeredPrefetcher) return Promise.resolve();
  return registeredPrefetcher(screen);
}
