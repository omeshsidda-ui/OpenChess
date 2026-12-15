import { providerFetch } from './provider-fetch';
export interface CloudEvaluation {
  cp?: number;
  mate?: number;
  pv: string[];
  depth: number;
}
/** Lichess cloud analysis for a FEN. Values are White POV; a cache miss is null. */
export async function fetchCloudEvaluation(
  fen: string,
  signal?: AbortSignal,
): Promise<CloudEvaluation | null> {
  const url = new URL('https://lichess.org/api/cloud-eval');
  url.searchParams.set('fen', fen);
  const response = await providerFetch(url, { signal });
  if (response.status === 404) return null;
  if (!response.ok)
    throw new Error(`Cloud evaluation unavailable (${response.status}).`);
  const data = (await response.json()) as {
    depth?: number;
    pvs?: Array<{ moves?: string; cp?: number; mate?: number }>;
  };
  const best = data.pvs?.[0];
  if (!best || !Number.isFinite(data.depth) || typeof best.moves !== 'string')
    return null;
  return {
    depth: data.depth!,
    pv: best.moves.split(' ').filter(Boolean),
    ...(typeof best.cp === 'number' ? { cp: best.cp } : {}),
    ...(typeof best.mate === 'number' ? { mate: best.mate } : {}),
  };
}
