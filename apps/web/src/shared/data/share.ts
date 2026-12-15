export type SharedLine = { moves: string[]; flipped: boolean };
function validLine(value: unknown): value is SharedLine {
  const line = value as Partial<SharedLine> | null;
  return (
    typeof line?.flipped === 'boolean' &&
    Array.isArray(line.moves) &&
    line.moves.length <= 100 &&
    line.moves.every(
      (move) =>
        typeof move === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move),
    )
  );
}
const MAX_PGN_BYTES = 100_000;
const MAX_COMPRESSED_BYTES = 16_000;
const MAX_PAYLOAD_BYTES = MAX_PGN_BYTES + 1_000;

async function collect(
  stream: ReadableStream<Uint8Array>,
  limit: number,
): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) {
        await reader.cancel();
        throw new Error('Shared game is too large.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
function asStream(bytes: Uint8Array): ReadableStream<BufferSource> {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(bytes));
      controller.close();
    },
  });
}
function base64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}
/** Returns a portable URL fragment containing a versioned gzip payload. */
export async function encodeShare(
  pgn: string,
  selectedPly?: number,
  line?: SharedLine,
): Promise<string> {
  if (line && !validLine(line))
    throw new Error('Invalid or oversized variation.');
  if (!pgn.trim()) throw new Error('There is no game to share.');
  if (new TextEncoder().encode(pgn).length > MAX_PGN_BYTES)
    throw new Error('This game is too large to share in a link.');
  const payload = new TextEncoder().encode(
    JSON.stringify({
      v: 1,
      line,
      pgn,
      ...(Number.isSafeInteger(selectedPly) && selectedPly! >= 0
        ? { ply: selectedPly }
        : {}),
    }),
  );
  const compressed = await collect(
    asStream(payload).pipeThrough(new CompressionStream('gzip')),
    MAX_COMPRESSED_BYTES,
  );
  return `#g=${base64url(compressed)}`;
}
export async function decodeShare(
  hash: string,
): Promise<{ pgn: string; ply?: number; line?: SharedLine } | null> {
  const encoded = new URLSearchParams(hash.replace(/^#/, '')).get('g');
  if (!encoded) return null;
  if (
    !/^[A-Za-z0-9_-]+$/.test(encoded) ||
    encoded.length > Math.ceil((MAX_COMPRESSED_BYTES * 4) / 3)
  )
    throw new Error('Invalid or oversized share link.');
  try {
    const binary = atob(
      encoded.replace(/-/g, '+').replace(/_/g, '/') +
        '='.repeat((4 - (encoded.length % 4)) % 4),
    );
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const raw = await collect(
      asStream(bytes).pipeThrough(new DecompressionStream('gzip')),
      MAX_PAYLOAD_BYTES,
    );
    const value: unknown = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(raw),
    );
    if (!value || typeof value !== 'object') throw new Error();
    const payload = value as {
      v?: unknown;
      pgn?: unknown;
      ply?: unknown;
      line?: unknown;
    };
    if (
      payload.v !== 1 ||
      (payload.line !== undefined && !validLine(payload.line)) ||
      typeof payload.pgn !== 'string' ||
      !payload.pgn.trim() ||
      new TextEncoder().encode(payload.pgn).length > MAX_PGN_BYTES ||
      (payload.ply !== undefined &&
        (!Number.isSafeInteger(payload.ply) || (payload.ply as number) < 0))
    )
      throw new Error();
    return {
      pgn: payload.pgn,
      ...(payload.line ? { line: payload.line } : {}),
      ...(payload.ply === undefined ? {} : { ply: payload.ply as number }),
    };
  } catch {
    throw new Error('Invalid or unsupported share link.');
  }
}
