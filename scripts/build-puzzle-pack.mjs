// Build a compact, verified CC0 puzzle pack from Lichess puzzle CSV on stdin.
// Usage:
//   curl -sL https://database.lichess.org/lichess_db_puzzle.csv.zst | zstd -dc | head -n 120001 | node scripts/build-puzzle-pack.mjs > apps/web/src/features/puzzles/puzzles.json
import { readFileSync } from 'node:fs';
import { Chess } from '../apps/web/node_modules/chess.js/dist/esm/chess.js';

const THEMES = [
  'mateIn1',
  'mateIn2',
  'fork',
  'pin',
  'skewer',
  'discoveredAttack',
  'endgame',
];

const BANDS = [
  [600, 999],
  [1000, 1399],
  [1400, 1799],
  [1800, 2200],
];

const TARGET_PER_THEME = 68; // 7 * 68 = 476 puzzles
const TARGET_PER_CELL = 17; // 4 bands * 17 = 68

const raw = readFileSync(0, 'utf8').trimEnd().split(/\r?\n/);
const header = raw.shift();
if (
  !header ||
  header.split(',').slice(0, 8).join(',') !==
    'PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes'
) {
  throw new Error('Expected Lichess puzzle CSV header on stdin');
}

function validateMoves(fen, moves, tags) {
  if (moves.length < 2 || moves.length % 2 !== 0 || moves.length > 8) {
    return false;
  }
  try {
    const chess = new Chess(fen);
    for (const uci of moves) {
      const m = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || undefined,
      });
      if (!m) return false;
    }
    if (
      tags.includes('mateIn1') &&
      (moves.length !== 2 || !chess.isCheckmate())
    ) {
      return false;
    }
    if (
      tags.includes('mateIn2') &&
      (moves.length !== 4 || !chess.isCheckmate())
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

const candidates = [];
const seenIds = new Set();
const seenFens = new Set();

for (const line of raw) {
  const parts = line.split(',');
  if (parts.length < 8) continue;
  const [id, fen, movesStr, ratingStr, rdStr, popStr, playsStr, themesStr] =
    parts;
  const rating = Number(ratingStr);
  const rd = Number(rdStr);
  const popularity = Number(popStr);
  const nbPlays = Number(playsStr);

  if (
    !id ||
    !fen ||
    !movesStr ||
    !Number.isFinite(rating) ||
    rating < 600 ||
    rating > 2200 ||
    rd > 110 ||
    popularity < 82 ||
    nbPlays < 250
  ) {
    continue;
  }

  if (seenIds.has(id) || seenFens.has(fen)) continue;

  const rawTags = themesStr.split(' ').filter(Boolean);
  const matched = THEMES.filter((t) => rawTags.includes(t));
  if (!matched.length) continue;

  const moves = movesStr.split(' ').filter(Boolean);
  if (!validateMoves(fen, moves, rawTags)) continue;

  seenIds.add(id);
  seenFens.add(fen);

  const keptThemes = [...matched];
  if (
    (rawTags.includes('mate') ||
      rawTags.includes('mateIn1') ||
      rawTags.includes('mateIn2')) &&
    !keptThemes.includes('mate')
  ) {
    keptThemes.push('mate');
  }

  candidates.push({
    id,
    fen,
    moves,
    rating,
    themes: keptThemes,
    popularity,
  });
}

const selected = [];
const used = new Set();

// Pass 1: fill balanced theme x rating band cells
for (const theme of THEMES) {
  for (const [minR, maxR] of BANDS) {
    let count = 0;
    for (const item of candidates) {
      if (used.has(item.id)) continue;
      if (
        item.themes.includes(theme) &&
        item.rating >= minR &&
        item.rating <= maxR
      ) {
        used.add(item.id);
        selected.push({
          id: item.id,
          fen: item.fen,
          moves: item.moves,
          rating: item.rating,
          themes: item.themes,
        });
        if (++count >= TARGET_PER_CELL) break;
      }
    }
  }
}

// Pass 2: top up any theme short of TARGET_PER_THEME across the full 600-2200 range
for (const theme of THEMES) {
  let count = selected.filter((p) => p.themes.includes(theme)).length;
  if (count >= TARGET_PER_THEME) continue;
  for (const item of candidates) {
    if (used.has(item.id)) continue;
    if (item.themes.includes(theme)) {
      used.add(item.id);
      selected.push({
        id: item.id,
        fen: item.fen,
        moves: item.moves,
        rating: item.rating,
        themes: item.themes,
      });
      if (++count >= TARGET_PER_THEME) break;
    }
  }
}

// Sort deterministically by rating then id
selected.sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id));

process.stdout.write(JSON.stringify(selected));
process.stderr.write(
  `Curated ${selected.length} puzzles from ${raw.length} rows (${candidates.length} valid candidates).\n`,
);
for (const theme of THEMES) {
  const count = selected.filter((p) => p.themes.includes(theme)).length;
  process.stderr.write(`  ${theme}: ${count}\n`);
}
process.stderr.write(
  `  Rating range: ${selected[0]?.rating} - ${selected.at(-1)?.rating}\n`,
);
