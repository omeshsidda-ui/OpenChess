// Usage: node apps/web/src/data/compile-opening-positions.mjs /path/to/chess-openings
// Source revision: 48a8c0e733facfdc9a3723fe882e51ec28014074, CC0.
import { Chess } from 'chess.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const source = process.argv[2];
if (!source) throw new Error('Provide the pinned chess-openings checkout path.');
const positions = {};
for (const letter of 'abcde') {
  const lines = readFileSync(join(source, `${letter}.tsv`), 'utf8').trim().split(/\r?\n/).slice(1);
  for (const line of lines) {
    const [eco, name, pgn] = line.split('\t');
    const chess = new Chess();
    for (const san of pgn.replace(/\d+\.(?:\.\.)?\s*/g, '').trim().split(' ')) {
      const position = chess.fen().split(' ').slice(0, 4).join(' ');
      const move = chess.move(san);
      if (!move) throw Error(`Invalid move ${san} in ${pgn}`);
      (positions[position] ??= {})[move.lan] = 1;
    }
    const position = chess.fen().split(' ').slice(0, 4).join(' ');
    (positions[position] ??= {})._ = [eco, name];
  }
}
writeFileSync(new URL('./opening-positions.ts', import.meta.url), `// Generated from the pinned CC0 opening lines.\nexport const openingPositions: Record<string, Record<string, 1 | [string, string]>> = ${JSON.stringify(positions)};\n`);
