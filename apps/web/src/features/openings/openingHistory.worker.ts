import { openingHistory, type HistoryQuery } from './openingHistory';

self.onmessage = (event: MessageEvent<HistoryQuery>) => {
  self.postMessage(openingHistory(event.data));
};
