import { positionKey } from './openingHistory';
import type { ReviewNode } from '@openchess/review-engine';

type OpeningPositionsMap = Record<string, Record<string, 1 | [string, string]>>;

let openingPositions: OpeningPositionsMap | null = null;
let loadingPromise: Promise<OpeningPositionsMap> | null = null;

function loadNodeOpeningPositionsSync(): OpeningPositionsMap | null {
  if (typeof process === 'undefined' || !process.versions?.node) return null;
  const getBuiltin = (
    process as NodeJS.Process & {
      getBuiltinModule?: (id: string) => unknown;
    }
  ).getBuiltinModule;
  if (typeof getBuiltin !== 'function') return null;
  const fs = getBuiltin('node:fs') as typeof import('node:fs') | undefined;
  if (!fs) return null;
  const path = new URL(
    '../../../public/openings/positions.json',
    import.meta.url,
  );
  return JSON.parse(fs.readFileSync(path, 'utf8')) as OpeningPositionsMap;
}

function getPositions(): OpeningPositionsMap {
  if (openingPositions) return openingPositions;
  const fromNode = loadNodeOpeningPositionsSync();
  if (fromNode) {
    openingPositions = fromNode;
    return openingPositions;
  }
  return {};
}

async function loadOpeningPositions(): Promise<OpeningPositionsMap> {
  const fromNode = loadNodeOpeningPositionsSync();
  if (fromNode) return fromNode;
  if (typeof process !== 'undefined' && Boolean(process.versions?.node)) {
    const fsModule = 'node:fs';
    const { readFileSync } = (await import(
      /* @vite-ignore */ fsModule
    )) as typeof import('node:fs');
    const path = new URL(
      '../../../public/openings/positions.json',
      import.meta.url,
    );
    return JSON.parse(readFileSync(path, 'utf8')) as OpeningPositionsMap;
  }
  const base = import.meta.env?.BASE_URL ?? './';
  const response = await fetch(`${base}openings/positions.json`);
  if (!response.ok) {
    throw new Error(`Opening book unavailable (${response.status})`);
  }
  return (await response.json()) as OpeningPositionsMap;
}

/**
 * Lazily load and cache `openings/positions.json`. Clears the cached promise
 * on rejection so a transient offline error can recover later.
 */
export function ensureOpeningPositions(): Promise<OpeningPositionsMap> {
  if (openingPositions) return Promise.resolve(openingPositions);
  if (!loadingPromise) {
    loadingPromise = loadOpeningPositions()
      .then((data) => {
        openingPositions = data;
        return data;
      })
      .catch((error) => {
        loadingPromise = null;
        throw error;
      });
  }
  return loadingPromise;
}

export interface OpeningBookModule {
  traceOpening: typeof traceOpening;
  isOpeningMove: typeof isOpeningMove;
  lookupOpeningPosition: typeof lookupOpeningPosition;
  openingBookMoves: typeof openingBookMoves;
}

export interface OpeningIndex {
  openingBookMoves(fen: string): string[];
  lookupOpeningPosition(fen: string): { eco: string; name: string } | null;
}

let cachedOpeningIndex: Promise<OpeningIndex | null> | undefined;

export async function loadOpeningBook(): Promise<OpeningBookModule> {
  await ensureOpeningPositions();
  return {
    traceOpening,
    isOpeningMove,
    lookupOpeningPosition,
    openingBookMoves,
  };
}

export function loadOpeningIndex(): Promise<OpeningIndex | null> {
  cachedOpeningIndex ??= loadOpeningBook().catch(() => {
    cachedOpeningIndex = undefined;
    return null;
  });
  return cachedOpeningIndex;
}

export function resetOpeningPositionsForTests(): void {
  openingPositions = null;
  loadingPromise = null;
  cachedOpeningIndex = undefined;
}

export function traceOpening(
  nodes: readonly ReviewNode[],
  mateDecision?: string,
) {
  const ids = new Set<string>();
  let name = '',
    key = '',
    last = '',
    departure: string | undefined;
  for (let i = 1; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node.uci || !isOpeningMove(nodes[i - 1].fen, node.uci)) {
      if (last) departure = node.id;
      break;
    }
    ids.add(node.id);
    last = node.id;
    const match = lookupOpeningPosition(node.fen);
    if (match) {
      name = `${match.eco} · ${match.name}`;
      key = positionKey(node.fen);
    }
  }
  // A played mate can override a book grade without changing the book boundary.
  if (mateDecision) ids.delete(mateDecision);
  return { ids, name, key, last, departure };
}

/** A move is in book if it appears from this position, including transpositions. */
export function isOpeningMove(fen: string, uci: string): boolean {
  return getPositions()[positionKey(fen)]?.[uci] === 1;
}
/** The named opening at a position, including transpositions. */
export function lookupOpeningPosition(
  fen: string,
): { eco: string; name: string } | null {
  const found = getPositions()[positionKey(fen)]?._;
  return Array.isArray(found) ? { eco: found[0], name: found[1] } : null;
}

/** Return all CC0 opening book moves (in UCI notation) available from this FEN. */
export function openingBookMoves(fen: string): string[] {
  const entry = getPositions()[positionKey(fen)];
  if (!entry) return [];
  return Object.entries(entry)
    .filter(([key, value]) => key !== '_' && value === 1)
    .map(([uci]) => uci);
}
