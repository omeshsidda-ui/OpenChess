import type { StatsPerf } from './lichessStats';
import type { LichessAccountStatus } from './useLichessAccount';
import {
  readStorageItem,
  removeStorageItem,
  writeStorageItem,
} from '@/shared/lib/safeStorage';
import { parseOAuthCallbackParams } from './lichess';

const returnStateKey = 'openchess-online-return-state';

export function onlineEntry(status: LichessAccountStatus, hasProfile: boolean) {
  return status === 'signed_in' && hasProfile
    ? { heading: 'Play Online', gate: false }
    : {
        heading: 'Connect Lichess',
        gate: true,
        fallback: 'play-bots' as const,
      };
}

export function navigateToLichess(url: string) {
  const state = new URL(url).searchParams.get('state');
  if (state) writeStorageItem(returnStateKey, state);
  window.location.assign(url);
}

export function onlineCallbackRoute(
  search: string,
  pendingState = readStorageItem(returnStateKey),
  mobile = false,
) {
  const { code, error, state } = parseOAuthCallbackParams(search);
  if (!(code || error) || !state || state !== pendingState) return null;
  return mobile ? ('play' as const) : ('play-online' as const);
}

export function clearOnlineReturn() {
  removeStorageItem(returnStateKey);
}

export function profileStatsRoute(statsPerf?: StatsPerf) {
  return { screen: 'stats' as const, statsPerf };
}
