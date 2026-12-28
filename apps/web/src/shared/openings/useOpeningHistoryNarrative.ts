import { useEffect, useMemo, useState } from 'react';
import { type MoveNode } from '@openchess/core';
import { decisionBeforeMate } from '@openchess/review-engine';
import type { ImportedGame } from '@/shared/data';
import { historyQuery, openingHistory } from './openingHistory';
import type { OpeningBookModule } from './openings';

export function useOpeningHistoryNarrative({
  game,
  nodes,
  saved,
  audience,
  username,
  finished,
  enabled = true,
}: {
  game: { id: string; pgn: string; source?: ImportedGame['source'] };
  nodes: readonly MoveNode[];
  saved: ImportedGame[];
  audience?: 'White' | 'Black';
  username?: string;
  finished: boolean;
  enabled?: boolean;
}) {
  const [openingLookup, setOpeningLookup] = useState<OpeningBookModule | null>(
    null,
  );
  const [openingReady, setOpeningReady] = useState(false);

  useEffect(() => {
    if (!enabled || openingLookup) return;
    let active = true;
    void import('./openings')
      .then((mod) => mod.loadOpeningBook())
      .then((loaded) => {
        if (!active) return;
        setOpeningLookup(loaded);
        setOpeningReady(true);
      })
      .catch(() => {
        if (!active) return;
        setOpeningReady(true);
      });
    return () => {
      active = false;
    };
  }, [enabled, openingLookup]);

  const book = useMemo(
    () =>
      openingLookup?.traceOpening(nodes, decisionBeforeMate(nodes)) ?? {
        ids: new Set<string>(),
        name: '',
        last: '',
        key: '',
      },
    [nodes, openingLookup],
  );

  const query = useMemo(
    () =>
      finished && book.key && audience && username && game.source
        ? historyQuery(
            { id: game.id, pgn: game.pgn, source: game.source },
            saved,
            book.key,
            username,
          )
        : undefined,
    [finished, book.key, audience, username, game, saved],
  );

  const [past, setPast] = useState<{
    query: NonNullable<typeof query>;
    text: string;
  }>();

  useEffect(() => {
    if (!query?.games.length) return;
    // PGN parsing stays off the UI thread. Cancel on game or account change.
    let worker: Worker;
    try {
      worker = new Worker(
        new URL('./openingHistory.worker.ts', import.meta.url),
        { type: 'module' },
      );
    } catch {
      return;
    }
    worker.onmessage = (event) => {
      setPast({ query, text: event.data });
      worker.terminate();
    };
    worker.onerror = () => worker.terminate();
    worker.postMessage(query);
    return () => worker.terminate();
  }, [query]);

  const historyText =
    query &&
    (!query.games.length
      ? openingHistory(query)
      : past?.query === query
        ? past.text
        : undefined);

  return { openingLookup, openingReady, book, historyText };
}
